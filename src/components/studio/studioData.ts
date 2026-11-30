export type AskLens = 'recruiter' | 'client' | 'human';
export type StudioToy = 'sculpture' | 'polaroid' | 'project' | 'orbit' | 'guitar';

export const sculptureModes = [
  { name: 'Signal loop', kind: 'torus', lobes: 3, tubeWave: 2, radiusAmp: 0.055, tubeBase: 0.43, hueBase: 231 },
  { name: 'Harmonic knot', kind: 'knot', lobes: 2, tubeWave: 3, radiusAmp: 0.14, tubeBase: 0.28, hueBase: 224 },
  { name: 'Gyro rings', kind: 'gyro', lobes: 3, tubeWave: 2, radiusAmp: 0.06, tubeBase: 0.16, hueBase: 236 },
  { name: 'Wave ribbon', kind: 'torus', lobes: 5, tubeWave: 4, radiusAmp: 0.16, tubeBase: 0.34, hueBase: 244 },
] as const;

export type SkillGroupName = 'Backend' | 'AI Systems' | 'Data & Cloud' | 'Frontend & QA';

export interface SkillOrbitNode {
  label: string;
  group: SkillGroupName;
  note: string;
  jumpTo: '#projects' | '#experience';
}

export const skillOrbitNodes: SkillOrbitNode[] = [
  { label: 'FastAPI', group: 'Backend', note: 'Runs the audit API in QAForge, hybrid search in Ragora, and agent pipelines at SpurQLabs.', jumpTo: '#projects' },
  { label: 'Spring Boot', group: 'Backend', note: 'Powers Bloom Events REST APIs with JPA/Hibernate and tuned SQL endpoints at Codec Technologies (~25% faster slow queries).', jumpTo: '#experience' },
  { label: 'OAuth 2.0 / JWT', group: 'Backend', note: 'GitHub OAuth in QAForge, Google OAuth and JWT in Bloom Events, and automated JWT refresh in SpurQLabs test flows.', jumpTo: '#projects' },
  { label: 'RBAC', group: 'Backend', note: 'Role-based access controls paired with PostgreSQL Row Level Security for strict multi-org isolation.', jumpTo: '#experience' },
  { label: 'MCP / FastMCP', group: 'AI Systems', note: 'Helped turn an internal agent toolset into a multi-org sales platform with 83+ MCP tools (~75% less manual sales effort).', jumpTo: '#experience' },
  { label: 'LangGraph', group: 'AI Systems', note: 'Coordinates repository audit stages and structured AI findings inside QAForge.', jumpTo: '#projects' },
  { label: 'RAG', group: 'AI Systems', note: 'Organization-aware retrieval at SpurQLabs and hybrid vector plus lexical Reciprocal Rank Fusion in Ragora.', jumpTo: '#projects' },
  { label: 'LangChain', group: 'AI Systems', note: 'Used across agent tool-calling workflows, prompt chaining, and semantic search experiments.', jumpTo: '#experience' },
  { label: 'PostgreSQL', group: 'Data & Cloud', note: 'Primary relational database across SpurQLabs, Ragora, and Bloom Events with schema and query tuning.', jumpTo: '#experience' },
  { label: 'pgvector', group: 'Data & Cloud', note: 'Vector indexing paired with Row Level Security and 40+ cross-tenant regression tests at SpurQLabs.', jumpTo: '#experience' },
  { label: 'Redis', group: 'Data & Cloud', note: 'Fast caching and coordination layer inside Ragora.', jumpTo: '#projects' },
  { label: 'Docker & AWS', group: 'Data & Cloud', note: 'Containerized deployments and cloud hosting for Ragora and client web builds.', jumpTo: '#projects' },
  { label: 'Datadog / Grafana', group: 'Data & Cloud', note: 'Observability workflows with Prometheus, Loki, and Promtail that cut incident triage from hours to ~30 minutes.', jumpTo: '#experience' },
  { label: 'React & Next.js', group: 'Frontend & QA', note: 'Built QAForge’s streaming audit UI (Next.js), Bloom Events (React), and Anchorlit client sites.', jumpTo: '#projects' },
  { label: 'TypeScript', group: 'Frontend & QA', note: 'Typed interfaces and UI state machines, including this portfolio.', jumpTo: '#projects' },
  { label: 'JMeter / Playwright', group: 'Frontend & QA', note: '4-agent HAR/Cucumber to JMeter suite (~85% faster authoring) plus Playwright end-to-end checks.', jumpTo: '#experience' },
];

export interface AskAction {
  label: string;
  type: 'scroll' | 'resume' | 'intent' | 'window' | 'prompt';
  target: string;
}

export interface FieldNote {
  id: string;
  filename: string;
  title: string;
  tag: string;
  readTime: string;
  summary: string;
  body: string[];
  askPrompt: string;
}

