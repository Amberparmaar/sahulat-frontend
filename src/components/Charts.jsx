import React from 'react';

export function DualLineTrendChart({ data = [], primaryLabel = 'Bookings', secondaryLabel = 'Completed' }) {
  const items = data.length
    ? data
    : [
        { label: 'Mon', a: 2, b: 1 },
        { label: 'Tue', a: 4, b: 3 },
        { label: 'Wed', a: 3, b: 2 },
        { label: 'Thu', a: 6, b: 5 },
        { label: 'Fri', a: 5, b: 4 },
        { label: 'Sat', a: 7, b: 6 },
      ];

  const width = 760;
  const height = 210;
  const padX = 36;
  const padY = 24;
  const maxVal = Math.max(4, ...items.flatMap((d) => [d.a, d.b]));

  const getCoords = (key) =>
    items.map((d, idx) => {
      const x = padX + (idx * (width - padX * 2)) / Math.max(1, items.length - 1);
      const y = height - padY - (d[key] / maxVal) * (height - padY * 2);
      return { x, y, val: d[key], label: d.label };
    });

  const ptsA = getCoords('a');
  const ptsB = getCoords('b');
  const pathA = ptsA.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const pathB = ptsB.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <div className="w-full">
      <div className="flex items-center gap-5 mb-3 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#8B80F9]" />
          {primaryLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#4F3CD1]" />
          {secondaryLabel}
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-48 overflow-visible">
        {[0.25, 0.5, 0.75, 1].map((t, i) => {
          const y = height - padY - t * (height - padY * 2);
          return (
            <line
              key={i}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="#E2E8F0"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          );
        })}

        <path d={pathA} fill="none" stroke="#9C94F4" strokeWidth="2.5" strokeLinecap="round" />
        <path d={pathB} fill="none" stroke="#5B4CE2" strokeWidth="2.5" strokeLinecap="round" />

        {ptsA.map((p, i) => (
          <g key={`a-${i}`}>
            <circle cx={p.x} cy={p.y} r="4" fill="#9C94F4" stroke="#FFFFFF" strokeWidth="1.5" />
            <text
              x={p.x}
              y={height - 4}
              textAnchor="middle"
              className="fill-slate-400 text-[11px]"
            >
              {p.label}
            </text>
          </g>
        ))}

        {ptsB.map((p, i) => (
          <circle
            key={`b-${i}`}
            cx={p.x}
            cy={p.y}
            r="4"
            fill="#5B4CE2"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
        ))}
      </svg>
    </div>
  );
}

export function BarTrendChart({ data = [] }) {
  const items = data.length
    ? data
    : [
        { label: 'No data', value: 0 },
      ];

  const maxVal = Math.max(1, ...items.map((d) => d.value));

  return (
    <div className="space-y-3 pt-2">
      {items.map((item, idx) => {
        const pct = Math.max(4, Math.round((item.value / maxVal) * 100));
        return (
          <div key={idx} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 truncate max-w-[65%]">{item.label}</span>
              <span className="font-mono-tabular text-slate-600">{item.formatted || item.value}</span>
            </div>
            <div className="h-2.5 w-full rounded-md bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-md bg-gradient-to-r from-[#5B4CE2] to-[#7C6EF6] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
