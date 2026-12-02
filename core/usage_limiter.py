import os
import hmac
import time
import sqlite3
import threading
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from typing import Any, Dict, Optional, Tuple

IST = ZoneInfo("Asia/Kolkata")

DAILY_VIDEO_LIMIT = int(os.getenv("DAILY_VIDEO_LIMIT", "2"))
MAX_VIDEO_DURATION_MINUTES = int(os.getenv("MAX_VIDEO_DURATION_MINUTES", "10"))
DAILY_CHAT_LIMIT = int(os.getenv("DAILY_CHAT_LIMIT", "10"))
GEMINI_RPM_LIMIT = int(os.getenv("GEMINI_RPM_LIMIT", "5"))
MAX_UPLOAD_FILE_MB = int(os.getenv("MAX_UPLOAD_FILE_MB", "100"))

USAGE_DB_PATH = os.getenv("USAGE_DB_PATH", "usage_limits.db")
DATABASE_URL = os.getenv("DATABASE_URL", "").strip()

_db_lock = threading.Lock()


def _use_postgres() -> bool:
    return DATABASE_URL.startswith("postgres://") or DATABASE_URL.startswith("postgresql://")


def _get_writable_sqlite_path() -> str:
    for candidate in [USAGE_DB_PATH, "/tmp/usage_limits.db"]:
        try:
            parent = os.path.dirname(os.path.abspath(candidate))
            os.makedirs(parent, exist_ok=True)
            if os.path.exists(candidate):
                os.chmod(candidate, 0o664)
            return candidate
        except Exception:
            continue
    return "/tmp/usage_limits.db"


def _get_conn():
    if _use_postgres():
        import psycopg2
        return psycopg2.connect(DATABASE_URL)
    db_path = _get_writable_sqlite_path()
    conn = sqlite3.connect(db_path, timeout=30.0, check_same_thread=False)
    conn.execute("PRAGMA journal_mode=WAL;")
    return conn


def _ph(index: int = 1) -> str:
    return "%s" if _use_postgres() else "?"


def init_usage_db() -> None:
    with _db_lock:
        conn = _get_conn()
        try:
            cur = conn.cursor()
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS device_daily_usage (
                    device_id TEXT NOT NULL,
                    usage_date TEXT NOT NULL,
                    videos_used INTEGER NOT NULL DEFAULT 0,
                    chat_questions_used INTEGER NOT NULL DEFAULT 0,
                    updated_at TEXT NOT NULL,
                    PRIMARY KEY (device_id, usage_date)
                )
                """
            )
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS device_active_jobs (
                    job_id TEXT PRIMARY KEY,
                    device_id TEXT NOT NULL,
                    usage_date TEXT NOT NULL,
                    created_at TEXT NOT NULL
                )
                """
            )
            if _use_postgres():
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS device_rate_limits (
                        id SERIAL PRIMARY KEY,
                        device_id TEXT NOT NULL,
                        request_ts DOUBLE PRECISION NOT NULL
                    )
                    """
                )
            else:
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS device_rate_limits (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        device_id TEXT NOT NULL,
                        request_ts REAL NOT NULL
                    )
                    """
                )
            conn.commit()
        finally:
            conn.close()


def get_ist_date_and_reset() -> Tuple[str, str, int]:
    now_ist = datetime.now(IST)
    usage_date = now_ist.strftime("%Y-%m-%d")
    next_midnight = (now_ist + timedelta(days=1)).replace(
        hour=0, minute=0, second=0, microsecond=0
    )
    seconds_until_reset = max(0, int((next_midnight - now_ist).total_seconds()))
    return usage_date, next_midnight.isoformat(), seconds_until_reset


def _get_configured_admin_token() -> str:
    raw = os.getenv("ADMIN_ACCESS_TOKEN", "").strip()
    if len(raw) >= 2 and ((raw[0] == '"' and raw[-1] == '"') or (raw[0] == "'" and raw[-1] == "'")):
        raw = raw[1:-1].strip()
    return raw


def is_admin_configured() -> bool:
    return bool(_get_configured_admin_token())


def is_valid_admin_token(provided_token: Optional[str]) -> bool:
    configured = _get_configured_admin_token()
    if not configured or not provided_token:
        return False
    return hmac.compare_digest(provided_token.strip(), configured)


