import {
  to3DCoordinates,
  isCabinetColliding,
  getCabinetFloorRects,
  isBaseCabinetType,
  isTallCabinetType,
  isWallCabinetType,
  isGlassDoorCabinet,
  isMeshDrawerCabinet,
  isRollingShutterCabinet,
  isOpenShelfCabinet,
  isChimneyWallCabinet,
  isSplitGlassTallType,
  getTallApplianceType
} from './coordinates.js';
import {
  getDesignAppliances,
  getAppliance3DTransform
} from './applianceHelpers.js';

export const DEFAULT_STUDIO_APPLIANCES = {
  oven: true,
  airFryer: true,
  dishwasher: true,
  fridge: true,
  stove: true,
  chimney: true,
  mixer: true
};

export const EMPTY_STUDIO_APPLIANCES = {
  oven: false,
  airFryer: false,
  dishwasher: false,
  fridge: false,
  stove: false,
  chimney: false,
  mixer: false
};

export const STUDIO_APPLIANCE_ITEMS = [
  { id: 'oven', label: 'Oven', desc: 'Built-in / Countertop Convection Oven' },
  { id: 'airFryer', label: 'Air Fryer', desc: 'Digital Smart Air Fryer' },
  { id: 'dishwasher', label: 'Dishwasher', desc: 'Stainless Steel Dishwasher' },
  { id: 'fridge', label: 'Fridge', desc: 'French Double-Door Refrigerator' },
  { id: 'stove', label: 'Stove', desc: '4-Burner Glass Gas Stove' },
  { id: 'chimney', label: 'Chimney', desc: 'Curved / T-Shape Chimney Hood' },
  { id: 'mixer', label: 'Mixer', desc: 'Countertop Mixer Grinder' }
];

export const CHIMNEY_STYLES = [
  { id: 'CURVED', label: 'Curve', desc: 'Curved tempered glass arc hood' },
  { id: 'T_SHAPE', label: 'T-Shape', desc: 'Sleek flat tempered glass T-hood' }
];

export const OVEN_PLACEMENT_OPTIONS = [
  { id: 'AUTO', label: 'Auto (Smart Fit)' },
  { id: 'TALL_BUILTIN', label: 'Built-in Tall Tower' },
  { id: 'UNDER_COUNTER', label: 'Under-Counter Base' },
  { id: 'COUNTERTOP_LEFT', label: 'Countertop (Left)' },
  { id: 'COUNTERTOP_RIGHT', label: 'Countertop (Right)' }
];

export const AIR_FRYER_PLACEMENT_OPTIONS = [
  { id: 'AUTO', label: 'Auto (Open Counter)' },
  { id: 'COUNTERTOP_LEFT', label: 'Countertop (Left)' },
  { id: 'COUNTERTOP_RIGHT', label: 'Countertop (Right)' },
  { id: 'BESIDE_STOVE', label: 'Prep Zone (Near Stove)' },
  { id: 'SEPARATE_CONSOLE', label: 'Separate Side Console' }
];

export const DEFAULT_APPLIANCE_OPTIONS = {
  chimneyStyle: 'CURVED',
  ovenPlacement: 'AUTO',
  airFryerPlacement: 'AUTO'
};

export const DEFAULT_APPLIANCE_OFFSETS = {
  stove: { xMm: 0, yMm: 0, zMm: 0, rotDeg: 0 },
  chimney: { xMm: 0, yMm: 0, zMm: 0, rotDeg: 0 },
  oven: { xMm: 0, yMm: 0, zMm: 0, rotDeg: 0 },
  airFryer: { xMm: 0, yMm: 0, zMm: 0, rotDeg: 0 },
  mixer: { xMm: 0, yMm: 0, zMm: 0, rotDeg: 0 },
  dishwasher: { xMm: 0, yMm: 0, zMm: 0, rotDeg: 0 },
  fridge: { xMm: 0, yMm: 0, zMm: 0, rotDeg: 0 }
};

export const getApplianceOffsetMeters = (applianceOffsets, applianceId) => {
  const raw = applianceOffsets?.[applianceId] || {};
  return {
    xM: (Number(raw.xMm) || 0) / 1000,
    yM: (Number(raw.yMm) || 0) / 1000,
    zM: (Number(raw.zMm) || 0) / 1000,
    rotRad: ((Number(raw.rotDeg) || 0) * Math.PI) / 180
  };
};

export const APPLIANCE_FOOTPRINTS_M = {
  stove: { w: 0.74, d: 0.5, h: 0.08 },
  oven: { w: 0.46, d: 0.34, h: 0.29 },
  airFryer: { w: 0.28, d: 0.28, h: 0.33 },
  mixer: { w: 0.22, d: 0.22, h: 0.36 },
  sink: { w: 0.68, d: 0.46, h: 0.2 }
};

