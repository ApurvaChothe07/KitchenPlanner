import React, { useRef } from 'react';
import { Group, Rect, Text, Line } from 'react-konva';
import {
  mmToPx,
  pxToMm,
  snapToGridMm,
  clampWithinRoom,
  isLightColor,
  isCornerCabinetType,
  isWallElevatedType,
  isDoubleDoorCabinet,
  getCabinetDoorCount,
  isGlassDoorCabinet,
  isMeshDrawerCabinet,
  isRollingShutterCabinet,
  isOpenShelfCabinet,
  isChimneyWallCabinet,
  getCabinetChimneyStyle,
  getTallApplianceType,
  getRollingShutterColor,
  getCornerWingDepthMm,
  getCornerLayoutMode
} from '../../utils/coordinates';

const CABINET_COLORS = {
  BASE: { fill: '#1e293b', stroke: '#38bdf8', text: '#f8fafc' },
  SINGLE_DOOR_BASE: { fill: '#1e293b', stroke: '#38bdf8', text: '#f8fafc' },
  DOUBLE_DOOR_BASE: { fill: '#1e293b', stroke: '#0ea5e9', text: '#f8fafc' },
  SINK_BASE: { fill: '#0c4a6e', stroke: '#0284c7', text: '#e0f2fe' },
  HOB_BASE: { fill: '#7c2d12', stroke: '#ea580c', text: '#ffedd5' },
  DRAWER_BASE: { fill: '#334155', stroke: '#94a3b8', text: '#f1f5f9' },
  ONE_DRAWER_BASE: { fill: '#334155', stroke: '#38bdf8', text: '#f1f5f9' },
  TWO_DRAWER_BASE: { fill: '#1e293b', stroke: '#60a5fa', text: '#f1f5f9' },
  WALL: { fill: '#1e1b4b', stroke: '#818cf8', text: '#e0e7ff', dash: [4, 4] },
  SINGLE_DOOR_WALL: { fill: '#1e1b4b', stroke: '#818cf8', text: '#e0e7ff', dash: [4, 4] },
  DOUBLE_DOOR_WALL: { fill: '#1e1b4b', stroke: '#a5b4fc', text: '#e0e7ff', dash: [4, 4] },
  TRIPLE_DOOR_WALL: { fill: '#1e1b4b', stroke: '#38bdf8', text: '#e0e7ff', dash: [4, 4] },
  WALL_CORNER: { fill: '#312e81', stroke: '#818cf8', text: '#e0e7ff', dash: [4, 4] },
  TALL: { fill: '#064e3b', stroke: '#10b981', text: '#d1fae5' },
  SINGLE_DOOR_TALL: { fill: '#064e3b', stroke: '#10b981', text: '#d1fae5' },
  DOUBLE_DOOR_TALL: { fill: '#064e3b', stroke: '#34d399', text: '#d1fae5' },
  SPLIT_GLASS_TALL: { fill: '#0e7490', stroke: '#38bdf8', text: '#ecfeff' },
  LOFT_GLASS_TALL: { fill: '#0e7490', stroke: '#22d3ee', text: '#ecfeff' },
  CORNER: { fill: '#3730a3', stroke: '#6366f1', text: '#ede9fe' }
};

