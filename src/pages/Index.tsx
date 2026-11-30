import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDown, ArrowUpRight, Asterisk, Menu, Pause, Play, X, Zap } from 'lucide-react';
import SignalSculpture from '@/components/studio/SignalSculpture';
import { sculptureModes, type StudioToy } from '@/components/studio/studioData';
import Projects from '@/components/studio/Projects';
import Story from '@/components/studio/Story';
import Contact from '@/components/studio/Contact';
import Opportunities from '@/components/studio/Opportunities';
import StudioDock, { type StudioApp } from '@/components/studio/StudioDock';
import { useStudioMotion } from '@/components/studio/useStudioMotion';
import { useScroll3D } from '@/components/studio/useScroll3D';
import { asset } from '@/lib/asset';

const links = [
  { label: 'Work', href: '#projects' },
  { label: 'About', href: '#about' },
  { label: 'Experience', href: '#experience' },
  { label: 'Contact', href: '#contact' },
];

function formatPuneTime(): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return '';
  }
}

export default function Index() {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [paused, setPaused] = useState(() => {
    try {
      return localStorage.getItem('ak-motion-paused') === 'true';
    } catch {
      return false;
    }
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [intent, setIntent] = useState<'hire' | 'build'>('hire');
  const [activeApp, setActiveApp] = useState<StudioApp | null>(null);
  const [activeNoteId, setActiveNoteId] = useState('thinking');
  const [sculptureMode, setSculptureMode] = useState(0);
  const [briefOpen, setBriefOpen] = useState(false);
  const [puneTime, setPuneTime] = useState(() => formatPuneTime());
  const [explored, setExplored] = useState<Set<StudioToy>>(() => new Set());
  const [projectHint, setProjectHint] = useState<string[] | null>(null);
  const [boingKey, setBoingKey] = useState<string | null>(null);
  const boingTimer = useRef<number>();
  const waveRan = useRef(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [active, setActive] = useState('');
  const motionOff = !!reduced || paused;
  useStudioMotion(motionOff);
  useScroll3D(motionOff);

  const markExplored = useCallback((toy: StudioToy) => {
    setExplored((prev) => {
      if (prev.has(toy)) return prev;
      const next = new Set(prev);
      next.add(toy);
      return next;
    });
  }, []);

  const triggerBoing = (key: string) => {
    if (motionOff) return;
    setBoingKey(key);
    window.clearTimeout(boingTimer.current);
    boingTimer.current = window.setTimeout(() => setBoingKey(null), 420);
  };

  useEffect(() => () => window.clearTimeout(boingTimer.current), []);

  // Play the one-by-one hover elevation wave across AYUSH KULAL once on initial load.
  useEffect(() => {
    if (motionOff || waveRan.current) return;
    waveRan.current = true;
    const keys = ['0-0', '0-1', '0-2', '0-3', '0-4', '1-0', '1-1', '1-2', '1-3', '1-4'];
    const timers: number[] = [];
    const startDelay = 850;
    const stepMs = 95;

    keys.forEach((key, idx) => {
      timers.push(window.setTimeout(() => setBoingKey(key), startDelay + idx * stepMs));
    });
    timers.push(
      window.setTimeout(() => setBoingKey(null), startDelay + keys.length * stepMs + 360),
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [motionOff]);

  useEffect(() => {
    const id = window.setInterval(() => setPuneTime(formatPuneTime()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(preference.matches);
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.motion = motionOff ? 'off' : 'on';
    return () => {
      delete document.documentElement.dataset.motion;
    };
  }, [motionOff]);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(`#${entry.target.id}`);
        });
      },
      { rootMargin: '-15% 0px -55% 0px' },
    );
    links.forEach((link) => {
      const section = document.querySelector(link.href);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    const desktop = window.matchMedia('(min-width: 761px)');
    const onResize = () => {
      if (desktop.matches) setMenuOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', close);
    desktop.addEventListener('change', onResize);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', close);
      desktop.removeEventListener('change', onResize);
    };
  }, [menuOpen]);

  const toggleMotion = () => {
    const next = !paused;
    setPaused(next);
    try {
      localStorage.setItem('ak-motion-paused', String(next));
    } catch {
      /* Preference still works without storage. */
    }
  };

  return (
    <div className="studio" id="top">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="studio-header">
        <div className="wrap nav-inner">
          <a className="wordmark" href="#top" aria-label="Ayush Kulal, home">
            <Asterisk size={30} strokeWidth={2.4} aria-hidden="true" />
            <span>ayush kulal</span>
          </a>
          <nav className="desktop-nav" aria-label="Main navigation">
            {links.map((link) => (
              <a key={link.href} href={link.href} aria-current={active === link.href ? 'location' : undefined}>
                {link.label}
              </a>
            ))}
          </nav>
          <div className="nav-actions">
            <button
              className="motion-toggle"
              onClick={toggleMotion}
              disabled={!!reduced}
              title={reduced ? 'Reduced motion enabled in your device settings' : undefined}
              aria-label={reduced ? 'Motion off: device preference' : paused ? 'Enable motion' : 'Pause motion'}
              aria-pressed={motionOff}
            >
              {motionOff ? <Play size={13} /> : <Pause size={13} />}
              <span>Motion {motionOff ? 'off' : 'on'}</span>
            </button>
            <a className="nav-resume" href={asset('resume_ayush.pdf')} target="_blank" rel="noreferrer">
              Résumé <ArrowUpRight size={15} />
            </a>
            <button
              ref={menuButton}
              className="menu-toggle icon-button"
              aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <>
            <div className="mobile-nav-backdrop" aria-hidden="true" onClick={() => setMenuOpen(false)} />
            <nav id="mobile-nav" className="mobile-nav" aria-label="Mobile navigation">
              {links.map((link) => (
                <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
                  {link.label}
                  <ArrowUpRight size={21} />
                </a>
              ))}
              <a href="#opportunities" onClick={() => setMenuOpen(false)}>
                Hire / collaborate <ArrowUpRight size={21} />
              </a>
              <a href={asset('resume_ayush.pdf')} target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)}>
                Résumé <ArrowUpRight size={21} />
              </a>
            </nav>
          </>
        )}
        <span className="reading-progress" aria-hidden="true" />
      </header>
      <main id="main">
        <section className="studio-hero" aria-labelledby="hero-title">
          <div className="wrap hero-wrap">
            <div className="hero-topline">
              <span>Software engineer / guitarist / biker</span>
              <span>
                Pune, India{puneTime ? ` · ${puneTime} IST` : ''} <span className="local-dot" />
              </span>
            </div>
            <div className="hero-composition">
              <h1 id="hero-title" className="hero-name" aria-label="Ayush Kulal">
                {['AYUSH', 'KULAL'].map((word, i) => (
                  <span className="name-line" key={word} aria-hidden="true">
                    <span>
                      {[...word].map((letter, j) => {
                        const key = `${i}-${j}`;
                        return (
                          <span
                            className={`hero-letter ${boingKey === key ? 'is-boing' : ''}`}
                            key={j}
                            style={{ '--letter-index': i * 3 + j } as CSSProperties}
                            onMouseEnter={() => triggerBoing(key)}
                            onClick={() => triggerBoing(key)}
                          >
                            {letter}
                          </span>
                        );
                      })}
                      <span className="name-period">.</span>
                    </span>
                  </span>
                ))}
              </h1>
              <div className="hero-object">
                <SignalSculpture
                  paused={motionOff}
                  mode={sculptureMode}
                  onCycleMode={() => setSculptureMode((m) => (m + 1) % sculptureModes.length)}
                  onInteract={() => markExplored('sculpture')}
                />
                <div className="object-caption">
                  <span className="crosshair" aria-hidden="true">
                    +
                  </span>
                  <span>
                    {sculptureModes[sculptureMode].name}.<br />
                    {motionOff ? 'Motion paused.' : 'Drag to spin · click to morph.'}
                  </span>
                  <div className="object-modes" role="group" aria-label="3D sculpture shapes">
                    {sculptureModes.map((m, idx) => (
                      <button
                        key={m.name}
                        type="button"
                        aria-pressed={sculptureMode === idx}
                        onClick={() => {
                          setSculptureMode(idx);
                          markExplored('sculpture');
                        }}
                      >
                        {idx === 0 ? 'Loop' : idx === 1 ? 'Knot' : idx === 2 ? 'Gyro' : 'Wave'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="hero-bottom">
              <div className="hero-role">
                <span className="role-mark" aria-hidden="true">
                  ↳
                </span>
                <p>
                  I build backends
                  <br />
                  and AI agents.
                </p>
              </div>
              <div className="hero-description">
                <p>
                  Open to backend &amp; AI roles
                  <br />
                  and select freelance web builds.
                </p>
                <div className="hero-quicklinks">
                  <a href="#experience">Hiring? See my experience</a>
                  <a href="#opportunities" onClick={() => setIntent('build')}>
                    Let’s build your website
                  </a>
                  <button
                    type="button"
                    className="hero-brief-btn"
                    aria-expanded={briefOpen}
                    onClick={() => setBriefOpen((prev) => !prev)}
                  >
                    <Zap size={13} aria-hidden="true" /> {briefOpen ? 'Hide 15-sec brief' : '15-sec brief'}
                  </button>
                </div>
              </div>
              <a href="#projects" className="hero-work">
                <span>See my work</span>
                <span className="arrow-disc">
                  <ArrowDown size={24} />
                </span>
              </a>
            </div>
            {briefOpen && (
              <div className="hero-brief-panel" role="region" aria-label="15-second recruiter snapshot">
                <div className="hero-brief-grid">
                  <div>
                    <strong>Who</strong>
                    <p>B.E. Comp Engg ’27 in Pune (8.5 CGPA). I build backend APIs and AI agents that survive Monday morning.</p>
                  </div>
                  <div>
                    <strong>Latest · SpurQLabs</strong>
                    <p>83+ MCP tools (~75% less sales effort), ~85% faster JMeter authoring, 0 RLS leaks, ~30m triage.</p>
                  </div>
                  <div>
                    <strong>Shipped</strong>
                    <p>QAForge (LangGraph GitHub audits), Ragora (hybrid RRF RAG), Bloom Events (Spring Boot).</p>
                  </div>
                  <div>
                    <strong>Core stack</strong>
                    <p>FastAPI, Spring Boot, PostgreSQL / pgvector, LangGraph, React, Next.js, Docker.</p>
                  </div>
                </div>
                <div className="hero-brief-actions">
                  <button type="button" onClick={() => setActiveApp('ask')}>
                    Ask Riff (my RAG)
                  </button>
                  <a href="#contact">Jump to contact</a>
                </div>
              </div>
            )}
            <div className="hero-footnote">
              <span>
                <span className="local-dot" /> SpurQLabs AI Agent Intern · Open for roles &amp; projects
              </span>
              <a className="hero-cue-link" href="#projects">
                Next: simulate a commit audit &amp; break my RAG ↓
              </a>
            </div>
          </div>
        </section>
        <Projects paused={motionOff} onExplore={markExplored} />
        <Opportunities
          intent={intent}
          setIntent={setIntent}
          onDiscussProject={(selected) => setProjectHint(selected)}
        />
        <Story
          paused={motionOff}
          onOpenNotes={(id) => {
            if (id) setActiveNoteId(id);
            setActiveApp('notes');
          }}
          onOpenAmp={() => setActiveApp('amp')}
          onExplore={markExplored}
        />
        <Contact paused={motionOff} projectHint={projectHint} onClearHint={() => setProjectHint(null)} />
      </main>
      <StudioDock
        activeApp={activeApp}
        setActiveApp={setActiveApp}
        activeNoteId={activeNoteId}
        setActiveNoteId={setActiveNoteId}
        motionOff={motionOff}
        menuOpen={menuOpen}
        onSelectIntent={setIntent}
        explored={explored}
      />
    </div>
  );
}