def _cleanup_stale_jobs(cur, now_iso: str) -> None:
    """Remove any orphaned active jobs older than 30 minutes."""
    cutoff = (datetime.now(IST) - timedelta(minutes=30)).isoformat()
    p = _ph()
    cur.execute(f"DELETE FROM device_active_jobs WHERE created_at < {p}", (cutoff,))


def _get_daily_counts(cur, device_id: str, usage_date: str) -> Tuple[int, int, int]:
    p = _ph()
    cur.execute(
        f"SELECT videos_used, chat_questions_used FROM device_daily_usage WHERE device_id = {p} AND usage_date = {p}",
        (device_id, usage_date),
    )
    row = cur.fetchone()
    videos_used = int(row[0]) if row else 0
    chat_used = int(row[1]) if row else 0

    cur.execute(
        f"SELECT COUNT(*) FROM device_active_jobs WHERE device_id = {p} AND usage_date = {p}",
        (device_id, usage_date),
    )
    active_jobs = int(cur.fetchone()[0])
    return videos_used, chat_used, active_jobs


def _get_rpm_count(cur, device_id: str, now_ts: float) -> int:
    p = _ph()
    window_start = now_ts - 60.0
    cur.execute(f"DELETE FROM device_rate_limits WHERE request_ts < {p}", (window_start,))
    cur.execute(
        f"SELECT COUNT(*) FROM device_rate_limits WHERE device_id = {p} AND request_ts >= {p}",
        (device_id, window_start),
    )
    return int(cur.fetchone()[0])


def get_usage_summary(device_id: str, is_admin: bool = False) -> Dict[str, Any]:
    usage_date, reset_iso, seconds_until_reset = get_ist_date_and_reset()
    now_ts = time.time()

    with _db_lock:
        conn = _get_conn()
        try:
            cur = conn.cursor()
            _cleanup_stale_jobs(cur, datetime.now(IST).isoformat())
            videos_used, chat_used, active_jobs = _get_daily_counts(cur, device_id, usage_date)
            rpm_used = _get_rpm_count(cur, device_id, now_ts)
            conn.commit()
        finally:
            conn.close()

    if is_admin:
        return {
            "device_id": device_id,
            "is_admin": True,
            "timezone": "Asia/Kolkata",
            "usage_date": usage_date,
            "reset_at_ist": reset_iso,
            "reset_display": "12:00 AM IST",
            "seconds_until_reset": seconds_until_reset,
            "limits": {
                "videos_per_day": None,
                "chat_per_day": None,
                "gemini_rpm": None,
                "max_video_minutes": None,
                "max_upload_mb": MAX_UPLOAD_FILE_MB,
            },
            "used": {
                "videos": videos_used,
                "active_video_jobs": active_jobs,
                "chat_questions": chat_used,
                "gemini_requests_last_minute": rpm_used,
            },
            "remaining": {
                "videos": None,
                "chat_questions": None,
                "gemini_rpm": None,
            },
        }

    videos_remaining = max(0, DAILY_VIDEO_LIMIT - (videos_used + active_jobs))
    chat_remaining = max(0, DAILY_CHAT_LIMIT - chat_used)
    rpm_remaining = max(0, GEMINI_RPM_LIMIT - rpm_used)

    return {
        "device_id": device_id,
        "is_admin": False,
        "timezone": "Asia/Kolkata",
        "usage_date": usage_date,
        "reset_at_ist": reset_iso,
        "reset_display": "12:00 AM IST",
        "seconds_until_reset": seconds_until_reset,
        "limits": {
            "videos_per_day": DAILY_VIDEO_LIMIT,
            "chat_per_day": DAILY_CHAT_LIMIT,
            "gemini_rpm": GEMINI_RPM_LIMIT,
            "max_video_minutes": MAX_VIDEO_DURATION_MINUTES,
            "max_upload_mb": MAX_UPLOAD_FILE_MB,
        },
        "used": {
            "videos": videos_used,
            "active_video_jobs": active_jobs,
            "chat_questions": chat_used,
            "gemini_requests_last_minute": rpm_used,
        },
        "remaining": {
            "videos": videos_remaining,
            "chat_questions": chat_remaining,
            "gemini_rpm": rpm_remaining,
        },
    }


