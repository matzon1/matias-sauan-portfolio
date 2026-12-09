import { useEffect, useRef, useState, type Ref } from "react";
import { STOPS } from "../content/stops";
import { STOP_SITES } from "../scene/geometry";
import { formatElevation } from "../ui/format";
import { PixelIcon } from "../ui/PixelIcon";
import { StopContent } from "./StopContent";
import { TrailMapList } from "./TrailMap";

interface StopDialogProps {
  ref: Ref<HTMLDivElement>;
  current: number;
  onGoTo: (index: number) => void;
}

/**
 * The RPG-style dialog box. Every stop is rendered so screen readers and
 * keyboard users get the whole CV in order; only the current one is shown.
 * Focusing anything inside another stop walks the hiker there.
 */
export function StopDialog({ ref, current, onGoTo }: StopDialogProps) {
  const last = STOPS.length - 1;
  const stop = STOPS[current]!;
  const [mapOpen, setMapOpen] = useState(false);
  const mapToggle = useRef<HTMLButtonElement>(null);

  // The first stop is visible on arrival; only later arrivals print in.
  const [firstStop] = useState(current);
  const [hasMoved, setHasMoved] = useState(false);
  useEffect(() => {
    if (current !== firstStop) setHasMoved(true);
  }, [current, firstStop]);

  useEffect(() => {
    if (!mapOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMapOpen(false);
      mapToggle.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mapOpen]);

  const goTo = (target: "next" | "summit" | "trailhead") =>
    onGoTo(target === "next" ? current + 1 : target === "summit" ? last : 0);

  const pickFromMap = (index: number) => {
    setMapOpen(false);
    mapToggle.current?.focus();
    onGoTo(index);
  };

  return (
    <main className="pixel-box fixed inset-x-3 bottom-3 z-30 mx-auto flex max-h-[min(34rem,61svh)] max-w-[40rem] flex-col lg:inset-x-auto lg:top-1/2 lg:right-8 lg:bottom-auto lg:mx-0 lg:max-h-[calc(100svh-7rem)] lg:w-[min(29rem,36vw)] lg:max-w-none lg:-translate-y-1/2">
      {mapOpen && (
        <nav id="trail-map-sheet" aria-label="Jump to a stop" className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-5">
          <TrailMapList current={current} onSelect={pickFromMap} />
        </nav>
      )}
      <div
        ref={ref}
        className={`dialog-scroller min-h-0 flex-1 overflow-y-auto px-5 pt-5 pb-6 sm:px-7 sm:pt-7 ${mapOpen ? "hidden" : ""}`}
      >
        <ol>
          {STOPS.map((s, index) => (
            <li
              key={s.id}
              className={index !== current ? "sr-only" : hasMoved ? "stop-reveal" : undefined}
              onFocus={() => {
                if (index !== current) onGoTo(index);
              }}
            >
              <StopContent stop={s} headingId={`stop-${s.id}`} onGoTo={goTo} />
            </li>
          ))}
        </ol>
      </div>
      <nav
        aria-label="Step along the trail"
        className="flex items-center gap-3 border-t-4 border-ink-deep bg-ink-raised px-3 py-2 sm:px-4"
      >
        <button
          type="button"
          className="icon-button"
          onClick={() => onGoTo(current - 1)}
          disabled={current === 0}
          aria-label="Previous stop, down the trail"
        >
          <PixelIcon name="down" />
        </button>
        <button
          ref={mapToggle}
          type="button"
          className="map-toggle min-w-0 flex-1 truncate font-label text-[0.6875rem] text-haze"
          aria-expanded={mapOpen}
          aria-controls="trail-map-sheet"
          onClick={() => setMapOpen((open) => !open)}
        >
          <span aria-live="polite">
            <span className="text-snow">{stop.place}</span> · {formatElevation(STOP_SITES[current]!.elevation)} ·{" "}
            {current + 1}/{STOPS.length}
          </span>
          <span className="sr-only">, show all stops</span>
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={() => onGoTo(current + 1)}
          disabled={current === last}
          aria-label="Next stop, up the trail"
        >
          <PixelIcon name="up" />
        </button>
      </nav>
    </main>
  );
}
