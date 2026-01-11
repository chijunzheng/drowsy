# Drowsy - AI Bedtime Voice Companion

An elegant voice-first bedtime story application that helps children fall asleep. Drowsy features a ChatGPT-style voice agent interface with a subtle, sleep-inducing animated avatar that responds as it speaks.

## Features

- **Voice-First Interface**: Natural conversation with children to gather their name, comfort companion, and adventure preference
- **Personalized Stories**: AI-generated bedtime stories featuring the child's name and favorite toy
- **Sleep-Optimized Design**: Ultra-dark color palette, slow hypnotic animations, and progressive screen dimming
- **Silence Detection**: Automatically detects when child falls asleep and triggers gentle ending
- **Child Profiles**: Save up to 3 profiles for personalized returning user greetings
- **Ambient Sounds**: Crossfade to soothing ambient sounds (rain, ocean, forest, white noise) after story ends

## Technology Stack

### Frontend
- React with Vite
- Tailwind CSS for ultra-dark theming
- Framer Motion for smooth animations
- Web Speech API for voice recognition

### Backend
- Node.js with Express
- SQLite with better-sqlite3
- Google Gemini AI for conversation and story generation
- ElevenLabs API for high-quality text-to-speech (with browser fallback)

## Quick Start

### Prerequisites
- Node.js 18+
- npm
- Google Gemini API key (required)
- ElevenLabs API key (optional, for premium voice quality)

### Installation

1. Clone the repository
2. Run the setup script:

```bash
./init.sh
```

3. Add your API keys to `.env`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
ELEVENLABS_API_KEY=your_elevenlabs_api_key_here  # Optional
```

4. Start the servers:

**Terminal 1 (Backend):**
```bash
cd backend && npm run dev
```

**Terminal 2 (Frontend):**
```bash
cd frontend && npm run dev
```

5. Open http://localhost:5173 in Chrome (recommended for best speech recognition support)

## Project Structure

```
drowsy-app/
├── backend/
│   ├── src/
│   │   ├── routes/          # API endpoints
│   │   ├── services/        # Gemini, TTS, Database
│   │   └── index.js         # Express server
│   ├── audio/               # Ambient sound files
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── hooks/           # Custom hooks
│   │   ├── context/         # Session state
│   │   ├── pages/           # Screen components
│   │   └── styles/          # CSS
│   └── package.json
├── data/                    # SQLite database
├── init.sh                  # Setup script
└── README.md
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/chat` | POST | Gemini conversation endpoint |
| `/api/tts` | POST | Text-to-speech endpoint |
| `/api/profiles` | GET/POST | Child profile management |
| `/api/profiles/:id` | PUT/DELETE | Update/delete profile |
| `/api/sessions` | GET/POST | Session tracking |
| `/api/sessions/:id` | PUT | Update session |
| `/api/settings` | GET/PUT | User settings |
| `/api/ambient/:type` | GET | Ambient sound streaming |

## Sleep Phases

1. **GATHERING** - Interactive conversation to collect child's info
2. **ADVENTURE** (0-8 min) - Gentle story progression at 0.9x speed
3. **SETTLING** (8-15 min) - Story winds down with relaxation cues at 0.8x speed
4. **AMBIENT** (15+ min) - Minimal narrative, maximum repetition at 0.7x speed
5. **ENDING** - Triggered by 2+ minutes of silence

## Browser Compatibility

- **Chrome/Edge**: Recommended (full Web Speech API support)
- **Safari**: Limited speech recognition
- **Firefox**: Limited speech recognition
- **Mobile Chrome**: Supported

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `GEMINI_API_KEY` | Yes | Google Generative AI API key |
| `ELEVENLABS_API_KEY` | No | ElevenLabs TTS API key (falls back to browser TTS) |
| `PORT` | No | Backend port (default: 3001) |
| `NODE_ENV` | No | Environment (development/production) |

## Design Philosophy

> "Even if the child peeks at the screen, it should make them more sleepy, not more awake."

Every element is designed to induce drowsiness:
- Near-black backgrounds (#050508)
- Slow, hypnotic avatar animations (4-6 second cycles)
- Progressive screen dimming throughout session
- No bright colors or sudden movements
- Soft, nurturing voice at decreasing speeds

## License

MIT
