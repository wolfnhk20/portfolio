import type { AskAction } from './studioData';

export interface RagChunk {
  id: string;
  category: 'Identity' | 'Experience' | 'Project' | 'Skills' | 'Education' | 'Life' | 'Collab';
  title: string;
  content: string;
  keywords: string[];
  actions?: AskAction[];
}

export const knowledgeBase: RagChunk[] = [
  {
    id: 'identity',
    category: 'Identity',
    title: 'About me',
    content:
      'I’m Ayush Kulal, a Computer Engineering student in Pune graduating in 2027 (CGPA 8.5). I build backend systems, AI agent pipelines, multi-tenant retrieval engines, and full-stack web applications.',
    keywords: ['ayush', 'kulal', 'who', 'summary', 'pitch', 'pune', 'student', 'engineer', 'overview', 'tldr', 'intro', 'yourself'],
    actions: [
      { label: 'See my experience', type: 'scroll', target: '#experience' },
      { label: 'Open my résumé', type: 'resume', target: 'resume_ayush.pdf' },
    ],
  },
  {
    id: 'spurq-jmeter',
    category: 'Experience',
    title: 'SpurQLabs: 4-agent performance testing',
    content:
      'At SpurQLabs (Jun 2026 to Dec 2026, Pune), I built a four-agent pipeline that converts HAR and Cucumber flows into JMeter test plans, runs load, spike, and soak tests, and reports JTL results. That cut test authoring by ~85% (4 hours down to under 30 minutes). Dynamic requests, login handling, and JWT refresh saved ~30% of maintenance time per release alongside PerfMon metrics and frontend timing.',
    keywords: ['spurqlabs', 'spurq', 'intern', 'internship', 'jmeter', 'har', 'cucumber', 'load', 'spike', 'soak', 'perfmon', 'jwt', 'performance', 'testing'],
    actions: [{ label: 'Jump to my experience', type: 'scroll', target: '#experience' }],
  },
  {
    id: 'spurq-sales',
    category: 'Experience',
    title: 'SpurQLabs: 83+ MCP tools sales platform',
    content:
      'At SpurQLabs, I helped turn an internal agent system into a multi-organization sales-agent platform with 83+ MCP tools. Autonomous lead research, enrichment, and outreach workflows cut manual sales effort by ~75%.',
    keywords: ['spurqlabs', 'spurq', 'mcp', 'fastmcp', 'sales', 'multi-org', 'multi-organization', 'tools', '83+', 'agents', 'outreach', 'intern'],
    actions: [{ label: 'Read my SpurQLabs note', type: 'window', target: 'notes:spurqlabs' }],
  },
  {
    id: 'spurq-rag',
    category: 'Experience',
    title: 'SpurQLabs: Org-aware RAG & RLS isolation',
    content:
      'I implemented organization-aware RAG at SpurQLabs using PostgreSQL, pgvector, access controls, and Row Level Security (RLS). Over 40 regression tests guard cross-tenant data boundaries with zero isolation failures.',
    keywords: ['spurqlabs', 'rag', 'pgvector', 'rls', 'row level security', 'multi-tenant', 'tenant', 'isolation', 'security', 'access', 'regression'],
    actions: [{ label: 'See Ragora', type: 'scroll', target: '#projects' }],
  },
  {
    id: 'spurq-obs',
    category: 'Experience',
    title: 'SpurQLabs: Observability & incident triage',
    content:
      'I built observability workflows across Datadog, Prometheus, Grafana, Loki, and Promtail to correlate metrics and logs. That cut incident triage from hours to ~30 minutes with evidence-backed incident candidates.',
    keywords: ['spurqlabs', 'observability', 'datadog', 'prometheus', 'grafana', 'loki', 'promtail', 'triage', 'incident', 'logs', 'metrics'],
  },
  {
    id: 'anchorlit',
    category: 'Experience',
    title: 'Anchorlit: Client web engineering',
    content:
      'As Product Lead and Engineer at Anchorlit (Jul 2024 to Jun 2026), I delivered websites and web applications for freelance clients from requirements and API design through deployment and maintenance.',
    keywords: ['anchorlit', 'freelance', 'client', 'clients', 'website', 'websites', 'product', 'lead', 'deployment', 'agency'],
    actions: [
      { label: 'See client services', type: 'intent', target: 'build' },
      { label: 'Start a project', type: 'scroll', target: '#contact' },
    ],
  },
  {
    id: 'codec',
    category: 'Experience',
    title: 'Codec Technologies: Java & SQL tuning',
    content:
      'During my Java Developer Internship at Codec Technologies (Dec 2025 to Jan 2026), I built Spring Boot REST endpoints and tuned slow SQL queries, cutting slow-query response times by ~25%.',
    keywords: ['codec', 'java', 'spring', 'boot', 'sql', 'queries', 'slow', 'rest', 'intern'],
  },
  {
    id: 'qaforge',
    category: 'Project',
    title: 'QAForge: Autonomous QA pipeline',
    content:
      'I built QAForge, an autonomous code audit pipeline using FastAPI, Next.js, LangGraph, and Supabase. GitHub OAuth connects repositories, webhooks trigger audits on commits, the dashboard streams live stages with AI findings, and it runs on Vercel and Render.',
    keywords: ['qaforge', 'qa', 'forge', 'langgraph', 'github', 'oauth', 'webhook', 'audit', 'vercel', 'render', 'supabase', 'projects'],
    actions: [{ label: 'See QAForge', type: 'scroll', target: '#projects' }],
  },
  {
    id: 'ragora',
    category: 'Project',
    title: 'Ragora: Multi-tenant hybrid RAG',
    content:
      'I built Ragora, a multi-tenant RAG engine using FastAPI, PostgreSQL, Redis, and Docker. It combines vector search and full-text search with Reciprocal Rank Fusion, isolates tenant data, gates low-confidence answers, and skips redundant embeddings via content hashes and chunk diffing.',
    keywords: ['ragora', 'rag', 'hybrid', 'rrf', 'reciprocal rank fusion', 'vector', 'full-text', 'redis', 'docker', 'chunk', 'hash', 'projects'],
    actions: [{ label: 'Try Ragora schematic', type: 'scroll', target: '#projects' }],
  },
  {
    id: 'bloom',
    category: 'Project',
    title: 'Bloom Events: Event booking platform',
    content:
      'I built Bloom Events with Spring Boot, React, and PostgreSQL. It pairs Google OAuth and JWT authentication with a multi-step booking flow and live calculated pricing.',
    keywords: ['bloom', 'events', 'booking', 'spring boot', 'react', 'oauth', 'jwt', 'pricing', 'projects'],
    actions: [{ label: 'See Bloom Events', type: 'scroll', target: '#projects' }],
  },
  {
    id: 'other-projects',
    category: 'Project',
    title: 'EcoWatchAI, StudySyncAI & FinDash',
    content:
      'My other GitHub builds (wolfnhk20) include EcoWatchAI (wildlife recognition with computer vision, which earned a Letter of Recommendation from Pune Municipal Corporation), StudySyncAI (syllabus to quizzes and flashcards), and FinDash (personal budgets and analytics).',
    keywords: ['ecowatchai', 'ecowatch', 'studysyncai', 'findash', 'github', 'other', 'projects', 'vision', 'pmc'],
  },
  {
    id: 'skills',
    category: 'Skills',
    title: 'My technical stack',
    content:
      'Languages: Java, Python, JavaScript, TypeScript, SQL. Backend: Spring Boot, Spring Security, FastAPI, REST APIs, JPA, Hibernate, Maven. AI: MCP/FastMCP, LangGraph, LangChain, RAG. Data & Ops: PostgreSQL, pgvector, MySQL, SQLite, MongoDB, Redis, Supabase, Docker, AWS, Datadog, Prometheus, Grafana, Loki, JMeter, Playwright. Frontend: React, Next.js, Tailwind CSS.',
    keywords: ['stack', 'skills', 'tech', 'tools', 'languages', 'java', 'python', 'fastapi', 'spring', 'react', 'nextjs', 'typescript', 'postgres', 'docker', 'aws', 'langchain', 'langgraph'],
    actions: [{ label: 'Spin my 3D skill orbit', type: 'scroll', target: '#skills' }],
  },
  {
    id: 'education',
    category: 'Education',
    title: 'My education & recognition',
    content:
      'I’m pursuing a B.E. in Computer Engineering at AISSMS College of Engineering, Pune (2024 to 2027, CGPA 8.5) after finishing my Diploma in IT at AISSMS Polytechnic (2021 to 2024, 88.88%). Along the way I won 1st place among 240+ participants at State-Level TechCode War 2023 and received a Pune Municipal Corporation Letter of Recommendation for EcoWatchAI.',
    keywords: ['education', 'college', 'degree', 'aissms', 'cgpa', 'diploma', 'graduate', '2027', 'award', 'techcode', 'pmc', 'achievement'],
  },
  {
    id: 'music-bike',
    category: 'Life',
    title: 'Guitar, live sound & my CB350RS',
    content:
      'Outside engineering, I play blues, rock, and metal guitar (rhythm and lead with my college band), run live sound for stage productions (mostly hunting rogue feedback before the crowd winces), and ride my black Honda CB350RS around Pune before traffic wakes up. You can also play my browser Guitar Amp right here in the dock.',
    keywords: ['guitar', 'music', 'band', 'blues', 'rock', 'metal', 'sound', 'amp', 'bike', 'honda', 'cb350rs', 'cb350', 'ride', 'hobby', 'hobbies', 'free', 'outside'],
    actions: [
      { label: 'Open Guitar Amp', type: 'window', target: 'amp' },
      { label: 'See Off the clock', type: 'scroll', target: '#music' },
    ],
  },
  {
    id: 'hiring-freelance',
    category: 'Collab',
    title: 'Hiring, freelance & contact',
    content:
      'I’m open to backend and applied AI engineering internships or new-grad roles, as well as select freelance website and full-stack web app builds. Reach me at ayushkulal20@gmail.com or through the contact form below.',
    keywords: ['hire', 'hiring', 'role', 'roles', 'job', 'open', 'available', 'availability', 'freelance', 'website', 'contact', 'email', 'reach', 'talk', 'resume', 'cv', 'work'],
    actions: [
      { label: 'Jump to contact', type: 'scroll', target: '#contact' },
      { label: 'Open my résumé', type: 'resume', target: 'resume_ayush.pdf' },
    ],
  },
  {
    id: 'philosophy',
    category: 'Life',
    title: 'How I think about systems',
    content:
      'I prefer database-level tenant isolation (PostgreSQL RLS over hoping a prompt behaves), hybrid vector plus lexical search (RRF), SQL indexing fundamentals, and lean codebases without bloat. This site runs on React, Vite, Canvas 2D, and Web Audio with only four runtime packages.',
    keywords: ['philosophy', 'think', 'opinion', 'opinions', 'hot', 'take', 'takes', 'different', 'style', 'approach', 'advice'],
    actions: [{ label: 'Read my Field Notes', type: 'window', target: 'notes:hot-takes' }],
  },
  {
    id: 'meta-assistant',
    category: 'Identity',
    title: 'How Riff (my RAG) works',
    content:
      'I named my portfolio assistant Riff and built it with Hybrid RAG: BM25 lexical scoring plus character-trigram semantic matching combined with Reciprocal Rank Fusion and a confidence gate. It sends only the top grounded chunks to my Vercel LLM endpoint (/api/ask) with anti-slop humanizing and strict guardrails.',
    keywords: ['riff', 'ai', 'llm', 'rag', 'chatgpt', 'bot', 'how', 'work', 'real', 'fake', 'gemini', 'groq', 'proxy', 'guardrail', 'humanize'],
    actions: [{ label: 'Try Ragora schematic', type: 'scroll', target: '#projects' }],
  },
];
