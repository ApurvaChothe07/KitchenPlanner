import React, { useState, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { TransformControls } from '@react-three/drei';
import { SpecialtyCabinetBody } from './SpecialCabinetCompartment';
import { DoorHandles3D, DrawerHandles3D, CornerHandles3D, CornerHalfBlockedDrawers3D } from './CabinetHandles3D';
import {
  ChimneyAppliance,
  FridgeAppliance,
  BuiltInTallOvenModule,
  BuiltInTallMultiApplianceModule
} from '../studio/StudioAppliances';
import {
  to3DCoordinates,
  from3DCoordinates,
  from3DRotation,
  getCornerWingDepthMm,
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

export const CabinetMesh = ({
  cabinet,
  roomWidthMm,
  roomLengthMm,
  roomHeightMm,
  isSelected,
  onSelect,
  onMove,
  transformMode = 'translate',
  snapEnabled = true,
  controlsRef
}) => {
  const groupRef = useRef(null);
  const [hovered, setHovered] = useState(false);
  const isDirectDragging = useRef(false);
  const pointerStartPos = useRef({ x: 0, y: 0 });
  const dragPlane = useRef(new THREE.Plane());
  const dragOffset = useRef(new THREE.Vector3());

  const { camera, gl } = useThree();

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
  const isGlassDoor = isGlassDoorCabinet(cabinet);
  const isMeshDrawer = isMeshDrawerCabinet(cabinet);
  const isRollingShutter = isRollingShutterCabinet(cabinet);
  const isOpenShelf = isOpenShelfCabinet(cabinet);
  const isChimneyWall = isChimneyWallCabinet(cabinet);
  const tallApplianceType = getTallApplianceType(cabinet);
  const rollingColor = getRollingShutterColor(cabinet);
  const hasRollingCombo = isRollingComboCabinet(cabinet);
  const handleType = getCabinetHandleType(cabinet);
  const shelfCfg = getCabinetShelfConfig(cabinet);
  const isSplitGlassTall =
    cabinet.cabinetType === 'SPLIT_GLASS_TALL' ||
    cabinet.cabinetType === 'LOFT_GLASS_TALL';
  const specialtyVariant = isOpenShelf
    ? 'OPEN_SHELF'
    : isSplitGlassTall
    ? cabinet.cabinetType
    : isGlassDoor
    ? 'GLASS'
    : isMeshDrawer
    ? 'MESH_DRAWER'
    : isRollingShutter
    ? 'ROLLING_SHUTTER'
    : null;
  const drawerCfg = getDrawerHeightsConfig(cabinet);
  const drawerCount = drawerCfg.count;
  const drawerRatios = drawerCfg.ratios;
  const cornerMode = getCornerLayoutMode(cabinet);
  const wingM = (isBaseCorner || isWallCorner) ? getCornerWingDepthMm(cabinet) / 1000 : depthM;
  const armExtDepthM = Math.max(0.05, depthM - wingM);
  const armExtWidthM = Math.max(0.05, widthM - wingM);

  // Synchronize 3D mesh position and rotation with domain state when not actively dragging
  useEffect(() => {
    if (groupRef.current && !isDirectDragging.current) {
      groupRef.current.position.set(position[0], position[1], position[2]);
      groupRef.current.rotation.set(0, rotationY, 0);
    }
  }, [position[0], position[1], position[2], rotationY]);

  // Material & color resolution
  const shutterColor =
    cabinet.finishColor ||
    (cabinet.shutterMaterial === 'ACRYLIC'
      ? '#f8fafc'
      : cabinet.shutterMaterial === 'PU_LACQUER'
      ? '#38bdf8'
      : '#64748b');

  const countertopColor = '#0f172a'; // Deep slate / quartz countertop
  const countertopThickness = 0.035; // 35mm slab
  const plinthHeight = 0.1; // 100mm toe-kick

  // Commit final 3D transformation back to 2D domain coordinates & persist
  const commitFinalPosition = () => {
    if (!groupRef.current) return;
    const p = groupRef.current.position;
    const r = groupRef.current.rotation;

    const newCoords = from3DCoordinates(
      p.x,
      p.y,
      p.z,
      cabinet,
      roomWidthMm,
      roomLengthMm,
      snapEnabled,
      50
    );

    const newRotation = from3DRotation(r.y, snapEnabled);

    if (onMove) {
      onMove(
        cabinet.id,
        newCoords.posX,
        newCoords.posY,
        newCoords.posZ,
        newRotation,
        { alignNearby: true }
      );
    }
  };

  // Direct Floor Drag Handler on Cabinet Body
  const handlePointerDown = (e) => {
    if (e.button !== 0) return; // Left mouse button only
    e.stopPropagation();

    onSelect(cabinet.id);

    pointerStartPos.current = { x: e.clientX, y: e.clientY };
    isDirectDragging.current = false;

    // Horizontal floor plane at the cabinet's current elevation Y
    const currentY = position[1];
    dragPlane.current.set(new THREE.Vector3(0, 1, 0), -currentY);

    const hitPoint = new THREE.Vector3();
    e.ray.intersectPlane(dragPlane.current, hitPoint);
    if (groupRef.current) {
      dragOffset.current.subVectors(groupRef.current.position, hitPoint);
    }

    const handlePointerMove = (moveEvt) => {
      const dist = Math.hypot(
        moveEvt.clientX - pointerStartPos.current.x,
        moveEvt.clientY - pointerStartPos.current.y
      );

      // Once pointer moves more than 4px, start active direct dragging
      if (dist > 4) {
        if (!isDirectDragging.current) {
          isDirectDragging.current = true;
          if (controlsRef?.current) controlsRef.current.enabled = false;
        }

        const rect = gl.domElement.getBoundingClientRect();
        const mouse = new THREE.Vector2(
          ((moveEvt.clientX - rect.left) / rect.width) * 2 - 1,
          -((moveEvt.clientY - rect.top) / rect.height) * 2 + 1
        );
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, camera);

        const planeHit = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(dragPlane.current, planeHit) && groupRef.current) {
          const targetX = planeHit.x + dragOffset.current.x;
          const targetZ = planeHit.z + dragOffset.current.z;

          // Clamp within room boundaries during drag
          const tempCoords = from3DCoordinates(
            targetX,
            currentY,
            targetZ,
            cabinet,
            roomWidthMm,
            roomLengthMm,
            false // Smooth 60fps tracking during active drag
          );

          const roomWm = roomWidthMm / 1000;
          const roomLm = roomLengthMm / 1000;
          groupRef.current.position.x = (tempCoords.posX + cabinet.widthMm / 2) / 1000 - roomWm / 2;
          groupRef.current.position.z = (tempCoords.posY + cabinet.depthMm / 2) / 1000 - roomLm / 2;
        }
      }
    };

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);

      if (isDirectDragging.current) {
        isDirectDragging.current = false;
        if (controlsRef?.current) controlsRef.current.enabled = true;
        commitFinalPosition();
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  return (
    <>
      <group
        ref={groupRef}
        position={position}
        rotation={[0, rotationY, 0]}
        onPointerDown={handlePointerDown}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        {/* 1. Selection & Hover Highlight Bounding Box */}
        {(isSelected || hovered) && (
          <mesh>
            <boxGeometry args={[widthM + 0.02, heightM + 0.02, depthM + 0.02]} />
            <meshBasicMaterial
              color={isSelected ? '#22c55e' : '#38bdf8'}
              wireframe
              transparent
              opacity={isSelected ? 0.9 : 0.4}
            />
          </mesh>
        )}

        {/* 2. BASE CABINET RENDERING */}
        {isBase && (
          <group>
            {/* A. Plinth / Toe-kick Recess */}
            <mesh position={[0, -heightM / 2 + plinthHeight / 2, -0.025]}>
              <boxGeometry args={[widthM - 0.02, plinthHeight, depthM - 0.05]} />
              <meshStandardMaterial color="#020617" roughness={0.9} />
            </mesh>

            {/* B. Carcass & Shutter Main Body (Specialty Glass/Mesh/Rolling vs Solid) */}
            {specialtyVariant ? (
              <SpecialtyCabinetBody
                variant={specialtyVariant}
                width={widthM}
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
              />
            ) : (
              <mesh
                position={[0, plinthHeight / 2 - countertopThickness / 2, 0]}
                castShadow
                receiveShadow
              >
                <boxGeometry
                  args={[widthM, heightM - plinthHeight - countertopThickness, depthM]}
                />
                <meshStandardMaterial
                  color={shutterColor}
                  roughness={cabinet.shutterMaterial === 'ACRYLIC' ? 0.2 : 0.6}
                  metalness={0.1}
                />
              </mesh>
            )}

            {/* C. Countertop Slab (with 20mm front overhang) */}
            <mesh
              position={[0, heightM / 2 - countertopThickness / 2, 0.01]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[widthM + 0.005, countertopThickness, depthM + 0.02]} />
              <meshStandardMaterial color={countertopColor} roughness={0.3} metalness={0.2} />
            </mesh>

            {/* D. Sink Unit Detail (Bowl + Faucet) */}
            {cabinet.cabinetType === 'SINK_BASE' && (
              <group position={[0, heightM / 2 + 0.005, 0]}>
                <mesh position={[0, 0, 0]}>
                  <boxGeometry
                    args={[
                      Math.min(0.7, widthM * 0.75),
                      0.008,
                      Math.min(0.42, depthM * 0.7)
                    ]}
                  />
                  <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.2} />
                </mesh>
                <mesh position={[0, 0.12, -depthM * 0.25]}>
                  <cylinderGeometry args={[0.01, 0.01, 0.24, 16]} />
                  <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.1} />
                </mesh>
              </group>
            )}

            {/* E. Hob Unit Detail (Induction Cooktop) */}
            {cabinet.cabinetType === 'HOB_BASE' && (
              <group position={[0, heightM / 2 + 0.004, 0]}>
                <mesh>
                  <boxGeometry
                    args={[
                      Math.min(0.75, widthM * 0.8),
                      0.006,
                      Math.min(0.45, depthM * 0.75)
                    ]}
                  />
                  <meshStandardMaterial color="#09090b" roughness={0.1} metalness={0.4} />
                </mesh>
                <mesh position={[-0.15, 0.004, 0]}>
                  <cylinderGeometry args={[0.07, 0.07, 0.002, 16]} />
                  <meshStandardMaterial color="#ea580c" roughness={0.3} />
                </mesh>
                <mesh position={[0.15, 0.004, 0]}>
                  <cylinderGeometry args={[0.07, 0.07, 0.002, 16]} />
                  <meshStandardMaterial color="#ea580c" roughness={0.3} />
                </mesh>
              </group>
            )}

            {/* F. Solid Cabinet Drawer Dividers & Handles */}
            {!specialtyVariant && (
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
          </group>
        )}

        {/* 3. WALL CABINET RENDERING (Overhead & Dedicated Wall Chimney Hoods) */}
        {isWall && (
          <group castShadow receiveShadow>
            {isChimneyWall ? (
              <ChimneyAppliance
                width={widthM}
                depth={depthM}
                roomHeightM={roomHeightMm / 1000 - ((cabinet.posZ || 1550) / 1000 + heightM / 2)}
                mountBaseY={-heightM / 2}
                chimneyStyle={getCabinetChimneyStyle(cabinet)}
                position={[0, 0, 0]}
              />
            ) : specialtyVariant ? (
              <SpecialtyCabinetBody
                variant={specialtyVariant}
                width={widthM}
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
              />
            ) : (
              <>
                <mesh>
                  <boxGeometry args={[widthM, heightM, depthM]} />
                  <meshStandardMaterial
                    color={shutterColor}
                    roughness={cabinet.shutterMaterial === 'ACRYLIC' ? 0.2 : 0.6}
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
          </group>
        )}

        {/* 4. TALL CABINET RENDERING (Floor to Ceiling Tower) */}
        {isTall && (
          <group castShadow receiveShadow>
            {tallApplianceType === 'FRIDGE' ? (
              <FridgeAppliance width={widthM} height={heightM} depth={depthM} />
            ) : (
              <>
                <mesh position={[0, -heightM / 2 + plinthHeight / 2, -0.025]}>
                  <boxGeometry args={[widthM - 0.02, plinthHeight, depthM - 0.05]} />
                  <meshStandardMaterial color="#020617" roughness={0.9} />
                </mesh>

                {tallApplianceType === 'OVEN_MW' ? (
                  <group position={[0, plinthHeight / 2, 0]}>
                    <BuiltInTallOvenModule
                      width={widthM}
                      height={heightM - plinthHeight}
                      depth={depthM}
                      carcassColor={shutterColor}
                    />
                  </group>
                ) : tallApplianceType === 'MULTI_APPLIANCE' ? (
                  <group position={[0, plinthHeight / 2, 0]}>
                    <BuiltInTallMultiApplianceModule
                      width={widthM}
                      height={heightM - plinthHeight}
                      depth={depthM}
                      carcassColor={shutterColor}
                    />
                  </group>
                ) : specialtyVariant ? (
                  <SpecialtyCabinetBody
                    variant={specialtyVariant}
                    width={widthM}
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
                  />
                ) : (
                  <>
                    <mesh position={[0, plinthHeight / 2, 0]}>
                      <boxGeometry args={[widthM, heightM - plinthHeight, depthM]} />
                      <meshStandardMaterial
                        color={shutterColor}
                        roughness={0.4}
                        metalness={0.1}
                      />
                    </mesh>

                    <mesh position={[0, 0, depthM / 2 + 0.001]}>
                      <boxGeometry args={[widthM, 0.008, 0.002]} />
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
                  </>
                )}
              </>
            )}
          </group>
        )}

        {/* 5. L-SHAPED BASE CORNER CABINET */}
        {isBaseCorner && (
          <group>
            {/* L-Plinth Arms */}
            <mesh position={[0, -heightM / 2 + plinthHeight / 2, -depthM / 2 + wingM / 2 - 0.02]}>
              <boxGeometry args={[widthM - 0.02, plinthHeight, wingM - 0.04]} />
              <meshStandardMaterial color="#020617" roughness={0.9} />
            </mesh>
            <mesh position={[-widthM / 2 + wingM / 2 - 0.02, -heightM / 2 + plinthHeight / 2, armExtDepthM / 2 - 0.01]}>
              <boxGeometry args={[wingM - 0.04, plinthHeight, armExtDepthM]} />
              <meshStandardMaterial color="#020617" roughness={0.9} />
            </mesh>

            {specialtyVariant ? (
              <SpecialtyCabinetBody
                variant={specialtyVariant}
                isCorner={true}
                width={widthM}
                height={heightM - plinthHeight - countertopThickness}
                depth={depthM}
                wing={wingM}
                position={[0, plinthHeight / 2 - countertopThickness / 2, 0]}
                carcassColor={shutterColor}
                rollingColor={rollingColor}
              />
            ) : (
              <>
                <mesh position={[0, plinthHeight / 2 - countertopThickness / 2, -depthM / 2 + wingM / 2]} castShadow receiveShadow>
                  <boxGeometry args={[widthM, heightM - plinthHeight - countertopThickness, wingM]} />
                  <meshStandardMaterial color={shutterColor} roughness={cabinet.shutterMaterial === 'ACRYLIC' ? 0.2 : 0.6} metalness={0.1} />
                </mesh>
                <mesh position={[-widthM / 2 + wingM / 2, plinthHeight / 2 - countertopThickness / 2, wingM / 2]} castShadow receiveShadow>
                  <boxGeometry args={[wingM, heightM - plinthHeight - countertopThickness, armExtDepthM]} />
                  <meshStandardMaterial color={shutterColor} roughness={cabinet.shutterMaterial === 'ACRYLIC' ? 0.2 : 0.6} metalness={0.1} />
                </mesh>
              </>
            )}

            {/* L-Countertop Slab */}
            <mesh position={[0, heightM / 2 - countertopThickness / 2, -depthM / 2 + wingM / 2 + 0.01]} castShadow receiveShadow>
              <boxGeometry args={[widthM + 0.005, countertopThickness, wingM + 0.02]} />
              <meshStandardMaterial color={countertopColor} roughness={0.3} metalness={0.2} />
            </mesh>
            <mesh position={[-widthM / 2 + wingM / 2 + 0.01, heightM / 2 - countertopThickness / 2, wingM / 2 + 0.01]} castShadow receiveShadow>
              <boxGeometry args={[wingM + 0.02, countertopThickness, armExtDepthM + 0.005]} />
              <meshStandardMaterial color={countertopColor} roughness={0.3} metalness={0.2} />
            </mesh>

            {/* Inner Corner Half-Blocked + Drawers OR Classic Corner Door Handles */}
            {!specialtyVariant &&
              (cornerMode !== 'DOORS' ? (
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
              ))}
          </group>
        )}

        {/* 6. L-SHAPED OVERHEAD WALL CORNER CABINET */}
        {isWallCorner && (
          <group castShadow receiveShadow>
            {specialtyVariant ? (
              <SpecialtyCabinetBody
                variant={specialtyVariant}
                isCorner={true}
                width={widthM}
                height={heightM}
                depth={depthM}
                wing={wingM}
                carcassColor={shutterColor}
                rollingColor={rollingColor}
              />
            ) : (
              <>
                <mesh position={[0, 0, -depthM / 2 + wingM / 2]} castShadow receiveShadow>
                  <boxGeometry args={[widthM, heightM, wingM]} />
                  <meshStandardMaterial color={shutterColor} roughness={cabinet.shutterMaterial === 'ACRYLIC' ? 0.2 : 0.6} />
                </mesh>
                <mesh position={[-widthM / 2 + wingM / 2, 0, wingM / 2]} castShadow receiveShadow>
                  <boxGeometry args={[wingM, heightM, armExtDepthM]} />
                  <meshStandardMaterial color={shutterColor} roughness={cabinet.shutterMaterial === 'ACRYLIC' ? 0.2 : 0.6} />
                </mesh>
              </>
            )}
            {!specialtyVariant && (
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
            )}
          </group>
        )}
      </group>

      {/* 5. 3D Precision Transform Gizmo (Attached when Selected) */}
      {isSelected && (
        <TransformControls
          object={groupRef}
          mode={transformMode}
          size={0.75}
          showX={transformMode === 'translate'}
          showZ={transformMode === 'translate'}
          showY={transformMode === 'rotate' || isWall || isWallCorner}
          translationSnap={snapEnabled ? 0.05 : null}
          rotationSnap={snapEnabled ? Math.PI / 2 : null}
          onMouseDown={() => {
            if (controlsRef?.current) controlsRef.current.enabled = false;
          }}
          onMouseUp={() => {
            if (controlsRef?.current) controlsRef.current.enabled = true;
            commitFinalPosition();
          }}
        />
      )}
    </>
  );
};
