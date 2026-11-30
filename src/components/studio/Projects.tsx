import { ArrowDown, ArrowUpRight, CheckCircle2, ChevronDown, Code2, Database, FileSearch, GitBranch, Layers3, Play } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { asset } from "@/lib/asset";
import type { StudioToy } from "./studioData";
import "./projects.css";

function usePreviewTilt() {
  const frame = useRef<number>();

  useEffect(() => () => cancelAnimationFrame(frame.current ?? 0), []);

  const reset = (event: PointerEvent<HTMLAnchorElement>) => {
    cancelAnimationFrame(frame.current ?? 0);
    event.currentTarget.style.removeProperty("--sp-tilt-x");
    event.currentTarget.style.removeProperty("--sp-tilt-y");
    event.currentTarget.style.removeProperty("--glare-x");
    event.currentTarget.style.removeProperty("--glare-y");
  };

  const move = (event: PointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType !== "mouse" || document.documentElement.dataset.motion === "off" || !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const element = event.currentTarget;
    const { clientX, clientY } = event;
    cancelAnimationFrame(frame.current ?? 0);
    frame.current = requestAnimationFrame(() => {
      const rect = element.getBoundingClientRect();
      const nx = (clientX - rect.left) / rect.width;
      const ny = (clientY - rect.top) / rect.height;
      const x = Math.max(-1, Math.min(1, nx * 2 - 1));
      const y = Math.max(-1, Math.min(1, ny * 2 - 1));
      element.style.setProperty("--sp-tilt-x", `${-y * 6}deg`);
      element.style.setProperty("--sp-tilt-y", `${x * 7}deg`);
      element.style.setProperty("--glare-x", `${(nx * 100).toFixed(1)}%`);
      element.style.setProperty("--glare-y", `${(ny * 100).toFixed(1)}%`);
    });
  };

  return { onPointerMove: move, onPointerLeave: reset, onPointerCancel: reset };
}

const projects = [
  {
    name: "QAForge",
    category: "AI-powered developer tools",
    description: "An autonomous QA pipeline that audits GitHub commits and produces reports on what needs attention.",
    github: "https://github.com/wolfnhk20/qa-forge/",
    demo: "https://qa-forge.vercel.app/",
    stack: ["FastAPI", "LangGraph", "Next.js", "Supabase"],
    details: [
      "GitHub OAuth connects repositories; webhooks trigger an audit when code changes.",
      "LangGraph agents coordinate code analysis and generate structured AI findings.",
      "Streams live execution stages on the dashboard; frontend deployed on Vercel and API on Render.",
    ],
  },
  {
    name: "Ragora",
    category: "Multi-tenant RAG platform",
    description: "A retrieval engine that combines semantic search, full-text search, and conversation context to support its answers.",
    github: "https://github.com/wolfnhk20/ragora/",
    demo: "https://ragora.vercel.app/",
    stack: ["FastAPI", "PostgreSQL", "Redis", "Docker"],
    details: [
      "Reciprocal Rank Fusion combines vector and full-text results to find relevant context.",
      "Query rewriting uses earlier messages to keep the search in context.",
      "Database and API isolation keep tenants’ data separate. Confidence gates support fallback responses.",
      "Content hashes and chunk diffing avoid redundant embedding work when documents change.",
    ],
  },
  {
    name: "Bloom Events",
    category: "Full-stack event booking",
    description: "An event booking app with flexible packages and pricing that updates as you choose services.",
    github: "https://github.com/wolfnhk20/bloom-events/",
    demo: "https://bloom-events.vercel.app/",
    stack: ["Spring Boot", "React", "PostgreSQL", "OAuth 2.0"],
    details: [
      "Google OAuth and JWT authentication connect a multi-step booking experience.",
      "Selecting services recalculates pricing throughout the booking flow.",
      "Spring Boot and JPA power REST APIs for events, packages, and bookings.",
    ],
  },
];

