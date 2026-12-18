import { useEffect, useRef } from "react";
import { STOPS } from "./content/stops";
import { StopDialog } from "./components/StopDialog";
import { TrailMap } from "./components/TrailMap";
import { TrailStage } from "./components/TrailStage";
import { useClimb } from "./hooks/useClimb";
import { REDUCED_MOTION, WIDE_LAYOUT, useMediaQuery } from "./hooks/useMediaQuery";
import { STOP_SITES } from "./scene/geometry";
import { accentFor } from "./ui/accent";

if (import.meta.env.DEV && STOPS.length !== STOP_SITES.length) {
  throw new Error(`The trail has ${STOP_SITES.length} stop sites but content defines ${STOPS.length} stops.`);
}

/** Scroll distance between stops, as a share of the viewport height. */
const STEP_SVH = 115;

export default function App() {
  const reducedMotion = useMediaQuery(REDUCED_MOTION);
  const wide = useMediaQuery(WIDE_LAYOUT);
  const climb = useClimb(STOPS.length, reducedMotion);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { step, goTo, jump } = climb;

  // Deep links: open on the stop named in the URL, and keep the URL on the current stop.
  useEffect(() => {
    const index = STOPS.findIndex((stop) => `#${stop.id}` === window.location.hash);
    if (index <= 0) return;
    // The browser settles its own scroll position on load; land on the stop after that.
    window.history.scrollRestoration = "manual";
    const land = () => jump(index);
    if (document.readyState === "complete") land();
    else window.addEventListener("load", land, { once: true });
    return () => window.removeEventListener("load", land);
  }, [jump]);

  const { current } = climb;
  useEffect(() => {
    const url = current === 0 ? window.location.pathname : `#${STOPS[current]!.id}`;
    window.history.replaceState(null, "", url);
    document.documentElement.style.setProperty("--accent", accentFor(current));
  }, [current]);

  // Scrolling keys step between stops (so they never leave the hiker mid-trail),
  // unless they are scrolling the dialog's own text.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable='true']")) return;
      // Space activates focused buttons and links; only take it over when nothing is focused.
      if (event.key === " " && target !== document.body) return;

      const key = event.key;
      const direction =
        key === "ArrowDown" || key === "ArrowRight" || key === "PageDown" || (key === " " && !event.shiftKey)
          ? 1
          : key === "ArrowUp" || key === "ArrowLeft" || key === "PageUp" || key === " "
            ? -1
            : key === "End"
              ? 2
              : key === "Home"
                ? -2
                : 0;
      if (!direction || (event.shiftKey && key !== " ")) return;

      const scroller = scrollerRef.current;
      const vertical = key !== "ArrowLeft" && key !== "ArrowRight";
      if (vertical && scroller?.contains(target) && canScroll(scroller, Math.sign(direction))) return;

      event.preventDefault();
      if (direction === 2) goTo(STOPS.length - 1);
      else if (direction === -2) goTo(0);
      else step(direction as 1 | -1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, goTo]);

  return (
    <>
      <a
        href="#stop-summit"
        className="skip-link"
        onClick={(event) => {
          event.preventDefault();
          goTo(STOPS.length - 1);
        }}
      >
        Skip to contact
      </a>

      <TrailStage positionRef={climb.positionRef} subscribe={climb.subscribe} wide={wide} reducedMotion={reducedMotion} />

      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex justify-between p-3 sm:p-5">
        <p className="pixel-box pointer-events-auto px-3 py-2 font-label text-xs">
          Matias Sauan <span className="hidden text-haze sm:inline">· Full-stack developer</span>
        </p>
      </header>

      <TrailMap current={climb.current} onSelect={goTo} />
      <StopDialog ref={scrollerRef} current={climb.current} onGoTo={goTo} />

      {/* The scroll track: one anchor per stop. Scrolling it is what moves the hiker. */}
      <div aria-hidden="true" style={{ height: `calc(${(STOPS.length - 1) * STEP_SVH}svh + 100lvh)` }} className="relative">
        {STOPS.map((stop, index) => (
          <div
            key={stop.id}
            ref={climb.anchorRef(index)}
            className="absolute inset-x-0 h-px"
            style={{ top: `${index * STEP_SVH}svh` }}
          />
        ))}
      </div>
    </>
  );
}

function canScroll(el: HTMLElement, direction: number): boolean {
  return direction > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0;
}
