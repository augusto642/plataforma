'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useEffect, useRef } from 'react';

export function useSlidingPill<T extends string | number>(
  containerRef: React.RefObject<HTMLElement | null>,
  pillRef: React.RefObject<HTMLElement | null>,
  activeKey: T,
  selector: string,
  underlineOnly = false,
  animationsEnabled = true,
) {
  const hasMounted = useRef(false);

  const syncPill = (animate: boolean) => {
    const container = containerRef.current;
    const pill = pillRef.current;
    if (!container || !pill) return;
    const activeEl = container.querySelector<HTMLElement>(selector);
    if (!activeEl) return;

    const vars: gsap.TweenVars = underlineOnly
      ? { x: activeEl.offsetLeft, width: activeEl.offsetWidth }
      : {
          x: activeEl.offsetLeft,
          y: activeEl.offsetTop,
          width: activeEl.offsetWidth,
          height: activeEl.offsetHeight,
        };

    if (!animate || !animationsEnabled) {
      gsap.set(pill, vars);
      return;
    }

    gsap.to(pill, {
      ...vars,
      duration: 0.25,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  };

  useGSAP(
    () => {
      syncPill(hasMounted.current);
      hasMounted.current = true;
    },
    { dependencies: [activeKey, animationsEnabled], scope: containerRef },
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => syncPill(false));
    ro.observe(container);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey, animationsEnabled]);
}
