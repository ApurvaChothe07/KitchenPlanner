import React, { useMemo } from 'react';
import * as THREE from 'three';
import { to3DCoordinates, getCornerWingDepthMm,
  isBaseCabinetType,
  isWallCabinetType,
  isTallCabinetType,
  isDoubleDoorCabinet,
  getCabinetDoorCount,
  isGlassDoorCabinet,
  isMeshDrawerCabinet,
  isRollingShutterCabinet
} from '../../utils/coordinates';
import { SpecialtyCabinetBody } from '../canvas3d/SpecialCabinetCompartment';
import {
  StoveAppliance,
  BuiltInTallOvenModule,
  BuiltInUnderCounterOvenModule,
  DishwasherAppliance
} from './StudioAppliances';
import { getTerrazzoTexture, getMarbleTexture, getGraniteTexture } from '../../utils/realisticTextures';

export const RealisticCabinet3D = ({
  cabinet,
  roomWidthMm,
  roomLengthMm,
  finishStyle = 'CUSTOM', // 'CUSTOM' (per-component 3D colors) | 'SAGE_GLOSS' | 'ALABASTER' | 'CHARCOAL'
  countertopStyle = 'TERRAZZO', // 'TERRAZZO' | 'WHITE_QUARTZ' | 'BLACK_GRANITE'
  includeAppliances = true,
  isStoveAssigned = false,
  isDishwasherAssigned = false,
  isBuiltInOvenAssigned = false,
  isUnderCounterOvenAssigned = false,
  isFridgeEnabled = true,
  isChimneyEnabled = true,
  enableGlassShowcase = false,
  isSelected = false,
  onSelectCabinet
}) => {
  const { position, dimensions, rotationY } = to3DCoordinates(
    cabinet,
    roomWidthMm,
    roomLengthMm
  );

  const [widthM, heightM, depthM] = dimensions;
  const isBaseCorner = cabinet.cabinetType === 'CORNER';
  const isWallCorner = cabinet.cabinetType === 'WALL_CORNER';
  const isBase = !isBaseCorner && isBaseCabinetType(cabinet.cabinetType);
  const isWall = isWallCabinetType(cabinet.cabinetType);
  const isTall = isTallCabinetType(cabinet.cabinetType);
  const hasDoubleDoor = isDoubleDoorCabinet(cabinet);
  const doorCount = getCabinetDoorCount(cabinet);
  const wingM = (isBaseCorner || isWallCorner) ? getCornerWingDepthMm(cabinet) / 1000 : depthM;
  const armExtDepthM = Math.max(0.05, depthM - wingM);
  const armExtWidthM = Math.max(0.05, widthM - wingM);

  // Determine Shutter Color:
  // In 'CUSTOM' mode (default), reflect each component's individual 3D color (finishColor)
  // Preserves multi-color schemes (e.g. contrasting base vs wall vs tall units)
  const shutterColor = useMemo(() => {
    if (finishStyle === 'CUSTOM') {
      return (
        cabinet.finishColor ||
        (cabinet.shutterMaterial === 'ACRYLIC'
          ? '#f8fafc'
          : cabinet.shutterMaterial === 'PU_LACQUER'
          ? '#38bdf8'
          : '#68846f')
      );
    }
    // Global architectural theme presets (when explicitly selected by user)
    switch (finishStyle) {
      case 'SAGE_GLOSS':
        return '#68846f'; // Architectural Sage Green from reference photo
      case 'ALABASTER':
        return '#f1ede4'; // Warm alabaster cream
      case 'CHARCOAL':
        return '#1e293b'; // Deep slate matte
      default:
        return (
          cabinet.finishColor ||
          (cabinet.shutterMaterial === 'ACRYLIC'
            ? '#f8fafc'
            : cabinet.shutterMaterial === 'PU_LACQUER'
            ? '#38bdf8'
            : '#68846f')
        );
    }
  }, [finishStyle, cabinet.finishColor, cabinet.shutterMaterial]);

  // Physical PBR Material properties based on shutter finish & style
  const physicalProps = useMemo(() => {
    if (finishStyle === 'CHARCOAL') {
      return { roughness: 0.45, metalness: 0.05, clearcoat: 0.0, clearcoatRoughness: 0.2 };
    }
    if (cabinet.shutterMaterial === 'LAMINATE') {
      return { roughness: 0.5, metalness: 0.02, clearcoat: 0.0, clearcoatRoughness: 0.3 };
    }
    if (cabinet.shutterMaterial === 'PU_LACQUER') {
      return { roughness: 0.22, metalness: 0.05, clearcoat: 0.45, clearcoatRoughness: 0.15 };
    }
    // High-gloss acrylic or architectural satin clearcoat
    return { roughness: 0.12, metalness: 0.05, clearcoat: 0.75, clearcoatRoughness: 0.1 };
  }, [finishStyle, cabinet.shutterMaterial]);

  // Resolve Countertop Texture & Material
  const countertopMap = useMemo(() => {
    if (countertopStyle === 'TERRAZZO') return getTerrazzoTexture();
    if (countertopStyle === 'WHITE_QUARTZ') return getMarbleTexture();
    if (countertopStyle === 'BLACK_GRANITE') return getGraniteTexture();
    return getTerrazzoTexture();
  }, [countertopStyle]);

  const countertopColor = countertopStyle === 'BLACK_GRANITE' ? '#111827' : '#ffffff';

  const countertopThickness = 0.04; // 40mm solid surface
  const plinthHeight = 0.1; // 100mm toe-kick

  const isMeshDrawer = isMeshDrawerCabinet(cabinet);
  const isRollingShutter = isRollingShutterCabinet(cabinet);
  const isGlassShutter = isGlassDoorCabinet(cabinet);

  // Check if this tall unit is configured as a refrigerator
  const isRefrigerator =
    cabinet.cabinetType === 'TALL' &&
    includeAppliances &&
    isFridgeEnabled &&
    !isGlassShutter &&
    !isMeshDrawer &&
    !isRollingShutter &&
    (cabinet.notes?.toLowerCase().includes('fridge') ||
      cabinet.notes?.toLowerCase().includes('refrigerator') ||
      widthM >= 0.85);

  const isGlassDisplay =
    !isRefrigerator &&
    (isGlassShutter ||
      (enableGlassShowcase &&
        (isTall || isWall) &&
        cabinet.notes?.toLowerCase().includes('glass')));
  const isSplitGlassTall =
    cabinet.cabinetType === 'SPLIT_GLASS_TALL' ||
    cabinet.cabinetType === 'LOFT_GLASS_TALL';
  const specialtyVariant = !isRefrigerator
    ? isSplitGlassTall
      ? cabinet.cabinetType
      : isGlassDisplay
      ? 'GLASS'
      : isMeshDrawer
      ? 'MESH_DRAWER'
      : isRollingShutter
      ? 'ROLLING_SHUTTER'
      : null
    : null;
  const drawerCount =
    cabinet.cabinetType === 'ONE_DRAWER_BASE'
      ? 1
      : cabinet.cabinetType === 'TWO_DRAWER_BASE'
      ? 2
      : cabinet.cabinetType === 'DRAWER_BASE'
      ? 3
      : 0;

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelectCabinet && onSelectCabinet(cabinet);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Interactive Selection Highlight */}
      {isSelected && (
        <mesh
          position={[
            0,
            isBase ? plinthHeight / 2 - countertopThickness / 2 : isTall ? plinthHeight / 2 : 0,
            0
          ]}
        >
          <boxGeometry
            args={[
              widthM + 0.02,
              isBase
                ? heightM - plinthHeight - countertopThickness + 0.02
                : isTall
                ? heightM - plinthHeight + 0.02
                : heightM + 0.02,
              depthM + 0.02
            ]}
          />
          <meshBasicMaterial color="#f59e0b" wireframe />
        </mesh>
      )}
      {/* ============================================================ */}
      {/* 1. BASE UNITS (Standard, Drawers, Sink, Cooktop)             */}
      {/* ============================================================ */}
      {isBase && (
        <group>
          {isDishwasherAssigned && includeAppliances && !specialtyVariant ? (
            <DishwasherAppliance
              width={widthM}
              height={heightM}
              depth={depthM}
              standalone={true}
              countertopColor={countertopColor}
            />
          ) : (
            <>
              {/* A. Plinth / Toe-kick Recess */}
              <mesh position={[0, -heightM / 2 + plinthHeight / 2, -0.035]} castShadow receiveShadow>
                <boxGeometry args={[widthM - 0.01, plinthHeight, depthM - 0.07]} />
                <meshStandardMaterial color="#020617" roughness={0.9} />
              </mesh>

              {/* B. Base Carcass & Shutters (Under-Counter Oven / Specialty / Solid PBR Carcass) */}
              {isUnderCounterOvenAssigned && includeAppliances ? (
                <group position={[0, plinthHeight / 2 - countertopThickness / 2, 0]}>
                  <BuiltInUnderCounterOvenModule
                    width={widthM - 0.004}
                    height={heightM - plinthHeight - countertopThickness}
                    depth={depthM}
                    carcassColor={shutterColor}
                    roughness={physicalProps.roughness}
                  />
                </group>
              ) : specialtyVariant ? (
                <SpecialtyCabinetBody
                  variant={specialtyVariant}
                  width={widthM - 0.004}
                  height={heightM - plinthHeight - countertopThickness}
                  depth={depthM}
                  position={[0, plinthHeight / 2 - countertopThickness / 2, 0]}
                  carcassColor={shutterColor}
                  hasDoubleDoor={hasDoubleDoor}
                  shelfCount={drawerCount > 0 ? 0 : 1}
                  drawerCount={drawerCount}
                  realistic={true}
                  roughness={physicalProps.roughness}
                />
              ) : (
                <>
                  <mesh
                    position={[0, plinthHeight / 2 - countertopThickness / 2, 0]}
                    castShadow
                    receiveShadow
                  >
                    <boxGeometry
                      args={[widthM - 0.004, heightM - plinthHeight - countertopThickness, depthM]}
                    />
                    <meshPhysicalMaterial
                      color={shutterColor}
                      roughness={physicalProps.roughness}
                      metalness={physicalProps.metalness}
                      clearcoat={physicalProps.clearcoat}
                      clearcoatRoughness={physicalProps.clearcoatRoughness}
                    />
                  </mesh>

                  {/* C. Modern Handleless Gola Profile / Shadow Gap Accent */}
                  <mesh
                    position={[0, heightM / 2 - countertopThickness - 0.025, depthM / 2 + 0.002]}
                    castShadow
                  >
                    <boxGeometry args={[widthM - 0.004, 0.025, 0.02]} />
                    <meshStandardMaterial color="#09090b" roughness={0.7} />
                  </mesh>

                  {/* D. Drawer Separation Lines for Drawer Units (1, 2, or 3 Drawers) */}
                  {cabinet.cabinetType === 'ONE_DRAWER_BASE' && (
                    <mesh position={[0, heightM * 0.2, depthM / 2 + 0.01]}>
                      <boxGeometry args={[widthM * 0.72, 0.012, 0.014]} />
                      <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
                    </mesh>
                  )}
                  {cabinet.cabinetType === 'TWO_DRAWER_BASE' && (
                    <>
                      <mesh position={[0, 0.0, depthM / 2 + 0.002]}>
                        <boxGeometry args={[widthM - 0.01, 0.006, 0.004]} />
                        <meshStandardMaterial color="#0f172a" />
                      </mesh>
                      <mesh position={[0, heightM * 0.22, depthM / 2 + 0.01]}>
                        <boxGeometry args={[widthM * 0.72, 0.01, 0.012]} />
                        <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
                      </mesh>
                      <mesh position={[0, -heightM * 0.14, depthM / 2 + 0.01]}>
                        <boxGeometry args={[widthM * 0.72, 0.01, 0.012]} />
                        <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
                      </mesh>
                    </>
                  )}
                  {cabinet.cabinetType === 'DRAWER_BASE' && (
                    <>
                      <mesh position={[0, heightM * 0.1, depthM / 2 + 0.002]}>
                        <boxGeometry args={[widthM - 0.01, 0.006, 0.004]} />
                        <meshStandardMaterial color="#0f172a" />
                      </mesh>
                      <mesh position={[0, -heightM * 0.18, depthM / 2 + 0.002]}>
                        <boxGeometry args={[widthM - 0.01, 0.006, 0.004]} />
                        <meshStandardMaterial color="#0f172a" />
                      </mesh>
                      <mesh position={[0, heightM * 0.12, depthM / 2 + 0.01]}>
                        <boxGeometry args={[widthM * 0.7, 0.01, 0.012]} />
                        <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
                      </mesh>
                      <mesh position={[0, -heightM * 0.16, depthM / 2 + 0.01]}>
                        <boxGeometry args={[widthM * 0.7, 0.01, 0.012]} />
                        <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
                      </mesh>
                    </>
                  )}
                  {cabinet.cabinetType !== 'ONE_DRAWER_BASE' &&
                    cabinet.cabinetType !== 'TWO_DRAWER_BASE' &&
                    cabinet.cabinetType !== 'DRAWER_BASE' &&
                    cabinet.cabinetType !== 'HOB_BASE' && (
                      hasDoubleDoor ? (
                        <>
                          <mesh position={[0, plinthHeight / 2 - countertopThickness / 2, depthM / 2 + 0.002]}>
                            <boxGeometry args={[0.006, heightM - plinthHeight - countertopThickness - 0.035, 0.004]} />
                            <meshStandardMaterial color="#09090b" />
                          </mesh>
                          <mesh position={[-Math.min(0.055, widthM * 0.12), heightM * 0.08, depthM / 2 + 0.012]}>
                            <boxGeometry args={[0.01, 0.18, 0.014]} />
                            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
                          </mesh>
                          <mesh position={[Math.min(0.055, widthM * 0.12), heightM * 0.08, depthM / 2 + 0.012]}>
                            <boxGeometry args={[0.01, 0.18, 0.014]} />
                            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
                          </mesh>
                        </>
                      ) : (
                        <mesh position={[widthM * 0.34, heightM * 0.08, depthM / 2 + 0.012]}>
                          <boxGeometry args={[0.01, 0.18, 0.014]} />
                          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
                        </mesh>
                      )
                    )}
                </>
              )}

              {/* E. Countertop Slab with Beveled Nose & Terrazzo/Stone Texture */}
              <mesh
                position={[0, heightM / 2 - countertopThickness / 2, 0.015]}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[widthM + 0.004, countertopThickness, depthM + 0.03]} />
                <meshStandardMaterial
                  map={countertopMap}
                  color={countertopColor}
                  roughness={0.25}
                  metalness={0.15}
                />
              </mesh>
            </>
          )}

          {/* F. SINK UNIT: Undermount Basin & Chrome Swan-Neck Faucet */}
          {cabinet.cabinetType === 'SINK_BASE' && includeAppliances && (
            <group position={[0, heightM / 2 + 0.002, 0]}>
              <mesh position={[0, 0, 0]} receiveShadow>
                <boxGeometry
                  args={[Math.min(0.68, widthM * 0.8), 0.006, Math.min(0.44, depthM * 0.72)]}
                />
                <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.2} />
              </mesh>
              <mesh position={[0, -0.06, 0]}>
                <boxGeometry
                  args={[Math.min(0.62, widthM * 0.72), 0.12, Math.min(0.38, depthM * 0.62)]}
                />
                <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.25} />
              </mesh>
              <mesh position={[0, 0.03, -depthM * 0.22]}>
                <cylinderGeometry args={[0.022, 0.025, 0.06, 16]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.1} />
              </mesh>
              <mesh position={[0, 0.18, -depthM * 0.18]}>
                <torusGeometry args={[0.08, 0.012, 12, 24, Math.PI]} />
                <meshStandardMaterial color="#f8fafc" metalness={0.98} roughness={0.08} />
              </mesh>
              <mesh position={[0.04, 0.08, -depthM * 0.22]} rotation={[0, 0, -0.4]}>
                <cylinderGeometry args={[0.006, 0.006, 0.07, 12]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.1} />
              </mesh>
            </group>
          )}

          {/* G. STOVE / HOB UNIT: 4-Burner Glass Gas Stove */}
          {isStoveAssigned && includeAppliances && (
            <StoveAppliance
              width={Math.min(0.76, widthM * 0.84)}
              depth={Math.min(0.48, depthM * 0.78)}
              position={[0, heightM / 2 + 0.002, 0]}
            />
          )}
        </group>
      )}

      {/* ============================================================ */}
      {/* 2. WALL UNITS (Overhead Cabinets & Under-Cabinet LED Strip)  */}
      {/* ============================================================ */}
      {isWall && (
        <group castShadow receiveShadow>
          {specialtyVariant ? (
            <SpecialtyCabinetBody
              variant={specialtyVariant}
              width={widthM - 0.004}
              height={heightM}
              depth={depthM}
              carcassColor={shutterColor}
              hasDoubleDoor={hasDoubleDoor}
              doorCount={doorCount}
              shelfCount={1}
              enablePointLight={specialtyVariant === 'GLASS'}
              realistic={true}
              roughness={physicalProps.roughness}
            />
          ) : (
            <>
              {/* A. Wall Cabinet Body */}
              <mesh position={[0, 0, 0]} castShadow receiveShadow>
                <boxGeometry args={[widthM - 0.004, heightM, depthM]} />
                <meshPhysicalMaterial
                  color={shutterColor}
                  roughness={physicalProps.roughness}
                  metalness={physicalProps.metalness}
                  clearcoat={physicalProps.clearcoat}
                  clearcoatRoughness={physicalProps.clearcoatRoughness}
                />
              </mesh>

              {/* Subtle Finger Pull Bottom Gap */}
              <mesh position={[0, -heightM / 2 + 0.01, depthM / 2 + 0.002]}>
                <boxGeometry args={[widthM - 0.01, 0.018, 0.01]} />
                <meshStandardMaterial color="#0f172a" roughness={0.8} />
              </mesh>
              {doorCount === 3 ? (
                <>
                  {[-widthM / 6, widthM / 6].map((mx, idx) => (
                    <mesh key={idx} position={[mx, 0, depthM / 2 + 0.002]}>
                      <boxGeometry args={[0.005, heightM - 0.025, 0.004]} />
                      <meshStandardMaterial color="#09090b" />
                    </mesh>
                  ))}
                  {[-widthM / 6 - 0.045, -widthM / 6 + 0.045, widthM / 6 + 0.045].map((hx, idx) => (
                    <mesh key={`h-${idx}`} position={[hx, -heightM * 0.22, depthM / 2 + 0.01]}>
                      <boxGeometry args={[0.008, 0.14, 0.012]} />
                      <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
                    </mesh>
                  ))}
                </>
              ) : hasDoubleDoor ? (
                <>
                  <mesh position={[0, 0, depthM / 2 + 0.002]}>
                    <boxGeometry args={[0.005, heightM - 0.025, 0.004]} />
                    <meshStandardMaterial color="#09090b" />
                  </mesh>
                  <mesh position={[-Math.min(0.055, widthM * 0.12), -heightM * 0.22, depthM / 2 + 0.01]}>
                    <boxGeometry args={[0.008, 0.14, 0.012]} />
                    <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
                  </mesh>
                  <mesh position={[Math.min(0.055, widthM * 0.12), -heightM * 0.22, depthM / 2 + 0.01]}>
                    <boxGeometry args={[0.008, 0.14, 0.012]} />
                    <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
                  </mesh>
                </>
              ) : (
                <mesh position={[widthM * 0.34, -heightM * 0.22, depthM / 2 + 0.01]}>
                  <boxGeometry args={[0.008, 0.14, 0.012]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
                </mesh>
              )}
            </>
          )}

          {/* C. Under-Cabinet Warm LED Light Strip (Illuminates Backsplash) */}
          <group position={[0, -heightM / 2 - 0.005, depthM * 0.1]}>
            {/* Emissive Strip */}
            <mesh>
              <boxGeometry args={[widthM * 0.9, 0.006, 0.02]} />
              <meshBasicMaterial color="#fef08a" />
            </mesh>
            {/* Downward Warm Ambient Glow */}
            <pointLight
              color="#fef08a"
              intensity={0.45}
              distance={1.2}
              decay={2}
              position={[0, -0.05, 0]}
            />
          </group>

          {/* D. Integrated Chimney Extractor Hood for HOB Run (hidden when dedicated Studio Chimney is active) */}
          {cabinet.notes?.toLowerCase().includes('chimney') && includeAppliances && !isChimneyEnabled && (
            <group position={[0, -0.15, 0.04]}>
              <mesh castShadow>
                <boxGeometry args={[widthM, 0.06, depthM + 0.12]} />
                <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.15} />
              </mesh>
            </group>
          )}
        </group>
      )}

      {/* ============================================================ */}
      {/* 3. TALL UNITS / REFRIGERATOR / CROCKERY SHOWCASE             */}
      {/* ============================================================ */}
      {isTall && (
        <group castShadow receiveShadow>
          {isRefrigerator ? (
            /* DOUBLE-DOOR FRENCH REFRIGERATOR (As in Reference Photo 1 & 2) */
            <group>
              {/* Plinth */}
              <mesh position={[0, -heightM / 2 + 0.03, -0.02]}>
                <boxGeometry args={[widthM - 0.02, 0.06, depthM - 0.04]} />
                <meshStandardMaterial color="#09090b" roughness={0.9} />
              </mesh>

              {/* Stainless Steel Refrigerator Body */}
              <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
                <boxGeometry args={[widthM, heightM - 0.06, depthM]} />
                <meshPhysicalMaterial
                  color="#cbd5e1"
                  metalness={0.88}
                  roughness={0.18}
                  clearcoat={0.3}
                />
              </mesh>

              {/* French Door Center Seam Divider */}
              <mesh position={[0, 0.03, depthM / 2 + 0.002]}>
                <boxGeometry args={[0.008, heightM - 0.08, 0.006]} />
                <meshStandardMaterial color="#0f172a" />
              </mesh>

              {/* Left Door Long Vertical Handle */}
              <mesh position={[-0.04, 0.1, depthM / 2 + 0.025]}>
                <cylinderGeometry args={[0.012, 0.012, heightM * 0.5, 16]} />
                <meshStandardMaterial color="#09090b" roughness={0.3} metalness={0.9} />
              </mesh>

              {/* Right Door Long Vertical Handle */}
              <mesh position={[0.04, 0.1, depthM / 2 + 0.025]}>
                <cylinderGeometry args={[0.012, 0.012, heightM * 0.5, 16]} />
                <meshStandardMaterial color="#09090b" roughness={0.3} metalness={0.9} />
              </mesh>

              {/* In-Door Water / Ice Dispenser Unit (Left Door) */}
              <mesh position={[-widthM * 0.25, 0.12, depthM / 2 + 0.004]}>
                <boxGeometry args={[0.18, 0.32, 0.012]} />
                <meshStandardMaterial color="#020617" roughness={0.2} metalness={0.5} />
              </mesh>
              <mesh position={[-widthM * 0.25, 0.12, depthM / 2 + 0.012]}>
                <boxGeometry args={[0.12, 0.22, 0.01]} />
                <meshStandardMaterial color="#1e293b" roughness={0.4} />
              </mesh>
            </group>
          ) : specialtyVariant ? (
            /* SPECIALTY TALL SHOWCASE (Transparent Glass / Pull-Out Mesh Drawers / Rolling Shutter) */
            <group>
              <mesh position={[0, -heightM / 2 + plinthHeight / 2, -0.02]}>
                <boxGeometry args={[widthM - 0.02, plinthHeight, depthM - 0.04]} />
                <meshStandardMaterial color="#020617" roughness={0.9} />
              </mesh>
              <SpecialtyCabinetBody
                variant={specialtyVariant}
                width={widthM - 0.004}
                height={heightM - plinthHeight}
                depth={depthM}
                position={[0, plinthHeight / 2, 0]}
                carcassColor={shutterColor}
                hasDoubleDoor={hasDoubleDoor}
                shelfCount={4}
                verticalLed={true}
                enablePointLight={true}
                realistic={true}
                roughness={physicalProps.roughness}
              />
            </group>
          ) : (isBuiltInOvenAssigned || cabinet.notes?.toLowerCase().includes('oven') || cabinet.notes?.toLowerCase().includes('microwave')) && includeAppliances ? (
            /* TALL BUILT-IN OVEN & MICROWAVE TOWER */
            <group>
              <mesh position={[0, -heightM / 2 + plinthHeight / 2, -0.025]}>
                <boxGeometry args={[widthM - 0.02, plinthHeight, depthM - 0.05]} />
                <meshStandardMaterial color="#020617" roughness={0.9} />
              </mesh>
              <group position={[0, plinthHeight / 2, 0]}>
                <BuiltInTallOvenModule
                  width={widthM - 0.004}
                  height={heightM - plinthHeight}
                  depth={depthM}
                  carcassColor={shutterColor}
                  roughness={physicalProps.roughness}
                />
              </group>
            </group>
          ) : (
            /* STANDARD TALL PANTRY TOWER */
            <group>
              <mesh position={[0, -heightM / 2 + plinthHeight / 2, -0.025]}>
                <boxGeometry args={[widthM - 0.02, plinthHeight, depthM - 0.05]} />
                <meshStandardMaterial color="#020617" roughness={0.9} />
              </mesh>

              <mesh position={[0, plinthHeight / 2, 0]} castShadow receiveShadow>
                <boxGeometry args={[widthM - 0.004, heightM - plinthHeight, depthM]} />
                <meshPhysicalMaterial
                  color={shutterColor}
                  roughness={physicalProps.roughness}
                  metalness={physicalProps.metalness}
                  clearcoat={physicalProps.clearcoat}
                  clearcoatRoughness={physicalProps.clearcoatRoughness}
                />
              </mesh>

              {/* Clean Horizontal Accent Split */}
              <mesh position={[0, 0.05, depthM / 2 + 0.002]}>
                <boxGeometry args={[widthM, 0.006, 0.004]} />
                <meshStandardMaterial color="#0f172a" />
              </mesh>

              {/* Single vs Double Door Tall Shutters */}
              {hasDoubleDoor ? (
                <>
                  <mesh position={[0, plinthHeight / 2, depthM / 2 + 0.002]}>
                    <boxGeometry args={[0.006, heightM - plinthHeight - 0.02, 0.004]} />
                    <meshStandardMaterial color="#09090b" />
                  </mesh>
                  <mesh position={[-Math.min(0.06, widthM * 0.12), 0.1, depthM / 2 + 0.014]}>
                    <boxGeometry args={[0.012, 0.45, 0.015]} />
                    <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
                  </mesh>
                  <mesh position={[Math.min(0.06, widthM * 0.12), 0.1, depthM / 2 + 0.014]}>
                    <boxGeometry args={[0.012, 0.45, 0.015]} />
                    <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
                  </mesh>
                </>
              ) : (
                <mesh position={[widthM / 3.5, 0.1, depthM / 2 + 0.014]}>
                  <boxGeometry args={[0.012, 0.45, 0.015]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
                </mesh>
              )}
            </group>
          )}
        </group>
      )}

      {/* ============================================================ */}
      {/* 4. L-SHAPED CORNER UNITS (Base Carousel / Overhead Wall)     */}
      {/* ============================================================ */}
      {isBaseCorner && (
        <group>
          {/* L-Plinth */}
          <mesh position={[0, -heightM / 2 + plinthHeight / 2, -depthM / 2 + wingM / 2 - 0.025]} castShadow receiveShadow>
            <boxGeometry args={[widthM - 0.01, plinthHeight, wingM - 0.05]} />
            <meshStandardMaterial color="#020617" roughness={0.9} />
          </mesh>
          <mesh position={[-widthM / 2 + wingM / 2 - 0.025, -heightM / 2 + plinthHeight / 2, armExtDepthM / 2 - 0.01]} castShadow receiveShadow>
            <boxGeometry args={[wingM - 0.05, plinthHeight, armExtDepthM]} />
            <meshStandardMaterial color="#020617" roughness={0.9} />
          </mesh>

          {specialtyVariant ? (
            <SpecialtyCabinetBody
              variant={specialtyVariant}
              isCorner={true}
              width={widthM - 0.004}
              height={heightM - plinthHeight - countertopThickness}
              depth={depthM}
              wing={wingM}
              position={[0, plinthHeight / 2 - countertopThickness / 2, 0]}
              carcassColor={shutterColor}
              realistic={true}
              roughness={physicalProps.roughness}
            />
          ) : (
            <>
              {/* L-Carcass & PBR Acrylic/Laminate Shutters */}
              <mesh position={[0, plinthHeight / 2 - countertopThickness / 2, -depthM / 2 + wingM / 2]} castShadow receiveShadow>
                <boxGeometry args={[widthM - 0.004, heightM - plinthHeight - countertopThickness, wingM]} />
                <meshPhysicalMaterial color={shutterColor} roughness={physicalProps.roughness} metalness={physicalProps.metalness} clearcoat={physicalProps.clearcoat} clearcoatRoughness={physicalProps.clearcoatRoughness} />
              </mesh>
              <mesh position={[-widthM / 2 + wingM / 2, plinthHeight / 2 - countertopThickness / 2, wingM / 2]} castShadow receiveShadow>
                <boxGeometry args={[wingM, heightM - plinthHeight - countertopThickness, armExtDepthM - 0.004]} />
                <meshPhysicalMaterial color={shutterColor} roughness={physicalProps.roughness} metalness={physicalProps.metalness} clearcoat={physicalProps.clearcoat} clearcoatRoughness={physicalProps.clearcoatRoughness} />
              </mesh>

              {/* Gola Handleless Shadow Gaps along inner L edges */}
              <mesh position={[widthM / 2 - armExtWidthM / 2, heightM / 2 - countertopThickness - 0.025, -depthM / 2 + wingM + 0.002]}>
                <boxGeometry args={[armExtWidthM, 0.025, 0.02]} />
                <meshStandardMaterial color="#09090b" roughness={0.7} />
              </mesh>
              <mesh position={[-widthM / 2 + wingM + 0.002, heightM / 2 - countertopThickness - 0.025, depthM / 2 - armExtDepthM / 2]}>
                <boxGeometry args={[0.02, 0.025, armExtDepthM]} />
                <meshStandardMaterial color="#09090b" roughness={0.7} />
              </mesh>
            </>
          )}

          {/* Textured L-Countertop Slab */}
          <mesh position={[0, heightM / 2 - countertopThickness / 2, -depthM / 2 + wingM / 2 + 0.015]} castShadow receiveShadow>
            <boxGeometry args={[widthM + 0.004, countertopThickness, wingM + 0.03]} />
            <meshStandardMaterial map={countertopMap} color={countertopColor} roughness={0.25} metalness={0.15} />
          </mesh>
          <mesh position={[-widthM / 2 + wingM / 2 + 0.015, heightM / 2 - countertopThickness / 2, wingM / 2 + 0.015]} castShadow receiveShadow>
            <boxGeometry args={[wingM + 0.03, countertopThickness, armExtDepthM + 0.004]} />
            <meshStandardMaterial map={countertopMap} color={countertopColor} roughness={0.25} metalness={0.15} />
          </mesh>
        </group>
      )}

      {isWallCorner && (
        <group castShadow receiveShadow>
          {specialtyVariant ? (
            <SpecialtyCabinetBody
              variant={specialtyVariant}
              isCorner={true}
              width={widthM - 0.004}
              height={heightM}
              depth={depthM}
              wing={wingM}
              carcassColor={shutterColor}
              realistic={true}
              roughness={physicalProps.roughness}
            />
          ) : (
            <>
              <mesh position={[0, 0, -depthM / 2 + wingM / 2]} castShadow receiveShadow>
                <boxGeometry args={[widthM - 0.004, heightM, wingM]} />
                <meshPhysicalMaterial color={shutterColor} roughness={physicalProps.roughness} metalness={physicalProps.metalness} clearcoat={physicalProps.clearcoat} clearcoatRoughness={physicalProps.clearcoatRoughness} />
              </mesh>
              <mesh position={[-widthM / 2 + wingM / 2, 0, wingM / 2]} castShadow receiveShadow>
                <boxGeometry args={[wingM, heightM, armExtDepthM - 0.004]} />
                <meshPhysicalMaterial color={shutterColor} roughness={physicalProps.roughness} metalness={physicalProps.metalness} clearcoat={physicalProps.clearcoat} clearcoatRoughness={physicalProps.clearcoatRoughness} />
              </mesh>
            </>
          )}
          {/* Under-cabinet warm LED strip along L arms */}
          <mesh position={[0, -heightM / 2 - 0.005, -depthM / 2 + wingM * 0.5]}>
            <boxGeometry args={[widthM * 0.9, 0.006, 0.02]} />
            <meshBasicMaterial color="#fef08a" />
          </mesh>
          <mesh position={[-widthM / 2 + wingM * 0.5, -heightM / 2 - 0.005, wingM / 2]}>
            <boxGeometry args={[0.02, 0.006, armExtDepthM * 0.9]} />
            <meshBasicMaterial color="#fef08a" />
          </mesh>
        </group>
      )}
    </group>
  );
};
