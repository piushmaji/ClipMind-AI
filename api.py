import os
import json
import uuid
import shutil
import subprocess
import threading
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional

from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse, Response
from pydantic import BaseModel

import yt_dlp

from utils.audio_processor import download_youtube_audio, convert_to_wav, chunk_audio
from core.transcriber import transcribe_all, WHISPER_MODEL
from core.summarizer import summarize, generate_title
from core.extractor import (
    extract_action_items,
    extract_key_decisions,
    extract_questions,
)
from core.vector_store import build_vector_store, load_vector_store, get_retriever, EMBEDDING_MODEL
from core.rag_engine import build_rag_chain, ask_question
from core.usage_limiter import (
    init_usage_db,
    is_admin_configured,
    is_valid_admin_token,
    get_usage_summary,
    check_and_record_gemini_rpm,
    reserve_video_slot,
    finalize_video_slot,
    check_chat_limit,
    increment_chat_usage,
    MAX_VIDEO_DURATION_MINUTES,
    MAX_UPLOAD_FILE_MB,
)

UPLOAD_DIR = "uploads"
PROJECTS_FILE = "projects_store.json"
os.makedirs(UPLOAD_DIR, exist_ok=True)
init_usage_db()

app = FastAPI(title="ClipMind AI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory job status & cached RAG chains
jobs: Dict[str, Dict[str, Any]] = {}
rag_chains: Dict[str, Any] = {}
store_lock = threading.Lock()


class YouTubeRequest(BaseModel):
    url: str
    language: str = "english"


class ChatRequest(BaseModel):
    question: str


class AdminVerifyRequest(BaseModel):
    token: Optional[str] = None


def _extract_device_and_admin(request: Request) -> tuple[str, bool]:
    device_id = (request.headers.get("X-Device-Id") or "").strip()
    if not device_id or len(device_id) < 6 or len(device_id) > 128:
        raise HTTPException(
            status_code=400,
            detail="Missing or invalid X-Device-Id header.",
        )
    admin_token = request.headers.get("X-Admin-Token")
    is_admin = is_valid_admin_token(admin_token)
    return device_id, is_admin


def _probe_media_duration_seconds(file_path: str) -> Optional[float]:
    """Fast duration probe via ffprobe without loading the whole media file into RAM."""
    try:
        res = subprocess.run(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "default=noprint_wrappers=1:nokey=1",
                file_path,
            ],
            capture_output=True,
            text=True,
            timeout=10,
        )
        if res.returncode == 0 and res.stdout.strip():
            return float(res.stdout.strip())
    except Exception:
        pass
    return None


def _check_youtube_duration(url: str) -> None:
    ydl_opts = {"quiet": True, "noplaylist": True, "skip_download": True}
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=False)
        duration_sec = info.get("duration") if isinstance(info, dict) else None
        if duration_sec and duration_sec > MAX_VIDEO_DURATION_MINUTES * 60:
            raise HTTPException(
                status_code=400,
                detail=f"Video duration ({round(duration_sec / 60, 1)} min) exceeds the {MAX_VIDEO_DURATION_MINUTES}-minute limit.",
            )


