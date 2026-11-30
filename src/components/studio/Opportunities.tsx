import { useState } from 'react';
import { ArrowUpRight, Check, Code2, Layers, Workflow } from 'lucide-react';
import { asset } from '@/lib/asset';
import './opportunities.css';

const buildServices = [
  { id: 'websites', label: 'Websites & landing pages', icon: Code2 },
  { id: 'webapps', label: 'Full-stack web applications', icon: Layers },
  { id: 'ai', label: 'AI integrations & automation', icon: Workflow },
] as const;

export default function Opportunities({
  intent,
  setIntent,
  onDiscussProject,
}: {
  intent: 'hire' | 'build';
  setIntent: (intent: 'hire' | 'build') => void;
  onDiscussProject?: (selected: string[]) => void;
}) {
  const [selected, setSelected] = useState<string[]>(['Websites & landing pages']);

  const toggleService = (label: string) => {
    setSelected((prev) => (prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]));
  };

  return (
    <section id="opportunities" className="opportunities">
      <div className="wrap">
        <div className="opportunity-heading" data-reveal="rise" data-scroll3d="heading">
          <p>For teams and freelance clients</p>
          <h2>Let’s work<br />together.</h2>
        </div>
        <div className="opportunity-layout">
          <div className="intent-options" data-reveal="stagger" role="group" aria-label="What brings you here?">
            <button type="button" aria-pressed={intent === 'hire'} onClick={() => setIntent('hire')}>
              <span>I’m hiring an engineer</span>
              <ArrowUpRight aria-hidden="true" />
            </button>
            <button type="button" aria-pressed={intent === 'build'} onClick={() => setIntent('build')}>
              <span>I have a project in mind</span>
              <ArrowUpRight aria-hidden="true" />
            </button>
          </div>
          <div className="intent-content" data-reveal="slide-right" key={intent} aria-live="polite">
            {intent === 'hire' ? (
              <>
                <h3>Backend &amp; AI.<br />Hands-on experience.</h3>
                <p>
                  I’m looking for software engineering roles in backend and AI systems. I’ve worked on agent
                  workflows, secure APIs, multi-tenant data, and incident investigation. At Anchorlit, I also
                  delivered client applications from requirements through deployment and maintenance.
                </p>
                <div className="intent-proof">
                  <span>SpurQLabs</span>
                  <span>Anchorlit</span>
                  <span>Graduating 2027</span>
                </div>
                <div className="intent-links">
                  <a className="round-link dark-button" href={asset('resume_ayush.pdf')} target="_blank" rel="noreferrer">
                    View my résumé <ArrowUpRight size={18} />
                  </a>
                  <a href="#experience">Explore my experience</a>
                </div>
              </>
            ) : (
              <>
                <h3>Need a website?<br />Let’s build it.</h3>
                <p>
                  I take on business websites, custom web applications, and AI integrations. Pick what you’re
                  planning below, and I’ll help you scope it and ship it online.
                </p>
                <ul className="service-list" aria-label="Select services you need">
                  {buildServices.map(({ id, label, icon: Icon }) => {
                    const active = selected.includes(label);
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          className="service-toggle"
                          aria-pressed={active}
                          onClick={() => toggleService(label)}
                        >
                          {active ? <Check size={16} aria-hidden="true" /> : <Icon size={16} aria-hidden="true" />}
                          <span>{label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <div className="intent-links">
                  <a
                    className="round-link dark-button"
                    href="#contact"
                    onClick={() => onDiscussProject?.(selected)}
                  >
                    Discuss your project <ArrowUpRight size={18} />
                  </a>
                  <a href="#projects">See what I’ve built</a>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
