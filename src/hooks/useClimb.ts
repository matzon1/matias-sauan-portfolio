import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { DWELL } from "../scene/geometry";

export interface Climb {
  /** Index of the stop the hiker last arrived at. It holds while he walks between stops. */
  current: number;
  /** Fractional stop position (0 = first stop). Read it in animation frames, not render. */
  positionRef: RefObject<number>;
  /** Called on every scroll-driven position change. Returns an unsubscribe function. */
  subscribe: (listener: () => void) => () => void;
  goTo: (index: number) => void;
  /** Moves to a stop without animating the walk. */
  jump: (index: number) => void;
  /** Moves one stop up (1) or down (-1), chaining from a stop already being walked to. */
  step: (direction: 1 | -1) => void;
  /** Ref callback for the scroll anchor of each stop. */
  anchorRef: (index: number) => (el: HTMLElement | null) => void;
}

/**
 * Turns page scroll into a position along the trail.
 * Each stop owns an anchor element in the scroll track; the position is
 * interpolated between anchors, so it stays correct when mobile browser
 * chrome changes the viewport height.
 */
export function useClimb(stopCount: number, reducedMotion: boolean): Climb {
  const anchors = useRef<(HTMLElement | null)[]>([]);
  const tops = useRef<number[]>([]);
  const positionRef = useRef(0);
  const listeners = useRef(new Set<() => void>());
  const [current, setCurrent] = useState(0);
  const currentRef = useRef(-1);
  /** Stop a programmatic scroll is heading for, so repeated key presses chain. */
  const targetRef = useRef<number | null>(null);

  const measure = useCallback(() => {
    tops.current = anchors.current.map((el) => (el ? el.getBoundingClientRect().top + window.scrollY : 0));
  }, []);

  const update = useCallback(() => {
    const t = tops.current;
    if (t.length < 2) return;
    const y = window.scrollY;
    let position = t.length - 1;
    if (y <= t[0]!) position = 0;
    else {
      for (let i = 0; i < t.length - 1; i++) {
        if (y < t[i + 1]!) {
          position = i + (y - t[i]!) / (t[i + 1]! - t[i]! || 1);
          break;
        }
      }
    }
    positionRef.current = position;
    // The hiker stands still for DWELL either side of a stop; only then has he arrived.
    const nearest = Math.round(position);
    if (currentRef.current < 0 || Math.abs(position - nearest) <= DWELL) currentRef.current = nearest;
    if (targetRef.current !== null && Math.abs(position - targetRef.current) < 0.01) targetRef.current = null;
    listeners.current.forEach((fn) => fn());
    setCurrent(currentRef.current);
  }, []);

  useEffect(() => {
    measure();
    update();
    const onResize = () => {
      measure();
      update();
    };
    const onManualScroll = () => {
      targetRef.current = null;
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("wheel", onManualScroll, { passive: true });
    window.addEventListener("touchstart", onManualScroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", onManualScroll);
      window.removeEventListener("touchstart", onManualScroll);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", onResize);
    };
  }, [measure, update]);

  const scrollToStop = useCallback(
    (index: number, smooth: boolean) => {
      const target = Math.max(0, Math.min(stopCount - 1, index));
      measure();
      targetRef.current = smooth ? target : null;
      window.scrollTo({ top: tops.current[target] ?? 0, behavior: smooth ? "smooth" : "auto" });
    },
    [measure, stopCount],
  );
  const goTo = useCallback((index: number) => scrollToStop(index, !reducedMotion), [scrollToStop, reducedMotion]);
  const jump = useCallback((index: number) => scrollToStop(index, false), [scrollToStop]);

  const step = useCallback(
    (direction: 1 | -1) => {
      // Mid-walk, "up" means the stop ahead and "down" the stop just left.
      const p = positionRef.current;
      const from = targetRef.current ?? (direction > 0 ? Math.floor(p + 0.01) : Math.ceil(p - 0.01));
      goTo(from + direction);
    },
    [goTo],
  );

  const subscribe = useCallback((listener: () => void) => {
    listeners.current.add(listener);
    return () => listeners.current.delete(listener);
  }, []);

  const anchorRef = useMemo(() => {
    const cache = new Map<number, (el: HTMLElement | null) => void>();
    return (index: number) => {
      let fn = cache.get(index);
      if (!fn) {
        fn = (el) => {
          anchors.current[index] = el;
        };
        cache.set(index, fn);
      }
      return fn;
    };
  }, []);

  return { current, positionRef, subscribe, goTo, jump, step, anchorRef };
}
