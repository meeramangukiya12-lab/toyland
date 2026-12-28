import { useEffect, useRef, useState } from "react";
import { STATUS_LABELS, formatCompactPrice, formatNumber, formatPrice } from "../lib/format";
import type { OrderStatus } from "../lib/types";

/** Tracks an element's rendered width so the chart draws at real pixel size (crisp text, no scaling). */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

/** Picks a clean tick step (1, 2 or 5 × 10^n) giving about `count` ticks. */
function niceTicks(max: number, count = 4): number[] {
  if (max <= 0) return [0, 1];
  const raw = max / count;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let v = 0; v <= max + step * 0.001; v += step) ticks.push(Math.round(v * 100) / 100);
  if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
}

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });

const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

/** Column path with a 4px rounded data-end and a square baseline. */
function columnPath(x: number, y: number, w: number, h: number) {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}

interface DayPoint {
  date: string;
  revenueCents: number;
  orders: number;
}

const HEIGHT = 260;
const M = { top: 28, right: 8, bottom: 30, left: 56 };

export function RevenueChart({ data }: { data: DayPoint[] }) {
  const { ref, width } = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);

  const dollars = data.map((d) => d.revenueCents / 100);
  const ticks = niceTicks(Math.max(...dollars, 0));
  const top = ticks[ticks.length - 1] || 1;
  const plotW = Math.max(0, width - M.left - M.right);
  const plotH = HEIGHT - M.top - M.bottom;
  const band = data.length ? plotW / data.length : 0;
  const barW = Math.min(24, band * 0.6);
  const y = (v: number) => M.top + plotH - (v / top) * plotH;
  const peak = dollars.indexOf(Math.max(...dollars));
  const labelEvery = Math.max(1, Math.ceil(52 / Math.max(band, 1)));
  const total = data.reduce((s, d) => s + d.revenueCents, 0);

  const tip = active !== null ? data[active] : null;
  const tipLeft = active !== null ? M.left + band * active + band / 2 : 0;

  return (
    <div className="viz">
      <div className="viz-toolbar">
        <p className="viz-sub">
          {formatPrice(total)} over the last {data.length} days · excludes cancelled orders
        </p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowTable((s) => !s)} aria-pressed={showTable}>
          {showTable ? "Show chart" : "Table view"}
        </button>
      </div>

      {showTable ? (
        <div className="table-wrap">
          <table className="table compact">
            <thead>
              <tr>
                <th>Day</th>
                <th className="num">Revenue</th>
                <th className="num">Orders</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.date}>
                  <td>{longDate(d.date)}</td>
                  <td className="num">{formatPrice(d.revenueCents)}</td>
                  <td className="num">{d.orders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="viz-plot" ref={ref} onPointerLeave={() => setActive(null)}>
          {width > 0 && (
            <svg width={width} height={HEIGHT} role="img" aria-label={`Daily revenue for the last ${data.length} days`}>
              {ticks.map((t) => (
                <g key={t}>
                  <line
                    x1={M.left}
                    x2={width - M.right}
                    y1={y(t)}
                    y2={y(t)}
                    className={t === 0 ? "viz-baseline" : "viz-grid"}
                  />
                  <text x={M.left - 10} y={y(t)} dy="0.32em" textAnchor="end" className="viz-tick">
                    {formatCompactPrice(t * 100)}
                  </text>
                </g>
              ))}

              {data.map((d, i) => {
                const v = dollars[i];
                const x = M.left + band * i + (band - barW) / 2;
                const h = (v / top) * plotH;
                return (
                  <g key={d.date}>
                    {h > 0 && (
                      <path d={columnPath(x, y(v), barW, h)} className={`viz-bar${active === i ? " active" : ""}`} />
                    )}
                    {i === peak && v > 0 && (
                      <text x={x + barW / 2} y={y(v) - 8} textAnchor="middle" className="viz-label">
                        {formatCompactPrice(d.revenueCents)}
                      </text>
                    )}
                    {i % labelEvery === (data.length - 1) % labelEvery && (
                      <text x={M.left + band * i + band / 2} y={HEIGHT - 8} textAnchor="middle" className="viz-tick">
                        {shortDate(d.date)}
                      </text>
                    )}
                    {/* Hit target: the whole day band, taller than the bar. */}
                    <rect
                      x={M.left + band * i}
                      y={M.top}
                      width={band}
                      height={plotH}
                      fill="transparent"
                      tabIndex={0}
                      aria-label={`${longDate(d.date)}: ${formatPrice(d.revenueCents)} from ${d.orders} orders`}
                      onPointerEnter={() => setActive(i)}
                      onFocus={() => setActive(i)}
                      onBlur={() => setActive(null)}
                      className="viz-hit"
                    />
                  </g>
                );
              })}
            </svg>
          )}
          {tip && (
            <div
              className="viz-tooltip"
              style={{ left: Math.min(Math.max(tipLeft, 70), width - 70), top: Math.max(y(tip.revenueCents / 100) - 12, 8) }}
            >
              <strong>{formatPrice(tip.revenueCents)}</strong>
              <span>{longDate(tip.date)}</span>
              <span>
                {tip.orders} order{tip.orders === 1 ? "" : "s"}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function StatusBars({ data }: { data: { status: OrderStatus; count: number }[] }) {
  const [active, setActive] = useState<OrderStatus | null>(null);
  const max = Math.max(...data.map((d) => d.count), 1);
  const total = data.reduce((s, d) => s + d.count, 0);

  return (
    <ul className="hbars" aria-label="Orders by status">
      {data.map((d) => {
        const share = total ? Math.round((d.count / total) * 100) : 0;
        return (
          <li
            key={d.status}
            tabIndex={0}
            className={active === d.status ? "active" : ""}
            onPointerEnter={() => setActive(d.status)}
            onPointerLeave={() => setActive(null)}
            onFocus={() => setActive(d.status)}
            onBlur={() => setActive(null)}
            aria-label={`${STATUS_LABELS[d.status]}: ${d.count} orders, ${share}% of all orders`}
          >
            <span className="hbar-label">{STATUS_LABELS[d.status]}</span>
            <span className="hbar-track">
              {d.count > 0 && <span className="hbar-fill" style={{ width: `${(d.count / max) * 100}%` }} />}
              <span className="hbar-value">{formatNumber(d.count)}</span>
            </span>
            {active === d.status && (
              <span className="hbar-tip">
                <strong>{share}%</strong> of all orders
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