export const starterPrompts: Record<AskLens, string[]> = {
  recruiter: [
    'Give me the 30-second pitch',
    'What did you build at SpurQLabs?',
    'What is your strongest stack?',
    'Are you open to internships or full-time roles?',
  ],
  client: [
    'Can you build a website or web app for me?',
    'What kind of projects have you shipped?',
    'How do you work with clients?',
    'How do we get started?',
  ],
  human: [
    'What do you do outside coding?',
    'Tell me about the CB350RS',
    'What are your engineering opinions?',
    'How does Riff (your RAG) work?',
  ],
};

export const fieldNotes: FieldNote[] = [
  {
    id: 'thinking',
    filename: 'how-i-think.md',
    title: 'How I build software',
    tag: 'Engineering',
    readTime: '2 min',
    summary: 'Trace the bytes first. Keep abstractions honest.',
    body: [
      'I’m allergic to black boxes. Whenever I pick up a tool or framework, I trace the path from request in, to query plan, to response out.',
      'Working on AI agents made that paranoia pay off. Demos behave wonderfully on Friday afternoon and catch fire on Monday morning. Reliable agent systems depend on boring backend discipline: strict tenant boundaries, narrow tool contracts, clear logs, and regression tests.',
      'I try to write code the way a rhythm guitarist plays with a band: locked into the pocket, zero ego fills, leaving room for the next engineer reading the repo.',
    ],
    askPrompt: 'How did you handle multi-tenant isolation?',
  },
  {
    id: 'spurqlabs',
    filename: 'spurqlabs-field-log.md',
    title: 'What 83+ MCP tools taught me',
    tag: 'AI Systems',
    readTime: '2 min',
    summary: 'Moving internal agent scripts into multi-tenant software.',
    body: [
      'At SpurQLabs, my internship covered three areas: performance testing, multi-organization sales workflows, and incident investigation. Giving agents narrow tools with strict guardrails mattered far more than clever prompts.',
      'Our four-agent JMeter pipeline cut test authoring from 4 hours to under 30 minutes (~85% faster) by turning HAR and Cucumber captures into reusable plans with dynamic auth and JWT refresh.',
      'On the multi-org RAG side (83+ MCP tools and PostgreSQL/pgvector), I put Row Level Security in the database and wrote 40+ cross-tenant regression tests so tenant isolation stays enforced at zero failures.',
    ],
    askPrompt: 'What did you build at SpurQLabs?',
  },
  {
    id: 'off-clock',
    filename: 'two-wheels-six-strings.md',
    title: 'CB350RS, guitars & live sound',
    tag: 'Personal',
    readTime: '2 min',
    summary: 'Stepping away from screens with music and morning rides.',
    body: [
      'I spend enough hours staring at terminals, so off-the-clock hobbies need real physical feedback. That means blues, rock, and metal on guitar, or taking my black Honda CB350RS out before Pune traffic wakes up and turns every junction into a distributed deadlock.',
      'Running live sound for college stage shows taught me a useful debugging reflex. When a monitor feeds back mid-set, you sweep for the offending frequency and notch that channel instead of muting the whole venue. Incident triage works the exact same way.',
      'Try the Amp button in the dock if you want to test it: pick Clean, Blues, or Metal and drag across the strings.',
    ],
    askPrompt: 'Tell me about the CB350RS',
  },
  {
    id: 'hot-takes',
    filename: 'mildly-spicy-takes.md',
    title: 'Mildly spicy engineering takes',
    tag: 'Opinions',
    readTime: '1 min',
    summary: 'Four views I will defend over chai.',
    body: [
      '1. Most "AI bugs" are SQL, auth, or data-modeling bugs wearing a trench coat. Fix retrieval and schema boundaries before swapping models again.',
      '2. A personal site does not need 45 npm packages and a 2 MB bundle to introduce one engineer. This site runs on 4 runtime dependencies with Canvas 3D, Web Audio, and Hybrid RAG.',
      '3. Hybrid search (vector plus full-text with Reciprocal Rank Fusion) belongs as the default baseline for RAG. Pure embeddings miss exact error codes and identifiers.',
      '4. A working demo and a clear README beat a chest-thumping LinkedIn post every time.',
      '5. Calling a wrapper around one prompt an "autonomous agentic platform" should require a municipal permit.',
    ],
    askPrompt: 'How does Riff (your RAG) work?',
  },
  {
    id: 'working-with-me',
    filename: 'readme-for-humans.md',
    title: 'README for working with me',
    tag: 'Collab',
    readTime: '1 min',
    summary: 'What teams and freelance clients can expect.',
    body: [
      'For engineering teams: I ramp by reading the codebase, tracing the database schema, and shipping a real fix early. I care about clean API contracts, readable PRs, and measurable results.',
      'For freelance clients: no jargon. We agree on what the website or app needs to do, I build frontend and backend cleanly, share live previews early, and launch something fast and easy to maintain.',
      'Email ayushkulal20@gmail.com or use the contact form below. You will get a direct human reply.',
    ],
    askPrompt: 'Are you open to internships or full-time roles?',
  },
];
