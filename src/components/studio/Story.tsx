import { useEffect, useRef, useState } from "react";
import { ArrowDown, RotateCw } from "lucide-react";
import { asset } from "@/lib/asset";
import { guitarStrings, playGuitarNote, type AmpTone } from "./guitarAudio";
import SkillOrbit3D from "./SkillOrbit3D";
import type { StudioToy } from "./studioData";
import "./story.css";

const roles = [
  {
    company: "SpurQLabs", role: "AI Agent Developer Intern", date: "Jun 2026 — Dec 2026",
    intro: "Building AI agents for performance testing, multi-org sales workflows, and incident triage.",
    impacts: ["~85% faster tests", "83+ MCP tools", "0 RLS leaks", "~30m triage"],
    details: [
      "Built a four-agent pipeline that turns HAR/Cucumber flows into JMeter plans, runs load, spike, and soak tests, and reports JTL results, cutting test authoring ~85% (4 hours to under 30 minutes).",
      "Made test flows reusable across apps via dynamic requests, login, and JWT refresh, saving ~30% of test-maintenance time per release; added PerfMon metrics, historical comparisons, and frontend timing.",
      "Helped turn an internal agent system into a multi-organization sales-agent platform with 83+ MCP tools; autonomous lead research, enrichment, and outreach workflows cut manual sales effort ~75%.",
      "Implemented organization-aware RAG with PostgreSQL/pgvector, access controls, and Row Level Security; 40+ regression tests now guard cross-tenant access at zero isolation failures.",
      "Developed observability workflows on Datadog, Prometheus, Grafana, Loki, and Promtail, cutting incident triage from hours to ~30 minutes with evidence-backed incident candidates.",
    ],
  },
  {
    company: "Anchorlit", role: "Product Lead & Engineer · Self-employed", date: "Jul 2024 — Jun 2026",
    intro: "Delivered client websites and web apps from requirements to deployment.",
    impacts: ["End-to-end delivery"],
    details: ["Delivered websites and web applications for clients, from requirements and API design through deployment and maintenance."],
  },
  {
    company: "Codec Technologies", role: "Java Developer Intern", date: "Dec 2025 — Jan 2026",
    intro: "Built Spring Boot REST endpoints and tuned slow SQL queries.",
    impacts: ["~25% faster SQL"],
    details: ["Built Spring Boot REST endpoints and tuned SQL queries, cutting slow-query response times ~25%."],
  },
];

const skillGroups = [
  { title: "Backend foundations", description: "APIs, authentication, and backend services.", tools: ["Java", "Python", "Spring Boot", "Spring Security", "FastAPI", "REST APIs", "JPA / Hibernate", "OAuth 2.0 / JWT / RBAC"] },
  { title: "AI systems", description: "Agent workflows, retrieval, and tool integrations.", tools: ["MCP / FastMCP", "LangGraph", "LangChain", "RAG", "LLM integration", "Semantic search", "Prompt engineering"] },
  { title: "Data & delivery", description: "Databases, deployment, and monitoring.", tools: ["PostgreSQL / pgvector", "MySQL / MongoDB", "Redis / Supabase", "Docker", "AWS", "Grafana / Prometheus", "Datadog / Loki / Promtail"] },
  { title: "The complete picture", description: "Frontend development, integration, and testing.", tools: ["React", "Next.js", "TypeScript", "Tailwind CSS", "Git / GitHub", "JMeter / PerfMon", "Playwright"] },
];

const skillLookup: Record<string, string> = {
  "Java": "Spring Boot",
  "Python": "FastAPI",
  "Spring Boot": "Spring Boot",
  "Spring Security": "OAuth 2.0 / JWT",
  "FastAPI": "FastAPI",
  "REST APIs": "FastAPI",
  "JPA / Hibernate": "Spring Boot",
  "OAuth 2.0 / JWT / RBAC": "OAuth 2.0 / JWT",
  "MCP / FastMCP": "MCP / FastMCP",
  "LangGraph": "LangGraph",
  "LangChain": "LangChain",
  "RAG": "RAG",
  "LLM integration": "LangGraph",
  "Semantic search": "pgvector",
  "Prompt engineering": "MCP / FastMCP",
  "PostgreSQL / pgvector": "pgvector",
  "MySQL / MongoDB": "PostgreSQL",
  "Redis / Supabase": "Redis",
  "Docker": "Docker & AWS",
  "AWS": "Docker & AWS",
  "Grafana / Prometheus": "Datadog / Grafana",
  "Datadog / Loki / Promtail": "Datadog / Grafana",
  "React": "React & Next.js",
  "Next.js": "React & Next.js",
  "TypeScript": "TypeScript",
  "Tailwind CSS": "React & Next.js",
  "Git / GitHub": "TypeScript",
  "JMeter / PerfMon": "JMeter / Playwright",
  "Playwright": "JMeter / Playwright",
};

