import React from 'react';

/**
 * Lightweight 2D SVG blueprint preview used both in Step 2 (room/obstacle builder)
 * and Step 4 (layout suggestion cards). Top-left origin (0, 0) in mm.
 */
export const LayoutSchematicPreview = ({
  roomWidthMm,
  roomLengthMm,
  openings = [],
  obstacles = [],
  utilityPoints = [],
  activeWalls = [],
  feasible = true,
  compact = false
}) => {
  const w = Math.max(1000, Number(roomWidthMm) || 4500);
  const l = Math.max(1000, Number(roomLengthMm) || 3600);
  const viewW = compact ? 220 : 340;
  const viewH = compact ? 150 : 230;
  const pad = compact ? 16 : 24;

  const scale = Math.min((viewW - pad * 2) / w, (viewH - pad * 2) / l);
  const rw = w * scale;
  const rl = l * scale;
  const ox = (viewW - rw) / 2;
  const oy = (viewH - rl) / 2;
  const counterPx = 600 * scale;

  const hasWall = (wall) => activeWalls.includes(wall);
  const fillZone = feasible ? '#0ea5e9' : '#ef4444';

  return (
    <svg
      viewBox={`0 0 ${viewW} ${viewH}`}
      className={`w-full ${compact ? 'h-36' : 'h-56'} bg-slate-950 rounded-xl border border-slate-800`}
      role="img"
      aria-label="2D room schematic"
    >
      {/* Room rectangle */}
      <rect
        x={ox}
        y={oy}
        width={rw}
        height={rl}
        fill="#0f172a"
        stroke="#475569"
        strokeWidth="1.5"
      />

      {/* Origin marker (0,0) */}
      <circle cx={ox} cy={oy} r={3} fill="#38bdf8" />
      {!compact && (
        <text x={ox + 5} y={oy - 6} fill="#94a3b8" fontSize="9">
          Origin (0,0) — {w}×{l} mm
        </text>
      )}

      {/* Active cabinet counter zones */}
      {hasWall('TOP') && (
        <rect x={ox} y={oy} width={rw} height={counterPx} fill={fillZone} fillOpacity="0.28" stroke={fillZone} strokeWidth="1" />
      )}
      {hasWall('BOTTOM') && (
        <rect x={ox} y={oy + rl - counterPx} width={rw} height={counterPx} fill={fillZone} fillOpacity="0.28" stroke={fillZone} strokeWidth="1" />
      )}
      {hasWall('LEFT') && (
        <rect x={ox} y={oy} width={counterPx} height={rl} fill={fillZone} fillOpacity="0.28" stroke={fillZone} strokeWidth="1" />
      )}
      {hasWall('RIGHT') && (
        <rect x={ox + rw - counterPx} y={oy} width={counterPx} height={rl} fill={fillZone} fillOpacity="0.28" stroke={fillZone} strokeWidth="1" />
      )}
      {hasWall('ISLAND') && (
        <rect
          x={ox + Math.max(counterPx + 3, (rw - Math.min(rw * 0.45, 1600 * scale)) / 2)}
          y={oy + Math.max(counterPx + 3, rl * 0.46)}
          width={Math.min(rw * 0.45, 1600 * scale)}
          height={Math.min(rl * 0.25, 850 * scale)}
          fill={feasible ? '#10b981' : '#ef4444'}
          fillOpacity="0.35"
          stroke={feasible ? '#10b981' : '#ef4444'}
          strokeWidth="1"
          rx="2"
        />
      )}

      {/* Doors and Windows along walls */}
      {openings.map((op, idx) => {
        const offsetPx = (op.offsetMm || 0) * scale;
        const widthPx = Math.max(6, (op.widthMm || 800) * scale);
        const color = op.type === 'DOOR' ? '#f59e0b' : '#38bdf8';
        let x1 = ox;
        let y1 = oy;
        let x2 = ox;
        let y2 = oy;
        if (op.wall === 'TOP') {
          x1 = ox + offsetPx; y1 = oy; x2 = x1 + widthPx; y2 = oy;
        } else if (op.wall === 'BOTTOM') {
          x1 = ox + offsetPx; y1 = oy + rl; x2 = x1 + widthPx; y2 = oy + rl;
        } else if (op.wall === 'LEFT') {
          x1 = ox; y1 = oy + offsetPx; x2 = ox; y2 = y1 + widthPx;
        } else if (op.wall === 'RIGHT') {
          x1 = ox + rw; y1 = oy + offsetPx; x2 = ox + rw; y2 = y1 + widthPx;
        }
        return (
          <g key={`op-${idx}`}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth="4" strokeLinecap="round" />
            {op.type === 'DOOR' && (
              <circle cx={(x1 + x2) / 2} cy={(y1 + y2) / 2} r={Math.max(4, widthPx * 0.22)} fill="none" stroke={color} strokeDasharray="2 2" strokeWidth="1" />
            )}
          </g>
        );
      })}

      {/* Structural Obstacles (Pillars / Beams) */}
      {obstacles.map((obs, idx) => {
        const rx = ox + (obs.posXMm || 0) * scale;
        const ry = oy + (obs.posYMm || 0) * scale;
        const rWidth = Math.max(6, (obs.widthMm || 300) * scale);
        const rDepth = Math.max(6, (obs.depthMm || 300) * scale);
        const isPillar = obs.type === 'PILLAR';
        return (
          <rect
            key={`obs-${idx}`}
            x={rx}
            y={ry}
            width={rWidth}
            height={rDepth}
            fill={isPillar ? '#ef4444' : '#64748b'}
            fillOpacity={isPillar ? 0.55 : 0.2}
            stroke={isPillar ? '#fca5a5' : '#94a3b8'}
            strokeDasharray={isPillar ? '' : '3 2'}
            strokeWidth="1"
          />
        );
      })}

      {/* Utility Points (Plumbing, Electrical, Gas) */}
      {utilityPoints.map((u, idx) => {
        const cx = ox + (u.posXMm || 0) * scale;
        const cy = oy + (u.posYMm || 0) * scale;
        const color = u.type === 'PLUMBING' ? '#38bdf8' : u.type === 'GAS' ? '#f97316' : '#facc15';
        return <circle key={`util-${idx}`} cx={cx} cy={cy} r={compact ? 3 : 4} fill={color} stroke="#0f172a" strokeWidth="1" />;
      })}
    </svg>
  );
};