export const localToWorldXZ = (cx, cz, rotationY, lx, lz) => ({
  x: cx + lx * Math.cos(rotationY) + lz * Math.sin(rotationY),
  z: cz - lx * Math.sin(rotationY) + lz * Math.cos(rotationY)
});

const boxesOverlap2D = (a, b, pad = 0.06) => {
  const halfWA = (a.w || 0) / 2;
  const halfDA = (a.d || 0) / 2;
  const halfWB = (b.w || 0) / 2;
  const halfDB = (b.d || 0) / 2;
  return (
    Math.abs(a.x - b.x) < halfWA + halfWB + pad &&
    Math.abs(a.z - b.z) < halfDA + halfDB + pad
  );
};

const getRotatedWorldFootprint = (w, d, rotationY) => {
  const cos = Math.abs(Math.cos(rotationY || 0));
  const sin = Math.abs(Math.sin(rotationY || 0));
  return {
    w: w * cos + d * sin,
    d: w * sin + d * cos
  };
};

/**
 * Compute smart non-overlapping 3D placements for all active Studio appliances
 * based on existing cabinets, chimney shape, and independent Oven/Air Fryer placement options.
 */
export const computeStudioApplianceLayout = (
  design,
  activeAppliances = DEFAULT_STUDIO_APPLIANCES,
  includeAppliances = true,
  applianceOptions = DEFAULT_APPLIANCE_OPTIONS,
  applianceOffsets = DEFAULT_APPLIANCE_OFFSETS
) => {
  const opts = { ...DEFAULT_APPLIANCE_OPTIONS, ...(applianceOptions || {}) };
  const chimneyStyle = opts.chimneyStyle === 'T_SHAPE' ? 'T_SHAPE' : 'CURVED';

  if (!includeAppliances || !design) {
    return {
      stoveCabId: null,
      dishwasherCabId: null,
      ovenTallCabId: null,
      underCounterOvenCabId: null,
      chimneyStyle,
      placements: []
    };
  }

  const roomWidthMm = design.roomWidthMm || 4500;
  const roomLengthMm = design.roomLengthMm || 3600;
  const roomHeightMm = design.roomHeightMm || 2800;
  const roomWm = roomWidthMm / 1000;
  const roomLm = roomLengthMm / 1000;
  const roomHm = roomHeightMm / 1000;
  const cabinets = design.cabinets || [];
  const placedAppliances = getDesignAppliances(design).filter(Boolean);
  const placedKinds = new Set(placedAppliances.map((app) => app.kind));

  const existingFridgeTall = cabinets.find((c) => getTallApplianceType(c) === 'FRIDGE');
  const existingOvenTall = cabinets.find((c) => getTallApplianceType(c) === 'OVEN_MW');
  const existingMultiApplianceTall = cabinets.find(
    (c) => getTallApplianceType(c) === 'MULTI_APPLIANCE'
  );

  const hobBase = cabinets.find((c) => c.cabinetType === 'HOB_BASE');
  const existingChimneyWall = cabinets.find((c) => isChimneyWallCabinet(c));

  const baseCandidates = cabinets.filter(
    (c) =>
      isBaseCabinetType(c.cabinetType) &&
      c.cabinetType !== 'CORNER' &&
      c.cabinetType !== 'SINK_BASE' &&
      c.cabinetType !== 'HOB_BASE'
  );

  // World-space Tall + Low Wall obstacles in meters so countertop items never clip into Tall cabinets or low hanging Wall units
  const obstacleRectsM = [];
  cabinets.forEach((cab) => {
    const cBottom = cab.posZ || 0;
    const isTall = isTallCabinetType(cab.cabinetType);
    const isLowWall = isWallCabinetType(cab.cabinetType) && cBottom < 1260;
    if (!isTall && !isLowWall) return;
    getCabinetFloorRects(cab).forEach((r) => {
      obstacleRectsM.push({
        x: (r.left + r.right) / 2000 - roomWm / 2,
        z: (r.top + r.bottom) / 2000 - roomLm / 2,
        w: (r.right - r.left) / 1000,
        d: (r.bottom - r.top) / 1000
      });
    });
  });

  const tempPlacedVirtualCabs = [...cabinets];
  const placements = [];
  const occupiedCounterFootprints = [];

  const getWallAboveCab = (cab) => {
    if (!cab) return null;
    const cabRects = getCabinetFloorRects(cab);
    const walls = cabinets.filter((c) => isWallCabinetType(c.cabinetType));
    for (const wall of walls) {
      const wBottom = wall.posZ || 1400;
      const wTop = wBottom + (wall.heightMm || 720);
      if (wTop <= 1520) continue;
      const wRects = getCabinetFloorRects(wall);
      const overlapsXZ = cabRects.some((rA) =>
        wRects.some(
          (rB) => rA.left < rB.right && rA.right > rB.left && rA.top < rB.bottom && rA.bottom > rB.top
        )
      );
      if (overlapsXZ) return wall;
    }
    return null;
  };

  const hasOverheadCollisionMm = (probe, bottomZ = 1520, topZ = roomHeightMm) => {
    const elevatedProbe = { ...probe, id: probe.id - 50000, posZ: bottomZ, heightMm: topZ - bottomZ };
    return tempPlacedVirtualCabs.some((other) => isCabinetColliding(elevatedProbe, other));
  };

  const findOpenFloorBayMm = (
    unitW,
    unitD,
    unitH = 860,
    { checkOverheadClear = false, overheadBottomZ = 1520, overheadTopZ = roomHeightMm } = {}
  ) => {
    const tryProbe = (probe) => {
      if (tempPlacedVirtualCabs.some((other) => isCabinetColliding(probe, other))) return null;
      if (checkOverheadClear && hasOverheadCollisionMm(probe, overheadBottomZ, overheadTopZ)) {
        return null;
      }
      tempPlacedVirtualCabs.push(probe);
      return probe;
    };

    // 1. Back wall (rotation: 0, front +Z)
    for (let x = 50; x <= roomWidthMm - unitW - 50; x += 50) {
      const found = tryProbe({
        id: -90000 - tempPlacedVirtualCabs.length,
        cabinetType: unitH > 1500 ? 'TALL' : 'BASE',
        posX: x,
        posY: 0,
        posZ: 0,
        widthMm: unitW,
        depthMm: unitD,
        heightMm: unitH,
        rotation: 0
      });
      if (found) return found;
    }

    // 2. Right wall (rotation: 90, effW=unitD, effD=unitW, front -X)
    for (let y = 100; y <= roomLengthMm - unitW - 100; y += 50) {
      const found = tryProbe({
        id: -90000 - tempPlacedVirtualCabs.length,
        cabinetType: unitH > 1500 ? 'TALL' : 'BASE',
        posX: roomWidthMm - unitD,
        posY: y,
        posZ: 0,
        widthMm: unitW,
        depthMm: unitD,
        heightMm: unitH,
        rotation: 90
      });
      if (found) return found;
    }

    // 3. Left wall (rotation: 270, effW=unitD, effD=unitW, front +X)
    for (let y = 100; y <= roomLengthMm - unitW - 100; y += 50) {
      const found = tryProbe({
        id: -90000 - tempPlacedVirtualCabs.length,
        cabinetType: unitH > 1500 ? 'TALL' : 'BASE',
        posX: 0,
        posY: y,
        posZ: 0,
        widthMm: unitW,
        depthMm: unitD,
        heightMm: unitH,
        rotation: 270
      });
      if (found) return found;
    }

    return null;
  };

  // Seed occupied countertop footprints for every SINK_BASE
  cabinets
    .filter((c) => c.cabinetType === 'SINK_BASE')
    .forEach((cab) => {
      const { position, dimensions, rotationY } = to3DCoordinates(cab, roomWidthMm, roomLengthMm);
      const fp = getRotatedWorldFootprint(
        Math.min(0.7, dimensions[0] * 0.8),
        Math.min(0.46, dimensions[2] * 0.74),
        rotationY
      );
      occupiedCounterFootprints.push({
        x: position[0],
        z: position[2],
        w: fp.w,
        d: fp.d,
        kind: 'sink'
      });
    });

  // ------------------------------------------------------------------
  // 0. EXPLICITLY PLACED APPLIANCES (Synced from 2D / 3D / Studio Drop)
  // ------------------------------------------------------------------
  placedAppliances.forEach((app, idx) => {
    const tr = getAppliance3DTransform(app, roomWidthMm, roomLengthMm);
    const [wM, hM, dM] = tr.dimensions;
    const fp = getRotatedWorldFootprint(wM, dM, tr.rotationY);

    // Register placed appliance volume in virtual collision registry so
    // auto-spawned floor bays (fridge, tall oven, dishwasher, stove console) never overlap it!
    tempPlacedVirtualCabs.push({
      id: -91000 - idx,
      cabinetType: app.kind === 'chimney' ? 'WALL' : 'BASE',
      posX: app.posX || 0,
      posY: app.posY || 0,
      posZ: app.kind === 'chimney' ? app.posZ ?? 1560 : app.posZ || 0,
      widthMm: app.widthMm || 600,
      depthMm: app.depthMm || 500,
      heightMm:
        app.kind === 'chimney'
          ? Math.max(400, roomHeightMm - (app.posZ ?? 1560))
          : app.heightMm || 860,
      rotation: app.rotation || 0
    });

    if (app.kind === 'fridge' || app.kind === 'dishwasher') {
      obstacleRectsM.push({
        x: tr.anchorPosition[0],
        z: tr.anchorPosition[2],
        w: fp.w,
        d: fp.d
      });
    } else if (app.kind !== 'chimney') {
      occupiedCounterFootprints.push({
        x: tr.anchorPosition[0],
        z: tr.anchorPosition[2],
        w: fp.w,
        d: fp.d,
        kind: app.kind
      });
    }

    placements.push({
      key: `placed-${app.id}`,
      applianceId: app.id,
      isPlacedAppliance: true,
      appliance: app,
      type: app.kind,
      position:
        app.kind === 'chimney'
          ? [tr.anchorPosition[0], 0, tr.anchorPosition[2]]
          : tr.anchorPosition,
      rotationY: tr.rotationY,
      widthM: wM,
      heightM: hM,
      depthM: dM,
      width: wM,
      mountBaseY: (app.posZ ?? 1560) / 1000,
      chimneyStyle: app.chimneyStyle || chimneyStyle,
      standalone: true
    });
  });

  // ------------------------------------------------------------------
  // 1. STOVE & CHIMNEY (Auto-placed only when not explicitly placed)
  // ------------------------------------------------------------------
  let fallbackStoveCab = null;
  if (!placedKinds.has('stove') && !hobBase && activeAppliances.stove) {
    // Prefer wide base cabinet without a wall unit overlapping the chimney zone
    fallbackStoveCab =
      baseCandidates.find((c) => (c.widthMm || 0) >= 600 && !getWallAboveCab(c)) ||
      baseCandidates.find((c) => (c.widthMm || 0) >= 600) ||
      baseCandidates[0] ||
      null;
  }

  const stoveCabId = !placedKinds.has('stove')
    ? hobBase?.id || (activeAppliances.stove ? fallbackStoveCab?.id : null) || null
    : null;
  let activeStoveWorld = null;
  const activeStoveCab = !placedKinds.has('stove')
    ? hobBase || (activeAppliances.stove ? fallbackStoveCab : null)
    : null;

  if (placedKinds.has('stove')) {
    const placedStove = placedAppliances.find((a) => a.kind === 'stove');
    if (placedStove) {
      const tr = getAppliance3DTransform(placedStove, roomWidthMm, roomLengthMm);
      activeStoveWorld = {
        x: tr.anchorPosition[0],
        y: tr.anchorPosition[1],
        z: tr.anchorPosition[2],
        rotationY: tr.rotationY,
        widthM: tr.dimensions[0],
        cab: null
      };
    }
  } else if (activeStoveCab) {
    const { position, dimensions, rotationY } = to3DCoordinates(
      activeStoveCab,
      roomWidthMm,
      roomLengthMm
    );
    const stoveFp = getRotatedWorldFootprint(
      Math.min(0.76, dimensions[0] * 0.84),
      Math.min(0.5, dimensions[2] * 0.78),
      rotationY
    );
    activeStoveWorld = {
      x: position[0],
      y: position[1] + dimensions[1] / 2,
      z: position[2],
      rotationY,
      widthM: dimensions[0],
      cab: activeStoveCab
    };
    occupiedCounterFootprints.push({
      x: position[0],
      z: position[2],
      w: stoveFp.w,
      d: stoveFp.d,
      kind: 'stove'
    });
  } else if (activeAppliances.stove) {
    const slot =
      findOpenFloorBayMm(800, 600, 860, {
        checkOverheadClear: Boolean(activeAppliances.chimney),
        overheadBottomZ: 1520,
        overheadTopZ: roomHeightMm
      }) || findOpenFloorBayMm(800, 600, 860);

    if (slot) {
      const { position, dimensions, rotationY } = to3DCoordinates(slot, roomWidthMm, roomLengthMm);
      placements.push({
        key: 'studio-stove-counter',
        type: 'counterBay',
        widthM: dimensions[0],
        heightM: dimensions[1],
        depthM: dimensions[2],
        position,
        rotationY
      });
      const stovePos = [position[0], position[1] + dimensions[1] / 2, position[2]];
      placements.push({
        key: 'studio-stove',
        type: 'stove',
        position: stovePos,
        rotationY,
        widthM: 0.72,
        depthM: 0.48
      });
      const stoveFp = getRotatedWorldFootprint(dimensions[0], dimensions[2], rotationY);
      occupiedCounterFootprints.push({
        x: stovePos[0],
        z: stovePos[2],
        w: stoveFp.w,
        d: stoveFp.d,
        kind: 'stove'
      });
      activeStoveWorld = {
        x: stovePos[0],
        y: stovePos[1],
        z: stovePos[2],
        rotationY,
        widthM: 0.8,
        cab: slot
      };
    }
  }

  // Reserve chimney volumetric footprint vertically so Fridge/Tall Oven never clip into Chimney
  if (!placedKinds.has('chimney') && activeAppliances.chimney && !existingChimneyWall) {
    const refStove =
      activeStoveWorld ||
      (hobBase
        ? (() => {
            const { position, dimensions, rotationY } = to3DCoordinates(
              hobBase,
              roomWidthMm,
              roomLengthMm
            );
            return {
              x: position[0],
              y: position[1] + dimensions[1] / 2,
              z: position[2],
              rotationY,
              widthM: dimensions[0],
              cab: hobBase
            };
          })()
        : null);

    if (refStove) {
      const blockingWall = getWallAboveCab(refStove.cab);
      const wallBotM = blockingWall ? (blockingWall.posZ || 1400) / 1000 : null;
      const mountBaseY = wallBotM && wallBotM <= 1.66 ? Math.max(1.36, wallBotM - 0.16) : 1.56;
      const maxTopY = wallBotM && wallBotM <= 1.66 ? wallBotM - 0.01 : null;

      placements.push({
        key: 'studio-chimney',
        type: 'chimney',
        chimneyStyle,
        position: [refStove.x, 0, refStove.z],
        rotationY: refStove.rotationY,
        width: Math.min(0.9, Math.max(0.74, refStove.widthM * 0.92)),
        mountBaseY,
        maxTopY
      });

      if (refStove.cab) {
        const effRotated = refStove.cab.rotation === 90 || refStove.cab.rotation === 270;
        tempPlacedVirtualCabs.push({
          id: -95001,
          cabinetType: 'WALL',
          posX: refStove.cab.posX,
          posY: refStove.cab.posY,
          posZ: Math.round(mountBaseY * 1000),
          widthMm: effRotated ? refStove.cab.depthMm : refStove.cab.widthMm,
          depthMm: effRotated ? refStove.cab.widthMm : refStove.cab.depthMm,
          heightMm: roomHeightMm - Math.round(mountBaseY * 1000),
          rotation: 0
        });
      }
    } else {
      const chimneyBay = findOpenFloorBayMm(850, 480, roomHeightMm - 1520, {
        checkOverheadClear: true,
        overheadBottomZ: 1520,
        overheadTopZ: roomHeightMm
      });
      if (chimneyBay) {
        // Store at chimney height in virtual registry instead of floor height
        chimneyBay.posZ = 1520;
        chimneyBay.cabinetType = 'WALL';
        const { position, rotationY } = to3DCoordinates(chimneyBay, roomWidthMm, roomLengthMm);
        placements.push({
          key: 'studio-chimney',
          type: 'chimney',
          chimneyStyle,
          position: [position[0], 0, position[2]],
          rotationY,
          width: 0.84,
          mountBaseY: 1.56,
          maxTopY: null
        });
      }
    }
  }

  // ------------------------------------------------------------------
  // 2. FRIDGE
  // ------------------------------------------------------------------
  if (!placedKinds.has('fridge') && activeAppliances.fridge && !existingFridgeTall) {
    const slot = findOpenFloorBayMm(900, 650, 2050);
    if (slot) {
      const { position, rotationY } = to3DCoordinates(slot, roomWidthMm, roomLengthMm);
      placements.push({ key: 'studio-fridge', type: 'fridge', position, rotationY });
      const fp = getRotatedWorldFootprint(0.9, 0.65, rotationY);
      obstacleRectsM.push({ x: position[0], z: position[2], w: fp.w, d: fp.d });
    }
  }

  // ------------------------------------------------------------------
  // 3. OVEN (Built-In Tall / Under-Counter Base / Deferred Countertop)
  // ------------------------------------------------------------------
  let ovenTallCabId = null;
  let underCounterOvenCabId = null;
  let needsCountertopOven = false;
  let ovenCounterPreference = 'AUTO';

  const freestandingCountertops = []; // Added by standalone dishwasher / under-counter oven bay

  if (!placedKinds.has('oven') && activeAppliances.oven) {
    const ovenPref = opts.ovenPlacement || 'AUTO';

    if (ovenPref === 'TALL_BUILTIN' || (ovenPref === 'AUTO' && (existingOvenTall || existingMultiApplianceTall))) {
      if (existingOvenTall) {
        ovenTallCabId = existingOvenTall.id;
      } else if (existingMultiApplianceTall) {
        ovenTallCabId = existingMultiApplianceTall.id;
      } else {
        const tallSlot = findOpenFloorBayMm(650, 600, 2100);
        if (tallSlot) {
          const { position, dimensions, rotationY } = to3DCoordinates(
            tallSlot,
            roomWidthMm,
            roomLengthMm
          );
          placements.push({
            key: 'studio-tall-oven',
            type: 'tallOven',
            position,
            rotationY,
            widthM: dimensions[0],
            heightM: dimensions[1],
            depthM: dimensions[2]
          });
          const fp = getRotatedWorldFootprint(dimensions[0], dimensions[2], rotationY);
          obstacleRectsM.push({ x: position[0], z: position[2], w: fp.w, d: fp.d });
        } else {
          needsCountertopOven = true;
          ovenCounterPreference = 'LEFT';
        }
      }
    } else if (ovenPref === 'UNDER_COUNTER') {
      const ucBase =
        baseCandidates.find(
          (c) =>
            c.id !== stoveCabId &&
            !isGlassDoorCabinet(c) &&
            !isMeshDrawerCabinet(c) &&
            !isRollingShutterCabinet(c) &&
            !isOpenShelfCabinet(c) &&
            (c.widthMm || 0) >= 500
        ) || hobBase;

      if (ucBase) {
        underCounterOvenCabId = ucBase.id;
      } else {
        const baySlot = findOpenFloorBayMm(650, 600, 860);
        if (baySlot) {
          const { position, dimensions, rotationY } = to3DCoordinates(
            baySlot,
            roomWidthMm,
            roomLengthMm
          );
          placements.push({
            key: 'studio-under-oven-bay',
            type: 'underCounterOvenBay',
            position,
            rotationY,
            widthM: dimensions[0],
            heightM: dimensions[1],
            depthM: dimensions[2]
          });
          freestandingCountertops.push({
            position: [position[0], position[1] + dimensions[1] / 2, position[2]],
            rotationY,
            widthM: dimensions[0],
            depthM: dimensions[2]
          });
        } else {
          needsCountertopOven = true;
        }
      }
    } else if (ovenPref === 'COUNTERTOP_RIGHT') {
      needsCountertopOven = true;
      ovenCounterPreference = 'RIGHT';
    } else {
      needsCountertopOven = true;
      ovenCounterPreference = 'LEFT';
    }
  }

  // ------------------------------------------------------------------
  // 4. DISHWASHER (Never picks underCounterOvenCabId or stoveCabId!)
  // ------------------------------------------------------------------
  const solidDishwasherCand = baseCandidates.find(
    (c) =>
      c.id !== stoveCabId &&
      c.id !== underCounterOvenCabId &&
      (c.cabinetType === 'BASE' ||
        c.cabinetType === 'DOUBLE_DOOR_BASE' ||
        c.cabinetType === 'SINGLE_DOOR_BASE') &&
      !isGlassDoorCabinet(c) &&
      !isMeshDrawerCabinet(c) &&
      !isRollingShutterCabinet(c) &&
      !isOpenShelfCabinet(c) &&
      (c.widthMm || 0) >= 500
  );

  const dishwasherCabId =
    !placedKinds.has('dishwasher') && activeAppliances.dishwasher && solidDishwasherCand
      ? solidDishwasherCand.id
      : null;

  if (!placedKinds.has('dishwasher') && activeAppliances.dishwasher && !dishwasherCabId) {
    const slot = findOpenFloorBayMm(600, 600, 860);
    if (slot) {
      const { position, dimensions, rotationY } = to3DCoordinates(slot, roomWidthMm, roomLengthMm);
      placements.push({
        key: 'studio-dishwasher',
        type: 'dishwasher',
        position,
        rotationY,
        standalone: true
      });
      freestandingCountertops.push({
        position: [position[0], position[1] + dimensions[1] / 2, position[2]],
        rotationY,
        widthM: dimensions[0],
        depthM: dimensions[2]
      });
    }
  }

  // ------------------------------------------------------------------
  // 5. COLLECT ALL VALID COUNTERTOP SLOTS
  // ------------------------------------------------------------------
  const counterSlots = [];

  const pushSplitSlots = (centerPos, rotationY, wM, dM, sourceTag) => {
    const topY = centerPos[1];
    const count = wM >= 1.15 ? 3 : wM >= 0.72 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const lx = count === 1 ? 0 : -wM * 0.5 + (wM / count) * (i + 0.5);
      const worldPt = localToWorldXZ(centerPos[0], centerPos[2], rotationY, lx, 0.02);
      counterSlots.push({
        position: [worldPt.x, topY, worldPt.z],
        rotationY,
        availW: wM / count,
        availD: dM,
        sourceTag
      });
    }
  };

  baseCandidates.forEach((cab) => {
    if (cab.id === fallbackStoveCab?.id) return;
    const { position, dimensions, rotationY } = to3DCoordinates(cab, roomWidthMm, roomLengthMm);
    pushSplitSlots([position[0], position[1] + dimensions[1] / 2, position[2]], rotationY, dimensions[0], dimensions[2], 'base');
  });

  cabinets
    .filter((c) => c.cabinetType === 'CORNER')
    .forEach((cab) => {
      const { position, dimensions, rotationY } = to3DCoordinates(cab, roomWidthMm, roomLengthMm);
      const [wM, hM, dM] = dimensions;
      const topY = position[1] + hM / 2;
      const worldPt = localToWorldXZ(position[0], position[2], rotationY, wM * 0.18, -dM * 0.18);
      counterSlots.push({
        position: [worldPt.x, topY, worldPt.z],
        rotationY,
        availW: 0.48,
        availD: 0.52,
        sourceTag: 'corner'
      });
    });

  freestandingCountertops.forEach((bay) => {
    pushSplitSlots(bay.position, bay.rotationY, bay.widthM, bay.depthM, 'applianceBayTop');
  });

  const canFitOnCounterSlot = (slot, itemKey) => {
    const item = APPLIANCE_FOOTPRINTS_M[itemKey];
    const fp = getRotatedWorldFootprint(item.w, item.d, slot.rotationY);
    const sx = slot.position[0];
    const sz = slot.position[2];

    // Keep within room walls
    if (Math.abs(sx) + fp.w / 2 > roomWm / 2 - 0.01 || Math.abs(sz) + fp.d / 2 > roomLm / 2 - 0.01) {
      return false;
    }

    // Must physically fit onto the cabinet/bay top slice width
    if (slot.availW + 0.04 < item.w) return false;

    const candidateBox = { x: sx, z: sz, w: fp.w, d: fp.d };

    // Must not overlap any Tall cabinet or Low Wall cabinet
    if (obstacleRectsM.some((obs) => boxesOverlap2D(candidateBox, obs, 0.03))) {
      return false;
    }

    // Must not overlap any already placed Stove, Sink, Oven, Air Fryer, or Mixer
    if (occupiedCounterFootprints.some((occ) => boxesOverlap2D(candidateBox, occ, 0.055))) {
      return false;
    }

    return true;
  };

  const reserveSlotItem = (slot, itemKey, typeName) => {
    const item = APPLIANCE_FOOTPRINTS_M[itemKey];
    const fp = getRotatedWorldFootprint(item.w, item.d, slot.rotationY);
    occupiedCounterFootprints.push({
      x: slot.position[0],
      z: slot.position[2],
      w: fp.w,
      d: fp.d,
      kind: typeName
    });
    placements.push({
      key: `studio-${typeName}`,
      type: typeName,
      position: slot.position,
      rotationY: slot.rotationY
    });
  };

  const spawnCounterConsoleAndSlots = (minWidthMm = 700, keySuffix = 'console') => {
    const bay = findOpenFloorBayMm(minWidthMm, 600, 860);
    if (!bay) return [];
    const { position, dimensions, rotationY } = to3DCoordinates(bay, roomWidthMm, roomLengthMm);
    placements.push({
      key: `studio-console-${keySuffix}`,
      type: 'counterBay',
      widthM: dimensions[0],
      heightM: dimensions[1],
      depthM: dimensions[2],
      position,
      rotationY
    });
    const prevLen = counterSlots.length;
    pushSplitSlots(
      [position[0], position[1] + dimensions[1] / 2, position[2]],
      rotationY,
      dimensions[0],
      dimensions[2],
      keySuffix
    );
    return counterSlots.slice(prevLen);
  };

  const minDistToFootprints = (slot, kinds = null) => {
    const targets = kinds
      ? occupiedCounterFootprints.filter((f) => kinds.includes(f.kind))
      : occupiedCounterFootprints;
    if (targets.length === 0) return 999;
    return Math.min(
      ...targets.map((f) => Math.hypot(slot.position[0] - f.x, slot.position[2] - f.z))
    );
  };

  // ------------------------------------------------------------------
  // 6. COUNTERTOP OVEN (if Countertop mode active)
  // ------------------------------------------------------------------
  let placedOvenCoords = null;
  if (needsCountertopOven) {
    let validOvenSlots = counterSlots.filter((s) => canFitOnCounterSlot(s, 'oven'));
    if (validOvenSlots.length === 0) {
      validOvenSlots = spawnCounterConsoleAndSlots(800, 'oven').filter((s) =>
        canFitOnCounterSlot(s, 'oven')
      );
    }
    if (validOvenSlots.length > 0) {
      validOvenSlots.sort((a, b) =>
        ovenCounterPreference === 'RIGHT'
          ? b.position[0] - a.position[0]
          : a.position[0] - b.position[0]
      );
      const chosen = validOvenSlots[0];
      reserveSlotItem(chosen, 'oven', 'oven');
      placedOvenCoords = { x: chosen.position[0], z: chosen.position[2] };
    }
  }

  // ------------------------------------------------------------------
  // 7. AIR FRYER (Independent Placement Control + Strict Non-Overlap)
  // ------------------------------------------------------------------
  // Skip standalone countertop Air Fryer only if user explicitly placed a MULTI_APPLIANCE tall tower in AUTO mode
  const multiHandlesAirFryer =
    Boolean(existingMultiApplianceTall) && (!opts.airFryerPlacement || opts.airFryerPlacement === 'AUTO');
  if (!placedKinds.has('airFryer') && activeAppliances.airFryer && !multiHandlesAirFryer) {
    const afPref = opts.airFryerPlacement || 'AUTO';
    let chosenSlot = null;

    if (afPref === 'SEPARATE_CONSOLE') {
      const consoleWidthMm = activeAppliances.mixer ? 950 : 600;
      const newSlots = spawnCounterConsoleAndSlots(consoleWidthMm, 'airfryer');
      chosenSlot = newSlots.find((s) => canFitOnCounterSlot(s, 'airFryer')) || null;
    }

    if (!chosenSlot) {
      let validAfSlots = counterSlots.filter((s) => canFitOnCounterSlot(s, 'airFryer'));
      if (validAfSlots.length === 0) {
        const consoleWidthMm = activeAppliances.mixer ? 950 : 600;
        validAfSlots = spawnCounterConsoleAndSlots(consoleWidthMm, 'airfryer').filter((s) =>
          canFitOnCounterSlot(s, 'airFryer')
        );
      }

      if (validAfSlots.length > 0) {
        if (afPref === 'COUNTERTOP_LEFT') {
          validAfSlots.sort((a, b) => a.position[0] - b.position[0]);
        } else if (afPref === 'COUNTERTOP_RIGHT') {
          validAfSlots.sort((a, b) => b.position[0] - a.position[0]);
        } else if (afPref === 'BESIDE_STOVE' && activeStoveWorld) {
          validAfSlots.sort(
            (a, b) =>
              Math.hypot(a.position[0] - activeStoveWorld.x, a.position[2] - activeStoveWorld.z) -
              Math.hypot(b.position[0] - activeStoveWorld.x, b.position[2] - activeStoveWorld.z)
          );
        } else {
          // AUTO: prefer open prep counter furthest away from Stove & Oven
          validAfSlots.sort((a, b) => {
            const distB = minDistToFootprints(b, ['stove', 'oven', 'sink']);
            const distA = minDistToFootprints(a, ['stove', 'oven', 'sink']);
            return distB - distA;
          });
        }
        chosenSlot = validAfSlots[0];
      }
    }

    if (chosenSlot) {
      reserveSlotItem(chosenSlot, 'airFryer', 'airFryer');
    }
  }

  // ------------------------------------------------------------------
  // 8. MIXER
  // ------------------------------------------------------------------
  if (!placedKinds.has('mixer') && activeAppliances.mixer && !existingMultiApplianceTall) {
    let validMixerSlots = counterSlots.filter((s) => canFitOnCounterSlot(s, 'mixer'));
    if (validMixerSlots.length === 0) {
      validMixerSlots = spawnCounterConsoleAndSlots(600, 'mixer').filter((s) =>
        canFitOnCounterSlot(s, 'mixer')
      );
    }
    if (validMixerSlots.length > 0) {
      validMixerSlots.sort((a, b) => minDistToFootprints(b) - minDistToFootprints(a));
      reserveSlotItem(validMixerSlots[0], 'mixer', 'mixer');
    }
  }

  void placedOvenCoords;

  const adjustedPlacements = placements.map((p) => {
    if (p.isPlacedAppliance) return p;
    const offsetKey =
      p.type === 'tallOven' || p.type === 'underCounterOvenBay'
        ? 'oven'
        : p.type;
    if (!DEFAULT_APPLIANCE_OFFSETS[offsetKey]) return p;

    const { xM, yM, zM, rotRad } = getApplianceOffsetMeters(applianceOffsets, offsetKey);
    if (xM === 0 && yM === 0 && zM === 0 && rotRad === 0) return p;

    const nextX = Math.max(-roomWm / 2 + 0.05, Math.min(roomWm / 2 - 0.05, (p.position[0] || 0) + xM));
    const nextZ = Math.max(-roomLm / 2 + 0.05, Math.min(roomLm / 2 - 0.05, (p.position[2] || 0) + zM));

    if (p.type === 'chimney') {
      return {
        ...p,
        position: [nextX, p.position[1] || 0, nextZ],
        mountBaseY: Math.max(1.0, Math.min(roomHm - 0.25, (p.mountBaseY ?? 1.56) + yM)),
        rotationY: (p.rotationY || 0) + rotRad
      };
    }

    const nextY = Math.max(0, Math.min(roomHm - 0.15, (p.position[1] || 0) + yM));
    return {
      ...p,
      position: [nextX, nextY, nextZ],
      rotationY: (p.rotationY || 0) + rotRad
    };
  });

  return {
    stoveCabId,
    dishwasherCabId,
    ovenTallCabId,
    underCounterOvenCabId,
    chimneyStyle,
    placements: adjustedPlacements
  };
};
