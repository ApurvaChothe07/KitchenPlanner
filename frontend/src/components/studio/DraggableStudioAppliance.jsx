import React, { useRef, useState } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';

/**
 * Reusable Three.js wrapper that enables smooth pointer drag-and-drop
 * inside Realistic Studio (horizontal XZ drag, or Shift+Drag for Y height).
 */
export const DraggableStudioAppliance = ({
  children,
  onSelect,
  onDraggingChange,
  onDragCommitDelta
}) => {
  const dragGroupRef = useRef(null);
  const { camera, gl } = useThree();
  const [hovered, setHovered] = useState(false);

  const handlePointerDown = (e) => {
    if (e.button !== 0) return;
    e.stopPropagation();

    onSelect && onSelect();
    if (!dragGroupRef.current || !onDragCommitDelta) return;

    const parent = dragGroupRef.current.parent;
    if (!parent) return;

    parent.updateMatrixWorld(true);
    const invParentMatrix = new THREE.Matrix4().copy(parent.matrixWorld).invert();

    // Drag plane in parent's local coordinate space (horizontal Y, or camera-facing vertical when Shift held)
    const startLocalHit = new THREE.Vector3();
    const localOrigin = new THREE.Vector3(0, 0, 0);
    const hitLocalRay = (ray) => ray.clone().applyMatrix4(invParentMatrix);

    const localRay0 = hitLocalRay(e.ray);
    const worldYPlane = new THREE.Plane();
    if (e.shiftKey) {
      const camDirWorld = new THREE.Vector3();
      camera.getWorldDirection(camDirWorld);
      const camDirLocal = camDirWorld
        .transformDirection(invParentMatrix)
        .setY(0)
        .normalize();
      if (camDirLocal.lengthSq() < 0.01) camDirLocal.set(0, 0, 1);
      const anchorWorld = new THREE.Vector3();
      dragGroupRef.current.getWorldPosition(anchorWorld);
      const anchorLocal = anchorWorld.applyMatrix4(invParentMatrix);
      worldYPlane.setFromNormalAndCoplanarPoint(camDirLocal, anchorLocal);
    } else {
      const anchorWorld = new THREE.Vector3();
      dragGroupRef.current.getWorldPosition(anchorWorld);
      const anchorLocal = anchorWorld.applyMatrix4(invParentMatrix);
      worldYPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), anchorLocal);
    }

    if (!localRay0.intersectPlane(worldYPlane, startLocalHit)) {
      startLocalHit.copy(localOrigin);
    }

    const startMouse = { x: e.clientX, y: e.clientY };
    let isDragging = false;
    const isShiftMode = Boolean(e.shiftKey);

    const handleMove = (moveEvt) => {
      const dist = Math.hypot(moveEvt.clientX - startMouse.x, moveEvt.clientY - startMouse.y);
      if (dist <= 4 && !isDragging) return;

      if (!isDragging) {
        isDragging = true;
        document.body.style.cursor = 'grabbing';
        onDraggingChange && onDraggingChange(true);
      }

      const rect = gl.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((moveEvt.clientX - rect.left) / rect.width) * 2 - 1,
        -((moveEvt.clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(ndc, camera);
      const localRay = hitLocalRay(raycaster.ray);

      const curLocalHit = new THREE.Vector3();
      if (localRay.intersectPlane(worldYPlane, curLocalHit) && dragGroupRef.current) {
        const dx = curLocalHit.x - startLocalHit.x;
        const dy = isShiftMode ? curLocalHit.y - startLocalHit.y : 0;
        const dz = isShiftMode ? 0 : curLocalHit.z - startLocalHit.z;
        dragGroupRef.current.position.set(dx, dy, dz);
      }
    };

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);

      if (isDragging && dragGroupRef.current) {
        const delta = dragGroupRef.current.position.clone();
        dragGroupRef.current.position.set(0, 0, 0);
        document.body.style.cursor = hovered ? 'grab' : 'auto';
        onDraggingChange && onDraggingChange(false);

        if (delta.lengthSq() > 0.00001) {
          onDragCommitDelta(delta);
        }
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  return (
    <group
      ref={dragGroupRef}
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
      {children}
    </group>
  );
};
