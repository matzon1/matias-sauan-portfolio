import { STOPS } from "../content/stops";
import { STOP_SITES } from "../scene/geometry";
import { formatElevation } from "../ui/format";

interface TrailMapProps {
  current: number;
  onSelect: (index: number) => void;
}

/** Every stop with its elevation, summit on top, like an altimeter. */
export function TrailMapList({ current, onSelect }: TrailMapProps) {
  const order = STOPS.map((stop, index) => ({ stop, index })).reverse();
  return (
    <ol>
      {order.map(({ stop, index }) => {
        const active = index === current;
        const passed = index < current;
        return (
          <li key={stop.id}>
            <button
              type="button"
              onClick={() => onSelect(index)}
              aria-current={active ? "step" : undefined}
              className="trail-map-item"
              data-state={active ? "active" : passed ? "passed" : "ahead"}
            >
              <span className="trail-map-pip" aria-hidden="true" />
              <span className="w-[4.5rem] text-right font-label text-[0.6875rem] tabular-nums">
                {formatElevation(STOP_SITES[index]!.elevation)}
              </span>
              <span className="trail-map-place">{stop.place}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** Altimeter rail for wide screens. Narrow screens open the same list from the dialog footer. */
export function TrailMap(props: TrailMapProps) {
  return (
    <nav aria-label="Trail stops" className="pixel-box fixed top-1/2 left-6 z-20 hidden -translate-y-1/2 px-3 py-3 lg:block">
      <TrailMapList {...props} />
    </nav>
  );
}
