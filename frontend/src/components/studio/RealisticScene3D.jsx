import React, { useRef, useMemo, useEffect, useState, forwardRef, useImperativeHandle } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows } from '@react-three/drei';
import { RealisticCabinet3D } from './RealisticCabinet3D';
import { DraggableStudioAppliance } from './DraggableStudioAppliance';
import {
  computeStudioApplianceLayout,
  DEFAULT_STUDIO_APPLIANCES,
  DEFAULT_APPLIANCE_OPTIONS,
  DEFAULT_APPLIANCE_OFFSETS,
  StoveAppliance,
  ChimneyAppliance,
  OvenAppliance,
  BuiltInTallOvenModule,
  BuiltInUnderCounterOvenModule,
  AirFryerAppliance,
  MixerAppliance,
  DishwasherAppliance,
  FridgeAppliance
} from './StudioAppliances';
import { from3DCoordinatesForAppliance } from '../../utils/applianceHelpers';
import { snapToGridMm, clampWithinRoom } from '../../utils/coordinates';
import { getFloorTileTexture, getTerrazzoTexture, getMarbleTexture, getGraniteTexture, getGreyMarbleTexture } from '../../utils/realisticTextures';

const StudioDropBridge = ({ roomRootRef, onRegister }) => {
  const { camera, gl } = useThree();

  useEffect(() => {
    const projectScreenToStudioMm = (
      clientX,
      clientY,
      targetYM,
      itemWidthMm,
      itemDepthMm,
      roomWidthMm,
      roomLengthMm
    ) => {
      const rect = gl.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(ndc, camera);

      let localRay = raycaster.ray.clone();
      if (roomRootRef.current) {
        roomRootRef.current.updateMatrixWorld(true);
        const inv = new THREE.Matrix4().copy(roomRootRef.current.matrixWorld).invert();
        localRay = localRay.applyMatrix4(inv);
      }

      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -targetYM);
      const hit = new THREE.Vector3();
      if (!localRay.intersectPlane(plane, hit)) return null;

      const roomWm = roomWidthMm / 1000;
      const roomLm = roomLengthMm / 1000;
      const posX = snapToGridMm(Math.round((hit.x + roomWm / 2) * 1000 - itemWidthMm / 2), 50);
      const posY = snapToGridMm(Math.round((hit.z + roomLm / 2) * 1000 - itemDepthMm / 2), 50);
      return clampWithinRoom(posX, posY, itemWidthMm, itemDepthMm, roomWidthMm, roomLengthMm, 0);
    };

    onRegister && onRegister(projectScreenToStudioMm);
    return () => onRegister && onRegister(null);
  }, [camera, gl, roomRootRef, onRegister]);

  return null;
};

