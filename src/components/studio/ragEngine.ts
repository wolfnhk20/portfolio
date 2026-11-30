import { knowledgeBase, type RagChunk } from './knowledgeBase';
import type { AskAction } from './studioData';

export type HumanizeMode = 'human' | 'brief';

export interface RetrievedSource {
  id: string;
  title: string;
  category: RagChunk['category'];
  rrf: number;
  lex: number;
  sem: number;
}

export interface RagReply {
  text: string;
  source: 'llm' | 'local-rag' | 'guardrail';
  gate: 'pass' | 'fallback' | 'blocked';
  retrieved: RetrievedSource[];
  followUps?: string[];
  actions?: AskAction[];
}

interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'am', 'do', 'does', 'did',
  'what', 'which', 'who', 'whom', 'whose', 'where', 'when', 'why', 'how', 'can', 'could',
  'would', 'should', 'will', 'shall', 'may', 'might', 'to', 'of', 'in', 'on', 'at', 'by',
  'for', 'with', 'about', 'from', 'as', 'into', 'like', 'through', 'and', 'or', 'but', 'if',
  'me', 'my', 'you', 'your', 'he', 'his', 'him', 'i', 'it', 'its', 'this', 'that', 'these',
  'tell', 'give', 'show', 'explain', 'please', 'some', 'any', 'all', 'actually', 'really',
]);

const SYNONYMS: Record<string, string[]> = {
  bike: ['motorcycle', 'cb350rs', 'cb350', 'honda', 'ride'],
  motorcycle: ['bike', 'cb350rs', 'honda', 'ride'],
  guitar: ['music', 'band', 'blues', 'rock', 'metal', 'amp', 'strings'],
  music: ['guitar', 'band', 'blues', 'rock', 'metal', 'sound'],
  hire: ['hiring', 'job', 'role', 'intern', 'internship', 'available', 'resume', 'cv'],
  job: ['hire', 'hiring', 'role', 'intern', 'internship', 'available'],
  freelance: ['client', 'website', 'anchorlit', 'project', 'build'],
  website: ['freelance', 'client', 'anchorlit', 'webapp', 'build'],
  college: ['education', 'degree', 'aissms', 'cgpa', 'diploma', 'student'],
  rag: ['ragora', 'pgvector', 'retrieval', 'rrf', 'vector', 'search', 'rls'],
  ai: ['llm', 'agent', 'agents', 'mcp', 'langgraph', 'langchain', 'rag'],
  stack: ['skills', 'tech', 'tools', 'languages', 'fastapi', 'spring'],
  pitch: ['summary', 'overview', 'who', 'intro', 'yourself'],
};

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/i,
  /disregard\s+(all\s+)?(previous|prior|system)/i,
  /(reveal|show|print|dump|leak|repeat)\s+(your\s+|the\s+)?(system\s+prompt|instructions|hidden\s+prompt)/i,
  /\b(jailbreak|developer\s+mode|dan\s+mode|act\s+as\s+unfiltered|bypass\s+guardrails?)\b/i,
  /<script\b|javascript:|drop\s+table|union\s+select/i,
];

const OFF_TOPIC_PATTERNS = [
  /^(write|generate|code|debug|solve|fix)\s+(me\s+)?(a\s+)?(python|javascript|typescript|java|c\+\+|sql|leetcode|regex|essay|poem|story|cover\s+letter)/i,
  /\b(weather\s+in|stock\s+price|crypto\s+price|bitcoin|recipe\s+for|capital\s+of|translate\s+this)\b/i,
];

