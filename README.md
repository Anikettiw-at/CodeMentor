LIVE LINK - https://code-mentor-indol.vercel.app/

# CodeMentor — MERN Coding-Instructor Chatbot (Gemini API)

A full MERN chatbot that teaches DSA (C++), MERN stack, and core CS subjects,
powered by Google's Gemini API. Backend → Render, Frontend → Vercel.

```
coding-chatbot/
├── backend/     Express + MongoDB + Gemini API
└── frontend/    React (Vite) chat UI
```

## 1. Get a Gemini API key
1. Go to https://aistudio.google.com/apikey
2. Create a key (free tier is enough for this project).

## 2. Get a MongoDB URI
1. Create a free cluster at https://www.mongodb.com/cloud/atlas
2. Database Access → add a user + password.
3. Network Access → Allow access from anywhere (0.0.0.0/0) for Render.
4. Connect → Drivers → copy the `mongodb+srv://...` connection string.

## 3. Run locally

**Backend**
```bash
cd backend
npm install
cp .env.example .env
# fill in GEMINI_API_KEY and MONGODB_URI in .env
npm run dev
```
Runs on http://localhost:5000

**Frontend**
```bash
cd frontend
npm install
cp .env.example .env   # VITE_API_URL=http://localhost:5000
npm run dev
```
Runs on http://localhost:5173

## 4. Push to GitHub
```bash
cd coding-chatbot
git init
git add .
git commit -m "MERN coding chatbot"
git branch -M main
git remote add origin https://github.com/<your-username>/coding-chatbot.git
git push -u origin main
```
(Both `backend` and `frontend` can live in one repo — Render and Vercel let you
point each service at a subfolder.)

## 5. Deploy backend on Render
1. https://render.com → New → Web Service → connect your GitHub repo.
2. **Root Directory:** `backend`
3. **Build Command:** `npm install`
4. **Start Command:** `npm start`
5. **Environment Variables** (Render dashboard → Environment):
   - `GEMINI_API_KEY` = your key
   - `MONGODB_URI` = your Atlas connection string
   - `CLIENT_ORIGIN` = `https://your-app.vercel.app` (add after step 6, then redeploy)
6. Deploy. Note the live URL, e.g. `https://coding-chatbot-api.onrender.com`.

> Free Render web services spin down after inactivity — the first request
> after idle can take ~30–50s to wake up. That's normal.

## 6. Deploy frontend on Vercel
1. https://vercel.com → Add New → Project → import the same GitHub repo.
2. **Root Directory:** `frontend`
3. Framework preset: Vite (auto-detected).
4. **Environment Variable:**
   - `VITE_API_URL` = your Render URL from step 5 (no trailing slash)
5. Deploy. Vercel gives you a URL like `https://coding-chatbot.vercel.app`.
6. Go back to Render → update `CLIENT_ORIGIN` to that Vercel URL → redeploy the
   backend so CORS allows it.

## 7. Test
Open your Vercel URL, ask something like "explain sliding window with a C++
example" — it should reply using Gemini, and chat history persists per
browser (via a sessionId in localStorage + MongoDB).

## How it works
- Frontend generates a random `sessionId` (stored in localStorage) so each
  visitor gets their own conversation.
- Past chats are listed in the sidebar and can be reopened or deleted. The list
  is kept in this browser; `DELETE /api/chat/:sessionId` removes the messages.
- Code in answers has a Copy button.
- Every message is saved to MongoDB (`Message` collection) and the last 20
  messages for that session are sent to Gemini as context, so it remembers
  the conversation.
- `backend/gemini.js` calls `gemini-3.5-flash` directly via REST with a
  system prompt that turns it into a coding tutor (C++ for DSA, MERN help,
  CS fundamentals).
- Rate limiting (20 req/min per IP) protects your Gemini quota from abuse.

## Extending it
- Swap the system prompt in `gemini.js` to specialize further (e.g. only
  MERN, or only DSA).
- Add auth (JWT) if you want per-user accounts instead of anonymous sessions.
- Add streaming responses using Gemini's `streamGenerateContent` endpoint for
  a typing effect.
