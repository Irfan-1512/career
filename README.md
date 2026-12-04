# CareerOS

A 3D career studio for engineering students: pick a track, get a 12-week placement roadmap, portfolio project ideas with ATS-ready resume bullets, and an AI mock interview.

## Run locally

```bash
npm install
npm install -g netlify-cli   # once
netlify dev                  # opens http://localhost:8888
```

Create a `.env` file (never commit it):

```
GROQ_API_KEY=your_groq_key
GEMINI_API_KEY=your_gemini_key   # optional backup
ALLOWED_ORIGIN=http://localhost:8888
```

Check the proxy: open `http://localhost:8888/.netlify/functions/ai`. It should return `{"status":"CareerOS AI Proxy Online",...}`.

## Deploy (Netlify)

1. Import the repo. Build command `npm run build`, publish directory `dist`.
2. Add `GROQ_API_KEY`, optional `GEMINI_API_KEY`, and `ALLOWED_ORIGIN` (your site URL) under Site settings → Environment variables.

## Stack

React 18, Vite, Tailwind CSS 4, three.js, Netlify Functions (Groq with Gemini failover).
