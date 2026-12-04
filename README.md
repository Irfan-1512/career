# CareerOS

CareerOS is an AI-assisted career-planning studio for college students preparing for campus placements and off-campus tech roles. Its interactive 3D student room brings career discovery, a 12-week learning plan, portfolio and resume work, and mock interviews into one guided workspace.

The app is designed to remain usable when an AI service is unavailable: it includes a deterministic offline engine and a one-click sample profile for demos.

## What you can do

- **Discover a career track:** Enter a branch, year, skills, and project summary to compare three suggested roles and choose a target.
- **Build a 12-week plan:** Review skill gaps and weekly learning tasks, then mark weeks complete. Completion updates the readiness score.
- **Plan portfolio work:** Get project suggestions related to skill gaps and rewrite resume bullets against job keywords with an ATS-style fit score.
- **Practice interviews:** Answer role-specific technical and behavioral questions, view hints, and get feedback with an interview score.
- **Track readiness:** See a score based on profile and track selection (15%), roadmap completion (35%), portfolio and ATS work (25%), and interview practice (25%).
- **Demo without setup:** Use **Load Sample** to populate an example student profile and workspace.

## Three-minute demo flow

| Time | Demo |
| --- | --- |
| 0:00–0:20 | Introduce the interactive student-room studio and its four stations. |
| 0:20–0:50 | Select **Load Sample**, review the suggested career tracks, and choose a target role. |
| 0:50–1:30 | Open the roadmap, review the skill gaps, and mark a completed week. |
| 1:30–2:15 | Open Resume & Projects, review a gap-closing project, and try the ATS bullet tools. |
| 2:15–2:50 | Open Mock Interview, answer a question, and review the feedback and readiness breakdown. |
| 2:50–3:00 | Point out the AI engine option and the built-in offline fallback. |

## Technology

- React 18 and Vite
- Three.js for the interactive room
- Tailwind CSS 4 and Lucide React
- Netlify Functions for the server-side AI proxy
- Groq Llama 3.3 as the primary configured provider, with Gemini 2.5 Flash as an optional failover
- Browser `localStorage` for the workspace and `sessionStorage` for a user-entered AI key

## Project structure

```text
src/
├── App.jsx                   # App state, readiness score, station panels
├── main.jsx                  # React entry point
├── data/
│   ├── fallbackEngine.js     # Sample data and deterministic offline results
│   ├── readiness.js          # Weighted readiness score calculation
│   ├── portfolioScoring.js   # ATS keyword selection and matching
│   ├── fallbackEngine.test.js
│   ├── readiness.test.js
│   └── portfolioScoring.test.js
├── services/
│   └── geminiApi.js          # Groq/Gemini requests and AI response handling
└── components/
    ├── IntroScene.jsx        # Three.js room, navigation, and interactive stations
    ├── DiscoveryTab.jsx      # Student profile and career-track matching
    ├── RoadmapTab.jsx        # Skill gaps and weekly learning plan
    ├── PortfolioTab.jsx      # Project suggestions and ATS resume tools
    └── InterviewTab.jsx      # Mock interview and readiness breakdown

netlify/
└── functions/
    └── ai.mjs                # AI proxy, provider failover, and request checks
```

## Run locally

You need Node.js and npm. To run the app with its Netlify Function proxy:

```bash
npm install
npm install -g netlify-cli
netlify dev
```

Netlify Dev serves the app at `http://localhost:8888` and connects the AI function. The UI can also be started with `npm run dev`; without a function server or AI key, requests fall back to the offline engine.

### Optional AI configuration

The offline engine works without an AI key. For live AI through the Netlify Function, create a local `.env` file in the project root:

```dotenv
GROQ_API_KEY=your_groq_key
GEMINI_API_KEY=your_gemini_key
ALLOWED_ORIGIN=http://localhost:8888
```

The function tries Groq first and Gemini if Groq is unavailable. Either provider key can be omitted if the other is configured. For deployment, set the values in Netlify's environment-variable settings and set `ALLOWED_ORIGIN` to the deployed site origin. Never commit real keys; `.env` is ignored by Git.

You can also enter a personal Groq or Gemini key through the app's **AI Key** control. The app stores that key in browser `sessionStorage`; the profile and workspace are saved in `localStorage` under `careeros_state_v1`.

The AI proxy checks the request origin when `ALLOWED_ORIGIN` is set, validates the prompt, limits prompt size, and throttles repeated requests.

## Tests

Run the automated unit tests with Node's built-in test runner; no extra test package is required:

```bash
npm test
```

The suite covers fallback career analysis and interview scoring, weighted readiness calculations, and ATS keyword selection and matching, including empty inputs and score boundaries.

## Build and preview

```bash
npm run build
npm run preview
```

For Netlify deployment, use `npm run build` as the build command and `dist` as the publish directory. Configure the AI environment variables under the site's environment settings if you want live AI; the offline engine remains available as a fallback.

## Design notes

The app combines a warm, furnished student-room scene with a dark, high-contrast dashboard. The interface uses charcoal (`#0D1117`), slate surfaces (`#161B22`), muted gold (`#D4AF37`), and emerald status accents (`#2EA043`), with Inter and JetBrains Mono typography.