def check_and_record_gemini_rpm(device_id: str, is_admin: bool = False) -> Tuple[bool, Optional[str]]:
    if is_admin:
        return True, None

    now_ts = time.time()
    p = _ph()
    with _db_lock:
        conn = _get_conn()
        try:
            cur = conn.cursor()
            rpm_used = _get_rpm_count(cur, device_id, now_ts)
            if rpm_used >= GEMINI_RPM_LIMIT:
                conn.commit()
                return (
                    False,
                    f"Rate limit reached ({GEMINI_RPM_LIMIT} Gemini requests per minute). Please wait a few seconds and try again.",
                )
            cur.execute(
                f"INSERT INTO device_rate_limits (device_id, request_ts) VALUES ({p}, {p})",
                (device_id, now_ts),
            )
            conn.commit()
            return True, None
        finally:
            conn.close()


def reserve_video_slot(device_id: str, job_id: str, is_admin: bool = False) -> Tuple[bool, Optional[str]]:
    usage_date, _, _ = get_ist_date_and_reset()
    now_iso = datetime.now(IST).isoformat()
    p = _ph()

    with _db_lock:
        conn = _get_conn()
        try:
            cur = conn.cursor()
            _cleanup_stale_jobs(cur, now_iso)
            videos_used, _, active_jobs = _get_daily_counts(cur, device_id, usage_date)

            if not is_admin and (videos_used + active_jobs) >= DAILY_VIDEO_LIMIT:
                conn.commit()
                return (
                    False,
                    f"Daily video limit reached ({DAILY_VIDEO_LIMIT} videos per day). Resets at 12:00 AM IST.",
                )

            cur.execute(
                f"INSERT INTO device_active_jobs (job_id, device_id, usage_date, created_at) VALUES ({p}, {p}, {p}, {p})",
                (job_id, device_id, usage_date, now_iso),
            )
            conn.commit()
            return True, None
        finally:
            conn.close()


def finalize_video_slot(device_id: str, job_id: str, succeeded: bool) -> None:
    usage_date, _, _ = get_ist_date_and_reset()
    now_iso = datetime.now(IST).isoformat()
    p = _ph()

    with _db_lock:
        conn = _get_conn()
        try:
            cur = conn.cursor()
            cur.execute(f"DELETE FROM device_active_jobs WHERE job_id = {p}", (job_id,))

            if succeeded:
                cur.execute(
                    f"SELECT videos_used FROM device_daily_usage WHERE device_id = {p} AND usage_date = {p}",
                    (device_id, usage_date),
                )
                row = cur.fetchone()
                if row:
                    cur.execute(
                        f"UPDATE device_daily_usage SET videos_used = videos_used + 1, updated_at = {p} WHERE device_id = {p} AND usage_date = {p}",
                        (now_iso, device_id, usage_date),
                    )
                else:
                    cur.execute(
                        f"INSERT INTO device_daily_usage (device_id, usage_date, videos_used, chat_questions_used, updated_at) VALUES ({p}, {p}, 1, 0, {p})",
                        (device_id, usage_date, now_iso),
                    )
            conn.commit()
        finally:
            conn.close()


def check_chat_limit(device_id: str, is_admin: bool = False) -> Tuple[bool, Optional[str]]:
    if is_admin:
        return True, None

    usage_date, _, _ = get_ist_date_and_reset()
    with _db_lock:
        conn = _get_conn()
        try:
            cur = conn.cursor()
            _, chat_used, _ = _get_daily_counts(cur, device_id, usage_date)
            if chat_used >= DAILY_CHAT_LIMIT:
                return (
                    False,
                    f"Daily chat limit reached ({DAILY_CHAT_LIMIT} questions per day). Resets at 12:00 AM IST.",
                )
            return True, None
        finally:
            conn.close()


def increment_chat_usage(device_id: str) -> None:
    usage_date, _, _ = get_ist_date_and_reset()
    now_iso = datetime.now(IST).isoformat()
    p = _ph()

    with _db_lock:
        conn = _get_conn()
        try:
            cur = conn.cursor()
            cur.execute(
                f"SELECT chat_questions_used FROM device_daily_usage WHERE device_id = {p} AND usage_date = {p}",
                (device_id, usage_date),
            )
            row = cur.fetchone()
            if row:
                cur.execute(
                    f"UPDATE device_daily_usage SET chat_questions_used = chat_questions_used + 1, updated_at = {p} WHERE device_id = {p} AND usage_date = {p}",
                    (now_iso, device_id, usage_date),
                )
            else:
                cur.execute(
                    f"INSERT INTO device_daily_usage (device_id, usage_date, videos_used, chat_questions_used, updated_at) VALUES ({p}, {p}, 0, 1, {p})",
                    (device_id, usage_date, now_iso),
                )
            conn.commit()
        finally:
            conn.close()