const experiments = [
  { name: "EcoWatchAI", description: "Wildlife recognition with computer vision", href: "https://github.com/wolfnhk20/ecowatchai/" },
  { name: "StudySyncAI", description: "From syllabus to quizzes and flashcards", href: "https://github.com/wolfnhk20/studysyncai/" },
  { name: "FinDash", description: "Personal finance, budgets, and analytics", href: "https://github.com/wolfnhk20/findash/" },
];

function ProjectStory({ project }: { project: (typeof projects)[number] }) {
  return (
    <div className="sp-story">
      <div className="sp-title-row">
        <div>
          <p className="sp-category">{project.category}</p>
          <h3 data-reveal="rise">{project.name}</h3>
        </div>
        <a className="sp-demo" href={project.demo} target="_blank" rel="noopener noreferrer" aria-label={`Open ${project.name} live demo (opens in a new tab)`}>
          <ArrowUpRight aria-hidden="true" size={25} />
        </a>
      </div>
      <p className="sp-description">{project.description}</p>
      <ul className="sp-stack" aria-label={`${project.name} technology stack`}>
        {project.stack.map((technology) => <li key={technology}>{technology}</li>)}
      </ul>
      <div className="sp-project-links">
        <a href={project.demo} target="_blank" rel="noopener noreferrer">Live demo <ArrowUpRight aria-hidden="true" size={16} /></a>
        <a href={project.github} target="_blank" rel="noopener noreferrer">Source code <Code2 aria-hidden="true" size={16} /></a>
      </div>
      <details className="sp-details">
        <summary>Under the hood <ChevronDown size={18} aria-hidden="true" /></summary>
        <ul>{project.details.map((detail) => <li key={detail}>{detail}</li>)}</ul>
      </details>
    </div>
  );
}

const retrievalSamples = [
  {
    query: "multi-tenant RLS policy",
    vector: "0.89 semantic",
    lexical: "0.94 exact match",
    fused: "RRF 0.92 · Pass",
  },
  {
    query: "JWT refresh in JMeter",
    vector: "0.84 semantic",
    lexical: "0.91 exact match",
    fused: "RRF 0.88 · Pass",
  },
  {
    query: "recipe for a 10x engineer",
    vector: "0.14 semantic",
    lexical: "0.02 exact match",
    fused: "0.09 · Blocked",
  },
];

function RetrievalSchematic({ sample, pulsing }: { sample: (typeof retrievalSamples)[number]; pulsing: boolean }) {
  return (
    <figure className={`sp-retrieval ${pulsing ? "is-pulsing" : ""}`} aria-label="Ragora architecture: a conversation-aware query enters vector and full-text search, results combine through reciprocal rank fusion, then pass a confidence gate before a response or fallback.">
      <figcaption>How the retrieval works <span>Interactive schematic</span></figcaption>
      <div className="sp-query"><FileSearch size={18} aria-hidden="true" /><span>“{sample.query}”</span></div>
      <div className="sp-fork" aria-hidden="true" />
      <div className="sp-search-pair">
        <div><Database size={24} aria-hidden="true" /><strong>Vector search</strong><span>{sample.vector}</span></div>
        <div><Layers3 size={24} aria-hidden="true" /><strong>Full-text search</strong><span>{sample.lexical}</span></div>
      </div>
      <div className="sp-join" aria-hidden="true" />
      <div className="sp-fusion">Reciprocal rank fusion <ArrowDown size={16} aria-hidden="true" /></div>
      <div className="sp-answer"><span className="sp-answer-dot" aria-hidden="true" />Confidence gate<span>{sample.fused}</span></div>
    </figure>
  );
}

const qaStages = [
  "1. GitHub webhook push",
  "2. LangGraph diff scan",
  "3. Findings streamed",
  "4. Audit ready · 0 regressions",
];

const bloomAddons = [
  { id: "venue", label: "Venue Styling", price: 18000 },
  { id: "acoustic", label: "Live Acoustic Set", price: 12000 },
  { id: "photo", label: "Photo & Film", price: 15000 },
];

