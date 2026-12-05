import React from 'react';
import { Line, Rect, Text, Group, Circle } from 'react-konva';
import { mmToPx } from '../../utils/coordinates';

export const GridLayer = ({
  roomWidthMm,
  roomLengthMm,
  scale,
  gridStepMm = 100,
  layoutType = 'L_SHAPED',
  roomMetadata = {}
}) => {
  const roomWidthPx = mmToPx(roomWidthMm, scale);
  const roomLengthPx = mmToPx(roomLengthMm, scale);
  const gridStepPx = mmToPx(gridStepMm, scale);
  const counterDepthPx = mmToPx(600, scale); // Standard 600mm counter depth guide

  // Resolve active walls from layout shape
  const hasBackWall =
    layoutType === 'STRAIGHT' ||
    layoutType === 'L_SHAPED' ||
    layoutType === 'U_SHAPED' ||
    layoutType === 'ISLAND';

  const hasLeftWall =
    layoutType === 'L_SHAPED' ||
    layoutType === 'U_SHAPED' ||
    layoutType === 'PARALLEL' ||
    layoutType === 'ISLAND';

  const hasRightWall =
    layoutType === 'U_SHAPED' || layoutType === 'PARALLEL';

  const hasIsland = layoutType === 'ISLAND';

  // Grid lines
  const verticalLines = [];
  for (let x = 0; x <= roomWidthPx; x += gridStepPx) {
    verticalLines.push(
      <Line
        key={`v-${x}`}
        points={[x, 0, x, roomLengthPx]}
        stroke="#334155"
        strokeWidth={x % (gridStepPx * 5) === 0 ? 1 : 0.4}
        dash={x % (gridStepPx * 5) === 0 ? [] : [4, 4]}
      />
    );
  }

  const horizontalLines = [];
  for (let y = 0; y <= roomLengthPx; y += gridStepPx) {
    horizontalLines.push(
      <Line
        key={`h-${y}`}
        points={[0, y, roomWidthPx, y]}
        stroke="#334155"
        strokeWidth={y % (gridStepPx * 5) === 0 ? 1 : 0.4}
        dash={y % (gridStepPx * 5) === 0 ? [] : [4, 4]}
      />
    );
  }

  // Island footprint coordinates (if Island kitchen)
  const islandWidthPx = mmToPx(1800, scale);
  const islandDepthPx = mmToPx(900, scale);
  const islandXPx = Math.max(0, (roomWidthPx - islandWidthPx) / 2);
  const islandYPx = Math.max(0, roomLengthPx * 0.45);

  return (
    <Group>
      {/* 1. Floor Background */}
      <Rect
        x={0}
        y={0}
        width={roomWidthPx}
        height={roomLengthPx}
        fill="#0f172a"
        stroke="#475569"
        strokeWidth={1.5}
        cornerRadius={2}
      />

      {/* 2. Grid Mesh */}
      {verticalLines}
      {horizontalLines}

      {/* 3. Architectural Layout Shape Countertop Guides (Dashed blueprint zones) */}
      {/* Back Wall Run (Top) */}
      {hasBackWall && (
        <Group listening={false}>
          <Rect
            x={0}
            y={0}
            width={roomWidthPx}
            height={counterDepthPx}
            fill="#38bdf8"
            opacity={0.06}
            stroke="#38bdf8"
            strokeWidth={1}
            dash={[6, 6]}
          />
          <Text
            x={10}
            y={8}
            text="── BACK COUNTER RUN (600mm) ──"
            fontSize={9}
            fill="#38bdf8"
            fontStyle="bold"
            opacity={0.65}
          />
        </Group>
      )}

      {/* Left Wall Run */}
      {hasLeftWall && (
        <Group listening={false}>
          <Rect
            x={0}
            y={hasBackWall ? counterDepthPx : 0}
            width={counterDepthPx}
            height={hasBackWall ? roomLengthPx - counterDepthPx : roomLengthPx}
            fill="#38bdf8"
            opacity={0.06}
            stroke="#38bdf8"
            strokeWidth={1}
            dash={[6, 6]}
          />
          <Text
            x={8}
            y={hasBackWall ? counterDepthPx + 20 : 20}
            text="LEFT RUN"
            fontSize={9}
            fill="#38bdf8"
            fontStyle="bold"
            opacity={0.65}
          />
        </Group>
      )}

      {/* Right Wall Run (U-Shaped / Parallel) */}
      {hasRightWall && (
        <Group listening={false}>
          <Rect
            x={roomWidthPx - counterDepthPx}
            y={hasBackWall ? counterDepthPx : 0}
            width={counterDepthPx}
            height={hasBackWall ? roomLengthPx - counterDepthPx : roomLengthPx}
            fill="#38bdf8"
            opacity={0.06}
            stroke="#38bdf8"
            strokeWidth={1}
            dash={[6, 6]}
          />
          <Text
            x={roomWidthPx - counterDepthPx + 8}
            y={hasBackWall ? counterDepthPx + 20 : 20}
            text="RIGHT RUN"
            fontSize={9}
            fill="#38bdf8"
            fontStyle="bold"
            opacity={0.65}
          />
        </Group>
      )}

      {/* Center Island Guide Zone (Island Kitchen) */}
      {hasIsland && (
        <Group listening={false}>
          <Rect
            x={islandXPx}
            y={islandYPx}
            width={islandWidthPx}
            height={islandDepthPx}
            fill="#f97316"
            opacity={0.08}
            stroke="#f97316"
            strokeWidth={1.5}
            dash={[6, 4]}
            cornerRadius={4}
          />
          <Text
            x={islandXPx + islandWidthPx / 2 - 50}
            y={islandYPx + islandDepthPx / 2 - 6}
            text="★ ISLAND ZONE (1800×900)"
            fontSize={9}
            fill="#f97316"
            fontStyle="bold"
            opacity={0.8}
          />
        </Group>
      )}

      {/* 4. Active Solid Architectural Walls (Thick Structural Outline) */}
      {/* Top / Back Wall */}
      {hasBackWall ? (
        <Line
          points={[-6, -4, roomWidthPx + 6, -4]}
          stroke="#64748b"
          strokeWidth={8}
          lineCap="round"
        />
      ) : (
        <Line
          points={[0, 0, roomWidthPx, 0]}
          stroke="#334155"
          strokeWidth={1.5}
          dash={[4, 4]}
        />
      )}

      {/* Left Wall */}
      {hasLeftWall ? (
        <Line
          points={[-4, -6, -4, roomLengthPx + 6]}
          stroke="#64748b"
          strokeWidth={8}
          lineCap="round"
        />
      ) : (
        <Line
          points={[0, 0, 0, roomLengthPx]}
          stroke="#334155"
          strokeWidth={1.5}
          dash={[4, 4]}
        />
      )}

      {/* Right Wall */}
      {hasRightWall ? (
        <Line
          points={[roomWidthPx + 4, -6, roomWidthPx + 4, roomLengthPx + 6]}
          stroke="#64748b"
          strokeWidth={8}
          lineCap="round"
        />
      ) : (
        <Line
          points={[roomWidthPx, 0, roomWidthPx, roomLengthPx]}
          stroke="#334155"
          strokeWidth={1.5}
          dash={[4, 4]}
        />
      )}

      {/* 5. Dimension Labels (Top & Left) */}
      <Text
        x={roomWidthPx / 2 - 60}
        y={-28}
        text={`↔ Width: ${roomWidthMm} mm (${(roomWidthMm / 1000).toFixed(2)} m)`}
        fontSize={11}
        fill="#94a3b8"
        fontStyle="bold"
      />
      <Text
        x={-30}
        y={roomLengthPx / 2 + 60}
        rotation={-90}
        text={`↕ Length: ${roomLengthMm} mm (${(roomLengthMm / 1000).toFixed(2)} m)`}
        fontSize={11}
        fill="#94a3b8"
        fontStyle="bold"
      />

      {/* 6. Preserved Openings (Doors & Windows), Structural Obstacles & Utility Points */}
      {(roomMetadata?.openings || []).map((op, idx) => {
        const offPx = mmToPx(op.offsetMm || 0, scale);
        const wPx = Math.max(8, mmToPx(op.widthMm || 800, scale));
        const isDoor = op.type === 'DOOR';
        const color = isDoor ? '#f59e0b' : '#38bdf8';
        let points = [offPx, 0, offPx + wPx, 0];
        let labelX = offPx + 4;
        let labelY = 6;
        if (op.wall === 'BOTTOM') {
          points = [offPx, roomLengthPx, offPx + wPx, roomLengthPx];
          labelY = roomLengthPx - 16;
        } else if (op.wall === 'LEFT') {
          points = [0, offPx, 0, offPx + wPx];
          labelX = 6;
          labelY = offPx + 4;
        } else if (op.wall === 'RIGHT') {
          points = [roomWidthPx, offPx, roomWidthPx, offPx + wPx];
          labelX = roomWidthPx - 54;
          labelY = offPx + 4;
        }
        return (
          <Group key={`opening-${idx}`} listening={false}>
            <Line points={points} stroke={color} strokeWidth={6} lineCap="round" />
            <Text x={labelX} y={labelY} text={`${op.type} (${op.widthMm}mm)`} fontSize={9} fill={color} fontStyle="bold" />
          </Group>
        );
      })}

      {(roomMetadata?.obstacles || []).map((obs, idx) => {
        const ox = mmToPx(obs.posXMm || 0, scale);
        const oy = mmToPx(obs.posYMm || 0, scale);
        const ow = Math.max(8, mmToPx(obs.widthMm || 300, scale));
        const od = Math.max(8, mmToPx(obs.depthMm || 300, scale));
        const isPillar = obs.type === 'PILLAR';
        return (
          <Group key={`obstacle-${idx}`} listening={false}>
            <Rect
              x={ox}
              y={oy}
              width={ow}
              height={od}
              fill={isPillar ? '#ef4444' : '#64748b'}
              opacity={isPillar ? 0.45 : 0.2}
              stroke={isPillar ? '#fca5a5' : '#94a3b8'}
              strokeWidth={1.5}
              dash={isPillar ? [] : [4, 3]}
            />
            <Text x={ox + 2} y={oy + 2} text={obs.type} fontSize={8} fill="#fecaca" fontStyle="bold" />
          </Group>
        );
      })}

      {(roomMetadata?.utilityPoints || []).map((u, idx) => {
        const ux = mmToPx(u.posXMm || 0, scale);
        const uy = mmToPx(u.posYMm || 0, scale);
        const color = u.type === 'PLUMBING' ? '#38bdf8' : u.type === 'GAS' ? '#f97316' : '#facc15';
        return (
          <Group key={`util-${idx}`} listening={false}>
            <Circle x={ux} y={uy} radius={6} fill={color} stroke="#0f172a" strokeWidth={1.5} />
            <Text x={ux + 8} y={uy - 4} text={u.type} fontSize={8} fill={color} fontStyle="bold" />
          </Group>
        );
      })}
    </Group>
  );
};
