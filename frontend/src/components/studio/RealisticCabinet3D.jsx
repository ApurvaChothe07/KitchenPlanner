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
  isRollingShutterCabinet,
  isOpenShelfCabinet,
  getCabinetHandleType,
  getCabinetShelfConfig,
  isChimneyWallCabinet,
  getCabinetChimneyStyle,
  getTallApplianceType,
  getRollingShutterColor,
  isRollingComboCabinet,
  getCornerLayoutMode,
  getDrawerHeightsConfig
} from '../../utils/coordinates';
import { SpecialtyCabinetBody } from '../canvas3d/SpecialCabinetCompartment';
import { DoorHandles3D, DrawerHandles3D, CornerHandles3D, CornerHalfBlockedDrawers3D } from '../canvas3d/CabinetHandles3D';
import {
  StoveAppliance,
  ChimneyAppliance,
  FridgeAppliance,
  BuiltInTallOvenModule,
  BuiltInTallMultiApplianceModule,
  BuiltInUnderCounterOvenModule,
  DishwasherAppliance,
  DEFAULT_APPLIANCE_OFFSETS,
  getApplianceOffsetMeters
} from './StudioAppliances';
import { DraggableStudioAppliance } from './DraggableStudioAppliance';
import { localToWorldXZ } from '../../utils/studioAppliancesLayout';
import { getTerrazzoTexture, getMarbleTexture, getGraniteTexture, getGreyMarbleTexture } from '../../utils/realisticTextures';

