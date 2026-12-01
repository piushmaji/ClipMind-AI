# import imporant libraries
import yt_dlp
from pydub import AudioSegment
import os

# make DOWNLOAD_DIR folder
DOWNLOAD_DIR = "downloads"
os.makedirs(DOWNLOAD_DIR, exist_ok=True)


# In this function it download the youtube url to youtube highqualiuty audio format
def download_youtube_audio(url: str) -> str:

    output_path = os.path.join(DOWNLOAD_DIR, "%(title)s.%(ext)s")
    ydl_opts = {
        "format": "bestaudio/best",
        "outtmpl": output_path,
        "postprocessors": [
            {
                "key": "FFmpegExtractAudio",
                "preferredcodec": "wav",
                "preferredquality": "192",
            }
        ],
        "quit": True,
        "noplaylist": True,
    }

    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=True)
        filename = (
            ydl.prepare_filename(info).replace(".webm", ".wav").replace(".mp4", ".wav")
        )
        return filename


# From highqaulity audio format to a 16khz wav audio format for "whishper AI"
def convert_to_wav(input_path: str) -> str:
    """Convert any audio/video file into WAV format using pydub"""
    output_path = os.path.splitext(input_path)[0] + "_converted.wav"
    audio = AudioSegment.from_file(input_path)
    audio = audio.set_channels(1).set_frame_rate(16000)  # 16khz
    audio.export(output_path, format="wav")
    return output_path


# Chunking audio to 10 min Small small chunk to send it to "WHISHPER AI "
def chunk_audio(wav_path: str, chunk_minutes: int = 10) -> list:
    audio = AudioSegment.from_wav(wav_path)
    chunk_ms = chunk_minutes * 60 * 1000
    chunks = []

    for i, start in enumerate(range(0, len(audio), chunk_ms)):
        chunk = audio[start : start + chunk_ms]
        chunk_path = f"{wav_path}_chunk_{i}.wav"
        chunk.export(chunk_path, format="wav")

        chunks.append(chunk_path)

    return chunks


# triggered all the fucntion at one function (if user give any url or upload audio/video then this fucntion will run )
def process_input(source: str) -> str:
    if source.startswith("http://") or source.startswith("https://"):
        print("Detected youtube url.Downloading audio...")
        wav_path = download_youtube_audio(source)
    else:
        print("Detected local file. Downloading Audio...")
        wav_path = convert_to_wav(source)

    print("Chunking Audio")
    chunks = chunk_audio(wav_path)
    print(f"Audio Ready - {len(chunks)} chunks created ")
    return chunks
