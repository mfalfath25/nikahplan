import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { RunwayPoint } from '../../utils/projections';
import { formatIDR } from '../../utils/currency';

interface RunwayChartProps {
  points: RunwayPoint[];
  goal: number;
  height?: number;
}

interface TooltipPayloadItem {
  dataKey?: string;
  value?: number | null;
  payload?: RunwayPoint;
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div
      className="rounded-[6px] border border-[var(--control)] bg-[var(--surface)] px-3 py-2 text-[12px]"
      style={{ boxShadow: '0 8px 24px rgb(0 0 0 / 0.14)' }}
    >
      <div className="mb-1.5 flex items-center justify-between gap-4 font-semibold text-[var(--text)]">
        <span>{point.label}</span>
        {point.isThrMonth && (
          <span className="rounded-[3px] bg-[var(--pill-neu-bg)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--pill-neu-ink)]">
            THR month
          </span>
        )}
      </div>
      <div className="space-y-1">
        {point.actualBalance !== null && (
          <div className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-1.5 text-[var(--muted)]">
              <span className="inline-block h-2 w-2 rounded-full bg-[var(--data-primary)]" />
              Actual
            </span>
            <span className="num font-semibold text-[var(--text)]">
              {formatIDR(point.actualBalance)}
            </span>
          </div>
        )}
        {point.forecastBalance !== null && point.actualBalance === null && (
          <div className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-1.5 text-[var(--muted)]">
              <span className="inline-block h-0.5 w-3 border-t-2 border-dashed border-[var(--data-primary)]" />
              Forecast
            </span>
            <span className="num font-semibold text-[var(--text)]">
              {formatIDR(point.forecastBalance)}
            </span>
          </div>
        )}
        <div className="flex items-center justify-between gap-5">
          <span className="flex items-center gap-1.5 text-[var(--muted)]">
            <span className="inline-block h-0.5 w-3 border-t border-dotted border-[var(--data-secondary)]" />
            Original plan
          </span>
          <span className="num text-[var(--muted)]">
            {formatIDR(point.projectedBalance)}
          </span>
        </div>
        <div className="mt-1 border-t border-[var(--rule)] pt-1 flex items-center justify-between gap-5">
          <span className="text-[var(--faint)]">Goal</span>
          <span className="num text-[var(--faint)]">{formatIDR(point.targetGoal)}</span>
        </div>
      </div>
    </div>
  );
}

function niceMaxTick(maxVal: number): number {
  if (maxVal <= 0) return 10_000_000;
  const padded = maxVal * 1.15;
  const step = padded >= 100_000_000 ? 25_000_000 : padded >= 40_000_000 ? 20_000_000 : 10_000_000;
  return Math.ceil(padded / step) * step;
}

export function RunwayChart({ points, goal, height = 260 }: RunwayChartProps) {
  const maxVal = points.reduce(
    (m, p) => Math.max(m, p.projectedBalance, p.actualBalance ?? 0, p.forecastBalance ?? 0, goal),
    0,
  );
  const yMax = niceMaxTick(maxVal);
  const tickCount = 5;
  const yTicks = Array.from({ length: tickCount }, (_, i) =>
    Math.round((yMax / (tickCount - 1)) * i),
  );
  const xInterval = points.length > 18 ? Math.ceil(points.length / 5) - 1 : 'preserveStartEnd';

  return (
    <div className="w-full min-w-0">
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[var(--muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-3 bg-[var(--data-primary)]" />
          Actual
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0 w-3 border-t-2 border-dashed border-[var(--data-primary)]" />
          Forecast
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0 w-3 border-t border-dotted border-[var(--data-secondary)]" />
          Original plan
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0 w-3 border-t border-[var(--muted)]" />
          Goal
        </span>
      </div>
      <div style={{ height }} className="w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={points} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis
              dataKey="label"
              axisLine={{ stroke: 'var(--border)' }}
              tickLine={false}
              interval={xInterval}
              minTickGap={34}
              tick={{ fill: 'var(--muted)', fontSize: 11 }}
              dy={6}
            />
            <YAxis
              domain={[0, yMax]}
              ticks={yTicks}
              axisLine={false}
              tickLine={false}
              width={66}
              tick={{ fill: 'var(--muted)', fontSize: 11 }}
              tickFormatter={(v: number) => formatIDR(v, { compact: true })}
            />
            <Tooltip content={<CustomTooltip />} />
            {goal > 0 && (
              <ReferenceLine
                y={goal}
                stroke="var(--muted)"
                strokeWidth={1}
                label={{
                  value: `Goal ${formatIDR(goal, { compact: true })}`,
                  position: 'insideTopRight',
                  fill: 'var(--muted)',
                  fontSize: 11,
                }}
              />
            )}
            <Line
              type="linear"
              dataKey="projectedBalance"
              name="Original plan"
              stroke="var(--data-secondary)"
              strokeWidth={1.5}
              strokeDasharray="3 3"
              dot={false}
              activeDot={{ r: 3.5, fill: 'var(--data-secondary)', strokeWidth: 0 }}
              isAnimationActive={false}
            />
            <Line
              type="linear"
              dataKey="forecastBalance"
              name="Forecast"
              stroke="var(--data-primary)"
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={false}
              connectNulls={false}
              activeDot={{ r: 4, fill: 'var(--data-primary)', strokeWidth: 0 }}
              isAnimationActive={false}
            />
            <Area
              type="linear"
              dataKey="actualBalance"
              name="Actual"
              stroke="var(--data-primary)"
              strokeWidth={2.25}
              fill="var(--data-primary)"
              fillOpacity={0.1}
              dot={false}
              connectNulls={false}
              activeDot={{ r: 4.5, fill: 'var(--data-primary)', stroke: 'var(--surface)', strokeWidth: 1.5 }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
