import { useEffect } from 'react';

type Scroll3DMode = 'card' | 'portrait' | 'heading' | 'parallax-up' | 'parallax-down' | 'float-tilt';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function computeTransform(mode: Scroll3DMode, p: number, scaleFactor: number): string {
  const s = scaleFactor;
  switch (mode) {
    case 'card': {
      const rx = (p * 11 * s).toFixed(2);
      const ty = (p * 26 * s).toFixed(1);
      const sc = (1 - Math.abs(p) * 0.035 * s).toFixed(4);
      return `perspective(1200px) rotateX(${rx}deg) translate3d(0, ${ty}px, 0) scale(${sc})`;
    }
    case 'portrait': {
      const ry = (-p * 9 * s).toFixed(2);
      const rx = (p * 6 * s).toFixed(2);
      const ty = (p * 22 * s).toFixed(1);
      return `perspective(1000px) rotateY(${ry}deg) rotateX(${rx}deg) translate3d(0, ${ty}px, 0)`;
    }
    case 'heading': {
      const enter = Math.max(0, p);
      const rx = (enter * 16 * s).toFixed(2);
      const ty = (enter * 18 * s).toFixed(1);
      return `perspective(900px) rotateX(${rx}deg) translate3d(0, ${ty}px, 0)`;
    }
    case 'float-tilt': {
      const rx = (p * 6.5 * s).toFixed(2);
      const ry = (-p * 4 * s).toFixed(2);
      const ty = (p * 14 * s).toFixed(1);
      return `perspective(1100px) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(0, ${ty}px, 0)`;
    }
    case 'parallax-up':
      return `translate3d(0, ${(p * 20 * s).toFixed(1)}px, 0)`;
    case 'parallax-down':
      return `translate3d(0, ${(-p * 16 * s).toFixed(1)}px, 0)`;
  }
}

/** Continuous GPU-only 3D scroll choreography; resets cleanly when motion is off. */
export function useScroll3D(paused: boolean) {
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('main [data-scroll3d]'));
    if (paused) {
      for (const el of nodes) {
        el.style.transform = '';
        el.style.willChange = '';
        el.style.removeProperty('--scroll-p');
      }
      return;
    }

    let raf = 0;
    let dirty = true;

    const update = () => {
      raf = 0;
      if (!dirty || document.hidden) return;
      dirty = false;
      const vh = window.innerHeight || 900;
      const mobile = window.innerWidth <= 760;
      const factor = mobile ? 0.62 : 1;

      for (const el of nodes) {
        const mode = el.dataset.scroll3d as Scroll3DMode | undefined;
        if (!mode) continue;
        const rect = el.getBoundingClientRect();
        // Skip heavy style writes for elements far outside the viewport.
        if (rect.bottom < -vh * 0.5 || rect.top > vh * 1.5) continue;
        const center = rect.top + rect.height / 2;
        const p = clamp((center - vh / 2) / (vh * 0.65), -1, 1);
        el.style.willChange = 'transform';
        el.style.setProperty('--scroll-p', p.toFixed(3));
        el.style.transform = computeTransform(mode, p, factor);
      }
    };

    const schedule = () => {
      dirty = true;
      if (!raf && !document.hidden) {
        raf = requestAnimationFrame(update);
      }
    };

    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    document.addEventListener('visibilitychange', schedule);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      document.removeEventListener('visibilitychange', schedule);
      for (const el of nodes) {
        el.style.transform = '';
        el.style.willChange = '';
        el.style.removeProperty('--scroll-p');
      }
    };
  }, [paused]);
}