export default function Projects({
  paused = false,
  onExplore,
}: {
  paused?: boolean;
  onExplore?: (toy: StudioToy) => void;
}) {
  const tilt = usePreviewTilt();
  const [sampleIdx, setSampleIdx] = useState(0);
  const [pulsing, setPulsing] = useState(false);
  const [qaStep, setQaStep] = useState<number>(-1);
  const [showPricing, setShowPricing] = useState(false);
  const [selectedAddons, setSelectedAddons] = useState<string[]>(["venue"]);
  const pulseTimer = useRef<number>();
  const qaTimers = useRef<number[]>([]);

  useEffect(() => () => {
    window.clearTimeout(pulseTimer.current);
    qaTimers.current.forEach((id) => window.clearTimeout(id));
  }, []);

  const cycleSample = () => {
    onExplore?.("project");
    setSampleIdx((prev) => (prev + 1) % retrievalSamples.length);
    setPulsing(false);
    window.clearTimeout(pulseTimer.current);
    requestAnimationFrame(() => {
      setPulsing(true);
      pulseTimer.current = window.setTimeout(() => setPulsing(false), 2600);
    });
  };

  const runQaAudit = () => {
    onExplore?.("project");
    qaTimers.current.forEach((id) => window.clearTimeout(id));
    qaTimers.current = [];
    if (paused) {
      setQaStep(qaStages.length - 1);
      return;
    }
    setQaStep(0);
    qaStages.slice(1).forEach((_, i) => {
      const id = window.setTimeout(() => setQaStep(i + 1), (i + 1) * 480);
      qaTimers.current.push(id);
    });
  };

  const toggleAddon = (id: string) => {
    onExplore?.("project");
    setSelectedAddons((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const bloomTotal =
    25000 +
    bloomAddons.reduce((sum, item) => (selectedAddons.includes(item.id) ? sum + item.price : sum), 0);

  return (
    <section className="studio-projects" id="projects" aria-labelledby="sp-heading">
      <div className="wrap">
        <div className="sp-section-intro">
          <h2 id="sp-heading" className="section-heading" data-reveal="rise" data-scroll3d="heading">Things I’ve built.</h2>
          <p>Run the demos, inspect the code,<br />or poke the interactive toys underneath.</p>
        </div>

        <article className="sp-featured">
          <div className="sp-stage-wrap" data-scroll3d="card">
            <a className="sp-stage sp-stage-qa" data-reveal="wipe" {...tilt} href={projects[0].demo} target="_blank" rel="noopener noreferrer" aria-label="Explore QAForge live demo (opens in a new tab)">
              <div className="sp-stage-glare" aria-hidden="true" />
              <div className="sp-qa-caption" aria-hidden="true"><span><GitBranch size={18} /> From commit to audit report</span><span>QAForge</span></div>
              <div className="sp-qa-orbit sp-qa-orbit-one" aria-hidden="true" />
              <div className="sp-qa-orbit sp-qa-orbit-two" aria-hidden="true" />
              <img className="sp-qa-screen" src={asset("qaforge.webp")} srcSet={`${asset("qaforge-960.webp")} 960w, ${asset("qaforge.webp")} 1919w`} sizes="(max-width: 760px) calc(106vw - 47px), (max-width: 1340px) calc(85vw - 109px), 1030px" alt="QAForge dashboard showing a connected repository and streamed audit execution logs" width="1919" height="875" loading="lazy" decoding="async" />
              <span className="sp-stage-visit">Explore project <ArrowUpRight size={18} aria-hidden="true" /></span>
            </a>
            <div className="sp-toy-bar" data-reveal="pop">
              <button type="button" className="sp-trace-btn" onClick={runQaAudit}>
                <Play size={13} aria-hidden="true" /> {qaStep >= 0 ? "Re-run commit audit" : "Simulate commit audit"}
              </button>
              {qaStep >= 0 && (
                <div className="sp-qa-stepper" aria-live="polite">
                  {qaStages.map((stage, idx) => (
                    <span
                      key={stage}
                      className={idx <= qaStep ? (idx === qaStages.length - 1 ? "is-done" : "is-active") : undefined}
                    >
                      {idx <= qaStep && <CheckCircle2 size={12} aria-hidden="true" />} {stage}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
          <ProjectStory project={projects[0]} />
        </article>

        <div className="sp-work-pair">
          <article className="sp-project">
            <div className="sp-stage-wrap" data-scroll3d="card">
              <a className="sp-stage sp-stage-ragora" data-reveal="wipe" href={projects[1].demo} target="_blank" rel="noopener noreferrer" aria-label="Explore Ragora live demo (opens in a new tab)"><RetrievalSchematic sample={retrievalSamples[sampleIdx]} pulsing={pulsing} /></a>
              <div className="sp-toy-bar" data-reveal="pop">
                <button type="button" className="sp-trace-btn" onClick={cycleSample}>
                  <Play size={13} aria-hidden="true" /> Test another query ({sampleIdx + 1}/{retrievalSamples.length})
                </button>
              </div>
            </div>
            <ProjectStory project={projects[1]} />
          </article>
          <article className="sp-project">
            <div className="sp-stage-wrap" data-scroll3d="card">
              <a className="sp-stage sp-stage-bloom" data-reveal="wipe" {...tilt} href={projects[2].demo} target="_blank" rel="noopener noreferrer" aria-label="Explore Bloom Events live demo (opens in a new tab)">
                <div className="sp-stage-glare" aria-hidden="true" />
                <span className="sp-bloom-caption" aria-hidden="true">Book your<br />next event.</span>
                <div className="sp-bloom-flower" aria-hidden="true">✳</div>
                <img className="sp-bloom-screen" src={asset("bloom.webp")} srcSet={`${asset("bloom-960.webp")} 960w, ${asset("bloom.webp")} 1918w`} sizes="(max-width: 760px) calc(126vw - 55px), (max-width: 1000px) 50vw, 650px" alt="Bloom Events booking website with package selection and event details" width="1918" height="882" loading="lazy" decoding="async" />
                <span className="sp-stage-visit">Explore project <ArrowUpRight size={18} aria-hidden="true" /></span>
              </a>
              <div className="sp-toy-bar" data-reveal="pop">
                <button
                  type="button"
                  className="sp-trace-btn"
                  aria-expanded={showPricing}
                  onClick={() => {
                    setShowPricing((prev) => !prev);
                    onExplore?.("project");
                  }}
                >
                  {showPricing ? "Hide package pricing" : "Try live pricing"}
                </button>
                {showPricing && (
                  <div className="sp-bloom-calc" aria-live="polite">
                    <div className="sp-bloom-chips">
                      {bloomAddons.map((addon) => (
                        <button
                          key={addon.id}
                          type="button"
                          aria-pressed={selectedAddons.includes(addon.id)}
                          onClick={() => toggleAddon(addon.id)}
                        >
                          {addon.label} +₹{addon.price / 1000}k
                        </button>
                      ))}
                    </div>
                    <div className="sp-bloom-total">
                      <span>Calculated total</span>
                      <strong>₹{bloomTotal.toLocaleString("en-IN")}</strong>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <ProjectStory project={projects[2]} />
          </article>
        </div>

        <div className="sp-more-work" data-scroll3d="float-tilt">
          <div className="sp-more-heading"><h3 data-reveal="rise">More projects</h3><a href="https://github.com/wolfnhk20" target="_blank" rel="noopener noreferrer">More on GitHub <ArrowUpRight size={18} aria-hidden="true" /></a></div>
          <div data-reveal="stagger">
            {experiments.map((project) => (
              <a className="sp-experiment" key={project.name} href={project.href} target="_blank" rel="noopener noreferrer">
                <span>{project.name}</span><span>{project.description}</span><ArrowUpRight aria-hidden="true" size={22} />
              </a>
            ))}
          </div>
        </div>
        <div className="curiosity-row">
          <a className="curiosity-cue" href="#opportunities">
            Hiring or need a site? Pick your track <ArrowDown size={14} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
