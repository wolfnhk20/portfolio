# Ask Ayush LLM Proxy (Cloudflare Worker)

The portfolio runs Hybrid RAG (`BM25` + `character-trigram cosine` + `Reciprocal Rank Fusion` + `Confidence Gate`) in the browser with zero backend required. To connect a live LLM (Gemini or Groq) behind strict rate limits, CORS, and prompt-injection guardrails:

1. Deploy the worker:
   ```bash
   cd workers/ask-proxy
   npx wrangler deploy
   ```
2. Add your free LLM API key as a Worker secret (either Gemini or Groq):
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   # or:
   npx wrangler secret put GROQ_API_KEY
   ```
3. Add the deployed Worker URL as a GitHub Actions repository secret named `VITE_CHAT_API_URL` (and optionally in your local `.env`).
