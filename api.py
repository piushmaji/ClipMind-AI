import os
import json
import uuid
import shutil
import threading
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional

from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse, Response
from pydantic import BaseModel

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

UPLOAD_DIR = "uploads"
PROJECTS_FILE = "projects_store.json"
os.makedirs(UPLOAD_DIR, exist_ok=True)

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

        _update_job(job_id, "completed", 100, status="completed")
    except Exception as exc:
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


@app.post("/api/projects/youtube")
def process_youtube(payload: YouTubeRequest):
    if not payload.url.strip():
        raise HTTPException(status_code=400, detail="YouTube URL is required")

    job_id = str(uuid.uuid4())
    project_id = str(uuid.uuid4())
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
        args=(job_id, project_id, payload.url.strip(), "youtube", payload.language),
        daemon=True,
    )
    thread.start()
    return {"job_id": job_id, "project_id": project_id}


@app.post("/api/projects/upload")
async def process_upload(
    file: UploadFile = File(...),
    language: str = Form("english"),
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file uploaded")

    job_id = str(uuid.uuid4())
    project_id = str(uuid.uuid4())
    safe_name = f"{project_id}_{os.path.basename(file.filename)}"
    saved_path = os.path.join(UPLOAD_DIR, safe_name)

    with open(saved_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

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
        args=(job_id, project_id, saved_path, "upload", language, file.filename),
        daemon=True,
    )
    thread.start()
    return {"job_id": job_id, "project_id": project_id}


@app.get("/api/jobs/{job_id}")
def get_job_status(job_id: str):
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    return jobs[job_id]


@app.get("/api/projects")
def list_projects():
    return _load_projects()


@app.get("/api/projects/{project_id}")
def get_project(project_id: str):
    projects = _load_projects()
    for proj in projects:
        if proj["id"] == project_id:
            return proj
    raise HTTPException(status_code=404, detail="Project not found")


@app.delete("/api/projects/{project_id}")
def delete_project(project_id: str):
    projects = _load_projects()
    filtered = [p for p in projects if p["id"] != project_id]
    if len(filtered) == len(projects):
        raise HTTPException(status_code=404, detail="Project not found")
    _save_projects(filtered)
    rag_chains.pop(project_id, None)
    return {"deleted": True, "id": project_id}


@app.post("/api/projects/{project_id}/chat")
def chat_with_project(project_id: str, payload: ChatRequest):
    question = payload.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty")

    project = None
    for p in _load_projects():
        if p["id"] == project_id:
            project = p
            break

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    if project_id not in rag_chains:
        rag_chains[project_id] = build_rag_chain(project["transcript"])

    chain = rag_chains[project_id]
    answer = ask_question(chain, question)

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
    project_id: str,
    format: str = Query("txt", pattern="^(txt|pdf)$"),
    include: str = Query("summary", pattern="^(summary|transcript)$"),
):
    project = None
    for p in _load_projects():
        if p["id"] == project_id:
            project = p
            break

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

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
