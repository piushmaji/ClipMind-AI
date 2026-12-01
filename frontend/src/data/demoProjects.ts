import { VideoProject } from '../types/project';

export const DEMO_PROJECTS: VideoProject[] = [
  {
    id: 'demo-focus-plan',
    title: 'A 30-Day Plan for Better Focus and Energy',
    source: 'https://youtu.be/EgXkduRe9ZU',
    sourceType: 'youtube',
    language: 'english',
    createdAt: '2026-11-29T10:30:00Z',
    durationMinutes: 14,
    summary:
      '• Brain health directly drives daily focus, mood stability, and sustained energy.\n' +
      '• Eliminate ultra-processed foods and stabilize blood sugar to prevent afternoon cognitive crashes.\n' +
      '• Prioritize 7–8 hours of restorative sleep and morning sunlight exposure to anchor circadian rhythm.\n' +
      '• Incorporate daily brisk walking or resistance training to increase cerebral blood flow.\n' +
      '• Practice single-tasking in 45-minute deep work blocks without phone notifications.',
    keyPoints: [
      'Brain blood flow and sleep quality are the highest-leverage drivers of sustained attention.',
      'High-glycemic breakfasts trigger mid-morning energy dips and brain fog.',
      'Consistent hydration and omega-3 intake support memory and executive function.',
      'Digital multitasking fragments working memory and elevates cortisol.',
    ],
    topics: ['Neuroscience & Focus', 'Sleep Hygiene', 'Nutrition & Energy', 'Deep Work Habits'],
    actionItems:
      '1. Replace refined breakfast carbs with protein and healthy fats (Owner: Viewer, Deadline: Day 1)\n' +
      '2. Schedule 30 minutes of brisk walking daily (Owner: Viewer, Deadline: Ongoing)\n' +
      '3. Set a strict 10:30 PM screen-off routine for 30 days (Owner: Viewer, Deadline: This week)',
    keyDecisions:
      '1. Adopt a 30-day structured protocol tracking sleep, movement, and focus blocks.\n' +
      '2. Eliminate afternoon caffeine after 2:00 PM to protect deep sleep architecture.',
    openQuestions:
      '1. Which specific omega-3 dosage is recommended for individuals with low dietary intake?',
    transcript:
      'Welcome back everyone. Today we are breaking down a practical 30-day plan to dramatically improve your focus, mental clarity, and daily energy levels. Most people treat lack of focus as a willpower problem, when in reality it is a biological and brain-health problem. When your brain is under-fueled, inflamed, or sleep-deprived, no productivity app can save your attention span.\n\n' +
      'Step one in week one is stabilizing your blood sugar and hydration. Start your morning with water and a protein-rich meal instead of sugary cereals or pastries. When your glucose spikes and crashes, your prefrontal cortex loses the steady fuel it needs for executive decisions.\n\n' +
      'Step two is protecting your sleep architecture. Seven to eight hours of consistent sleep is non-negotiable. Get ten minutes of natural morning light within thirty minutes of waking, and keep screens out of the bedroom at night.\n\n' +
      'Step three is daily physical movement. Even a brisk 30-minute walk boosts cerebral blood flow and stimulates neurogenesis. Combine that with 45-minute distraction-free work blocks, and by day 30 your baseline energy and concentration will feel transformed.',
    segments: [
      {
        timestamp: '00:00',
        speaker: 'Host',
        text: 'Welcome back everyone. Today we are breaking down a practical 30-day plan to dramatically improve your focus, mental clarity, and daily energy levels.',
      },
      {
        timestamp: '02:15',
        speaker: 'Dr. Daniel Amen',
        text: 'Most people treat lack of focus as a willpower problem, when in reality it is a biological and brain-health problem.',
      },
      {
        timestamp: '05:40',
        speaker: 'Dr. Daniel Amen',
        text: 'Step one in week one is stabilizing your blood sugar and hydration. Start your morning with water and a protein-rich meal.',
      },
      {
        timestamp: '09:12',
        speaker: 'Dr. Daniel Amen',
        text: 'Step two is protecting your sleep architecture. Seven to eight hours of consistent sleep is non-negotiable.',
      },
      {
        timestamp: '12:05',
        speaker: 'Dr. Daniel Amen',
        text: 'Step three is daily physical movement. Even a brisk 30-minute walk boosts cerebral blood flow and stimulates neurogenesis.',
      },
    ],
    modelInfo: {
      transcription: 'OpenAI Whisper (small)',
      llm: 'Gemini 3.5 Flash Lite',
      embeddings: 'all-MiniLM-L6-v2',
      vectorDb: 'ChromaDB',
    },
    isDemo: true,
  },
  {
    id: 'demo-q4-product-sync',
    title: 'Q4 Product Architecture & AI Search Roadmap Sync',
    source: 'q4_product_sync_recording.mp4',
    sourceType: 'upload',
    language: 'english',
    createdAt: '2026-11-27T15:10:00Z',
    durationMinutes: 28,
    summary:
      '• Engineering aligned on migrating semantic search to ChromaDB with Hugging Face MiniLM embeddings.\n' +
      '• Audio ingestion pipeline will standardize on 16 kHz mono WAV chunks for predictable Whisper latency.\n' +
      '• Beta release of the React + FastAPI workspace is scheduled for mid-December.',
    keyPoints: [
      'Chunk size of 500 characters with 50-character overlap yielded optimal RAG retrieval precision.',
      'Background job polling keeps the UI responsive during multi-minute video transcription.',
      'PDF and TXT exports will be supported out of the box for enterprise teams.',
    ],
    topics: ['RAG Architecture', 'ChromaDB', 'Frontend UX', 'Release Timeline'],
    actionItems:
      '1. Finalize FastAPI job status endpoint and CORS config (Owner: Backend Team, Deadline: Dec 5)\n' +
      '2. Complete Material 3 dashboard and RAG citation UI (Owner: Frontend Team, Deadline: Dec 8)',
    keyDecisions:
      '1. Use Google Gemini 3.5 Flash Lite for low-latency summarization and Q&A.\n' +
      '2. Support both English (Whisper) and Hinglish (Sarvam AI) transcription modes.',
    openQuestions:
      '1. Should we add speaker diarization in v1.1 for multi-person meetings?',
    transcript:
      'Thanks for joining the Q4 architecture sync. Today we need to lock down our RAG pipeline parameters and frontend milestones. After benchmarking several embedding models, all-MiniLM-L6-v2 paired with ChromaDB gave us the best balance of speed and semantic accuracy on CPU. We decided on 500-character chunks with a 50-character overlap.\n\n' +
      'On the transcription side, local Whisper handles English reliably when audio is normalized to 16 kHz mono WAV in 10-minute chunks. For Hinglish recordings, Sarvam AI handles code-switched speech cleanly.\n\n' +
      'For the web interface, we will expose a FastAPI service with background job tracking so users see live progress across audio extraction, transcription, summarization, and vector storage.',
    segments: [
      {
        timestamp: '00:00',
        speaker: 'Tech Lead',
        text: 'Thanks for joining the Q4 architecture sync. Today we need to lock down our RAG pipeline parameters and frontend milestones.',
      },
      {
        timestamp: '08:30',
        speaker: 'ML Engineer',
        text: 'all-MiniLM-L6-v2 paired with ChromaDB gave us the best balance of speed and semantic accuracy on CPU.',
      },
      {
        timestamp: '19:45',
        speaker: 'Frontend Lead',
        text: 'We will expose a FastAPI service with background job tracking so users see live progress across all six stages.',
      },
    ],
    modelInfo: {
      transcription: 'OpenAI Whisper (small)',
      llm: 'Gemini 3.5 Flash Lite',
      embeddings: 'all-MiniLM-L6-v2',
      vectorDb: 'ChromaDB',
    },
    isDemo: true,
  },
];
