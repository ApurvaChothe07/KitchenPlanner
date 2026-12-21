import React, { useRef } from 'react';
import { Group, Rect, Circle, Line, Text } from 'react-konva';
import {
  mmToPx,
  pxToMm,
  snapToGridMm,
  clampWithinRoom
} from '../../utils/coordinates';
import { getApplianceSpec } from '../../utils/applianceHelpers';

export const ApplianceItem2D = ({
  appliance,
  isSelected,
  scale,
  roomWidthMm,
  roomLengthMm,
  onSelect,
  onMove
}) => {
  const groupRef = useRef(null);
  const spec = getApplianceSpec(appliance.kind);

  const isRotated = appliance.rotation === 90 || appliance.rotation === 270;
  const effWidthMm = isRotated ? appliance.depthMm : appliance.widthMm;
  const effDepthMm = isRotated ? appliance.widthMm : appliance.depthMm;

  const widthPx = mmToPx(appliance.widthMm, scale);
  const depthPx = mmToPx(appliance.depthMm, scale);
  const effWidthPx = mmToPx(effWidthMm, scale);
  const effDepthPx = mmToPx(effDepthMm, scale);
  const xPx = mmToPx(appliance.posX, scale);
  const yPx = mmToPx(appliance.posY, scale);

  const handleDragEnd = (e) => {
    const rawX = e.target.x();
    const rawY = e.target.y();

    const centerXMm = pxToMm(rawX, scale);
    const centerYMm = pxToMm(rawY, scale);

    let mmX = snapToGridMm(Math.round(centerXMm - effWidthMm / 2), 50);
    let mmY = snapToGridMm(Math.round(centerYMm - effDepthMm / 2), 50);

    const clamped = clampWithinRoom(
      mmX,
      mmY,
      appliance.widthMm,
      appliance.depthMm,
      roomWidthMm,
      roomLengthMm,
      appliance.rotation || 0
    );

    e.target.x(mmToPx(clamped.posX + effWidthMm / 2, scale));
    e.target.y(mmToPx(clamped.posY + effDepthMm / 2, scale));

    onMove(appliance.id, clamped.posX, clamped.posY, undefined, undefined, {
      alignNearby: true
    });
  };

  const accent = isSelected ? '#22c55e' : spec.accentColor;

  return (
    <Group
      ref={groupRef}
      x={xPx + effWidthPx / 2}
      y={yPx + effDepthPx / 2}
      offsetX={widthPx / 2}
      offsetY={depthPx / 2}
      rotation={appliance.rotation || 0}
      draggable
      onClick={(e) => {
        e.cancelBubble = true;
        onSelect(appliance.id);
      }}
      onTap={(e) => {
        e.cancelBubble = true;
        onSelect(appliance.id);
      }}
      onDragEnd={handleDragEnd}
    >
      {/* Main Appliance Housing */}
      <Rect
        width={widthPx}
        height={depthPx}
        fill={spec.fillColor}
        stroke={accent}
        strokeWidth={isSelected ? 2.5 : 1.5}
        dash={appliance.kind === 'chimney' ? [5, 3] : undefined}
        cornerRadius={4}
        shadowColor={isSelected ? '#22c55e' : '#000000'}
        shadowBlur={isSelected ? 10 : 5}
        shadowOpacity={isSelected ? 0.75 : 0.35}
      />

      {/* Top-down Architectural Symbols by Appliance Kind */}
      {appliance.kind === 'stove' && widthPx > 24 && depthPx > 18 && (
        <>
          {[
            [0.27, 0.3, 0.14],
            [0.73, 0.3, 0.15],
            [0.27, 0.7, 0.11],
            [0.73, 0.7, 0.13]
          ].map(([rx, ry, rr], i) => (
            <Circle
              key={i}
              x={widthPx * rx}
              y={depthPx * ry}
              radius={Math.max(2, Math.min(widthPx, depthPx) * rr)}
              stroke="#fb923c"
              strokeWidth={1.3}
              listening={false}
            />
          ))}
        </>
      )}

      {appliance.kind === 'chimney' && widthPx > 24 && depthPx > 18 && (
        <>
          <Rect
            x={widthPx * 0.28}
            y={depthPx * 0.15}
            width={widthPx * 0.44}
            height={depthPx * 0.5}
            stroke="#38bdf8"
            strokeWidth={1.2}
            dash={[3, 2]}
            listening={false}
          />
          <Circle
            x={widthPx / 2}
            y={depthPx * 0.4}
            radius={Math.max(2, Math.min(widthPx, depthPx) * 0.15)}
            stroke="#bae6fd"
            strokeWidth={1}
            listening={false}
          />
        </>
      )}

      {appliance.kind === 'oven' && widthPx > 18 && depthPx > 14 && (
        <Line
          points={[3, depthPx - 3, widthPx - 3, depthPx - 3]}
          stroke="#fb923c"
          strokeWidth={3}
          listening={false}
        />
      )}

      {appliance.kind === 'airFryer' && widthPx > 14 && depthPx > 14 && (
        <Circle
          x={widthPx / 2}
          y={depthPx / 2}
          radius={Math.max(3, Math.min(widthPx, depthPx) * 0.26)}
          stroke="#38bdf8"
          strokeWidth={1.4}
          listening={false}
        />
      )}

      {appliance.kind === 'mixer' && widthPx > 12 && depthPx > 12 && (
        <>
          <Circle
            x={widthPx / 2}
            y={depthPx / 2}
            radius={Math.max(3, Math.min(widthPx, depthPx) * 0.28)}
            stroke="#a3e635"
            strokeWidth={1.4}
            listening={false}
          />
          <Circle
            x={widthPx / 2}
            y={depthPx / 2}
            radius={Math.max(1.5, Math.min(widthPx, depthPx) * 0.1)}
            fill="#e2e8f0"
            listening={false}
          />
        </>
      )}

      {(appliance.kind === 'fridge' || appliance.kind === 'dishwasher') && widthPx > 20 && (
        <Line
          points={[4, depthPx - 3, widthPx - 4, depthPx - 3]}
          stroke={appliance.kind === 'fridge' ? '#22d3ee' : '#cbd5e1'}
          strokeWidth={3}
          listening={false}
        />
      )}

      {/* Label */}
      {widthPx > 18 && depthPx > 12 && (
        <Text
          x={3}
          y={3}
          text={spec.shortTag}
          fontSize={Math.max(7, Math.min(10, widthPx / 5.5))}
          fill="#f8fafc"
          fontStyle="bold"
          listening={false}
        />
      )}
    </Group>
  );
};
