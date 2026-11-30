import { useEffect } from 'react';

/** One observer, native compositor animations, and visible content if JS fails. */
export function useStudioMotion(paused: boolean) {
  useEffect(() => {
    if (paused || !Element.prototype.animate) return;
    const animations = new Set<Animation>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const element = entry.target as HTMLElement;
          observer.unobserve(element);
          const mode = element.dataset.reveal;

          if (mode === 'stagger') {
            const kids = Array.from(element.children) as HTMLElement[];
            kids.forEach((child, idx) => {
              const anim = child.animate(
                [
                  { transform: 'translateY(22px) scale(.97)', opacity: 0.08 },
                  { transform: 'translateY(0) scale(1)', opacity: 1 },
                ],
                {
                  duration: 520,
                  delay: Math.min(idx * 55, 320),
                  easing: 'cubic-bezier(.23,1,.32,1)',
                  fill: 'backwards',
                },
              );
              animations.add(anim);
              anim.onfinish = () => animations.delete(anim);
            });
            continue;
          }

          const frames: Keyframe[] =
            mode === 'wipe'
              ? [
                  { clipPath: 'inset(12% 0 12% 0 round 24px)', transform: 'scale(.96)' },
                  { clipPath: 'inset(0% 0 0% 0 round 18px)', transform: 'scale(1)' },
                ]
              : mode === 'tilt'
                ? [
                    { transform: 'translateY(35px) rotate(-5deg)', opacity: 0.5 },
                    { transform: 'translateY(0) rotate(0deg)', opacity: 1 },
                  ]
                : mode === 'pop'
                  ? [
                      { transform: 'translateY(20px) scale(.93)', opacity: 0.2 },
                      { transform: 'translateY(0) scale(1)', opacity: 1 },
                    ]
                  : mode === 'slide-left'
                    ? [
                        { transform: 'translateX(-22px)', opacity: 0.2 },
                        { transform: 'translateX(0)', opacity: 1 },
                      ]
                    : mode === 'slide-right'
                      ? [
                          { transform: 'translateX(22px)', opacity: 0.2 },
                          { transform: 'translateX(0)', opacity: 1 },
                        ]
                      : [
                          { transform: 'translateY(28px)', opacity: 0.35 },
                          { transform: 'translateY(0)', opacity: 1 },
                        ];

          const duration = mode === 'wipe' ? 820 : mode === 'pop' ? 560 : 620;
          const animation = element.animate(frames, {
            duration,
            easing: 'cubic-bezier(.16,1,.3,1)',
            fill: 'backwards',
          });
          animations.add(animation);
          animation.onfinish = () => animations.delete(animation);
        }
      },
      { threshold: 0.12 },
    );
    document.querySelectorAll('[data-reveal]').forEach((element) => observer.observe(element));
    return () => {
      observer.disconnect();
      animations.forEach((animation) => animation.cancel());
    };
  }, [paused]);
}