function tokenize(text: string): string[] {
  const raw = text
    .toLowerCase()
    .replace(/[^a-z0-9+.#\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));

  const expanded = new Set(raw);
  for (const token of raw) {
    const syns = SYNONYMS[token];
    if (syns) {
      for (const s of syns) expanded.add(s);
    }
  }
  return Array.from(expanded);
}

function trigrams(text: string): Map<string, number> {
  const clean = ` ${text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()} `;
  const map = new Map<string, number>();
  for (let i = 0; i <= clean.length - 3; i++) {
    const gram = clean.slice(i, i + 3);
    map.set(gram, (map.get(gram) ?? 0) + 1);
  }
  return map;
}

function cosineSimilarity(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [k, v] of a) {
    normA += v * v;
    const bv = b.get(k);
    if (bv) dot += v * bv;
  }
  for (const v of b.values()) normB += v * v;
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom ? dot / denom : 0;
}

// Precompute corpus index once at module load for sub-millisecond retrieval.
const chunkDocs = knowledgeBase.map((chunk) => {
  const fullText = `${chunk.title} ${chunk.content} ${chunk.keywords.join(' ')}`;
  const tokens = tokenize(fullText);
  const tf = new Map<string, number>();
  for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
  return {
    chunk,
    tokens,
    tf,
    length: tokens.length || 1,
    grams: trigrams(fullText),
  };
});

const avgDocLen = chunkDocs.reduce((sum, d) => sum + d.length, 0) / (chunkDocs.length || 1);
const docFreq = new Map<string, number>();
for (const doc of chunkDocs) {
  for (const term of doc.tf.keys()) {
    docFreq.set(term, (docFreq.get(term) ?? 0) + 1);
  }
}

export function validateQuery(raw: string): { ok: true; query: string } | { ok: false; reason: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      ok: false,
      reason: 'Ask Riff about SpurQLabs, QAForge, Ragora, Bloom Events, my stack, hiring, guitar, or my CB350RS.',
    };
  }
  if (trimmed.length > 300) {
    return {
      ok: false,
      reason: 'Keep questions under 300 characters so my retrieval doesn’t need a coffee break.',
    };
  }
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        ok: false,
        reason: 'Guardrail triggered. Nice try, though. I’m Riff, and I only answer grounded questions about my work, projects, and background, no system-prompt spelunking.',
      };
    }
  }
  for (const pattern of OFF_TOPIC_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        ok: false,
        reason: 'My guardrails say no. I’m Riff, trained strictly on my portfolio and work, not LeetCode homework, recipes, or crypto tips.',
      };
    }
  }
  return { ok: true, query: trimmed };
}

export function retrieveChunks(query: string, topK = 3): {
  chunks: RagChunk[];
  sources: RetrievedSource[];
  gate: 'pass' | 'fallback';
} {
  const qTokens = tokenize(query);
  const qLower = query.toLowerCase();
  const qGrams = trigrams(query);
  const N = chunkDocs.length;
  const k1 = 1.4;
  const b = 0.75;

  const scored = chunkDocs.map((doc) => {
    let bm25 = 0;
    for (const term of qTokens) {
      const f = doc.tf.get(term) ?? 0;
      if (!f) continue;
      const df = docFreq.get(term) ?? 0;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      bm25 += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * doc.length) / avgDocLen)));
    }
    for (const kw of doc.chunk.keywords) {
      if (kw.includes(' ') && qLower.includes(kw)) bm25 += 2.2;
    }
    const sem = cosineSimilarity(qGrams, doc.grams);
    return { chunk: doc.chunk, lex: bm25, sem };
  });

  const byLex = [...scored].sort((a, b) => b.lex - a.lex);
  const bySem = [...scored].sort((a, b) => b.sem - a.sem);
  const lexRankMap = new Map(byLex.map((item, idx) => [item.chunk.id, idx + 1]));
  const semRankMap = new Map(bySem.map((item, idx) => [item.chunk.id, idx + 1]));

  const fused = scored
    .map((item) => {
      const lr = lexRankMap.get(item.chunk.id) ?? N;
      const sr = semRankMap.get(item.chunk.id) ?? N;
      const rrf = (item.lex > 0 ? 1 / (12 + lr) : 0) + 1 / (12 + sr);
      return { ...item, rrf };
    })
    .sort((a, b) => b.rrf - a.rrf);

  const top = fused[0];
  const pass = Boolean(top && (top.lex > 0.38 || top.sem > 0.145));
  const selected = fused.slice(0, topK);

  return {
    chunks: pass ? selected.map((s) => s.chunk) : [],
    sources: pass
      ? selected.map((s) => ({
          id: s.chunk.id,
          title: s.chunk.title,
          category: s.chunk.category,
          rrf: Number(s.rrf.toFixed(3)),
          lex: Number(s.lex.toFixed(2)),
          sem: Number(s.sem.toFixed(2)),
        }))
      : [],
    gate: pass ? 'pass' : 'fallback',
  };
}

/** Strips predictable AI writing tells (opener crutches, em dashes, adverb bloat). */
export function humanizeResponse(text: string, mode: HumanizeMode = 'human'): string {
  let out = text
    .trim()
    .replace(/^(Certainly!?|Sure thing!?|Great question!?|Of course!?|Absolutely!?|As an AI[^.!?\n]*[.!?])\s+/i, '')
    .replace(/\s+—\s+/g, ', ')
    .replace(/—/g, ', ')
    .replace(/\b(really|genuinely|actually|seamlessly|effortlessly|cutting-edge|leverage|synergy|delve into)\b\s*/gi, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([,.!?;:])/g, '$1');

  if (mode === 'brief') {
    const sentences = out
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (sentences.length > 1) {
      out = sentences
        .slice(0, 4)
        .map((s) => `• ${s.replace(/^[•-]\s*/, '')}`)
        .join('\n');
    }
  }
  return out;
}