export const RealisticScene3D = forwardRef(({
  design,
  environmentMode = 'ROOM_PHOTO', // 'ROOM_PHOTO' | 'ARCHITECTURAL_STUDIO'
  uploadedSitePhoto = null,
  sitePhotoProjection = 'BACK_WALL', // 'BACK_WALL' | 'ALL_WALLS'
  showBacksplashOnSitePhoto = false,
  finishStyle = 'CUSTOM',
  countertopStyle = 'TERRAZZO',
  lightingPreset = 'WARM_EVENING',
  includeAppliances = true,
  studioAppliances = DEFAULT_STUDIO_APPLIANCES,
  applianceOptions = DEFAULT_APPLIANCE_OPTIONS,
  applianceOffsets = DEFAULT_APPLIANCE_OFFSETS,
  globalHandleOverride = 'CUSTOM',
  globalRollingColorOverride = 'CUSTOM',
  enableGlassShowcase = false,
  cameraPreset = 'FRONT', // 'FRONT' | 'CORRIDOR' | 'SHOWCASE' | 'ISO'
  calibration = { scale: 1, offsetX: 0, offsetY: 0, offsetZ: 0, rotationY: 0 },
  selectedCabinetId = null,
  onSelectCabinet,
  onSelectAppliance,
  onCommitStudioOffset,
  onMovePlacedAppliance,
  onRegisterDropProject,
  isOrbitEnabled = true,
  onCameraChange
}, ref) => {
  const controlsRef = useRef(null);
  const canvasRef = useRef(null);
  const roomRootRef = useRef(null);
  const [isDraggingAppliance, setIsDraggingAppliance] = useState(false);

  const roomWm = (design.roomWidthMm || 4500) / 1000;
  const roomLm = (design.roomLengthMm || 3600) / 1000;
  const roomHm = (design.roomHeightMm || 2800) / 1000;
  const layoutType = design.layoutType || 'L_SHAPED';

  // Expose Snapshot capture to parent
  useImperativeHandle(ref, () => ({
    captureSnapshot: (filename = 'KitchenCraft_Render.jpg') => {
      if (!canvasRef.current) return null;
      try {
        const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.95);
        const link = document.createElement('a');
        link.download = filename;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return dataUrl;
      } catch (err) {
        console.error('Failed to capture snapshot from WebGL:', err);
        return null;
      }
    }
  }));

  // Compute non-overlapping Studio appliance placements & cabinet assignments
  const applianceLayout = useMemo(
    () =>
      computeStudioApplianceLayout(
        design,
        studioAppliances,
        includeAppliances,
        applianceOptions,
        applianceOffsets
      ),
    [design, studioAppliances, includeAppliances, applianceOptions, applianceOffsets]
  );

  // Load uploaded site photo as a real 3D sRGB texture for 3D Architectural Room walls
  const [sitePhotoTexture, setSitePhotoTexture] = useState(null);
  useEffect(() => {
    if (!uploadedSitePhoto) {
      setSitePhotoTexture(null);
      return;
    }

    let cancelled = false;
    let activeTex = null;
    const loader = new THREE.TextureLoader();

    loader.load(
      uploadedSitePhoto,
      (tex) => {
        if (cancelled) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        const imgW = tex.image?.width || 16;
        const imgH = tex.image?.height || 9;
        const wallAspect = (roomWm + 0.2) / Math.max(1, roomHm);
        const imgAspect = imgW / Math.max(1, imgH);

        // Preserve photo proportions ("cover" fit) across 3D wall dimensions
        if (imgAspect > wallAspect) {
          const rx = wallAspect / imgAspect;
          tex.repeat.set(rx, 1);
          tex.offset.set((1 - rx) / 2, 0);
        } else {
          const ry = imgAspect / wallAspect;
          tex.repeat.set(1, ry);
          tex.offset.set(0, (1 - ry) / 2);
        }
        tex.needsUpdate = true;
        activeTex = tex;
        setSitePhotoTexture(tex);
      },
      undefined,
      (err) => {
        console.error('Failed to load site photo texture into 3D Architectural Room:', err);
      }
    );

    return () => {
      cancelled = true;
      if (activeTex) activeTex.dispose();
    };
  }, [uploadedSitePhoto, roomWm, roomHm]);

  // Resolve Architectural Materials
  const floorMap = useMemo(() => getFloorTileTexture(), []);
  const backsplashMap = useMemo(() => {
    if (countertopStyle === 'TERRAZZO') return getTerrazzoTexture();
    if (countertopStyle === 'GREY_MARBLE') return getGreyMarbleTexture();
    if (countertopStyle === 'WHITE_QUARTZ') return getMarbleTexture();
    if (countertopStyle === 'BLACK_GRANITE') return getGraniteTexture();
    return getTerrazzoTexture();
  }, [countertopStyle]);

  // Update Camera position according to selected Preset
  useEffect(() => {
    if (!controlsRef.current) return;
    const ctrl = controlsRef.current;

    switch (cameraPreset) {
      case 'FRONT':
        // Straight-on eye-level elevation (matching Reference Photo 1)
        ctrl.object.position.set(0, 1.4, roomLm * 1.35);
        ctrl.target.set(0, 1.3, 0);
        break;
      case 'CORRIDOR':
        // Walkway perspective looking down aisle toward window (matching Reference Photo 2)
        ctrl.object.position.set(-roomWm * 0.15, 1.45, roomLm * 1.2);
        ctrl.target.set(0, 1.2, -roomLm * 0.4);
        break;
      case 'SHOWCASE':
        // Close 3/4 angle focusing on display & details (matching Reference Photo 3)
        ctrl.object.position.set(roomWm * 0.65, 1.35, roomLm * 0.85);
        ctrl.target.set(roomWm * 0.1, 1.2, 0);
        break;
      case 'ISO':
        // High angle cutaway architectural perspective
        ctrl.object.position.set(roomWm * 0.85, roomHm * 1.25, roomLm * 1.25);
        ctrl.target.set(0, roomHm * 0.35, 0);
        break;
      default:
        break;
    }
    ctrl.update();
  }, [cameraPreset, roomWm, roomLm, roomHm]);

  // Layout Wall Flags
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
  const hasRightWall = layoutType === 'U_SHAPED' || layoutType === 'PARALLEL';

  const isFullRoom = environmentMode === 'ARCHITECTURAL_STUDIO';

  return (
    <Canvas
      ref={canvasRef}
      shadows
      camera={{ position: [0, 1.4, roomLm * 1.35], fov: 42 }}
      gl={{
        antialias: true,
        alpha: true, // Transparent background allows underlying room photo
        preserveDrawingBuffer: true, // Required for capturing HD screenshots
        powerPreference: 'high-performance'
      }}
      onPointerMissed={() => onSelectCabinet && onSelectCabinet(null)}
      className="w-full h-full"
    >
      <StudioDropBridge roomRootRef={roomRootRef} onRegister={onRegisterDropProject} />

      {/* ============================================================ */}
      {/* 1. LIGHTING RIG                                               */}
      {/* ============================================================ */}
      {lightingPreset === 'WARM_EVENING' ? (
        <>
          <ambientLight intensity={0.7} color="#fffbeb" />
          <directionalLight
            position={[roomWm * 1.2, roomHm * 2.2, roomLm * 1.5]}
            intensity={1.5}
            color="#ffedd5"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0001}
          />
          <hemisphereLight groundColor="#0f172a" color="#fef08a" intensity={0.5} />
          {/* Ceiling Recessed Spotlights */}
          <pointLight position={[0, roomHm - 0.2, 0]} intensity={0.8} color="#fef08a" distance={5} />
          <pointLight position={[-roomWm * 0.3, roomHm - 0.2, roomLm * 0.2]} intensity={0.6} color="#fef08a" distance={4} />
          <pointLight position={[roomWm * 0.3, roomHm - 0.2, roomLm * 0.2]} intensity={0.6} color="#fef08a" distance={4} />
        </>
      ) : lightingPreset === 'BRIGHT_DAYLIGHT' ? (
        <>
          <ambientLight intensity={0.85} color="#f8fafc" />
          <directionalLight
            position={[-roomWm * 1.5, roomHm * 1.8, -roomLm * 0.8]}
            intensity={2.0}
            color="#ffffff"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0001}
          />
          <hemisphereLight groundColor="#1e293b" color="#e0f2fe" intensity={0.6} />
        </>
      ) : (
        <>
          <ambientLight intensity={0.9} color="#ffffff" />
          <directionalLight
            position={[roomWm, roomHm * 2, roomLm]}
            intensity={1.6}
            color="#ffffff"
            castShadow
            shadow-mapSize={[2048, 2048]}
          />
          <directionalLight
            position={[-roomWm, roomHm, -roomLm]}
            intensity={0.6}
            color="#cbd5e1"
          />
        </>
      )}

      {/* ============================================================ */}
      {/* 2. USER KITCHEN MODEL ROOT (WITH CALIBRATION OFFSETS)        */}
      {/* ============================================================ */}
      <group
        ref={roomRootRef}
        position={[calibration.offsetX, calibration.offsetY, calibration.offsetZ]}
        scale={[calibration.scale, calibration.scale, calibration.scale]}
        rotation={[0, calibration.rotationY, 0]}
      >
        {/* Render EVERY cabinet in the user's real-time design */}
        {design.cabinets?.map((cabinet) => (
          <RealisticCabinet3D
            key={cabinet.id}
            cabinet={cabinet}
            roomWidthMm={design.roomWidthMm}
            roomLengthMm={design.roomLengthMm}
            roomHeightMm={design.roomHeightMm}
            finishStyle={finishStyle}
            countertopStyle={countertopStyle}
            includeAppliances={includeAppliances}
            enableGlassShowcase={enableGlassShowcase}
            globalHandleOverride={globalHandleOverride}
            globalRollingColorOverride={globalRollingColorOverride}
            isStoveAssigned={applianceLayout.stoveCabId === cabinet.id}
            isDishwasherAssigned={applianceLayout.dishwasherCabId === cabinet.id}
            isBuiltInOvenAssigned={applianceLayout.ovenTallCabId === cabinet.id}
            isUnderCounterOvenAssigned={applianceLayout.underCounterOvenCabId === cabinet.id}
            isFridgeEnabled={Boolean(studioAppliances?.fridge)}
            isChimneyEnabled={Boolean(studioAppliances?.chimney)}
            applianceOffsets={applianceOffsets}
            isSelected={selectedCabinetId === cabinet.id}
            onSelectCabinet={onSelectCabinet}
            onSelectAppliance={onSelectAppliance}
            onDragCommitStudioOffset={onCommitStudioOffset}
            onApplianceDraggingChange={setIsDraggingAppliance}
          />
        ))}

        {/* Studio Appliances (Oven, Air Fryer, Dishwasher, Fridge, Stove, Chimney, Mixer) */}
        {applianceLayout.placements.map((p) => {
          const counterColor = countertopStyle === 'BLACK_GRANITE' ? '#111827' : '#ffffff';
          const offsetKey =
            p.type === 'tallOven' || p.type === 'underCounterOvenBay'
              ? 'oven'
              : p.type;

          const commitDrag = (delta) => {
            if (p.isPlacedAppliance && p.appliance && onMovePlacedAppliance) {
              const baseAnchorY =
                p.type === 'chimney' ? p.mountBaseY ?? 1.56 : p.position[1] || 0;
              const nextCoords = from3DCoordinatesForAppliance(
                (p.position[0] || 0) + delta.x,
                baseAnchorY + delta.y,
                (p.position[2] || 0) + delta.z,
                p.appliance,
                design.roomWidthMm || 4500,
                design.roomLengthMm || 3600,
                design.roomHeightMm || 2800,
                true,
                50
              );
              onMovePlacedAppliance(
                p.appliance.id,
                nextCoords.posX,
                nextCoords.posY,
                nextCoords.posZ,
                p.appliance.rotation || 0,
                { alignNearby: true }
              );
              return;
            }
            if (onCommitStudioOffset && DEFAULT_APPLIANCE_OFFSETS[offsetKey]) {
              const cur = applianceOffsets?.[offsetKey] || {
                xMm: 0,
                yMm: 0,
                zMm: 0,
                rotDeg: 0
              };
              onCommitStudioOffset(offsetKey, {
                ...cur,
                xMm: Math.round((Number(cur.xMm) || 0) + delta.x * 1000),
                yMm: Math.round((Number(cur.yMm) || 0) + delta.y * 1000),
                zMm: Math.round((Number(cur.zMm) || 0) + delta.z * 1000)
              });
            }
          };

          const wrapDraggable = (node) => (
            <DraggableStudioAppliance
              key={p.key}
              onSelect={() => onSelectAppliance && onSelectAppliance(offsetKey, p.applianceId || null)}
              onDraggingChange={setIsDraggingAppliance}
              onDragCommitDelta={commitDrag}
            >
              {node}
            </DraggableStudioAppliance>
          );

          switch (p.type) {
            case 'counterBay':
              return (
                <group key={p.key} position={p.position} rotation={[0, p.rotationY || 0, 0]}>
                  <mesh position={[0, -0.014, 0]} castShadow receiveShadow>
                    <boxGeometry args={[p.widthM, p.heightM - 0.028, p.depthM]} />
                    <meshStandardMaterial color="#334155" roughness={0.65} metalness={0.08} />
                  </mesh>
                  <mesh position={[0, p.heightM / 2 - 0.014, 0.008]} castShadow receiveShadow>
                    <boxGeometry args={[p.widthM + 0.02, 0.028, p.depthM + 0.025]} />
                    <meshStandardMaterial
                      color={counterColor}
                      map={backsplashMap}
                      roughness={0.14}
                      metalness={0.05}
                    />
                  </mesh>
                </group>
              );
            case 'stove':
              return wrapDraggable(
                <StoveAppliance
                  width={p.widthM}
                  depth={p.depthM}
                  position={p.position}
                  rotationY={p.rotationY}
                />
              );
            case 'chimney':
              return wrapDraggable(
                <ChimneyAppliance
                  width={p.width}
                  roomHeightM={roomHm}
                  mountBaseY={p.mountBaseY}
                  maxTopY={p.maxTopY}
                  chimneyStyle={p.chimneyStyle || applianceOptions.chimneyStyle}
                  position={p.position}
                  rotationY={p.rotationY}
                />
              );
            case 'tallOven':
              return wrapDraggable(
                <group position={p.position} rotation={[0, p.rotationY || 0, 0]}>
                  <mesh position={[0, -p.heightM / 2 + 0.05, -0.025]}>
                    <boxGeometry args={[p.widthM - 0.02, 0.1, p.depthM - 0.05]} />
                    <meshStandardMaterial color="#020617" roughness={0.9} />
                  </mesh>
                  <group position={[0, 0.05, 0]}>
                    <BuiltInTallOvenModule
                      width={p.widthM - 0.004}
                      height={p.heightM - 0.1}
                      depth={p.depthM}
                      carcassColor="#334155"
                      roughness={0.35}
                    />
                  </group>
                </group>
              );
            case 'underCounterOvenBay':
              return wrapDraggable(
                <group position={p.position} rotation={[0, p.rotationY || 0, 0]}>
                  <mesh position={[0, -p.heightM / 2 + 0.05, -0.035]} castShadow receiveShadow>
                    <boxGeometry args={[p.widthM - 0.01, 0.1, p.depthM - 0.07]} />
                    <meshStandardMaterial color="#020617" roughness={0.9} />
                  </mesh>
                  <group position={[0, 0.03, 0]}>
                    <BuiltInUnderCounterOvenModule
                      width={p.widthM - 0.004}
                      height={p.heightM - 0.14}
                      depth={p.depthM}
                      carcassColor="#334155"
                      roughness={0.35}
                    />
                  </group>
                  <mesh position={[0, p.heightM / 2 - 0.02, 0.015]} castShadow receiveShadow>
                    <boxGeometry args={[p.widthM + 0.004, 0.04, p.depthM + 0.03]} />
                    <meshStandardMaterial
                      color={counterColor}
                      map={backsplashMap}
                      roughness={0.18}
                      metalness={0.08}
                    />
                  </mesh>
                </group>
              );
            case 'oven':
              return wrapDraggable(
                <OvenAppliance position={p.position} rotationY={p.rotationY} />
              );
            case 'airFryer':
              return wrapDraggable(
                <AirFryerAppliance position={p.position} rotationY={p.rotationY} />
              );
            case 'mixer':
              return wrapDraggable(
                <MixerAppliance position={p.position} rotationY={p.rotationY} />
              );
            case 'dishwasher':
              return wrapDraggable(
                <DishwasherAppliance
                  position={p.position}
                  rotationY={p.rotationY}
                  standalone={true}
                  countertopColor={counterColor}
                />
              );
            case 'fridge':
              return wrapDraggable(
                <FridgeAppliance position={p.position} rotationY={p.rotationY} />
              );
            default:
              return null;
          }
        })}

        {/* Backsplash Panel along active walls (hidden over site photo unless enabled) */}
        {(!sitePhotoTexture || showBacksplashOnSitePhoto) && hasBackWall && (
          <mesh
            position={[0, 0.86 + 0.3, -roomLm / 2 + 0.005]}
            receiveShadow
          >
            <planeGeometry args={[roomWm, 0.6]} />
            <meshStandardMaterial
              map={backsplashMap}
              color={countertopStyle === 'BLACK_GRANITE' ? '#111827' : '#ffffff'}
              roughness={0.2}
              metalness={0.1}
            />
          </mesh>
        )}

        {(!sitePhotoTexture || showBacksplashOnSitePhoto || sitePhotoProjection !== 'ALL_WALLS') &&
          hasLeftWall && (
            <mesh
              position={[-roomWm / 2 + 0.005, 0.86 + 0.3, 0]}
              rotation={[0, Math.PI / 2, 0]}
              receiveShadow
            >
              <planeGeometry args={[roomLm, 0.6]} />
              <meshStandardMaterial
                map={backsplashMap}
                color={countertopStyle === 'BLACK_GRANITE' ? '#111827' : '#ffffff'}
                roughness={0.2}
                metalness={0.1}
              />
            </mesh>
          )}

        {/* ============================================================ */}
        {/* 3. ARCHITECTURAL ENCLOSURE OR AR SHADOW CATCHER             */}
        {/* ============================================================ */}
        {isFullRoom ? (
          /* FULL ARCHITECTURAL 3D STUDIO (Ceiling, Floor Tiles, Site/Architectural Walls) */
          <group>
            {/* Polished Floor Tiles */}
            <mesh position={[0, -0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[roomWm * 1.5, roomLm * 1.5]} />
              <meshStandardMaterial
                map={floorMap}
                roughness={0.15}
                metalness={0.1}
              />
            </mesh>

            {/* Ceiling with Recessed Spotlights */}
            <mesh position={[0, roomHm, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[roomWm * 1.5, roomLm * 1.5]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.9} />
            </mesh>
            {/* Ceiling Spot fixtures */}
            {[-1, 0, 1].map((pos) => (
              <mesh key={pos} position={[pos * roomWm * 0.3, roomHm - 0.01, 0]}>
                <cylinderGeometry args={[0.06, 0.06, 0.02, 16]} />
                <meshBasicMaterial color="#fef08a" />
              </mesh>
            ))}

            {/* Back Wall (Always rendered when a site photo is uploaded, even in Parallel/Island views) */}
            {(hasBackWall || Boolean(sitePhotoTexture)) && (
              <group>
                <mesh position={[0, roomHm / 2, -roomLm / 2 - 0.05]} receiveShadow>
                  <boxGeometry args={[roomWm + 0.2, roomHm, 0.1]} />
                  <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
                </mesh>
                {sitePhotoTexture && (
                  <mesh position={[0, roomHm / 2, -roomLm / 2 + 0.002]} receiveShadow>
                    <planeGeometry args={[roomWm + 0.2, roomHm]} />
                    <meshStandardMaterial
                      map={sitePhotoTexture}
                      color="#ffffff"
                      roughness={0.85}
                      metalness={0.02}
                    />
                  </mesh>
                )}
              </group>
            )}

            {/* Left Wall (Reflects uploaded site photo when sitePhotoProjection === 'ALL_WALLS') */}
            {(hasLeftWall || (Boolean(sitePhotoTexture) && sitePhotoProjection === 'ALL_WALLS')) && (
              <group>
                <mesh position={[-roomWm / 2 - 0.05, roomHm / 2, 0]} receiveShadow>
                  <boxGeometry args={[0.1, roomHm, roomLm + 0.2]} />
                  <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
                </mesh>
                {sitePhotoTexture && sitePhotoProjection === 'ALL_WALLS' && (
                  <mesh
                    position={[-roomWm / 2 + 0.002, roomHm / 2, 0]}
                    rotation={[0, Math.PI / 2, 0]}
                    receiveShadow
                  >
                    <planeGeometry args={[roomLm + 0.2, roomHm]} />
                    <meshStandardMaterial
                      map={sitePhotoTexture}
                      color="#ffffff"
                      roughness={0.85}
                      metalness={0.02}
                    />
                  </mesh>
                )}
              </group>
            )}

            {/* Right Wall (Reflects uploaded site photo when sitePhotoProjection === 'ALL_WALLS') */}
            {(hasRightWall || (Boolean(sitePhotoTexture) && sitePhotoProjection === 'ALL_WALLS')) && (
              <group>
                <mesh position={[roomWm / 2 + 0.05, roomHm / 2, 0]} receiveShadow>
                  <boxGeometry args={[0.1, roomHm, roomLm + 0.2]} />
                  <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
                </mesh>
                {sitePhotoTexture && sitePhotoProjection === 'ALL_WALLS' && (
                  <mesh
                    position={[roomWm / 2 - 0.002, roomHm / 2, 0]}
                    rotation={[0, -Math.PI / 2, 0]}
                    receiveShadow
                  >
                    <planeGeometry args={[roomLm + 0.2, roomHm]} />
                    <meshStandardMaterial
                      map={sitePhotoTexture}
                      color="#ffffff"
                      roughness={0.85}
                      metalness={0.02}
                    />
                  </mesh>
                )}
              </group>
            )}
          </group>
        ) : (
          /* ROOM PHOTO COMPOSITE: Invisible Shadow Receiver Floor Plane */
          <group>
            {/* Catches realistic directional shadows directly onto the room photo floor */}
            <mesh
              position={[0, -0.001, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              receiveShadow
            >
              <planeGeometry args={[roomWm * 2.5, roomLm * 2.5]} />
              <shadowMaterial opacity={0.42} />
            </mesh>
            {/* Contact Shadows for soft ambient occlusion beneath cabinets */}
            <ContactShadows
              position={[0, 0, 0]}
              opacity={0.65}
              scale={roomWm * 1.5}
              blur={1.8}
              far={1.5}
            />
          </group>
        )}
      </group>

      {/* Orbit Controls with smooth damping */}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={isOrbitEnabled && !isDraggingAppliance}
        target={[0, 1.2, 0]}
        minDistance={0.5}
        maxDistance={25}
        maxPolarAngle={Math.PI / 2 + 0.02}
        dampingFactor={0.06}
      />
    </Canvas>
  );
});