export const RealisticCabinet3D = ({
  cabinet,
  roomWidthMm,
  roomLengthMm,
  roomHeightMm = 2800,
  finishStyle = 'CUSTOM', // 'CUSTOM' (per-component 3D colors) | 'SAGE_GLOSS' | 'ALABASTER' | 'CHARCOAL'
  countertopStyle = 'TERRAZZO', // 'TERRAZZO' | 'WHITE_QUARTZ' | 'BLACK_GRANITE'
  includeAppliances = true,
  isStoveAssigned = false,
  isDishwasherAssigned = false,
  isBuiltInOvenAssigned = false,
  isUnderCounterOvenAssigned = false,
  isFridgeEnabled = true,
  isChimneyEnabled = true,
  applianceOffsets = DEFAULT_APPLIANCE_OFFSETS,
  globalHandleOverride = 'CUSTOM',
  globalRollingColorOverride = 'CUSTOM',
  enableGlassShowcase = false,
  isSelected = false,
  onSelectCabinet,
  onSelectAppliance,
  onDragCommitStudioOffset,
  onApplianceDraggingChange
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
    if (countertopStyle === 'GREY_MARBLE') return getGreyMarbleTexture();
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
  const isOpenShelf = isOpenShelfCabinet(cabinet);
  const isChimneyWall = isChimneyWallCabinet(cabinet);
  const tallApplianceType = getTallApplianceType(cabinet);
  const hasRollingCombo = isRollingComboCabinet(cabinet);
  const rollingColor =
    globalRollingColorOverride && globalRollingColorOverride !== 'CUSTOM'
      ? globalRollingColorOverride
      : getRollingShutterColor(cabinet);
  const shelfCfg = getCabinetShelfConfig(cabinet);
  const handleType =
    globalHandleOverride && globalHandleOverride !== 'CUSTOM'
      ? globalHandleOverride
      : getCabinetHandleType(cabinet);

  // Only render a built-in Refrigerator inside a Tall cabinet when explicitly configured (NEVER convert normal Tall units!)
  const isRefrigerator =
    tallApplianceType === 'FRIDGE' && includeAppliances && isFridgeEnabled;

  const isGlassDisplay =
    !isRefrigerator &&
    !isOpenShelf &&
    (isGlassShutter ||
      (enableGlassShowcase &&
        (isTall || isWall) &&
        cabinet.notes?.toLowerCase().includes('glass')));
  const isSplitGlassTall =
    cabinet.cabinetType === 'SPLIT_GLASS_TALL' ||
    cabinet.cabinetType === 'LOFT_GLASS_TALL';
  const specialtyVariant = !isRefrigerator
    ? isOpenShelf
      ? 'OPEN_SHELF'
      : isSplitGlassTall
      ? cabinet.cabinetType
      : isGlassDisplay
      ? 'GLASS'
      : isMeshDrawer
      ? 'MESH_DRAWER'
      : isRollingShutter
      ? 'ROLLING_SHUTTER'
      : null
    : null;
  const worldOffsetToLocal = (id) => {
    const { xM, yM, zM, rotRad } = getApplianceOffsetMeters(applianceOffsets, id);
    const cos = Math.cos(rotationY || 0);
    const sin = Math.sin(rotationY || 0);
    return {
      lx: xM * cos - zM * sin,
      ly: yM,
      lz: xM * sin + zM * cos,
      rotRad
    };
  };

  const stoveOff = worldOffsetToLocal('stove');
  const dishOff = worldOffsetToLocal('dishwasher');
  const chimneyOff = worldOffsetToLocal('chimney');
  const fridgeOff = worldOffsetToLocal('fridge');

  const commitLocalDragToStudioOffset = (id, delta) => {
    if (!onDragCommitStudioOffset) return;
    const worldXZ = localToWorldXZ(0, 0, rotationY || 0, delta.x, delta.z);
    const cur = applianceOffsets?.[id] || { xMm: 0, yMm: 0, zMm: 0, rotDeg: 0 };
    onDragCommitStudioOffset(id, {
      ...cur,
      xMm: Math.round((Number(cur.xMm) || 0) + worldXZ.x * 1000),
      yMm: Math.round((Number(cur.yMm) || 0) + delta.y * 1000),
      zMm: Math.round((Number(cur.zMm) || 0) + worldXZ.z * 1000)
    });
  };

  // Interactive selection or appliance render helpers
  const drawerCfg = getDrawerHeightsConfig(cabinet);
  const drawerCount = drawerCfg.count;
  const drawerRatios = drawerCfg.ratios;
  const cornerMode = getCornerLayoutMode(cabinet);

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
            <DraggableStudioAppliance
              onSelect={() => onSelectAppliance && onSelectAppliance('dishwasher')}
              onDraggingChange={onApplianceDraggingChange}
              onDragCommitDelta={(delta) => commitLocalDragToStudioOffset('dishwasher', delta)}
            >
              <group
                position={[dishOff.lx, dishOff.ly, dishOff.lz]}
                rotation={[0, dishOff.rotRad, 0]}
              >
                <DishwasherAppliance
                  width={widthM}
                  height={heightM}
                  depth={depthM}
                  standalone={true}
                  countertopColor={countertopColor}
                />
              </group>
            </DraggableStudioAppliance>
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
                  shelfCount={drawerCount > 0 ? 0 : shelfCfg.shelfCount}
                  shelfThicknessMm={shelfCfg.shelfThicknessMm}
                  shelfDepthMm={shelfCfg.shelfDepthMm}
                  drawerCount={drawerCount}
                  drawerRatios={drawerRatios}
                  handleType={handleType}
                  rollingColor={rollingColor}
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

                  {/* C & D. Configurable Handles (G-Profile / Top-Edge / Slim Handle) for Drawers & Doors */}
                  {cabinet.cabinetType !== 'HOB_BASE' && (
                    drawerCount > 0 ? (
                      <DrawerHandles3D
                        handleType={handleType}
                        drawerCount={drawerCount}
                        drawerRatios={drawerRatios}
                        width={widthM}
                        height={heightM - plinthHeight - countertopThickness}
                        doorZ={depthM / 2}
                        centerY={plinthHeight / 2 - countertopThickness / 2}
                      />
                    ) : (
                      <DoorHandles3D
                        handleType={handleType}
                        doorCount={hasDoubleDoor ? 2 : 1}
                        width={widthM}
                        height={heightM - plinthHeight - countertopThickness}
                        doorZ={depthM / 2}
                        centerY={plinthHeight / 2 - countertopThickness / 2}
                      />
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
            <DraggableStudioAppliance
              onSelect={() => onSelectAppliance && onSelectAppliance('stove')}
              onDraggingChange={onApplianceDraggingChange}
              onDragCommitDelta={(delta) => commitLocalDragToStudioOffset('stove', delta)}
            >
              <StoveAppliance
                width={Math.min(0.76, widthM * 0.84)}
                depth={Math.min(0.48, depthM * 0.78)}
                position={[stoveOff.lx, heightM / 2 + 0.002 + stoveOff.ly, stoveOff.lz]}
                rotationY={stoveOff.rotRad}
              />
            </DraggableStudioAppliance>
          )}
        </group>
      )}

      {/* ============================================================ */}
      {/* 2. WALL UNITS (Overhead Cabinets & Under-Cabinet LED Strip)  */}
      {/* ============================================================ */}
      {isWall && (
        <group castShadow receiveShadow>
          {isChimneyWall ? (
            <DraggableStudioAppliance
              onSelect={() => onSelectAppliance && onSelectAppliance('chimney')}
              onDraggingChange={onApplianceDraggingChange}
              onDragCommitDelta={(delta) => commitLocalDragToStudioOffset('chimney', delta)}
            >
              <ChimneyAppliance
                width={widthM}
                depth={depthM}
                roomHeightM={roomHeightMm / 1000 - ((cabinet.posZ || 1550) / 1000 + heightM / 2)}
                mountBaseY={-heightM / 2 + chimneyOff.ly}
                chimneyStyle={getCabinetChimneyStyle(cabinet)}
                position={[chimneyOff.lx, 0, chimneyOff.lz]}
                rotationY={chimneyOff.rotRad}
              />
            </DraggableStudioAppliance>
          ) : specialtyVariant ? (
            <SpecialtyCabinetBody
              variant={specialtyVariant}
              width={widthM - 0.004}
              height={heightM}
              depth={depthM}
              carcassColor={shutterColor}
              hasDoubleDoor={hasDoubleDoor}
              doorCount={doorCount}
              shelfCount={shelfCfg.shelfCount}
              shelfThicknessMm={shelfCfg.shelfThicknessMm}
              shelfDepthMm={shelfCfg.shelfDepthMm}
              handleType={handleType}
              rollingColor={rollingColor}
              isWall={true}
              enablePointLight={specialtyVariant === 'GLASS' || specialtyVariant === 'OPEN_SHELF'}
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
              <DoorHandles3D
                handleType={handleType}
                doorCount={doorCount}
                width={widthM}
                height={heightM}
                doorZ={depthM / 2}
                isWall={true}
              />
            </>
          )}

          {/* C. Under-Cabinet Warm LED Light Strip (Illuminates Backsplash) */}
          {!isChimneyWall && (
            <group position={[0, -heightM / 2 - 0.005, depthM * 0.1]}>
              <mesh>
                <boxGeometry args={[widthM * 0.9, 0.006, 0.02]} />
                <meshBasicMaterial color="#fef08a" />
              </mesh>
              <pointLight
                color="#fef08a"
                intensity={0.45}
                distance={1.2}
                decay={2}
                position={[0, -0.05, 0]}
              />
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
            /* DOUBLE-DOOR FRENCH REFRIGERATOR (Only when Tall Appliance = FRIDGE) */
            <DraggableStudioAppliance
              onSelect={() => onSelectAppliance && onSelectAppliance('fridge')}
              onDraggingChange={onApplianceDraggingChange}
              onDragCommitDelta={(delta) => commitLocalDragToStudioOffset('fridge', delta)}
            >
              <group
                position={[fridgeOff.lx, fridgeOff.ly, fridgeOff.lz]}
                rotation={[0, fridgeOff.rotRad, 0]}
              >
                <FridgeAppliance width={widthM} height={heightM} depth={depthM} />
              </group>
            </DraggableStudioAppliance>
          ) : specialtyVariant ? (
            /* SPECIALTY TALL SHOWCASE (Open Shelf / Transparent Glass / Pull-Out Mesh Drawers / Rolling Shutter) */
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
                shelfCount={shelfCfg.shelfCount}
                shelfThicknessMm={shelfCfg.shelfThicknessMm}
                shelfDepthMm={shelfCfg.shelfDepthMm}
                handleType={handleType}
                rollingColor={rollingColor}
                hasRollingComboDrawers={hasRollingCombo}
                drawerCount={drawerCount}
                drawerRatios={drawerRatios}
                isTall={true}
                verticalLed={true}
                enablePointLight={true}
                realistic={true}
                roughness={physicalProps.roughness}
              />
            </group>
          ) : tallApplianceType === 'MULTI_APPLIANCE' && includeAppliances ? (
            /* TALL MULTI-APPLIANCE TOWER (Built-in Oven + Air Fryer & Mixer Niche) */
            <group>
              <mesh position={[0, -heightM / 2 + plinthHeight / 2, -0.025]}>
                <boxGeometry args={[widthM - 0.02, plinthHeight, depthM - 0.05]} />
                <meshStandardMaterial color="#020617" roughness={0.9} />
              </mesh>
              <group position={[0, plinthHeight / 2, 0]}>
                <BuiltInTallMultiApplianceModule
                  width={widthM - 0.004}
                  height={heightM - plinthHeight}
                  depth={depthM}
                  carcassColor={shutterColor}
                  roughness={physicalProps.roughness}
                />
              </group>
            </group>
          ) : (tallApplianceType === 'OVEN_MW' || isBuiltInOvenAssigned) && includeAppliances ? (
            /* TALL BUILT-IN OVEN & MICROWAVE TOWER (Only when Tall Appliance = OVEN_MW) */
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

              <DoorHandles3D
                handleType={handleType}
                doorCount={hasDoubleDoor ? 2 : 1}
                width={widthM}
                height={heightM - plinthHeight}
                doorZ={depthM / 2}
                centerY={plinthHeight / 2}
                isTall={true}
              />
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
              rollingColor={rollingColor}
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

              {cornerMode !== 'DOORS' ? (
                <CornerHalfBlockedDrawers3D
                  cornerMode={cornerMode}
                  handleType={handleType}
                  drawerCount={drawerCount || 3}
                  drawerRatios={drawerRatios}
                  width={widthM}
                  height={heightM - plinthHeight - countertopThickness}
                  depth={depthM}
                  wing={wingM}
                  armExtWidth={armExtWidthM}
                  armExtDepth={armExtDepthM}
                  centerY={plinthHeight / 2 - countertopThickness / 2}
                />
              ) : (
                <CornerHandles3D
                  handleType={handleType}
                  width={widthM}
                  height={heightM - plinthHeight - countertopThickness}
                  depth={depthM}
                  wing={wingM}
                  armExtWidth={armExtWidthM}
                  armExtDepth={armExtDepthM}
                  centerY={plinthHeight / 2 - countertopThickness / 2}
                />
              )}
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
              rollingColor={rollingColor}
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
              <CornerHandles3D
                handleType={handleType}
                width={widthM}
                height={heightM}
                depth={depthM}
                wing={wingM}
                armExtWidth={armExtWidthM}
                armExtDepth={armExtDepthM}
                isWall={true}
              />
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