function Strings({
  onOpenAmp,
  onExplore,
}: {
  onOpenAmp?: () => void;
  onExplore?: () => void;
}) {
  const [sound, setSound] = useState(true);
  const [tone, setTone] = useState<AmpTone>("blues");
  const [plucked, setPlucked] = useState<Record<number, number>>({});
  const [audioError, setAudioError] = useState(false);
  const strumming = useRef(false);
  const strumTimers = useRef<number[]>([]);

  useEffect(() => () => strumTimers.current.forEach((id) => window.clearTimeout(id)), []);

  const pluck = async (index: number) => {
    setPlucked((previous) => ({ ...previous, [index]: (previous[index] ?? 0) + 1 }));
    onExplore?.();
    if (!sound) return;
    try {
      await playGuitarNote(index, tone);
    } catch {
      setAudioError(true);
      setSound(false);
    }
  };

  const strumChord = () => {
    strumTimers.current.forEach((id) => window.clearTimeout(id));
    strumTimers.current = [];
    setSound(true);
    onExplore?.();
    guitarStrings.forEach((_, index) => {
      const id = window.setTimeout(() => {
        setPlucked((previous) => ({ ...previous, [index]: (previous[index] ?? 0) + 1 }));
        // Em voicing offsets across standard tuning [0, 2, 2, 0, 0, 0]
        const offset = index === 1 || index === 2 ? 2 : 0;
        void playGuitarNote(index, tone, offset, 1.35).catch(() => {
          setAudioError(true);
          setSound(false);
        });
      }, index * 38);
      strumTimers.current.push(id);
    });
  };

  return (
    <div className="story-instrument">
      <div className="story-instrument-top">
        <span>Drag across or tap the strings.</span>
        <div className="story-instrument-controls">
          <div className="story-tone-pills" role="group" aria-label="Guitar amp tone">
            {(["clean", "blues", "metal"] as const).map((channel) => (
              <button
                key={channel}
                type="button"
                className="story-tone-pill"
                aria-pressed={tone === channel}
                onClick={() => {
                  setTone(channel);
                  setSound(true);
                }}
              >
                {channel === "clean" ? "Clean" : channel === "blues" ? "Blues" : "Metal"}
              </button>
            ))}
          </div>
          <button type="button" className="story-strum-btn" onClick={strumChord}>
            Strum Em chord
          </button>
          <button className="story-sound" type="button" aria-pressed={sound} onClick={() => { setSound(!sound); setAudioError(false); }}>
            <span aria-hidden="true">{sound ? "◉" : "○"}</span> Sound {sound ? "on" : "off"}
          </button>
        </div>
      </div>
      <div
        className="story-strings"
        aria-label="Interactive guitar strings"
        onPointerDown={() => { strumming.current = true; }}
        onPointerUp={() => { strumming.current = false; }}
        onPointerLeave={() => { strumming.current = false; }}
      >
        {guitarStrings.map((string, index) => (
          <button
            type="button"
            key={string.name}
            className="story-string"
            aria-label={`Pluck ${string.name} string`}
            onPointerDown={() => void pluck(index)}
            onPointerEnter={() => { if (strumming.current) void pluck(index); }}
          >
            <span className="story-string-note" aria-hidden="true">{string.note}</span>
            <svg key={plucked[index] ?? 0} className={plucked[index] ? "story-string-line is-plucked" : "story-string-line"} viewBox="0 0 500 48" preserveAspectRatio="none" aria-hidden="true">
              <path d="M 0 24 Q 250 24 500 24" fill="none" stroke="currentColor" strokeWidth={2.6 - index * 0.3} vectorEffect="non-scaling-stroke" />
            </svg>
            <span className="story-string-end" aria-hidden="true" />
          </button>
        ))}
      </div>
      <p className="story-instrument-hint" aria-live="polite">
        {audioError
          ? "Audio isn’t available here. You can still play with the strings."
          : <>Switch channels or {onOpenAmp ? <button type="button" className="story-inline-btn" onClick={onOpenAmp}>open the full Amp &amp; Riff Pad</button> : "strum across to hear it"}.</>}
      </p>
    </div>
  );
}