def _load_projects() -> List[Dict[str, Any]]:
    if not os.path.exists(PROJECTS_FILE):
        return []
    try:
        with open(PROJECTS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return []


def _save_projects(projects: List[Dict[str, Any]]) -> None:
    with store_lock:
        with open(PROJECTS_FILE, "w", encoding="utf-8") as f:
            json.dump(projects, f, indent=2, ensure_ascii=False)


def _update_job(job_id: str, stage: str, progress: int, status: str = "processing", error: Optional[str] = None):
    if job_id in jobs:
        jobs[job_id]["stage"] = stage
        jobs[job_id]["progress"] = progress
        jobs[job_id]["status"] = status
        if error:
            jobs[job_id]["error"] = error


def _parse_bullet_lines(text: str) -> List[str]:
    lines = []
    for raw in text.splitlines():
        cleaned = raw.strip().lstrip("-•*").strip()
        if cleaned:
            lines.append(cleaned)
    return lines[:8]


def _run_processing_job(
    job_id: str,
    project_id: str,
    source: str,
    source_type: str,
    language: str,
    device_id: str,
    original_filename: Optional[str] = None,
):
    try:
        # Stage 1: Extracting Audio
        _update_job(job_id, "extracting_audio", 12)
        if source_type == "youtube":
            wav_path = download_youtube_audio(source)
            _update_job(job_id, "converting_audio", 28)
        else:
            _update_job(job_id, "converting_audio", 25)
            wav_path = convert_to_wav(source)

        chunks = chunk_audio(wav_path)

        # Stage 3: Transcribing with Whisper / Sarvam
        _update_job(job_id, "transcribing", 45)
        transcript = transcribe_all(chunks, language=language)

        # Stage 4: Generating Summary & Insights
        _update_job(job_id, "summarizing", 68)
        title = generate_title(transcript)
        summary = summarize(transcript)
        action_items = extract_action_items(transcript)
        key_decisions = extract_key_decisions(transcript)
        open_questions = extract_questions(transcript)

        # Stage 5 & 6: Creating Embeddings & Saving to Vector Database
        _update_job(job_id, "creating_embeddings", 84)
        rag_chain = build_rag_chain(transcript)
        rag_chains[project_id] = rag_chain

        _update_job(job_id, "saving_vector_db", 95)

        word_count = len(transcript.split())
        estimated_minutes = max(1, round(word_count / 140))

        project_record = {
            "id": project_id,
            "device_id": device_id,
            "title": title.strip(),
            "source": original_filename or source,
            "sourceType": source_type,
            "language": language,
            "createdAt": datetime.now(timezone.utc).isoformat(),
            "durationMinutes": estimated_minutes,
            "transcript": transcript,
            "summary": summary,
            "keyPoints": _parse_bullet_lines(summary),
            "topics": [t for t in _parse_bullet_lines(key_decisions)[:4]],
            "actionItems": action_items,
            "keyDecisions": key_decisions,
            "openQuestions": open_questions,
            "modelInfo": {
                "transcription": "Sarvam AI (saaras:v2.5)" if language == "hinglish" else f"OpenAI Whisper ({WHISPER_MODEL})",
                "llm": "Gemini 3.5 Flash Lite",
                "embeddings": EMBEDDING_MODEL,
                "vectorDb": "ChromaDB",
            },
            "isDemo": False,
        }

        projects = _load_projects()
        projects.insert(0, project_record)
        _save_projects(projects)

        finalize_video_slot(device_id, job_id, succeeded=True)
        _update_job(job_id, "completed", 100, status="completed")
    except Exception as exc:
        finalize_video_slot(device_id, job_id, succeeded=False)
        _update_job(job_id, "failed", 100, status="failed", error=str(exc))


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "models": {
            "whisper": WHISPER_MODEL,
            "llm": "gemini-3.5-flash-lite",
            "embeddings": EMBEDDING_MODEL,
            "vectorDb": "ChromaDB",
        },
    }


@app.get("/api/usage")
def get_usage(request: Request):
    device_id, is_admin = _extract_device_and_admin(request)
    return get_usage_summary(device_id, is_admin=is_admin)


@app.post("/api/admin/verify")
def verify_admin(request: Request, payload: Optional[AdminVerifyRequest] = None):
    if not is_admin_configured():
        raise HTTPException(
            status_code=503,
            detail="ADMIN_ACCESS_TOKEN is not configured on the backend server.",
        )
    token = (payload.token if payload and payload.token else None) or request.headers.get("X-Admin-Token")
    valid = is_valid_admin_token(token)
    if not valid:
        raise HTTPException(status_code=403, detail="Invalid admin access token.")
    return {"valid": True}