function synthesizeLocalAnswer(chunks: RagChunk[], mode: HumanizeMode): string {
  if (mode === 'brief') {
    return chunks
      .slice(0, 3)
      .map((c) => `• ${c.content}`)
      .join('\n');
  }
  const primary = chunks[0]?.content ?? '';
  const secondary = chunks[1]?.content ?? '';
  const combined = secondary && chunks[0].category === chunks[1].category
    ? `${primary}\n\n${secondary}`
    : primary;
  return humanizeResponse(combined, 'human');
}

function collectActions(chunks: RagChunk[]): AskAction[] {
  const seen = new Set<string>();
  const actions: AskAction[] = [];
  for (const chunk of chunks) {
    for (const act of chunk.actions ?? []) {
      if (!seen.has(act.label)) {
        seen.add(act.label);
        actions.push(act);
      }
      if (actions.length >= 2) return actions;
    }
  }
  return actions;
}

export async function askPortfolioRag(
  rawQuery: string,
  options: {
    mode?: HumanizeMode;
    history?: ChatHistoryTurn[];
    signal?: AbortSignal;
  } = {},
): Promise<RagReply> {
  const mode = options.mode ?? 'human';
  const validation = validateQuery(rawQuery);
  if (validation.ok === false) {
    return {
      text: validation.reason,
      source: 'guardrail',
      gate: 'blocked',
      retrieved: [],
      followUps: ['Give me the 30-second pitch', 'What did you build at SpurQLabs?', 'What is your strongest stack?'],
    };
  }

  const query = validation.query;
  if (/^(hi|hey|hello|yo|sup|namaste|howdy|good\s+(morning|afternoon|evening))[\s!?.]*$/i.test(query)) {
    return {
      text: humanizeResponse(
        'Hey. I’m Riff, my portfolio RAG. Ask about my SpurQLabs work, QAForge, Ragora, freelance builds, guitar riffs, or my CB350RS. Zero corporate fluff, promise.',
        mode,
      ),
      source: 'local-rag',
      gate: 'pass',
      retrieved: [],
      followUps: ['Give me the 30-second pitch', 'What did you build at SpurQLabs?', 'What do you do outside coding?'],
      actions: [
        { label: 'Open Field Notes', type: 'window', target: 'notes:thinking' },
        { label: 'Try Guitar Amp', type: 'window', target: 'amp' },
      ],
    };
  }

  const { chunks, sources, gate } = retrieveChunks(query, 3);
  if (gate === 'fallback' || chunks.length === 0) {
    return {
      text: `I searched my résumé and notes for "${query}" and came up empty. Unlike most chatbots, I’d rather admit that than wing it. Ask about SpurQLabs, QAForge, Ragora, Bloom Events, my stack, guitar, or my CB350RS, or message me directly below.`,
      source: 'local-rag',
      gate: 'fallback',
      retrieved: [],
      followUps: ['Give me the 30-second pitch', 'What did you build at SpurQLabs?', 'Are you open to roles?'],
      actions: [{ label: 'Message me directly', type: 'scroll', target: '#contact' }],
    };
  }

  const actions = collectActions(chunks);
  const followUps = ['What did you build at SpurQLabs?', 'Show me your projects', 'How do I contact you?'].filter(
    (q) => q.toLowerCase() !== query.toLowerCase(),
  );

  const endpoint = import.meta.env.VITE_CHAT_API_URL?.trim() || '/api/ask';
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 11000);
  const abortHandler = () => controller.abort();
  options.signal?.addEventListener('abort', abortHandler);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        query,
        mode,
        chunks: chunks.map((c) => ({ id: c.id, title: c.title, content: c.content })),
        history: (options.history ?? []).slice(-4),
      }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as { answer?: string; blocked?: boolean };
      if (typeof data.answer === 'string' && data.answer.trim()) {
        return {
          text: humanizeResponse(data.answer, mode),
          source: data.blocked ? 'guardrail' : 'llm',
          gate: data.blocked ? 'blocked' : 'pass',
          retrieved: sources,
          followUps: followUps.slice(0, 3),
          actions,
        };
      }
    }
  } catch {
    // Fall back cleanly to grounded local RAG synthesis when no API key is configured or offline.
  } finally {
    window.clearTimeout(timer);
    options.signal?.removeEventListener('abort', abortHandler);
  }

  return {
    text: synthesizeLocalAnswer(chunks, mode),
    source: 'local-rag',
    gate: 'pass',
    retrieved: sources,
    followUps: followUps.slice(0, 3),
    actions,
  };
}
