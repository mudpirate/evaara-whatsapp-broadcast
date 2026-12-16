import type { TrendPoint } from '../types';
import { formatShortDate } from '../lib/format';

interface TrendChartProps {
  data: TrendPoint[];
}

export function TrendChart({ data }: TrendChartProps) {
  const width = 760;
  const height = 240;
  const pad = { top: 18, right: 16, bottom: 30, left: 44 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const maxValue = Math.max(10, ...data.map((point) => point.sent));
  const step = Math.pow(10, Math.floor(Math.log10(maxValue)));
  const niceMax = Math.ceil(maxValue / step) * step;

  const x = (index: number) =>
    data.length === 1 ? pad.left + innerW / 2 : pad.left + (index / (data.length - 1)) * innerW;
  const y = (value: number) => pad.top + innerH - (value / niceMax) * innerH;

  const line = (values: number[]) =>
    values.map((value, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(' ');

  const area = `${line(data.map((point) => point.sent))} L${x(data.length - 1).toFixed(1)},${(pad.top + innerH).toFixed(1)} L${x(0).toFixed(1)},${(pad.top + innerH).toFixed(1)} Z`;

  const gridValues = [0, 0.25, 0.5, 0.75, 1].map((fraction) => Math.round(niceMax * fraction));

  return (
    <div className="trend-chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Broadcast trend">
        <defs>
          <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1f9d78" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#1f9d78" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {gridValues.map((value) => (
          <g key={value}>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={y(value)}
              y2={y(value)}
              stroke="#e7ece9"
              strokeDasharray={value === 0 ? '0' : '3 5'}
            />
            <text x={pad.left - 10} y={y(value) + 4} textAnchor="end" className="chart-axis">
              {value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value}
            </text>
          </g>
        ))}

        <path d={area} fill="url(#trendFill)" />
        <path d={line(data.map((point) => point.sent))} fill="none" stroke="#1f9d78" strokeWidth="2.2" strokeLinejoin="round" />
        <path
          d={line(data.map((point) => point.read))}
          fill="none"
          stroke="#0c4f3f"
          strokeWidth="2"
          strokeDasharray="5 4"
          strokeLinejoin="round"
        />

        {data.map((point, index) => (
          <g key={point.date}>
            <circle cx={x(index)} cy={y(point.sent)} r="3" fill="#1f9d78" stroke="#fff" strokeWidth="1.5">
              <title>{`${formatShortDate(point.date)} · ${point.sent} sent`}</title>
            </circle>
            {index % 2 === 0 && (
              <text x={x(index)} y={height - 10} textAnchor="middle" className="chart-axis">
                {formatShortDate(point.date)}
              </text>
            )}
          </g>
        ))}
      </svg>
      <div className="chart-legend">
        <span><i className="legend-swatch swatch-green" /> Sent</span>
        <span><i className="legend-swatch swatch-dark" /> Read</span>
      </div>
    </div>
  );
}

interface FunnelStep {
  label: string;
  value: number;
  pct: number;
  tone: string;
}

export function Funnel({ steps }: { steps: FunnelStep[] }) {
  const max = Math.max(1, steps[0]?.value ?? 1);
  return (
    <div className="funnel">
      {steps.map((step) => (
        <div className="funnel-row" key={step.label}>
          <div className="funnel-meta">
            <span>{step.label}</span>
            <span className="funnel-value">
              {step.value.toLocaleString('en-IN')}
              <em>{Math.round(step.pct * 100)}%</em>
            </span>
          </div>
          <div className="funnel-track">
            <span
              className={`funnel-fill tone-${step.tone}`}
              style={{ width: `${Math.max((step.value / max) * 100, 3)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export function Donut({
  segments,
  centerValue,
  centerLabel,
}: {
  segments: DonutSegment[];
  centerValue: string;
  centerLabel: string;
}) {
  const size = 168;
  const stroke = 18;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);

  let offset = 0;

  return (
    <div className="donut-wrap">
      <div className="donut" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#eef2f0"
            strokeWidth={stroke}
          />
          <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
            {segments.map((segment) => {
              const length = total ? (segment.value / total) * circumference : 0;
              const dash = `${length} ${circumference - length}`;
              const circle = (
                <circle
                  key={segment.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={segment.color}
                  strokeWidth={stroke}
                  strokeDasharray={dash}
                  strokeDashoffset={-offset}
                  strokeLinecap="butt"
                >
                  <title>{`${segment.label}: ${segment.value}`}</title>
                </circle>
              );
              offset += length;
              return circle;
            })}
          </g>
        </svg>
        <div className="donut-center">
          <strong>{centerValue}</strong>
          <span>{centerLabel}</span>
        </div>
      </div>
      <ul className="donut-legend">
        {segments.map((segment) => (
          <li key={segment.label}>
            <i style={{ background: segment.color }} />
            <span>{segment.label}</span>
            <strong>{segment.value.toLocaleString('en-IN')}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Sparkline({ values, color = '#1f9d78' }: { values: number[]; color?: string }) {
  const width = 96;
  const height = 34;
  const max = Math.max(1, ...values);
  const min = Math.min(...values);
  const range = Math.max(1, max - min);
  const points = values.map((value, index) => {
    const x = (index / Math.max(1, values.length - 1)) * width;
    const y = height - 4 - ((value - min) / range) * (height - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="sparkline" aria-hidden="true">
      <polyline
        points={points.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface BarItem {
  label: string;
  meta: string;
  value: number;
  display: string;
  tone?: string;
}

export function BarList({ items }: { items: BarItem[] }) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <div className="bar-list">
      {items.map((item, index) => (
        <div className="bar-item" key={`${item.label}-${index}`}>
          <div className="bar-head">
            <span className="bar-label">
              <em>{index + 1}</em>
              {item.label}
            </span>
            <span className="bar-display">{item.display}</span>
          </div>
          <div className="bar-track">
            <span
              className={`bar-fill tone-${item.tone ?? 'green'}`}
              style={{ width: `${Math.max((item.value / max) * 100, 2)}%` }}
            />
          </div>
          <span className="bar-meta">{item.meta}</span>
        </div>
      ))}
    </div>
  );
}