export const CabinetItem = ({
  cabinet,
  isSelected,
  isColliding,
  scale,
  roomWidthMm,
  roomLengthMm,
  onSelect,
  onMove
}) => {
  const groupRef = useRef(null);

  const isRotated = cabinet.rotation === 90 || cabinet.rotation === 270;
  const effWidthMm = isRotated ? cabinet.depthMm : cabinet.widthMm;
  const effDepthMm = isRotated ? cabinet.widthMm : cabinet.depthMm;

  const widthPx = mmToPx(cabinet.widthMm, scale);
  const depthPx = mmToPx(cabinet.depthMm, scale);
  const effWidthPx = mmToPx(effWidthMm, scale);
  const effDepthPx = mmToPx(effDepthMm, scale);
  const xPx = mmToPx(cabinet.posX, scale);
  const yPx = mmToPx(cabinet.posY, scale);

  const colorConfig = CABINET_COLORS[cabinet.cabinetType] || CABINET_COLORS.BASE;
  const cabinetFill = cabinet.finishColor || colorConfig.fill;
  const isLight = isLightColor(cabinetFill);
  const textColor = isLight ? '#0f172a' : colorConfig.text;
  const subtextColor = isLight ? '#334155' : '#94a3b8';

  const handleDragEnd = (e) => {
    const rawX = e.target.x();
    const rawY = e.target.y();

    // Group pivot is centered at (xPx + effWidthPx / 2, yPx + effDepthPx / 2)
    const centerXMm = pxToMm(rawX, scale);
    const centerYMm = pxToMm(rawY, scale);

    let mmX = Math.round(centerXMm - effWidthMm / 2);
    let mmY = Math.round(centerYMm - effDepthMm / 2);

    // Snap to 50mm grid
    mmX = snapToGridMm(mmX, 50);
    mmY = snapToGridMm(mmY, 50);

    // Clamp within room boundaries
    const clamped = clampWithinRoom(
      mmX,
      mmY,
      cabinet.widthMm,
      cabinet.depthMm,
      roomWidthMm,
      roomLengthMm,
      cabinet.rotation || 0
    );

    // Reset visual konva position to exact clamped/snapped pixel center
    e.target.x(mmToPx(clamped.posX + effWidthMm / 2, scale));
    e.target.y(mmToPx(clamped.posY + effDepthMm / 2, scale));

    onMove(cabinet.id, clamped.posX, clamped.posY, undefined, undefined, {
      alignNearby: true
    });
  };

  const isLCorner = isCornerCabinetType(cabinet.cabinetType);
  const isGlass = isGlassDoorCabinet(cabinet);
  const isMesh = isMeshDrawerCabinet(cabinet);
  const isRolling = isRollingShutterCabinet(cabinet);
  const isOpenShelf = isOpenShelfCabinet(cabinet);
  const isChimney = isChimneyWallCabinet(cabinet);
  const tallApplianceType = getTallApplianceType(cabinet);
  const tallAppTag =
    tallApplianceType === 'FRIDGE'
      ? 'FRIDGE'
      : tallApplianceType === 'OVEN_MW'
      ? 'OVEN/MW'
      : tallApplianceType === 'MULTI_APPLIANCE'
      ? 'OVEN+AF+MX'
      : '';
  const wingDepthPx = isLCorner ? mmToPx(getCornerWingDepthMm(cabinet), scale) : depthPx;
  const cornerMode = isLCorner ? getCornerLayoutMode(cabinet) : 'DOORS';
  const isHalfBlockedCorner = cabinet.cabinetType === 'CORNER' && cornerMode !== 'DOORS';
  const frontAccentColor = isSelected
    ? '#22c55e'
    : tallApplianceType === 'FRIDGE'
    ? '#38bdf8'
    : tallApplianceType !== 'NONE'
    ? '#f59e0b'
    : isOpenShelf
    ? '#f59e0b'
    : isGlass
    ? '#38bdf8'
    : isMesh
    ? '#f59e0b'
    : isRolling
    ? '#cbd5e1'
    : isLight
    ? '#0f172a'
    : '#94a3b8';
  const strokeColor = isColliding
    ? '#ef4444' // Red if overlapping
    : isSelected
    ? '#22c55e' // Bright Green if selected
    : tallApplianceType === 'FRIDGE'
    ? '#38bdf8'
    : tallApplianceType !== 'NONE'
    ? '#f59e0b'
    : isOpenShelf
    ? '#d97706'
    : isGlass
    ? '#38bdf8'
    : isMesh
    ? '#f59e0b'
    : isRolling
    ? '#94a3b8'
    : isLight
    ? '#475569'
    : colorConfig.stroke;
  const shutterTag = isChimney
    ? getCabinetChimneyStyle(cabinet) === 'T_SHAPE'
      ? 'CHIMNEY-T'
      : 'CHIMNEY-C'
    : tallAppTag
    ? tallAppTag
    : isOpenShelf
    ? 'OPEN'
    : isGlass
    ? 'GLASS'
    : isMesh
    ? 'MESH'
    : isRolling
    ? getRollingShutterColor(cabinet) === 'BLACK'
      ? 'ROLL-BLK'
      : 'ROLL-SLV'
    : '';
  const frontDash = isOpenShelf ? [6, 4] : isMesh ? [4, 3] : isRolling ? [2, 2] : undefined;

  return (
    <Group
      ref={groupRef}
      x={xPx + effWidthPx / 2}
      y={yPx + effDepthPx / 2}
      offsetX={widthPx / 2}
      offsetY={depthPx / 2}
      rotation={cabinet.rotation || 0}
      draggable
      onClick={(e) => {
        e.cancelBubble = true;
        onSelect(cabinet.id);
      }}
      onTap={(e) => {
        e.cancelBubble = true;
        onSelect(cabinet.id);
      }}
      onDragEnd={handleDragEnd}
    >
      {/* Cabinet Body: L-Shaped Polygon for CORNER / WALL_CORNER, Rectangle for Standard */}
      {isLCorner && wingDepthPx < widthPx && wingDepthPx < depthPx ? (
        <>
          <Line
            points={[
              0, 0,
              widthPx, 0,
              widthPx, wingDepthPx,
              wingDepthPx, wingDepthPx,
              wingDepthPx, depthPx,
              0, depthPx
            ]}
            closed
            fill={cabinetFill}
            stroke={strokeColor}
            strokeWidth={isSelected ? 3 : isColliding ? 3 : 1.5}
            dash={colorConfig.dash || []}
            shadowColor={isColliding ? '#ef4444' : isSelected ? '#22c55e' : '#000000'}
            shadowBlur={isSelected ? 10 : 4}
            shadowOpacity={isSelected ? 0.7 : 0.3}
          />
          {/* Half-Blocked Blind Panel vs Active Drawer Fronts on L-Corner */}
          {isHalfBlockedCorner ? (
            cornerMode === 'BLOCK_LEFT_DRAWERS' ? (
              <>
                {/* Blocked Left Wing Hatch */}
                <Rect
                  x={1}
                  y={wingDepthPx}
                  width={Math.max(4, wingDepthPx - 2)}
                  height={Math.max(4, depthPx - wingDepthPx - 1)}
                  fill="rgba(2, 6, 23, 0.52)"
                  listening={false}
                />
                <Line
                  points={[3, wingDepthPx + 3, wingDepthPx - 3, depthPx - 3]}
                  stroke="#94a3b8"
                  strokeWidth={1.2}
                  dash={[3, 3]}
                  listening={false}
                />
                <Line
                  points={[wingDepthPx - 3, wingDepthPx + 3, 3, depthPx - 3]}
                  stroke="#94a3b8"
                  strokeWidth={1.2}
                  dash={[3, 3]}
                  listening={false}
                />
                {/* Blocked Inner Edge */}
                <Line
                  points={[wingDepthPx - 2, wingDepthPx, wingDepthPx - 2, depthPx - 2]}
                  stroke="#475569"
                  strokeWidth={2}
                  listening={false}
                />
                {/* Drawers Active Right Half Front */}
                <Line
                  points={[wingDepthPx + 2, wingDepthPx - 3, widthPx - 2, wingDepthPx - 3]}
                  stroke={frontAccentColor}
                  strokeWidth={3.5}
                  listening={false}
                />
                <Line
                  points={[wingDepthPx + 4, wingDepthPx - 8, widthPx - 4, wingDepthPx - 8]}
                  stroke={frontAccentColor}
                  strokeWidth={1.4}
                  dash={[4, 2]}
                  listening={false}
                />
              </>
            ) : (
              <>
                {/* Blocked Right Wing Hatch */}
                <Rect
                  x={wingDepthPx}
                  y={1}
                  width={Math.max(4, widthPx - wingDepthPx - 1)}
                  height={Math.max(4, wingDepthPx - 2)}
                  fill="rgba(2, 6, 23, 0.52)"
                  listening={false}
                />
                <Line
                  points={[wingDepthPx + 3, 3, widthPx - 3, wingDepthPx - 3]}
                  stroke="#94a3b8"
                  strokeWidth={1.2}
                  dash={[3, 3]}
                  listening={false}
                />
                <Line
                  points={[widthPx - 3, 3, wingDepthPx + 3, wingDepthPx - 3]}
                  stroke="#94a3b8"
                  strokeWidth={1.2}
                  dash={[3, 3]}
                  listening={false}
                />
                {/* Blocked Inner Edge */}
                <Line
                  points={[wingDepthPx, wingDepthPx - 2, widthPx - 2, wingDepthPx - 2]}
                  stroke="#475569"
                  strokeWidth={2}
                  listening={false}
                />
                {/* Drawers Active Left Half Front */}
                <Line
                  points={[wingDepthPx - 3, wingDepthPx + 2, wingDepthPx - 3, depthPx - 2]}
                  stroke={frontAccentColor}
                  strokeWidth={3.5}
                  listening={false}
                />
                <Line
                  points={[wingDepthPx - 8, wingDepthPx + 4, wingDepthPx - 8, depthPx - 4]}
                  stroke={frontAccentColor}
                  strokeWidth={1.4}
                  dash={[4, 2]}
                  listening={false}
                />
              </>
            )
          ) : (
            /* Classic Inner L-shaped door front accents */
            <Line
              points={[widthPx - 2, wingDepthPx - 3, wingDepthPx - 3, wingDepthPx - 3, wingDepthPx - 3, depthPx - 2]}
              stroke={frontAccentColor}
              strokeWidth={shutterTag ? 3.5 : 2.5}
              dash={frontDash}
              listening={false}
            />
          )}
        </>
      ) : (
        <>
          <Rect
            width={widthPx}
            height={depthPx}
            fill={cabinetFill}
            stroke={strokeColor}
            strokeWidth={isSelected ? 3 : isColliding ? 3 : 1.5}
            dash={colorConfig.dash || []}
            shadowColor={isColliding ? '#ef4444' : isSelected ? '#22c55e' : '#000000'}
            shadowBlur={isSelected ? 10 : 4}
            shadowOpacity={isSelected ? 0.7 : 0.3}
            cornerRadius={2}
          />
          {/* Internal Hatch / Door Line indicating front edge (1, 2, or 3 doors) */}
          {(() => {
            const doorCount = getCabinetDoorCount(cabinet);
            if (doorCount > 1 && !isRolling) {
              const segW = (widthPx - (doorCount - 1) * 4 - 2) / doorCount;
              return Array.from({ length: doorCount }, (_, idx) => (
                <Rect
                  key={idx}
                  x={1 + idx * (segW + 4)}
                  y={depthPx - 4}
                  width={Math.max(2, segW)}
                  height={3}
                  fill={frontAccentColor}
                />
              ));
            }
            return (
              <Line
                points={[1, depthPx - 3, widthPx - 1, depthPx - 3]}
                stroke={frontAccentColor}
                strokeWidth={3}
                dash={frontDash}
                listening={false}
              />
            );
          })()}
        </>
      )}

      {/* Label: Type & Dimensions */}
      {widthPx > 35 && depthPx > 25 && (
        <>
          <Text
            x={4}
            y={4}
            text={
              isLCorner
                ? cabinet.cabinetType === 'WALL_CORNER'
                  ? 'L-WALL CORNER'
                  : isHalfBlockedCorner
                  ? 'L-CORNER (BLK+DRW)'
                  : 'L-CORNER'
                : cabinet.cabinetType.replace(/_/g, ' ')
            }
            fontSize={Math.max(8, Math.min(11, widthPx / 8))}
            fill={textColor}
            fontStyle="bold"
            listening={false}
          />
          <Text
            x={4}
            y={isLCorner ? Math.max(16, wingDepthPx - 16) : depthPx - 16}
            text={shutterTag ? `${cabinet.widthMm}×${cabinet.depthMm} · ${shutterTag}` : `${cabinet.widthMm}×${cabinet.depthMm}`}
            fontSize={Math.max(8, Math.min(10, widthPx / 8))}
            fill={isGlass ? '#38bdf8' : isMesh ? '#f59e0b' : isRolling ? '#cbd5e1' : subtextColor}
            listening={false}
          />
        </>
      )}

      {/* Elevation tag for Wall cabinets */}
      {isWallElevatedType(cabinet.cabinetType) && widthPx > 50 && (
        <Text
          x={widthPx - 45}
          y={4}
          text="▲ WALL"
          fontSize={8}
          fill="#818cf8"
          listening={false}
        />
      )}
    </Group>
  );
};
