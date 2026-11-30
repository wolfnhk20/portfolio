import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, RotateCw } from 'lucide-react';
import { skillOrbitNodes, type SkillGroupName } from './studioData';
import './skill-orbit.css';

interface ProjectedNode {
  index: number;
  sx: number;
  sy: number;
  sz: number;
  scale: number;
  w: number;
  h: number;
}

const groupEdges: Array<[number, number]> = [];
for (let i = 0; i < skillOrbitNodes.length; i++) {
  for (let j = i + 1; j < skillOrbitNodes.length; j++) {
    if (skillOrbitNodes[i].group === skillOrbitNodes[j].group) {
      groupEdges.push([i, j]);
    }
  }
}

// Evenly distribute nodes on a unit sphere via golden-angle Fibonacci lattice.
const basePoints = skillOrbitNodes.map((_, idx) => {
  const n = skillOrbitNodes.length;
  const y = 1 - (idx / (n - 1)) * 2;
  const radius = Math.sqrt(Math.max(0, 1 - y * y));
  const theta = Math.PI * (3 - Math.sqrt(5)) * idx;
  return {
    x: Math.cos(theta) * radius,
    y,
    z: Math.sin(theta) * radius,
  };
});

export default function SkillOrbit3D({
  paused,
  selectedLabel,
  onSelectLabel,
  onExplore,
}: {
  paused: boolean;
  selectedLabel: string;
  onSelectLabel: (label: string) => void;
  onExplore?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const selectedRef = useRef(selectedLabel);
  const selectCallbackRef = useRef(onSelectLabel);
  const exploreRef = useRef(onExplore);
  selectedRef.current = selectedLabel;
  selectCallbackRef.current = onSelectLabel;
  exploreRef.current = onExplore;

  const [filterGroup, setFilterGroup] = useState<'All' | SkillGroupName>('All');
  const filterRef = useRef(filterGroup);
  filterRef.current = filterGroup;

  const rotRef = useRef({ x: 0.24, y: 0.4, vx: 0.0005, vy: 0.0042 });
  const hitBoxesRef = useRef<ProjectedNode[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let frame = 0;
    let last = performance.now();
    let visible = true;
    const drag = { active: false, startX: 0, startY: 0, lastX: 0, lastY: 0, dist: 0 };

    const draw = () => {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const sphereRadius = Math.min(width, height) * 0.29;
      const { x: rx, y: ry } = rotRef.current;
      const cosX = Math.cos(rx), sinX = Math.sin(rx);
      const cosY = Math.cos(ry), sinY = Math.sin(ry);

      // Subtle latitude ring guides so the 3D sphere volume reads immediately.
      ctx.save();
      ctx.strokeStyle = 'rgba(32, 37, 28, 0.07)';
      ctx.lineWidth = 1;
      for (const tilt of [0.32, 0.96]) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, sphereRadius * 1.08, sphereRadius * 1.08 * tilt, -0.18, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      const projected: ProjectedNode[] = basePoints.map((pt, index) => {
        const x1 = pt.x * cosY + pt.z * sinY;
        const z1 = -pt.x * sinY + pt.z * cosY;
        const y2 = pt.y * cosX - z1 * sinX;
        const z2 = pt.y * sinX + z1 * cosX;

        const perspective = 3.4 / (3.4 - z2);
        const sx = cx + x1 * sphereRadius * perspective;
        const sy = cy + y2 * sphereRadius * perspective;
        const label = skillOrbitNodes[index].label;
        const fontSize = Math.round(Math.max(10.5, Math.min(14.5, 11.5 * perspective)));
        ctx.font = `600 ${fontSize}px Manrope, sans-serif`;
        const w = ctx.measureText(label).width + 20 * perspective;
        const h = 26 * perspective;
        return { index, sx, sy, sz: z2, scale: perspective, w, h };
      });

      // Draw soft 3D constellation edges within matching groups.
      for (const [aIdx, bIdx] of groupEdges) {
        const a = projected[aIdx];
        const b = projected[bIdx];
        const nodeGroup = skillOrbitNodes[aIdx].group;
        const activeGroup = filterRef.current;
        const highlighted = activeGroup === 'All' || activeGroup === nodeGroup;
        const avgDepth = (a.sz + b.sz) * 0.5;
        const alpha = highlighted ? Math.max(0.05, 0.13 + avgDepth * 0.08) : 0.025;
        ctx.strokeStyle =
          activeGroup !== 'All' && highlighted
            ? `rgba(35, 72, 255, ${(alpha * 1.7).toFixed(3)})`
            : `rgba(32, 37, 28, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }

      // Depth-sort back-to-front for crisp painter's order.
      projected.sort((a, b) => a.sz - b.sz);
      hitBoxesRef.current = projected;

      for (const item of projected) {
        const node = skillOrbitNodes[item.index];
        const isSelected = node.label === selectedRef.current;
        const isFilteredOut = filterRef.current !== 'All' && node.group !== filterRef.current;
        const depthT = Math.max(0, Math.min(1, (item.sz + 1) * 0.5));
        const alpha = isFilteredOut ? 0.25 : 0.42 + depthT * 0.58;

        ctx.save();
        ctx.globalAlpha = alpha;
        const rxBox = item.sx - item.w / 2;
        const ryBox = item.sy - item.h / 2;
        const radius = item.h / 2;

        ctx.beginPath();
        ctx.roundRect(rxBox, ryBox, item.w, item.h, radius);
        if (isSelected) {
          ctx.fillStyle = '#2348ff';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#e5f49b';
          ctx.stroke();
        } else {
          ctx.fillStyle = depthT > 0.55 ? '#ffffff' : '#e8ebdf';
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle = 'rgba(32, 37, 28, 0.22)';
          ctx.stroke();
        }

        const fontSize = Math.round(Math.max(10.5, Math.min(14.5, 11.5 * item.scale)));
        ctx.font = `600 ${fontSize}px Manrope, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isSelected ? '#ffffff' : '#20251c';
        ctx.fillText(node.label, item.sx, item.sy + 0.5);
        ctx.restore();
      }
    };

    const tick = (now: number) => {
      frame = 0;
      if (paused || !visible || document.hidden) return;
      const dt = Math.min(now - last, 64);
      last = now;
      if (!drag.active) {
        rotRef.current.y += rotRef.current.vy * (dt / 16);
        rotRef.current.x = Math.max(-0.85, Math.min(0.85, rotRef.current.x + rotRef.current.vx * (dt / 16)));
        // Relax back toward gentle ambient spin.
        const settle = Math.pow(0.95, dt / 16);
        rotRef.current.vy = 0.0042 + (rotRef.current.vy - 0.0042) * settle;
        rotRef.current.vx *= settle;
      }
      draw();
      frame = requestAnimationFrame(tick);
    };

    const resume = () => {
      if (!frame && !paused && visible && !document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const resize = new ResizeObserver(([entry]) => {
      width = entry.contentRect.width;
      height = entry.contentRect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
      resume();
    });
    resize.observe(canvas);

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      resume();
    });
    observer.observe(canvas);

    let lastScrollY = window.scrollY;
    const onScroll = () => {
      const dy = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
      if (!paused && visible && !drag.active) {
        rotRef.current.vy = Math.max(-0.045, Math.min(0.045, rotRef.current.vy + dy * 0.00018));
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      drag.active = true;
      drag.startX = event.clientX;
      drag.startY = event.clientY;
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      drag.dist = 0;
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        /* Ignore */
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!drag.active) return;
      const dx = event.clientX - drag.lastX;
      const dy = event.clientY - drag.lastY;
      drag.dist += Math.hypot(dx, dy);
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      rotRef.current.y += dx * 0.008;
      rotRef.current.x = Math.max(-0.85, Math.min(0.85, rotRef.current.x + dy * 0.007));
      rotRef.current.vy = dx * 0.006;
      rotRef.current.vx = dy * 0.005;
      if (paused) draw();
    };

    const onPointerUp = (event: PointerEvent) => {
      if (!drag.active) return;
      drag.active = false;
      try {
        if (canvas.hasPointerCapture(event.pointerId)) {
          canvas.releasePointerCapture(event.pointerId);
        }
      } catch {
        /* Ignore */
      }

      if (drag.dist < 7) {
        const rect = canvas.getBoundingClientRect();
        const px = event.clientX - rect.left;
        const py = event.clientY - rect.top;
        // Hit-test front-to-back.
        const boxes = hitBoxesRef.current;
        for (let i = boxes.length - 1; i >= 0; i--) {
          const b = boxes[i];
          if (px >= b.sx - b.w / 2 - 4 && px <= b.sx + b.w / 2 + 4 && py >= b.sy - b.h / 2 - 4 && py <= b.sy + b.h / 2 + 4) {
            selectCallbackRef.current(skillOrbitNodes[b.index].label);
            exploreRef.current?.();
            draw();
            return;
          }
        }
      } else {
        exploreRef.current?.();
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', () => { drag.active = false; });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', resume);
    draw();
    resume();

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [paused]);

  const activeNode = skillOrbitNodes.find((n) => n.label === selectedLabel) ?? skillOrbitNodes[0];

  return (
    <div className="skill-orbit-shell" data-scroll3d="card">
      <div className="skill-orbit-stage">
        <div className="skill-orbit-topbar">
          <div className="skill-orbit-filters" role="group" aria-label="Filter 3D skill orbit">
            {(['All', 'Backend', 'AI Systems', 'Data & Cloud', 'Frontend & QA'] as const).map((group) => (
              <button
                key={group}
                type="button"
                aria-pressed={filterGroup === group}
                onClick={() => {
                  setFilterGroup(group);
                  if (group !== 'All') {
                    const match = skillOrbitNodes.find((n) => n.group === group);
                    if (match) onSelectLabel(match.label);
                  }
                  onExplore?.();
                }}
              >
                {group}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="skill-orbit-spin"
            onClick={() => {
              rotRef.current.vy += 0.032;
              onExplore?.();
            }}
            aria-label="Spin 3D skill sphere"
          >
            <RotateCw size={13} aria-hidden="true" /> Spin 3D
          </button>
        </div>

        <canvas
          ref={canvasRef}
          className="skill-orbit-canvas"
          aria-label="Interactive 3D skill orbit — drag to rotate or click a skill node"
        />

        <p className="skill-orbit-hint">Drag the 3D sphere to orbit · click any tool to inspect where I’ve used it</p>
      </div>

      <div className="skill-orbit-detail" aria-live="polite">
        <span className="skill-orbit-badge">{activeNode.group}</span>
        <h3>{activeNode.label}</h3>
        <p>{activeNode.note}</p>
        <a className="skill-orbit-jump" href={activeNode.jumpTo}>
          See it in {activeNode.jumpTo === '#projects' ? 'projects' : 'experience'} <ArrowUpRight size={15} aria-hidden="true" />
        </a>

        <div className="skill-orbit-pills" aria-label="Quick select skill">
          {skillOrbitNodes.map((node) => (
            <button
              key={node.label}
              type="button"
              className={node.label === activeNode.label ? 'is-active' : undefined}
              onClick={() => {
                onSelectLabel(node.label);
                onExplore?.();
              }}
            >
              {node.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
