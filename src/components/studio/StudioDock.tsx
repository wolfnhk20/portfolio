import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Compass,
  GripHorizontal,
  MessageSquareText,
  Music2,
  Play,
  Send,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { asset } from '@/lib/asset';
import {
  fieldNotes,
  starterPrompts,
  type AskAction,
  type AskLens,
  type StudioToy,
} from './studioData';
import {
  askPortfolioRag,
  type HumanizeMode,
  type RetrievedSource,
} from './ragEngine';
import {
  getAnalyser,
  guitarStrings,
  playGuitarNote,
  riffPresets,
  type AmpTone,
  type RiffPreset,
} from './guitarAudio';
import './dock.css';

export type StudioApp = 'ask' | 'notes' | 'amp';

interface ChatMessage {
  id: number;
  role: 'user' | 'ayush';
  text: string;
  displayed: string;
  source?: 'llm' | 'local-rag' | 'guardrail';
  gate?: 'pass' | 'fallback' | 'blocked';
  retrieved?: RetrievedSource[];
  followUps?: string[];
  actions?: AskAction[];
}

interface StudioDockProps {
  activeApp: StudioApp | null;
  setActiveApp: (app: StudioApp | null) => void;
  activeNoteId: string;
  setActiveNoteId: (id: string) => void;
  motionOff: boolean;
  menuOpen: boolean;
  onSelectIntent: (intent: 'hire' | 'build') => void;
  explored?: Set<StudioToy>;
}

const toyChecklist: Array<{ id: StudioToy; label: string; selector: string }> = [
  { id: 'sculpture', label: '3D Hero Loop (drag or tap)', selector: '#top' },
  { id: 'project', label: 'Project Playgrounds', selector: '#projects' },
  { id: 'polaroid', label: '3D Flip Studio Card', selector: '#about' },
  { id: 'orbit', label: '3D Skill Orbit', selector: '#skills' },
  { id: 'guitar', label: 'Guitar Rig & Em Chord', selector: '#music' },
];

const hasLiveLlm = Boolean(import.meta.env.VITE_CHAT_API_URL?.trim());

const initialMessage: ChatMessage = {
  id: 1,
  role: 'ayush',
  text: "Hey, I’m Riff, my personal RAG twin. I’m wired straight into my résumé, repos, and field notes, with tight guardrails so I don’t start inventing fake Stanford degrees. Ask me about SpurQLabs, QAForge, Ragora, freelance builds, guitar, or my CB350RS.",
  displayed:
    "Hey, I’m Riff, my personal RAG twin. I’m wired straight into my résumé, repos, and field notes, with tight guardrails so I don’t start inventing fake Stanford degrees. Ask me about SpurQLabs, QAForge, Ragora, freelance builds, guitar, or my CB350RS.",
};