export default function Story({
  paused = false,
  onOpenNotes,
  onOpenAmp,
  onExplore,
}: {
  paused?: boolean;
  onOpenNotes?: (noteId?: string) => void;
  onOpenAmp?: () => void;
  onExplore?: (toy: StudioToy) => void;
}) {
  const [flipped, setFlipped] = useState(false);
  const [selectedSkill, setSelectedSkill] = useState("FastAPI");

  const flipCard = () => {
    setFlipped((prev) => !prev);
    onExplore?.("polaroid");
  };

  return (
    <>
      <section id="about" className="story-about" aria-labelledby="story-about-title">
        <div className="wrap story-about-grid">
          <div className="story-about-copy">
            <p className="story-section-label">A bit about me</p>
            <h2 id="story-about-title" data-reveal="rise" data-scroll3d="heading">I like knowing<br />how things<br />work.</h2>
            <div className="story-about-body" data-reveal="slide-left">
              <p>I’m Ayush, a software engineer in Pune. I like tracing how data moves through an app, why an AI agent made a weird decision at 2 AM, and how the pieces of a system actually hold together.</p>
              <p>At SpurQLabs, I built agents for performance testing, multi-tenant retrieval, and incident investigation. At Anchorlit, I delivered client websites and web apps from scoping through deployment and maintenance.</p>
              <p>I’m open to software engineering roles and select freelance web builds. If you’re hiring or planning a site, <a className="story-about-contact" href="#contact">let’s talk</a>.</p>
              {onOpenNotes && (
                <div className="story-about-actions">
                  <button type="button" className="story-notes-trigger" onClick={() => onOpenNotes("thinking")}>
                    Read my Field Notes <span aria-hidden="true">↗</span>
                  </button>
                </div>
              )}
            </div>
          </div>
          <figure className="story-portrait" data-reveal="tilt" data-scroll3d="portrait">
            <div className="story-portrait-stage">
              <div className={`story-portrait-card ${flipped ? "is-flipped" : ""}`}>
                <div className="story-portrait-face story-portrait-front" aria-hidden={flipped}>
                  <div className="story-portrait-mat">
                    <img src={asset("ayush-portrait.webp")} srcSet={`${asset("ayush-portrait-540.webp")} 540w, ${asset("ayush-portrait.webp")} 800w`} sizes="(max-width: 760px) 80vw, 300px" alt="Me standing outdoors under festive string lights" width="800" height="1000" loading="lazy" decoding="async" />
                    <button type="button" className="story-flip-btn" onClick={flipCard} tabIndex={flipped ? -1 : 0}>
                      <RotateCw size={13} aria-hidden="true" /> Flip card
                    </button>
                  </div>
                </div>
                <div className="story-portrait-face story-portrait-back" aria-hidden={!flipped}>
                  <div className="story-portrait-mat story-portrait-back-mat">
                    <div className="story-back-top">
                      <span>STUDIO CARD · PUNE</span>
                      <button type="button" className="story-flip-btn story-flip-btn-back" onClick={flipCard} tabIndex={flipped ? 0 : -1}>
                        <RotateCw size={13} aria-hidden="true" /> Flip back
                      </button>
                    </div>
                    <h3>Ayush Kulal</h3>
                    <dl className="story-back-facts">
                      <div><dt>Degree</dt><dd>B.E. Computer Engg ’27</dd></div>
                      <div><dt>Focus</dt><dd>Backend &amp; AI Agents</dd></div>
                      <div><dt>Core</dt><dd>FastAPI · Spring Boot · pgvector</dd></div>
                      <div><dt>Ride</dt><dd>Honda CB350RS (my therapy)</dd></div>
                      <div><dt>Sound</dt><dd>Blues · Rock · Metal guitar</dd></div>
                    </dl>
                    {onOpenNotes && (
                      <button
                        type="button"
                        className="story-back-note-btn"
                        tabIndex={flipped ? 0 : -1}
                        onClick={() => onOpenNotes("off-clock")}
                      >
                        Read off-the-clock notes ↗
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <figcaption><span>Based in Pune, India</span><span>Engineer, guitarist, biker.</span></figcaption>
          </figure>
        </div>
        <div className="wrap curiosity-row">
          <a className="curiosity-cue curiosity-cue-light" href="#experience">
            Flipped my card yet? Next: 3 roles in 30 seconds <ArrowDown size={14} aria-hidden="true" />
          </a>
        </div>
      </section>

      <section id="experience" className="story-experience wrap" aria-labelledby="story-experience-title">
        <div className="story-section-intro" data-reveal="rise"><h2 id="story-experience-title" data-scroll3d="heading">Where I’ve<br />worked.</h2><p>Three roles across AI agents, client web apps, and making slow SQL stop crying.</p></div>
        <div className="story-roles" data-reveal="stagger">
          {roles.map((role) => (
            <details key={role.company} className="story-role">
              <summary>
                <span className="story-role-date">{role.date}</span>
                <span className="story-role-heading"><strong>{role.company}</strong><span>{role.role}</span></span>
                <span className="story-role-intro">
                  <span>{role.intro}</span>
                  <span className="story-role-impacts">
                    {role.impacts.map((impact) => <span key={impact}>{impact}</span>)}
                  </span>
                </span>
                <span className="story-expand" aria-hidden="true" />
              </summary>
              <div className="story-role-details"><ul>{role.details.map((detail) => <li key={detail}>{detail}</li>)}</ul></div>
            </details>
          ))}
        </div>
        <div className="story-background" data-reveal="stagger">
          <div><h3>My education</h3><p><strong>B.E. Computer Engineering</strong><br />AISSMS College of Engineering, Pune<br />2024–2027 <span aria-hidden="true">/</span> CGPA 8.5</p><p><strong>Diploma in Information Technology</strong><br />AISSMS Polytechnic, Pune<br />2021–2024 <span aria-hidden="true">/</span> 88.88%</p></div>
          <div><h3>A couple of proud moments.</h3><p><strong>1st among 240+ participants</strong><br />State TechCode War, 2023</p><p><strong>Recognition for EcoWatchAI</strong><br />Letter of recommendation from Pune Municipal Corporation.</p></div>
        </div>
        <div className="curiosity-row">
          <a className="curiosity-cue" href="#skills">
            Next up: spin my 3D tech orbit <ArrowDown size={14} aria-hidden="true" />
          </a>
        </div>
      </section>

      <section id="skills" className="story-skills wrap" aria-labelledby="story-skills-title">
        <div className="story-section-intro" data-reveal="rise"><h2 id="story-skills-title" data-scroll3d="heading">What I work with.</h2><p>Spin my 3D orbit or tap any tool below to see where I’ve actually shipped it (not just watched a 10-minute crash course).</p></div>
        <SkillOrbit3D
          paused={paused}
          selectedLabel={selectedSkill}
          onSelectLabel={setSelectedSkill}
          onExplore={() => onExplore?.("orbit")}
        />
        <div className="story-skill-grid" data-reveal="stagger">{skillGroups.map((group) => (
          <div className="story-skill-group" key={group.title}><h3>{group.title}</h3><ul>{group.tools.map((tool) => {
            const target = skillLookup[tool];
            const isMatched = target && target === selectedSkill;
            return (
              <li key={tool}>
                <button
                  type="button"
                  className={`story-skill-btn ${isMatched ? "is-highlighted" : ""}`}
                  onClick={() => {
                    if (target) setSelectedSkill(target);
                    onExplore?.("orbit");
                  }}
                >
                  {tool}
                </button>
              </li>
            );
          })}</ul></div>
        ))}</div>
        <div className="curiosity-row">
          <a className="curiosity-cue" href="#music">
            Still here? Plug into my browser guitar amp <ArrowDown size={14} aria-hidden="true" />
          </a>
        </div>
      </section>

      <section id="music" className="story-music" aria-labelledby="story-music-title">
        <div className="wrap story-music-grid">
          <div className="story-music-copy">
            <p className="story-section-label">Off the clock</p>
            <h2 id="story-music-title" data-reveal="wipe" data-scroll3d="heading">Two wheels.<br />Six strings.</h2>
            <p>Outside work, I ride my Honda CB350RS before Pune traffic wakes up, and I play guitar.</p>
            <p>I’m into blues, rock, and metal. I play rhythm and lead with my college band, and run live sound for stage shows, mostly hunting rogue mic feedback before the crowd winces.</p>
            <a className="story-music-link" href="https://www.instagram.com/ayush.strums/" target="_blank" rel="noopener noreferrer">Hear what I’m playing <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span></a>
          </div>
          <div className="story-offscreen">
            <figure className="story-ride" data-reveal="wipe" data-scroll3d="parallax-up"><img src={asset("ayush-cb350rs.webp")} srcSet={`${asset("ayush-cb350rs-540.webp")} 540w, ${asset("ayush-cb350rs.webp")} 900w`} sizes="(max-width: 760px) calc(100vw - 44px), (max-width: 1440px) calc(52vw - 67px), 682px" alt="Me on my black Honda CB350RS, wearing a helmet on a city street" width="900" height="1599" loading="lazy" decoding="async" /><figcaption><span>My other daily driver (zero merge conflicts).</span><span>Honda CB350RS ↗</span></figcaption></figure>
            <div data-reveal="pop" data-scroll3d="float-tilt">
              <Strings onOpenAmp={onOpenAmp} onExplore={() => onExplore?.("guitar")} />
            </div>
          </div>
        </div>
        <div className="wrap curiosity-row">
          <a className="curiosity-cue" href="#contact">
            Final stop: say hi (confetti unlocked on send) <ArrowDown size={14} aria-hidden="true" />
          </a>
        </div>
      </section>
    </>
  );
}