@app.post("/api/projects/youtube")
def process_youtube(request: Request, payload: YouTubeRequest):
    device_id, is_admin = _extract_device_and_admin(request)
    url = payload.url.strip()
    if not url:
        raise HTTPException(status_code=400, detail="YouTube URL is required")

    if not is_admin:
        try:
            _check_youtube_duration(url)
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Could not inspect YouTube video: {exc}")

    job_id = str(uuid.uuid4())
    project_id = str(uuid.uuid4())

    allowed, err_msg = reserve_video_slot(device_id, job_id, is_admin=is_admin)
    if not allowed:
        raise HTTPException(status_code=429, detail=err_msg)

    rpm_ok, rpm_err = check_and_record_gemini_rpm(device_id, is_admin=is_admin)
    if not rpm_ok:
        finalize_video_slot(device_id, job_id, succeeded=False)
        raise HTTPException(status_code=429, detail=rpm_err)

    jobs[job_id] = {
        "job_id": job_id,
        "project_id": project_id,
        "stage": "extracting_audio",
        "progress": 5,
        "status": "processing",
        "error": None,
    }

    thread = threading.Thread(
        target=_run_processing_job,
        args=(job_id, project_id, url, "youtube", payload.language, device_id),
        daemon=True,
    )
    thread.start()
    return {"job_id": job_id, "project_id": project_id}


@app.post("/api/projects/upload")
async def process_upload(
    request: Request,
    file: UploadFile = File(...),
    language: str = Form("english"),
):
    device_id, is_admin = _extract_device_and_admin(request)
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file uploaded")

    job_id = str(uuid.uuid4())
    project_id = str(uuid.uuid4())
    safe_name = f"{project_id}_{os.path.basename(file.filename)}"
    saved_path = os.path.join(UPLOAD_DIR, safe_name)

    max_bytes = MAX_UPLOAD_FILE_MB * 1024 * 1024
    written_bytes = 0
    try:
        with open(saved_path, "wb") as buffer:
            while True:
                chunk = await file.read(1024 * 1024)
                if not chunk:
                    break
                written_bytes += len(chunk)
                if written_bytes > max_bytes:
                    raise HTTPException(
                        status_code=413,
                        detail=f"Uploaded file exceeds the {MAX_UPLOAD_FILE_MB} MB limit.",
                    )
                buffer.write(chunk)
    except HTTPException:
        if os.path.exists(saved_path):
            os.remove(saved_path)
        raise

    if not is_admin:
        duration_sec = _probe_media_duration_seconds(saved_path)
        if duration_sec is not None and duration_sec > MAX_VIDEO_DURATION_MINUTES * 60:
            if os.path.exists(saved_path):
                os.remove(saved_path)
            raise HTTPException(
                status_code=400,
                detail=f"Media duration ({round(duration_sec / 60, 1)} min) exceeds the {MAX_VIDEO_DURATION_MINUTES}-minute limit.",
            )

    allowed, err_msg = reserve_video_slot(device_id, job_id, is_admin=is_admin)
    if not allowed:
        if os.path.exists(saved_path):
            os.remove(saved_path)
        raise HTTPException(status_code=429, detail=err_msg)

    rpm_ok, rpm_err = check_and_record_gemini_rpm(device_id, is_admin=is_admin)
    if not rpm_ok:
        finalize_video_slot(device_id, job_id, succeeded=False)
        if os.path.exists(saved_path):
            os.remove(saved_path)
        raise HTTPException(status_code=429, detail=rpm_err)

    jobs[job_id] = {
        "job_id": job_id,
        "project_id": project_id,
        "stage": "extracting_audio",
        "progress": 5,
        "status": "processing",
        "error": None,
    }

    thread = threading.Thread(
        target=_run_processing_job,
        args=(job_id, project_id, saved_path, "upload", language, device_id, file.filename),
        daemon=True,
    )
    thread.start()
    return {"job_id": job_id, "project_id": project_id}


@app.get("/api/jobs/{job_id}")
def get_job_status(job_id: str):
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    return jobs[job_id]


def _can_access_project(project: Dict[str, Any], device_id: str, is_admin: bool) -> bool:
    if is_admin:
        return True
    return project.get("device_id") == device_id


@app.get("/api/projects")
def list_projects(request: Request):
    device_id, is_admin = _extract_device_and_admin(request)
    projects = _load_projects()
    if is_admin:
        return projects
    return [p for p in projects if p.get("device_id") == device_id]


