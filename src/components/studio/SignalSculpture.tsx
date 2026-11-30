import { useEffect, useRef } from 'react';
import { getAnalyser } from './guitarAudio';
import { sculptureModes } from './studioData';

/** Procedural 3D sculpture on 2D canvas: adaptive 60fps drag-to-spin inertia, 4 morphable shapes, scroll & audio reactive. */
export default function SignalSculpture({
  paused,
  mode = 0,
  onCycleMode,
  onInteract,
}: {
  paused: boolean;
  mode?: number;
  onCycleMode?: () => void;
  onInteract?: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef(mode);
  const pulseRef = useRef(0);
  const cycleRef = useRef(onCycleMode);
  const interactRef = useRef(onInteract);
  cycleRef.current = onCycleMode;
  interactRef.current = onInteract;

  useEffect(() => {
    if (modeRef.current !== mode) {
      modeRef.current = mode;
      pulseRef.current = 1;
    }
  }, [mode]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let size = 0;
    let frame = 0;
    let last = 0;
    let nextFrame = 0;
    let phase = 0.4;
    let visible = true;

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const spin = { yaw: 0, pitch: 0, vx: 0, vy: 0, scrollTarget: 0, scrollCurrent: 0 };
    const drag = { active: false, startX: 0, startY: 0, lastX: 0, lastY: 0, dist: 0 };
    const audioBuf = new Uint8Array(64);
    let audioLevel = 0;

    // Reuse geometry buffers: no thousands of point objects or repeated trig per frame.
    const mobile = window.matchMedia('(max-width: 760px)').matches;
    const ringCount = mobile ? 64 : 128;
    const segments = mobile ? 28 : 44;

    const phiCos = Float32Array.from({ length: segments + 1 }, (_, j) => Math.cos((j / segments) * Math.PI * 2));
    const phiSin = Float32Array.from({ length: segments + 1 }, (_, j) => Math.sin((j / segments) * Math.PI * 2));
    const rings = Array.from({ length: ringCount }, (_, i) => {
      const theta = (i / ringCount) * Math.PI * 2;
      return {
        index: i,
        theta,
        cos: Math.cos(theta),
        sin: Math.sin(theta),
        depth: 0,
        points: new Float32Array((segments + 1) * 2),
      };
    });

    const projectRings = (
      spec: (typeof sculptureModes)[number],
      pitch: number,
      yaw: number,
      roll: number,
      scale: number,
      center: number,
    ) => {
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cr = Math.cos(roll), sr = Math.sin(roll);

      const rotPoint = (px: number, py: number, pz: number) => {
        const x1 = px * cy + pz * sy;
        const z1 = -px * sy + pz * cy;
        const y2 = py * cp - z1 * sp;
        const z2 = py * sp + z1 * cp;
        const x3 = x1 * cr - y2 * sr;
        const y3 = x1 * sr + y2 * cr;
        return [x3, y3, z2] as const;
      };

      if (spec.kind === 'torus') {
        const zx = (cp * sy * cr + sp * sr) * scale;
        const zy = (cp * sy * sr - sp * cr) * scale;
        const zd = cp * cy;
        for (const ring of rings) {
          const radius = 1.1 + Math.sin(ring.theta * spec.lobes + phase) * (spec.radiusAmp + audioLevel * 0.14);
          const tube = spec.tubeBase + audioLevel * 0.12 + Math.sin(ring.theta * spec.tubeWave + phase) * 0.08;
          const xx = ring.cos * cy + ring.sin * sp * sy;
          const yy = ring.sin * cp;
          const rx = (xx * cr - yy * sr) * scale;
          const ry = (xx * sr + yy * cr) * scale;
          const rd = -ring.cos * sy + ring.sin * sp * cy;
          ring.depth = radius * rd;
          for (let j = 0; j <= segments; j++) {
            const r = radius + tube * phiCos[j];
            const z = tube * phiSin[j];
            const perspective = 4.5 / (4.5 - r * rd - z * zd);
            ring.points[j * 2] = center + (r * rx + z * zx) * perspective;
            ring.points[j * 2 + 1] = center + (r * ry + z * zy) * perspective;
          }
        }
        return;
      }

      if (spec.kind === 'knot') {
        const knotPoint = (t: number) => {
          const ct = Math.cos(t), st = Math.sin(t);
          const c3 = Math.cos(3 * t + phase * 0.4), s3 = Math.sin(3 * t + phase * 0.4);
          const c2 = Math.cos(2 * t), s2 = Math.sin(2 * t);
          return [
            0.52 * (s2 + 1.55 * ct),
            0.52 * (c2 - 1.55 * st),
            0.58 * -s3,
            0.52 * (2 * c2 - 1.55 * st),
            0.52 * (-2 * s2 - 1.55 * ct),
            0.58 * (-3 * c3),
          ] as const;
        };

        for (const ring of rings) {
          const [cx, cy0, cz, tx0, ty0, tz0] = knotPoint(ring.theta);
          const tLen = Math.hypot(tx0, ty0, tz0) || 1;
          const tx = tx0 / tLen, ty = ty0 / tLen, tz = tz0 / tLen;
          let nx = -ty, ny = tx, nz = 0;
          const nLen = Math.hypot(nx, ny, nz) || 1;
          if (nLen < 0.05) { nx = 0; ny = -tz; nz = ty; }
          const nL = Math.hypot(nx, ny, nz) || 1;
          nx /= nL; ny /= nL; nz /= nL;
          const bx = ty * nz - tz * ny;
          const by = tz * nx - tx * nz;
          const bz = tx * ny - ty * nx;

          const [, , centerDepth] = rotPoint(cx, cy0, cz);
          ring.depth = centerDepth;
          const tubeR = spec.tubeBase + audioLevel * 0.08;

          for (let j = 0; j <= segments; j++) {
            const ox = (nx * phiCos[j] + bx * phiSin[j]) * tubeR;
            const oy = (ny * phiCos[j] + by * phiSin[j]) * tubeR;
            const oz = (nz * phiCos[j] + bz * phiSin[j]) * tubeR;
            const [rx, ry, rz] = rotPoint(cx + ox, cy0 + oy, cz + oz);
            const perspective = 4.5 / (4.5 - rz);
            ring.points[j * 2] = center + rx * scale * perspective;
            ring.points[j * 2 + 1] = center + ry * scale * perspective;
          }
        }
        return;
      }

      const perGimbal = Math.floor(ringCount / 3);
      for (const ring of rings) {
        const gIdx = Math.min(2, Math.floor(ring.index / perGimbal));
        const localT = ((ring.index % perGimbal) / perGimbal) * Math.PI * 2;
        const gTilt = gIdx * (Math.PI / 3) + phase * (0.45 + gIdx * 0.15);
        const gRoll = gIdx * 0.9 + phase * 0.25;
        const major = 0.95 + gIdx * 0.18;
        const tube = spec.tubeBase + audioLevel * 0.06;

        const ca = Math.cos(localT), sa = Math.sin(localT);
        const cg = Math.cos(gTilt), sg = Math.sin(gTilt);
        const crg = Math.cos(gRoll), srg = Math.sin(gRoll);

        const lx = major * ca;
        const ly = major * sa;
        const gx = lx * crg - ly * cg * srg;
        const gy = lx * srg + ly * cg * crg;
        const gz = ly * sg;

        const rnx = ca * crg - sa * cg * srg;
        const rny = ca * srg + sa * cg * crg;
        const rnz = sa * sg;
        const pnx = srg * sg;
        const pny = -crg * sg;
        const pnz = cg;

        const [, , centerDepth] = rotPoint(gx, gy, gz);
        ring.depth = centerDepth;

        for (let j = 0; j <= segments; j++) {
          const ox = (rnx * phiCos[j] + pnx * phiSin[j]) * tube;
          const oy = (rny * phiCos[j] + pny * phiSin[j]) * tube;
          const oz = (rnz * phiCos[j] + pnz * phiSin[j]) * tube;
          const [rx, ry, rz] = rotPoint(gx + ox, gy + oy, gz + oz);
          const perspective = 4.5 / (4.5 - rz);
          ring.points[j * 2] = center + rx * scale * perspective;
          ring.points[j * 2 + 1] = center + ry * scale * perspective;
        }
      }
    };

    const draw = () => {
      if (!size) return;
      const spec = sculptureModes[modeRef.current % sculptureModes.length];
      ctx.clearRect(0, 0, size, size);
      const kick = pulseRef.current * 0.15;
      const pitch = 0.83 + pointer.y * 0.32 + spin.pitch + spin.scrollCurrent * 0.3 + Math.sin(phase * 0.4) * 0.11 + kick;
      const yaw = -0.42 + pointer.x * 0.45 + spin.yaw + spin.scrollCurrent * 0.82 + kick * 0.65;
      const roll = -0.46 + Math.sin(phase * 0.3) * 0.1;
      const scale = size * (0.25 + kick * 0.08 + audioLevel * 0.05 - Math.min(0.03, spin.scrollCurrent * 0.015));
      const center = size / 2;

      const energy = Math.min(1, audioLevel * 1.4 + (drag.active ? 0.45 : 0) + Math.min(0.45, Math.hypot(spin.vx, spin.vy) * 6));
      if (energy > 0.04) {
        const halo = ctx.createRadialGradient(center, center, size * 0.06, center, center, size * 0.46);
        halo.addColorStop(0, `rgba(35, 72, 255, ${(0.16 * energy).toFixed(3)})`);
        halo.addColorStop(1, 'rgba(35, 72, 255, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, size, size);
      }

      projectRings(spec, pitch, yaw, roll, scale, center);
      rings.sort((a, b) => a.depth - b.depth);

      for (const ring of rings) {
        const light = Math.max(0, Math.min(1, (ring.depth + 1.4) / 2.8));
        ctx.beginPath();
        ctx.moveTo(ring.points[0], ring.points[1]);
        for (let j = 1; j <= segments; j++) ctx.lineTo(ring.points[j * 2], ring.points[j * 2 + 1]);
        ctx.closePath();
        ctx.fillStyle = `hsl(${spec.hueBase} 89% ${25 + light * 26}%)`;
        ctx.fill();
        ctx.strokeStyle =
          light > 0.72
            ? `hsl(${spec.hueBase - 4} 100% ${64 + light * 16}%)`
            : `hsl(${spec.hueBase - 1} 100% ${49 + light * 22}%)`;
        ctx.lineWidth = size * (light > 0.72 ? 0.0026 : 0.0022);
        ctx.stroke();
      }
    };

    const tick = (time: number) => {
      frame = 0;
      if (paused || !visible || document.hidden) return;
      const activeInteraction =
        drag.active ||
        Math.hypot(spin.vx, spin.vy) > 0.002 ||
        pulseRef.current > 0.01 ||
        audioLevel > 0.01;
      const interval = activeInteraction ? 1000 / 60 : 1000 / (mobile ? 24 : 30);

      if (time >= nextFrame - 1) {
        const elapsed = Math.min(time - last, 100);
        phase += elapsed * 0.0004;
        pulseRef.current *= Math.pow(0.88, elapsed / 16);
        if (pulseRef.current < 0.005) pulseRef.current = 0;

        if (!drag.active) {
          spin.yaw += spin.vx * (elapsed / 16);
          spin.pitch = Math.max(-1.15, Math.min(1.15, spin.pitch + spin.vy * (elapsed / 16)));
          const damp = Math.pow(0.955, elapsed / 16);
          spin.vx *= damp;
          spin.vy *= damp;
        }

        const follow = 1 - Math.pow(1 - 0.14, elapsed / (1000 / 60));
        pointer.x += (pointer.tx - pointer.x) * follow;
        pointer.y += (pointer.ty - pointer.y) * follow;
        spin.scrollCurrent += (spin.scrollTarget - spin.scrollCurrent) * follow;

        const analyser = getAnalyser();
        if (analyser) {
          analyser.getByteTimeDomainData(audioBuf);
          let sumSq = 0;
          for (let i = 0; i < audioBuf.length; i++) {
            const d = (audioBuf[i] - 128) / 128;
            sumSq += d * d;
          }
          const rms = Math.min(1, Math.sqrt(sumSq / audioBuf.length) * 4.5);
          audioLevel += (rms - audioLevel) * 0.38;
          if (audioLevel < 0.004) audioLevel = 0;
        } else {
          audioLevel = 0;
        }

        draw();
        last = time;
        nextFrame += interval;
        if (nextFrame <= time) nextFrame = time + interval;
      }
      frame = requestAnimationFrame(tick);
    };

    const resume = () => {
      if (!frame && !paused && visible && !document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const resize = new ResizeObserver(([entry]) => {
      size = entry.contentRect.width;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = size * dpr;
      canvas.height = size * dpr;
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

    const onScroll = () => {
      if (paused || !visible) return;
      spin.scrollTarget = Math.min(window.scrollY / 520, 1.6);
    };

    const onPointerDown = (event: PointerEvent) => {
      drag.active = true;
      drag.startX = event.clientX;
      drag.startY = event.clientY;
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      drag.dist = 0;
      spin.vx = 0;
      spin.vy = 0;
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        /* Safe fallback if capture is unavailable */
      }
      if (!paused) {
        draw();
        resume();
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.tx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.ty = ((event.clientY - rect.top) / rect.height - 0.5) * 2;

      if (!drag.active || paused) return;
      const dx = event.clientX - drag.lastX;
      const dy = event.clientY - drag.lastY;
      drag.dist += Math.hypot(dx, dy);
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      spin.yaw += dx * 0.016;
      spin.pitch = Math.max(-1.15, Math.min(1.15, spin.pitch + dy * 0.013));
      spin.vx = dx * 0.012;
      spin.vy = dy * 0.01;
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
      if (drag.dist < 6) {
        pulseRef.current = 1;
        cycleRef.current?.();
      }
      interactRef.current?.();
    };

    const reset = () => {
      pointer.tx = 0;
      pointer.ty = 0;
      if (drag.active) drag.active = false;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', reset);
    canvas.addEventListener('pointerleave', reset);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', resume);
    resume();

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', reset);
      canvas.removeEventListener('pointerleave', reset);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [paused, mode]);

  return (
    <canvas
      ref={ref}
      className={`signal-sculpture ${onCycleMode ? 'is-interactive' : ''}`}
      title={onCycleMode ? 'Drag to spin in 3D or click to morph shape' : undefined}
      aria-hidden="true"
    />
  );
}
