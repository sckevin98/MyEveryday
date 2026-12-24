import { useState } from 'react';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { keyToDate } from '../habits/lib';
import { axisTicks, dayNumber, formatWeight, type TrendPoint } from './lib';

const W = 360;
const H = 190;
const PAD = { left: 34, right: 10, top: 10, bottom: 22 };

const shortDate = (date: string) => keyToDate(date).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });

/** Raw values as quiet dots, the smoothed trend as the line. Touch or hover reads a single day. */
export function WeightChart({ points }: { points: TrendPoint[] }) {
  const [picked, setPicked] = useState<string>();
  const values = points.flatMap((p) => [p.kg, p.trend]);
  const ticks = axisTicks(Math.min(...values), Math.max(...values));
  const [low, high] = [ticks[0], ticks[ticks.length - 1]];
  const first = dayNumber(points[0].date);
  const last = dayNumber(points[points.length - 1].date);
  const x = (p: TrendPoint) => PAD.left + ((dayNumber(p.date) - first) / Math.max(1, last - first)) * (W - PAD.left - PAD.right);
  const y = (kg: number) => PAD.top + ((high - kg) / (high - low)) * (H - PAD.top - PAD.bottom);
  const active = points.find((p) => p.date === picked) ?? points[points.length - 1];

  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const at = ((e.clientX - box.left) / box.width) * W;
    setPicked(points.reduce((best, p) => (Math.abs(x(p) - at) < Math.abs(x(best) - at) ? p : best)).date);
  };

  return (
    <VStack gap={2}>
      <HStack justify="between" gap={2} wrap="wrap">
        <Text size="sm" weight="semibold">{shortDate(active.date)}</Text>
        <HStack gap={3}>
          <Text size="sm" type="supporting" hasTabularNumbers>
            <span className="legend-dot" aria-hidden /> Gewogen {formatWeight(active.kg)}
          </Text>
          <Text size="sm" type="supporting" hasTabularNumbers>
            <span className="legend-line" aria-hidden /> Trend {formatWeight(active.trend)}
          </Text>
        </HStack>
      </HStack>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="weight-chart"
        role="img"
        aria-label={`Gewichtsverlauf, Trend von ${formatWeight(points[0].trend)} auf ${formatWeight(points[points.length - 1].trend)}. Einzelwerte in der Liste darunter.`}
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={() => setPicked(undefined)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="grid-line" />
            <text x={PAD.left - 6} y={y(t) + 3.5} textAnchor="end">{t.toLocaleString('de-DE')}</text>
          </g>
        ))}
        <text x={PAD.left} y={H - 4}>{shortDate(points[0].date)}</text>
        <text x={W - PAD.right} y={H - 4} textAnchor="end">{shortDate(points[points.length - 1].date)}</text>
        <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={H - PAD.bottom} className="crosshair" />
        {points.map((p) => <circle key={p.date} cx={x(p)} cy={y(p.kg)} r={2.5} className="raw-dot" />)}
        <polyline points={points.map((p) => `${x(p)},${y(p.trend)}`).join(' ')} className="trend-line" />
        <circle cx={x(active)} cy={y(active.trend)} r={4.5} className="trend-dot" />
      </svg>
    </VStack>
  );
}
