import os
import shutil
import chromadb
from langchain_chroma import Chroma
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.documents import Document

DEFAULT_CHROMA_DIR = os.getenv("CHROMA_DIR", "vector_db")
COLLECTION_NAME = "meeting_transcript"
EMBEDDING_MODEL = "all-MiniLM-L6-v2"


def _get_writable_chroma_dir() -> str:
    candidates = [DEFAULT_CHROMA_DIR, "/tmp/clipmind_vector_db"]
    for path in candidates:
        try:
            os.makedirs(path, exist_ok=True)
            probe = os.path.join(path, ".write_test")
            with open(probe, "w") as f:
                f.write("ok")
            os.remove(probe)
            sqlite_file = os.path.join(path, "chroma.sqlite3")
            if os.path.exists(sqlite_file):
                os.chmod(sqlite_file, 0o664)
            return path
        except Exception:
            continue
    return "/tmp/clipmind_vector_db"


CHROMA_DIR = _get_writable_chroma_dir()


def _reset_chroma_cache() -> None:
    try:
        chromadb.api.client.SharedSystemClient._identifier_to_system.clear()
    except Exception:
        pass


def get_embeddings():
    return HuggingFaceEmbeddings(
        model_name=EMBEDDING_MODEL, model_kwargs={"device": "cpu"}
    )


def build_vector_store(transcript: str) -> Chroma:
    print("Building vector Store")
    global CHROMA_DIR
    CHROMA_DIR = _get_writable_chroma_dir()

    splitter = RecursiveCharacterTextSplitter(chunk_size=500, chunk_overlap=50)
    chunks = splitter.split_text(transcript)

    docs = [
        Document(page_content=chunk, metadata={"chunk_index": i})
        for i, chunk in enumerate(chunks)
    ]

    embeddings = get_embeddings()

    for attempt in range(2):
        try:
            return Chroma.from_documents(
                documents=docs,
                embedding=embeddings,
                collection_name=COLLECTION_NAME,
                persist_directory=CHROMA_DIR,
            )
        except Exception as exc:
            if attempt == 0 and ("1032" in str(exc) or "readonly" in str(exc).lower()):
                _reset_chroma_cache()
                shutil.rmtree(CHROMA_DIR, ignore_errors=True)
                CHROMA_DIR = _get_writable_chroma_dir()
                continue
            raise


def load_vector_store() -> Chroma:
    global CHROMA_DIR
    CHROMA_DIR = _get_writable_chroma_dir()
    embeddings = get_embeddings()
    return Chroma(
        collection_name=COLLECTION_NAME,
        embedding_function=embeddings,
        persist_directory=CHROMA_DIR,
    )


def get_retriever(vector_store: Chroma, k: int = 4):
    return vector_store.as_retriever(search_type="similarity", search_kwargs={"k": k})
