import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { DWELL, STOP_SITES, distanceForStopPosition, stopPositionForDistance } from "../scene/geometry";

/**
 * Walking pace for key, button and map moves, in world pixels per second.
 * A stop is roughly 250-370 px of trail, so one stop takes a little over two seconds.
 */
const WALK_SPEED = 150;
/** How quickly he gets up to pace and slows to a halt, in px/s². */
const WALK_ACCEL = 320;
/** Long trips (the map, Home/End) speed up so none takes longer than this. */
const LONGEST_WALK_S = 6.5;

interface Walk {
  /** Trail distance the hiker is at, and the one he is walking to. */
  distance: number;
  goal: number;
  speed: number;
  cruise: number;
  last: number;
  frame: number;
}

export interface Climb {
  /** Index of the stop the hiker last arrived at. It holds while he walks between stops. */
  current: number;
  /** Fractional stop position (0 = first stop). Read it in animation frames, not render. */
  positionRef: RefObject<number>;
  /**
   * Called on every scroll-driven position change. `instant` is true when the
   * move should not be animated (a jump). Returns an unsubscribe function.
   */
  subscribe: (listener: (instant: boolean) => void) => () => void;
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
  const listeners = useRef(new Set<(instant: boolean) => void>());
  /** Set by jump(): the next position change lands without a glide. */
  const instantRef = useRef(false);
  const [current, setCurrent] = useState(0);
  const currentRef = useRef(-1);
  /** Stop a programmatic scroll is heading for, so repeated key presses chain. */
  const targetRef = useRef<number | null>(null);
  const walkRef = useRef<Walk | null>(null);

  const stopWalk = useCallback(() => {
    const walk = walkRef.current;
    if (walk) cancelAnimationFrame(walk.frame);
    walkRef.current = null;
  }, []);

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
    const instant = instantRef.current;
    instantRef.current = false;
    listeners.current.forEach((fn) => fn(instant));
    setCurrent(currentRef.current);
  }, []);

  useEffect(() => {
    measure();
    update();
    const onResize = () => {
      measure();
      update();
    };
    const onManualScroll = (event: Event) => {
      // Clicks on the interface (the step buttons, the map) start walks; they must not stop them.
      if (event.type === "pointerdown" && event.target !== document.documentElement) return;
      targetRef.current = null;
      stopWalk();
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("wheel", onManualScroll, { passive: true });
    window.addEventListener("touchstart", onManualScroll, { passive: true });
    // Grabbing the scrollbar also cancels a key-driven walk.
    window.addEventListener("pointerdown", onManualScroll, { passive: true });
    return () => {
      stopWalk();
      window.removeEventListener("pointerdown", onManualScroll);
      window.removeEventListener("wheel", onManualScroll);
      window.removeEventListener("touchstart", onManualScroll);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", onResize);
    };
  }, [measure, update, stopWalk]);

  /** Scroll offset that shows a fractional stop position. */
  const scrollFor = useCallback((position: number) => {
    const t = tops.current;
    const i = Math.max(0, Math.min(t.length - 2, Math.floor(position)));
    return (t[i] ?? 0) + (position - i) * ((t[i + 1] ?? 0) - (t[i] ?? 0));
  }, []);

  /**
   * Walks the hiker to a stop at a steady hiking pace: he eases into the walk,
   * keeps a constant speed and slows to a halt on arrival. Called again while
   * walking, it changes the destination without breaking his stride.
   */
  const walkTo = useCallback(
    (target: number) => {
      const goal = STOP_SITES[target]!.distance;
      let walk = walkRef.current;
      if (!walk) {
        walk = {
          distance: distanceForStopPosition(positionRef.current),
          goal,
          speed: 0,
          cruise: WALK_SPEED,
          last: performance.now(),
          frame: 0,
        };
        walkRef.current = walk;
      } else if (Math.sign(goal - walk.distance) !== Math.sign(walk.goal - walk.distance)) {
        walk.speed = 0; // Turning around starts from a standstill.
      }
      walk.goal = goal;
      walk.cruise = Math.max(WALK_SPEED, Math.abs(goal - walk.distance) / LONGEST_WALK_S);

      const frame = (now: number) => {
        const w = walkRef.current;
        if (!w) return;
        const dt = Math.min(0.05, Math.max(0, (now - w.last) / 1000));
        w.last = now;
        const remaining = Math.abs(w.goal - w.distance);
        // Never faster than he can stop from in the trail that is left.
        const stoppable = Math.sqrt(2 * WALK_ACCEL * remaining);
        w.speed = Math.min(w.cruise, stoppable, w.speed + WALK_ACCEL * dt);
        const stride = Math.max(w.speed * dt, 0.2);
        const done = stride >= remaining;
        w.distance = done ? w.goal : w.distance + Math.sign(w.goal - w.distance) * stride;
        window.scrollTo({ top: scrollFor(stopPositionForDistance(w.distance)), behavior: "instant" });
        if (done) walkRef.current = null;
        else w.frame = requestAnimationFrame(frame);
      };
      cancelAnimationFrame(walk.frame);
      walk.frame = requestAnimationFrame(frame);
    },
    [scrollFor],
  );

  const scrollToStop = useCallback(
    (index: number, smooth: boolean) => {
      const target = Math.max(0, Math.min(stopCount - 1, index));
      measure();
      targetRef.current = smooth ? target : null;
      if (smooth) {
        walkTo(target);
        return;
      }
      stopWalk();
      const top = tops.current[target] ?? 0;
      if (Math.abs(window.scrollY - top) >= 1) instantRef.current = true;
      window.scrollTo({ top, behavior: "instant" });
    },
    [measure, stopCount, walkTo, stopWalk],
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

  const subscribe = useCallback((listener: (instant: boolean) => void) => {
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