@app.get("/api/projects/{project_id}")
def get_project(request: Request, project_id: str):
    device_id, is_admin = _extract_device_and_admin(request)
    projects = _load_projects()
    for proj in projects:
        if proj["id"] == project_id:
            if not _can_access_project(proj, device_id, is_admin):
                raise HTTPException(status_code=403, detail="Access denied for this device.")
            return proj
    raise HTTPException(status_code=404, detail="Project not found")


@app.delete("/api/projects/{project_id}")
def delete_project(request: Request, project_id: str):
    device_id, is_admin = _extract_device_and_admin(request)
    projects = _load_projects()
    target = next((p for p in projects if p["id"] == project_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Project not found")
    if not _can_access_project(target, device_id, is_admin):
        raise HTTPException(status_code=403, detail="Access denied for this device.")

    filtered = [p for p in projects if p["id"] != project_id]
    _save_projects(filtered)
    rag_chains.pop(project_id, None)
    return {"deleted": True, "id": project_id}


@app.post("/api/projects/{project_id}/chat")
def chat_with_project(request: Request, project_id: str, payload: ChatRequest):
    device_id, is_admin = _extract_device_and_admin(request)
    question = payload.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty")

    chat_ok, chat_err = check_chat_limit(device_id, is_admin=is_admin)
    if not chat_ok:
        raise HTTPException(status_code=429, detail=chat_err)

    rpm_ok, rpm_err = check_and_record_gemini_rpm(device_id, is_admin=is_admin)
    if not rpm_ok:
        raise HTTPException(status_code=429, detail=rpm_err)

    project = None
    for p in _load_projects():
        if p["id"] == project_id:
            project = p
            break

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if not _can_access_project(project, device_id, is_admin):
        raise HTTPException(status_code=403, detail="Access denied for this device.")

    if project_id not in rag_chains:
        rag_chains[project_id] = build_rag_chain(project["transcript"])

    chain = rag_chains[project_id]
    answer = ask_question(chain, question)

    # Increment daily chat count only after a successful RAG response
    increment_chat_usage(device_id)

    # Retrieve top matching chunks as references
    references: List[str] = []
    try:
        vs = load_vector_store()
        retriever = get_retriever(vs, k=3)
        docs = retriever.invoke(question)
        references = [doc.page_content for doc in docs]
    except Exception:
        references = []

    return {"answer": answer, "references": references}


@app.get("/api/projects/{project_id}/export")
def export_project(
    request: Request,
    project_id: str,
    format: str = Query("txt", pattern="^(txt|pdf)$"),
    include: str = Query("summary", pattern="^(summary|transcript)$"),
):
    device_id, is_admin = _extract_device_and_admin(request)
    project = None
    for p in _load_projects():
        if p["id"] == project_id:
            project = p
            break

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if not _can_access_project(project, device_id, is_admin):
        raise HTTPException(status_code=403, detail="Access denied for this device.")

    if not _can_access_project(project, device_id, is_admin):
        raise HTTPException(status_code=403, detail="Access denied for this device.")

    if include == "transcript":
        content = f"{project['title']}\n\nTRANSCRIPT\n{'=' * 40}\n\n{project['transcript']}"
    else:
        content = (
            f"{project['title']}\n\n"
            f"SUMMARY\n{'=' * 40}\n{project['summary']}\n\n"
            f"ACTION ITEMS\n{'=' * 40}\n{project.get('actionItems', '')}\n\n"
            f"KEY DECISIONS\n{'=' * 40}\n{project.get('keyDecisions', '')}\n\n"
            f"OPEN QUESTIONS\n{'=' * 40}\n{project.get('openQuestions', '')}\n"
        )

    if format == "txt":
        return PlainTextResponse(
            content=content,
            headers={"Content-Disposition": f'attachment; filename="{project_id}_{include}.txt"'},
        )

    # Generate PDF using fpdf2
    from fpdf import FPDF

    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 16)
    safe_title = project["title"].encode("latin-1", "replace").decode("latin-1")
    pdf.multi_cell(0, 10, safe_title)
    pdf.ln(4)
    pdf.set_font("Helvetica", size=11)
    safe_body = content.encode("latin-1", "replace").decode("latin-1")
    pdf.multi_cell(0, 6, safe_body)

    pdf_bytes = bytes(pdf.output())
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{project_id}_{include}.pdf"'},
    )
