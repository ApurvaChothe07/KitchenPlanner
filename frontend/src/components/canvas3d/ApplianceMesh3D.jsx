import React, { useState, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { TransformControls } from '@react-three/drei';
import {
  StoveAppliance,
  ChimneyAppliance,
  OvenAppliance,
  AirFryerAppliance,
  MixerAppliance,
  DishwasherAppliance,
  FridgeAppliance
} from '../studio/StudioAppliances';
import {
  getAppliance3DTransform,
  from3DCoordinatesForAppliance,
  isBottomAnchoredApplianceKind
} from '../../utils/applianceHelpers';
import { from3DRotation } from '../../utils/coordinates';

export const ApplianceMesh3D = ({
  appliance,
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

  const { anchorPosition, dimensions, rotationY, bottomAnchored } =
    getAppliance3DTransform(appliance, roomWidthMm, roomLengthMm);

  const [widthM, heightM, depthM] = dimensions;

  useEffect(() => {
    if (groupRef.current && !isDirectDragging.current) {
      groupRef.current.position.set(
        anchorPosition[0],
        anchorPosition[1],
        anchorPosition[2]
      );
      groupRef.current.rotation.set(0, rotationY, 0);
    }
  }, [anchorPosition[0], anchorPosition[1], anchorPosition[2], rotationY]);

  const commitFinalPosition = () => {
    if (!groupRef.current) return;
    const p = groupRef.current.position;
    const r = groupRef.current.rotation;

    const coords = from3DCoordinatesForAppliance(
      p.x,
      p.y,
      p.z,
      appliance,
      roomWidthMm,
      roomLengthMm,
      roomHeightMm,
      snapEnabled,
      50
    );
    const nextRot = from3DRotation(r.y, snapEnabled);
    onMove &&
      onMove(appliance.id, coords.posX, coords.posY, coords.posZ, nextRot, {
        alignNearby: true
      });
  };

  const handlePointerDown = (e) => {
    if (e.button !== 0) return;
    e.stopPropagation();

    onSelect && onSelect(appliance.id);

    pointerStartPos.current = { x: e.clientX, y: e.clientY };
    isDirectDragging.current = false;

    const currentY = anchorPosition[1];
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

          const clamped = from3DCoordinatesForAppliance(
            targetX,
            currentY,
            targetZ,
            appliance,
            roomWidthMm,
            roomLengthMm,
            roomHeightMm,
            false
          );
          const tempTransform = getAppliance3DTransform(
            { ...appliance, ...clamped },
            roomWidthMm,
            roomLengthMm
          );
          groupRef.current.position.set(
            tempTransform.anchorPosition[0],
            tempTransform.anchorPosition[1],
            tempTransform.anchorPosition[2]
          );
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

  const renderApplianceBody = () => {
    switch (appliance.kind) {
      case 'stove':
        return <StoveAppliance width={widthM} depth={depthM} />;
      case 'chimney': {
        const bottomM = (appliance.posZ ?? 1560) / 1000;
        const remainingRoomM = Math.max(0.45, roomHeightMm / 1000 - bottomM);
        return (
          <ChimneyAppliance
            width={widthM}
            depth={depthM}
            roomHeightM={remainingRoomM}
            mountBaseY={0}
            chimneyStyle={appliance.chimneyStyle || 'CURVED'}
          />
        );
      }
      case 'oven':
        return <OvenAppliance />;
      case 'airFryer':
        return <AirFryerAppliance />;
      case 'mixer':
        return <MixerAppliance />;
      case 'dishwasher':
        return (
          <DishwasherAppliance
            width={widthM}
            height={heightM}
            depth={depthM}
            standalone={true}
            countertopColor="#0f172a"
          />
        );
      case 'fridge':
        return <FridgeAppliance width={widthM} height={heightM} depth={depthM} />;
      default:
        return null;
    }
  };

  const highlightY = bottomAnchored ? heightM / 2 : 0;

  return (
    <>
      <group
        ref={groupRef}
        position={anchorPosition}
        rotation={[0, rotationY, 0]}
        onPointerDown={handlePointerDown}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'grab';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        {(isSelected || hovered) && (
          <mesh position={[0, highlightY, 0]}>
            <boxGeometry args={[widthM + 0.03, heightM + 0.03, depthM + 0.03]} />
            <meshBasicMaterial
              color={isSelected ? '#f59e0b' : '#38bdf8'}
              wireframe
              transparent
              opacity={isSelected ? 0.95 : 0.45}
            />
          </mesh>
        )}

        {renderApplianceBody()}
      </group>

      {isSelected && (
        <TransformControls
          object={groupRef}
          mode={transformMode}
          size={0.65}
          showX={transformMode === 'translate'}
          showZ={transformMode === 'translate'}
          showY={true}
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