export default function StudioDock({
  activeApp,
  setActiveApp,
  activeNoteId,
  setActiveNoteId,
  motionOff,
  menuOpen,
  onSelectIntent,
  explored = new Set<StudioToy>(),
}: StudioDockProps) {
  const [lens, setLens] = useState<AskLens>('recruiter');
  const [humanMode, setHumanMode] = useState<HumanizeMode>('human');
  const [liveLlmActive, setLiveLlmActive] = useState(hasLiveLlm);
  const [thinking, setThinking] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([initialMessage]);
  const [draft, setDraft] = useState('');
  const [tone, setTone] = useState<AmpTone>('blues');
  const [playingRiffId, setPlayingRiffId] = useState<string | null>(null);
  const [plucked, setPlucked] = useState<Record<number, number>>({});
  const [audioError, setAudioError] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [explorerOpen, setExplorerOpen] = useState(false);
  const [celebrated, setCelebrated] = useState(false);
  const [showAllToast, setShowAllToast] = useState(false);

  useEffect(() => {
    if (explored.size === toyChecklist.length && !celebrated) {
      setCelebrated(true);
      setShowAllToast(true);
      const id = window.setTimeout(() => setShowAllToast(false), 5500);
      return () => window.clearTimeout(id);
    }
  }, [explored.size, celebrated]);

  const nextId = useRef(2);
  const streamTimer = useRef<number | null>(null);
  const askAbortRef = useRef<AbortController | null>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);
  messagesRef.current = messages;
  const riffTimers = useRef<number[]>([]);
  const strumming = useRef(false);
  const dragState = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(null);
  const feedEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scopeRef = useRef<HTMLCanvasElement>(null);
  const dockButtons = useRef<Record<StudioApp, HTMLButtonElement | null>>({
    ask: null,
    notes: null,
    amp: null,
  });

  const stopRiff = useCallback(() => {
    riffTimers.current.forEach((id) => window.clearTimeout(id));
    riffTimers.current = [];
    setPlayingRiffId(null);
  }, []);

  useEffect(() => {
    return () => {
      if (streamTimer.current) window.clearInterval(streamTimer.current);
      askAbortRef.current?.abort();
      stopRiff();
    };
  }, [stopRiff]);

  // Reset drag position when switching windows or shrinking to mobile sheet.
  useEffect(() => {
    setDragOffset({ x: 0, y: 0 });
  }, [activeApp]);

  // Focus input automatically when Ask Ayush opens.
  useEffect(() => {
    if (activeApp === 'ask') {
      const id = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(id);
    }
  }, [activeApp]);

  // Keep chat scrolled to newest reply.
  useEffect(() => {
    if (activeApp === 'ask') {
      feedEndRef.current?.scrollIntoView({ behavior: motionOff ? 'auto' : 'smooth', block: 'end' });
    }
  }, [messages, activeApp, motionOff]);

  // Global Cmd/Ctrl+K shortcut & Escape close (never steals Escape from mobile nav).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setActiveApp(activeApp === 'ask' ? null : 'ask');
        return;
      }
      if (event.key === 'Escape' && activeApp && !menuOpen) {
        const prev = activeApp;
        setActiveApp(null);
        dockButtons.current[prev]?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [activeApp, menuOpen, setActiveApp]);

  // Keyboard 1–6 plays guitar strings when the Amp window is open.
  useEffect(() => {
    if (activeApp !== 'amp') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      const idx = Number(event.key) - 1;
      if (idx >= 0 && idx < guitarStrings.length) {
        void triggerString(idx);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Live oscilloscope for the Guitar Amp window.
  useEffect(() => {
    if (activeApp !== 'amp') return;
    const canvas = scopeRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const buffer = new Uint8Array(128);
    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth || 320;
      const height = canvas.clientHeight || 64;
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Subtle studio grid line.
      ctx.strokeStyle = 'rgba(229, 244, 155, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();

      const analyser = getAnalyser();
      ctx.strokeStyle = '#e5f49b';
      ctx.lineWidth = 2;
      ctx.beginPath();

      if (analyser && !motionOff) {
        analyser.getByteTimeDomainData(buffer);
        const step = width / (buffer.length - 1);
        for (let i = 0; i < buffer.length; i++) {
          const v = (buffer[i] - 128) / 128;
          const y = height / 2 + v * (height * 0.42);
          if (i === 0) ctx.moveTo(0, y);
          else ctx.lineTo(i * step, y);
        }
      } else {
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
      }
      ctx.stroke();

      if (!motionOff) {
        raf = requestAnimationFrame(render);
      }
    };

    render();
    return () => cancelAnimationFrame(raf);
  }, [activeApp, motionOff]);

  const sendQuestion = useCallback(
    async (question: string) => {
      const cleaned = question.trim();
      if (!cleaned) return;
      if (streamTimer.current) {
        window.clearInterval(streamTimer.current);
        streamTimer.current = null;
      }
      askAbortRef.current?.abort();
      const controller = new AbortController();
      askAbortRef.current = controller;

      const userId = nextId.current++;
      const replyId = nextId.current++;
      const history = messagesRef.current.slice(-4).map((m) => ({
        role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
        text: m.text,
      }));

      setMessages((prev) => [
        ...prev,
        { id: userId, role: 'user', text: cleaned, displayed: cleaned },
      ]);
      setDraft('');
      setThinking(true);

      const answer = await askPortfolioRag(cleaned, {
        mode: humanMode,
        history,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setThinking(false);
      if (answer.source === 'llm') setLiveLlmActive(true);

      const instant = motionOff;
      setMessages((prev) => [
        ...prev,
        {
          id: replyId,
          role: 'ayush',
          text: answer.text,
          displayed: instant ? answer.text : '',
          source: answer.source,
          gate: answer.gate,
          retrieved: answer.retrieved,
          followUps: answer.followUps,
          actions: answer.actions,
        },
      ]);

      if (!instant) {
        const words = answer.text.split(' ');
        let cursor = 0;
        streamTimer.current = window.setInterval(() => {
          cursor = Math.min(words.length, cursor + 4);
          const slice = words.slice(0, cursor).join(' ');
          setMessages((prev) =>
            prev.map((msg) => (msg.id === replyId ? { ...msg, displayed: slice } : msg)),
          );
          if (cursor >= words.length && streamTimer.current) {
            window.clearInterval(streamTimer.current);
            streamTimer.current = null;
          }
        }, 28);
      }
    },
    [humanMode, motionOff],
  );

  const handleAction = (action: AskAction) => {
    if (action.type === 'scroll') {
      const el = document.querySelector(action.target);
      el?.scrollIntoView({ behavior: motionOff ? 'auto' : 'smooth', block: 'start' });
      if (window.matchMedia('(max-width: 760px)').matches) setActiveApp(null);
      return;
    }
    if (action.type === 'resume') {
      window.open(asset(action.target), '_blank', 'noopener,noreferrer');
      return;
    }
    if (action.type === 'intent') {
      onSelectIntent(action.target === 'build' ? 'build' : 'hire');
      document.querySelector('#opportunities')?.scrollIntoView({ behavior: motionOff ? 'auto' : 'smooth' });
      if (window.matchMedia('(max-width: 760px)').matches) setActiveApp(null);
      return;
    }
    if (action.type === 'window') {
      if (action.target.startsWith('notes:')) {
        setActiveNoteId(action.target.slice(6));
        setActiveApp('notes');
      } else if (action.target === 'amp' || action.target === 'ask' || action.target === 'notes') {
        setActiveApp(action.target);
      }
      return;
    }
    if (action.type === 'prompt') {
      setActiveApp('ask');
      sendQuestion(action.target);
    }
  };

  const triggerString = async (index: number, currentTone: AmpTone = tone) => {
    setPlucked((prev) => ({ ...prev, [index]: (prev[index] ?? 0) + 1 }));
    try {
      setAudioError(false);
      await playGuitarNote(index, currentTone);
    } catch {
      setAudioError(true);
    }
  };

  const toggleRiff = async (preset: RiffPreset) => {
    if (playingRiffId === preset.id) {
      stopRiff();
      return;
    }
    stopRiff();
    setTone(preset.tone);
    setPlayingRiffId(preset.id);
    setAudioError(false);

    const beatSec = 60 / preset.bpm;
    let maxEndMs = 0;

    try {
      for (const [stringIdx, offset, beatDelay, dur] of preset.notes) {
        const delaySec = beatDelay * beatSec;
        await playGuitarNote(stringIdx, preset.tone, offset, dur, delaySec);
        const visualTimer = window.setTimeout(() => {
          setPlucked((prev) => ({ ...prev, [stringIdx]: (prev[stringIdx] ?? 0) + 1 }));
        }, Math.round(delaySec * 1000));
        riffTimers.current.push(visualTimer);
        maxEndMs = Math.max(maxEndMs, Math.round((delaySec + dur) * 1000));
      }
      const endTimer = window.setTimeout(() => setPlayingRiffId(null), maxEndMs + 80);
      riffTimers.current.push(endTimer);
    } catch {
      setAudioError(true);
      stopRiff();
    }
  };

  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (window.matchMedia('(max-width: 760px)').matches) return;
    if ((event.target as HTMLElement).closest('button')) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragState.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: dragOffset.x,
      originY: dragOffset.y,
    };
  };

  const onDragMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragState.current) return;
    const dx = event.clientX - dragState.current.startX;
    const dy = event.clientY - dragState.current.startY;
    const maxX = Math.max(120, window.innerWidth * 0.34);
    const maxY = Math.max(80, window.innerHeight * 0.25);
    setDragOffset({
      x: Math.max(-maxX, Math.min(maxX, dragState.current.originX + dx)),
      y: Math.max(-maxY, Math.min(40, dragState.current.originY + dy)),
    });
  };

  const endDrag = () => {
    dragState.current = null;
  };

  const onSubmitChat = (event: FormEvent) => {
    event.preventDefault();
    sendQuestion(draft);
  };

  const currentNote = fieldNotes.find((n) => n.id === activeNoteId) ?? fieldNotes[0];

  const toggleApp = (app: StudioApp) => {
    setExplorerOpen(false);
    setActiveApp(activeApp === app ? null : app);
  };

  const jumpToToy = (selector: string) => {
    setExplorerOpen(false);
    setActiveApp(null);
    document.querySelector(selector)?.scrollIntoView({ behavior: motionOff ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <>
      {activeApp && (
        <div
          className="dock-backdrop"
          aria-hidden="true"
          onClick={() => setActiveApp(null)}
        />
      )}

      {activeApp && (
        <section
          className={`studio-window studio-window-${activeApp}`}
          role="dialog"
          aria-modal="false"
          aria-label={
            activeApp === 'ask'
              ? 'Ask Riff interactive assistant'
              : activeApp === 'notes'
                ? 'Ayush Field Notes'
                : 'Signal Guitar Amp'
          }
          style={{
            transform: `translate3d(calc(-50% + ${dragOffset.x}px), ${dragOffset.y}px, 0)`,
          }}
        >
          <div
            className="sw-header"
            onPointerDown={startDrag}
            onPointerMove={onDragMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onDoubleClick={() => setDragOffset({ x: 0, y: 0 })}
          >
            <div className="sw-title">
              <span className="sw-dot" aria-hidden="true" />
              <strong>
                {activeApp === 'ask'
                  ? 'Riff'
                  : activeApp === 'notes'
                    ? 'Field Notes'
                    : 'Signal Amp'}
              </strong>
              <span className="sw-subtitle">
                {activeApp === 'ask'
                  ? liveLlmActive
                    ? 'My RAG + LLM · Guardrailed'
                    : 'My Hybrid RAG · Guardrailed'
                  : activeApp === 'notes'
                    ? `${fieldNotes.length} notes · Pune`
                    : 'Web Audio rig'}
              </span>
            </div>
            <div className="sw-header-right">
              <span className="sw-grip" aria-hidden="true" title="Drag window">
                <GripHorizontal size={16} />
              </span>
              <button
                type="button"
                className="sw-close"
                aria-label="Close studio window"
                onClick={() => {
                  const prev = activeApp;
                  setActiveApp(null);
                  dockButtons.current[prev]?.focus();
                }}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {activeApp === 'ask' && (
            <div className="sw-ask">
              <div className="sw-ask-controls">
                <div className="sw-lens-bar" role="group" aria-label="Choose perspective">
                  {(['recruiter', 'client', 'human'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={lens === mode}
                      onClick={() => setLens(mode)}
                    >
                      {mode === 'recruiter'
                        ? 'Recruiter'
                        : mode === 'client'
                          ? 'Client'
                          : 'Curious'}
                    </button>
                  ))}
                </div>
                <div className="sw-human-toggle" role="group" aria-label="Humanize response style">
                  <button
                    type="button"
                    aria-pressed={humanMode === 'human'}
                    onClick={() => setHumanMode('human')}
                  >
                    Human
                  </button>
                  <button
                    type="button"
                    aria-pressed={humanMode === 'brief'}
                    onClick={() => setHumanMode('brief')}
                  >
                    Brief
                  </button>
                </div>
              </div>

              <div className="sw-feed" aria-live="polite">
                {messages.map((msg, idx) => {
                  const isLatest = idx === messages.length - 1;
                  const doneStreaming = msg.displayed.length >= msg.text.length;
                  return (
                    <div key={msg.id} className={`sw-msg sw-msg-${msg.role}`}>
                      <div className={`sw-bubble ${msg.source === 'guardrail' ? 'is-guardrail' : ''}`}>
                        {msg.displayed.split('\n').map((line, i) => (
                          <p key={i}>{line || '\u00A0'}</p>
                        ))}
                      </div>
                      {msg.role === 'ayush' && msg.retrieved && msg.retrieved.length > 0 && doneStreaming && (
                        <details className="sw-rag-sources">
                          <summary>
                            RAG sources ({msg.retrieved.length}) · {msg.source === 'llm' ? 'LLM' : 'Grounded'} · Gate PASS
                          </summary>
                          <ul>
                            {msg.retrieved.map((src) => (
                              <li key={src.id}>
                                <strong>{src.title}</strong>
                                <span>RRF {src.rrf} (BM25 {src.lex} · Vec {src.sem})</span>
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                      {msg.actions && msg.actions.length > 0 && doneStreaming && (
                        <div className="sw-actions">
                          {msg.actions.map((action) => (
                            <button
                              key={action.label}
                              type="button"
                              className="sw-action-btn"
                              onClick={() => handleAction(action)}
                            >
                              {action.label} <ArrowUpRight size={13} aria-hidden="true" />
                            </button>
                          ))}
                        </div>
                      )}
                      {isLatest && msg.role === 'ayush' && msg.followUps && doneStreaming && (
                        <div className="sw-chips">
                          {msg.followUps.map((q) => (
                            <button
                              key={q}
                              type="button"
                              className="sw-chip"
                              onClick={() => void sendQuestion(q)}
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
                {thinking && (
                  <div className="sw-msg sw-msg-ayush">
                    <div className="sw-bubble sw-thinking">Riff is searching my RAG…</div>
                  </div>
                )}
                <div ref={feedEndRef} />
              </div>

              <div className="sw-starters" aria-label="Suggested questions">
                {starterPrompts[lens].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="sw-starter"
                    onClick={() => sendQuestion(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <form className="sw-input-row" onSubmit={onSubmitChat}>
                <input
                  ref={inputRef}
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Ask Riff about SpurQLabs, projects, hiring, guitar…"
                  aria-label="Ask Riff a question"
                  maxLength={200}
                />
                <button type="submit" aria-label="Send question" disabled={!draft.trim()}>
                  <Send size={15} aria-hidden="true" />
                </button>
              </form>
            </div>
          )}

          {activeApp === 'notes' && (
            <div className="sw-notes">
              <aside className="sw-note-list" aria-label="Field notes list">
                {fieldNotes.map((note) => (
                  <button
                    key={note.id}
                    type="button"
                    className={note.id === currentNote.id ? 'is-active' : undefined}
                    aria-current={note.id === currentNote.id ? 'true' : undefined}
                    onClick={() => setActiveNoteId(note.id)}
                  >
                    <span className="sw-note-file">{note.filename}</span>
                    <span className="sw-note-meta">
                      {note.tag} · {note.readTime}
                    </span>
                  </button>
                ))}
              </aside>
              <article className="sw-note-body">
                <div className="sw-note-kicker">
                  <span>{currentNote.tag}</span>
                  <span>{currentNote.readTime} read</span>
                </div>
                <h3>{currentNote.title}</h3>
                <p className="sw-note-summary">{currentNote.summary}</p>
                {currentNote.body.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
                <div className="sw-note-footer">
                  <button
                    type="button"
                    className="sw-action-btn"
                    onClick={() => {
                      setActiveApp('ask');
                      sendQuestion(currentNote.askPrompt);
                    }}
                  >
                    Ask me about this <ArrowUpRight size={14} aria-hidden="true" />
                  </button>
                </div>
              </article>
            </div>
          )}

          {activeApp === 'amp' && (
            <div className="sw-amp">
              <div className="sw-scope-wrap">
                <canvas ref={scopeRef} className="sw-scope" aria-hidden="true" />
                <div className="sw-tone-bar" role="group" aria-label="Amp channel">
                  {(['clean', 'blues', 'metal'] as const).map((channel) => (
                    <button
                      key={channel}
                      type="button"
                      aria-pressed={tone === channel}
                      onClick={() => setTone(channel)}
                    >
                      {channel === 'clean' ? 'Clean' : channel === 'blues' ? 'Blues Crunch' : 'High-Gain Metal'}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className="sw-fretboard"
                aria-label="Playable guitar strings — tap, press keys 1 to 6, or drag across to strum"
                onPointerDown={() => {
                  strumming.current = true;
                }}
                onPointerUp={() => {
                  strumming.current = false;
                }}
                onPointerLeave={() => {
                  strumming.current = false;
                }}
              >
                {guitarStrings.map((string, idx) => (
                  <button
                    key={string.name}
                    type="button"
                    className={`sw-string ${plucked[idx] ? 'is-active' : ''}`}
                    aria-label={`Pluck ${string.name} string (key ${string.keyHint})`}
                    onPointerDown={() => void triggerString(idx)}
                    onPointerEnter={() => {
                      if (strumming.current) void triggerString(idx);
                    }}
                  >
                    <span className="sw-string-note">{string.note}</span>
                    <span
                      key={plucked[idx] ?? 0}
                      className={`sw-string-wire ${plucked[idx] ? 'is-ringing' : ''}`}
                      style={{ height: `${Math.max(1.2, 2.8 - idx * 0.3)}px` }}
                      aria-hidden="true"
                    />
                    <kbd className="sw-key-hint" aria-hidden="true">
                      {string.keyHint}
                    </kbd>
                  </button>
                ))}
              </div>

              <div className="sw-riffs">
                <span className="sw-riffs-label">
                  <Volume2 size={14} aria-hidden="true" /> Play a riff
                </span>
                <div className="sw-riff-grid">
                  {riffPresets.map((preset) => {
                    const active = playingRiffId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        className={`sw-riff-btn ${active ? 'is-playing' : ''}`}
                        aria-pressed={active}
                        onClick={() => void toggleRiff(preset)}
                      >
                        <span>
                          <strong>{preset.name}</strong>
                          <small>{preset.subtitle}</small>
                        </span>
                        {active ? <Square size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
                {audioError && (
                  <p className="sw-amp-error" role="status">
                    Audio is blocked in this browser tab. Try tapping a string directly.
                  </p>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {showAllToast && (
        <div className="dock-toast" role="status" aria-live="polite">
          <span>5/5 Studio toys unlocked. Officially more thorough than most code reviews.</span>
          <button type="button" aria-label="Dismiss notification" onClick={() => setShowAllToast(false)}>
            <X size={13} aria-hidden="true" />
          </button>
        </div>
      )}

      {explorerOpen && !activeApp && (
        <div className="dock-explorer-pop" role="dialog" aria-label="Interactive studio checklist">
          <div className="dock-explorer-head">
            <strong>Studio toys ({explored.size}/{toyChecklist.length})</strong>
            <button type="button" aria-label="Close checklist" onClick={() => setExplorerOpen(false)}>
              <X size={14} aria-hidden="true" />
            </button>
          </div>
          <ul>
            {toyChecklist.map((toy) => {
              const done = explored.has(toy.id);
              return (
                <li key={toy.id}>
                  <button type="button" className={done ? 'is-done' : undefined} onClick={() => jumpToToy(toy.selector)}>
                    <span className="dock-exp-check" aria-hidden="true">{done && <Check size={11} />}</span>
                    <span>{toy.label}</span>
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <aside className="studio-dock" aria-label="Interactive studio dock">
        <button
          ref={(el) => {
            dockButtons.current.ask = el;
          }}
          type="button"
          className={`dock-item dock-item-primary ${activeApp === 'ask' ? 'is-open' : ''}`}
          aria-pressed={activeApp === 'ask'}
          onClick={() => toggleApp('ask')}
        >
          <MessageSquareText size={16} aria-hidden="true" />
          <span>Ask Riff</span>
          <kbd className="dock-kbd" aria-hidden="true">
            ⌘K
          </kbd>
        </button>

        <button
          ref={(el) => {
            dockButtons.current.notes = el;
          }}
          type="button"
          className={`dock-item ${activeApp === 'notes' ? 'is-open' : ''}`}
          aria-pressed={activeApp === 'notes'}
          onClick={() => toggleApp('notes')}
        >
          <BookOpen size={16} aria-hidden="true" />
          <span>Notes</span>
        </button>

        <button
          ref={(el) => {
            dockButtons.current.amp = el;
          }}
          type="button"
          className={`dock-item ${activeApp === 'amp' ? 'is-open' : ''}`}
          aria-pressed={activeApp === 'amp'}
          onClick={() => toggleApp('amp')}
        >
          <Music2 size={16} aria-hidden="true" />
          <span>Amp</span>
          {playingRiffId && <span className="dock-live-dot" aria-label="Playing audio" />}
        </button>

        <button
          type="button"
          className={`dock-item dock-explorer-btn ${explorerOpen ? 'is-open' : ''}`}
          aria-expanded={explorerOpen}
          aria-label={`Interactive studio checklist: ${explored.size} of ${toyChecklist.length} tried`}
          onClick={() => {
            setActiveApp(null);
            setExplorerOpen((prev) => !prev);
          }}
        >
          <Compass size={15} aria-hidden="true" />
          <span>{explored.size}/{toyChecklist.length}</span>
        </button>

        <span className="dock-divider" aria-hidden="true" />

        <a
          className="dock-item dock-link"
          href="#contact"
          onClick={() => {
            setExplorerOpen(false);
            setActiveApp(null);
          }}
        >
          <span>Contact</span>
          <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </aside>
    </>
  );
}
