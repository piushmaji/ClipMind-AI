# ClipMind AI — Video RAG Agent

**ClipMind AI (Video RAG Agent)** is an AI-powered application that converts YouTube videos and local audio/video files into structured transcripts, generates titles and summaries, extracts actionable meeting insights, and enables interactive Q&A over the content using a Retrieval-Augmented Generation (RAG) pipeline.

---

## Features

- **Multi-Source Audio Ingestion**: Accepts YouTube URLs (via `yt-dlp`) or local audio/video files, converts them to 16 kHz mono WAV using `FFmpeg` / `pydub`, and splits long recordings into 10-minute chunks.
- **Dual-Engine Transcription**:
  - **English**: Local speech-to-text using OpenAI `Whisper` (`small` model by default).
  - **Hinglish**: Speech-to-text and English translation via **Sarvam AI** (`saaras:v2.5`), automatically slicing audio into 25-second segments.
- **AI Summarization & Title Generation**: Map-reduce summarization over transcript chunks and automatic title generation using Google Gemini (`gemini-3.5-flash-lite`) via LangChain.
- **Structured Insight Extraction**: Automatically extracts:
  - **Action Items** (task description, owner, and deadline)
  - **Key Decisions**
  - **Open Questions**
- **RAG-Powered Q&A Chat**: Splits transcripts into overlapping chunks (`500` chars / `50` overlap), embeds them with Hugging Face `all-MiniLM-L6-v2`, stores them in a local `ChromaDB` vector store, and answers follow-up questions strictly grounded in the transcript context.

---

## Architecture & Pipeline

```text
YouTube URL / Local File
        │
        ▼
[utils/audio_processor.py]  ──► Download / Convert to 16kHz WAV ──► 10-min Chunks (downloads/)
        │
        ▼
[core/transcriber.py]       ──► Whisper (English) or Sarvam AI (Hinglish)
        │
        ├──► [core/summarizer.py]    ──► Title & Map-Reduce Bullet Summary
        ├──► [core/extractor.py]     ──► Action Items, Key Decisions, Open Questions
        └──► [core/vector_store.py]  ──► Chunking + HuggingFace Embeddings ──► ChromaDB (vector_db/)
                                                                                    │
                                                                                    ▼
                                                                       [core/rag_engine.py]
                                                                    Interactive Q&A (LCEL RAG)
```

---

## Tech Stack

- **Language**: Python 3.12+
- **LLM & Orchestration**: LangChain (`langchain`, `langchain-core`, `langchain-google-genai`), Google Gemini (`gemini-3.5-flash-lite`)
- **Speech-to-Text**: OpenAI Whisper (`openai-whisper`), Sarvam AI (`saaras:v2.5`)
- **Vector Store & Embeddings**: ChromaDB (`langchain-chroma`), Hugging Face (`all-MiniLM-L6-v2` via `sentence-transformers`)
- **Media Processing**: `yt-dlp`, `FFmpeg`, `pydub`

---

## Project Structure

```text
ClipMind AI/
├── core/
│   ├── extractor.py      # Extracts action items, key decisions, and open questions
│   ├── rag_engine.py     # Builds LCEL RAG chain and handles Q&A queries
│   ├── summarizer.py     # Generates title and map-reduce summary
│   ├── transcriber.py    # Transcribes audio chunks via Whisper or Sarvam AI
│   └── vector_store.py   # Splits transcript, embeds with HuggingFace, stores in ChromaDB
├── utils/
│   └── audio_processor.py # Downloads YouTube audio, converts to 16kHz WAV, chunks audio
├── main.py               # CLI entry point (full pipeline + interactive RAG chat)
├── test.py               # Standalone pipeline test script (without interactive chat)
├── requirements.txt      # Python dependencies
├── .gitignore
└── README.md
```

---

## Prerequisites

1. **Python 3.10+** (tested on Python 3.12)
2. **FFmpeg** installed and available on your system `PATH`:
   - macOS: `brew install ffmpeg`
   - Ubuntu/Debian: `sudo apt install ffmpeg`

---

## Setup & Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd "ClipMind AI"
   ```

2. **Create and activate a virtual environment**
   ```bash
   python -m venv .venv
   source .venv/bin/activate  # On Windows: .venv\Scripts\activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```
   > **Note:** `core/` imports `langchain_google_genai`. If it is not already installed in your environment, install it with:
   > ```bash
   > pip install langchain-google-genai
   > ```

4. **Configure environment variables**
   Create a `.env` file in the project root:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   SARVAM_API_KEY=your_sarvam_api_key_here   # Required only for Hinglish transcription
   WHISPER_MODEL=small                       # Optional (tiny, base, small, medium, large)
   SARVAM_STT_MODEL=saaras:v2.5              # Optional
   ```

---

## Usage

### 1. Web Application (React + FastAPI)

Start the FastAPI backend from the project root:

```bash
pip install -r requirements.txt
.venv/bin/python -m uvicorn api:app --reload --port 8000
```

In a second terminal, start the React + Vite frontend:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. If the FastAPI backend is not running, the frontend automatically offers a clearly labeled **Demo Mode** so you can explore the UI.

### 2. CLI Pipeline

Run the interactive CLI pipeline:

```bash
python main.py
```

1. Enter a **YouTube URL** or a **local audio/video file path**.
2. Choose the language mode: `english` (Whisper) or `hinglish` (Sarvam AI).
3. View the generated **Title**, **Summary**, **Action Items**, **Key Decisions**, and **Open Questions**.
4. Ask follow-up questions in the interactive **RAG Chat** prompt (type `exit`, `quit`, or `q` to stop).
