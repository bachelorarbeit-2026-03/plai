# PLAI – Play with AI

A web application that transforms hand-drawn game ideas into playable digital games using generative AI. Built as part of a bachelor's thesis at OTH Regensburg.

Kids draw game elements (player, enemy, platforms, collectables, background) on a printed paper template with colored rectangles, photograph it, and receive a fully generated endless-runner game in ~30 seconds (no programming required).

## How It Works

1. **Draw** – Fill in the colored rectangles on the printed DIN-A4 template
2. **Photograph** – Take a photo of the template using the web app
3. **Play** – The app recognizes the drawings, generates AI-enhanced assets, and builds a playable game

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express |
| Image Processing | OpenCV.js, OpenCV Python, Sharp |
| AI | Google Gemini API |
| Game Engine | Godot 4.5 (HTML5 export) |
| Database | SQLite |

## Project Structure

```
GodotGame/       – Godot 4.5 vertical endless runner game template
WebApplication/  – React frontend + Express backend
```

## Getting Started

### Prerequisites

- Node.js
- Python 3 with OpenCV (`pip install opencv-python`)
- Godot 4.5 (for game template modifications)
- A Google Gemini API key

### Web Application

```bash
cd WebApplication
npm install
npm run generate-cert
```

Create a `.env` file:

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your_api_key_here
```

Start the development server (frontend + backend):

```bash
npm run dev:all
```

### Godot Game
The game has already been exported into `WebApplication/public/godot/`

## Bachelor's Thesis

This project is the practical component of the thesis:

**"KI-basierte Transformation aus handgezeichneten Spielideen in digitale Spiele"**
*(AI-based transformation of hand-drawn game ideas into digital games)*



Wirtschaftsinformatik, OTH Regensburg, 2026

## License
MIT
