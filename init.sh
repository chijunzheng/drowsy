#!/bin/bash

# Drowsy - AI Bedtime Voice Companion
# Environment Setup Script

set -e

echo "========================================"
echo "   Drowsy - Setup Script"
echo "========================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check for Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}Error: Node.js is not installed.${NC}"
    echo "Please install Node.js 18+ from https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${YELLOW}Warning: Node.js 18+ recommended. You have $(node -v)${NC}"
fi

echo -e "${GREEN}Node.js $(node -v) detected${NC}"

# Check for npm
if ! command -v npm &> /dev/null; then
    echo -e "${RED}Error: npm is not installed.${NC}"
    exit 1
fi

echo -e "${GREEN}npm $(npm -v) detected${NC}"
echo ""

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "Creating .env file..."
    cat > .env << 'EOF'
# Drowsy - Environment Variables
# Copy this file to .env and fill in your API keys

# Required: Google Gemini API Key
# Get yours at: https://makersuite.google.com/app/apikey
GEMINI_API_KEY=your_gemini_api_key_here

# Optional: ElevenLabs API Key for high-quality TTS
# Get yours at: https://elevenlabs.io
# If not provided, the app will use browser's built-in speech synthesis
ELEVENLABS_API_KEY=your_elevenlabs_api_key_here

# Server Configuration
PORT=3001
NODE_ENV=development
EOF
    echo -e "${YELLOW}Created .env file - please add your API keys${NC}"
else
    echo -e "${GREEN}.env file already exists${NC}"
fi

echo ""

# Install backend dependencies
echo "Installing backend dependencies..."
cd backend
npm install
cd ..
echo -e "${GREEN}Backend dependencies installed${NC}"

# Install frontend dependencies
echo "Installing frontend dependencies..."
cd frontend
npm install
cd ..
echo -e "${GREEN}Frontend dependencies installed${NC}"

echo ""

# Initialize database
echo "Initializing SQLite database..."
cd backend
node -e "
const Database = require('better-sqlite3');
const db = new Database('../data/drowsy.db');

db.exec(\`
  CREATE TABLE IF NOT EXISTS profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    companion_name TEXT,
    companion_type TEXT,
    last_theme TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    profile_id INTEGER REFERENCES profiles(id),
    child_name TEXT NOT NULL,
    companion_name TEXT,
    companion_type TEXT,
    theme TEXT,
    started_at DATETIME NOT NULL,
    ended_at DATETIME,
    duration_seconds INTEGER,
    time_to_sleep_seconds INTEGER,
    completed_normally BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT UNIQUE NOT NULL,
    value TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  INSERT OR IGNORE INTO settings (key, value) VALUES ('voice', '\"sarah\"');
  INSERT OR IGNORE INTO settings (key, value) VALUES ('ambientSound', '\"rain\"');
  INSERT OR IGNORE INTO settings (key, value) VALUES ('ambientDuration', '10');
\`);

console.log('Database initialized successfully');
db.close();
" 2>/dev/null || echo "Database will be initialized on first run"
cd ..
echo -e "${GREEN}Database ready${NC}"

echo ""
echo "========================================"
echo -e "${GREEN}   Setup Complete!${NC}"
echo "========================================"
echo ""
echo "To start the application:"
echo ""
echo "  Terminal 1 (Backend):"
echo "    cd backend && npm run dev"
echo ""
echo "  Terminal 2 (Frontend):"
echo "    cd frontend && npm run dev"
echo ""
echo "Then open: http://localhost:5173"
echo ""
echo -e "${YELLOW}Note: Make sure to add your GEMINI_API_KEY to .env${NC}"
echo ""
