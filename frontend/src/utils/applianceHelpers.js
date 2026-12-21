import {
  clampWithinRoom,
  snapToGridMm,
  to3DCoordinates,
  isBaseCabinetType,
  isCornerCabinetType,
  getCabinetFloorRects
} from './coordinates.js';

export const APPLIANCE_CATALOG = [
  {
    kind: 'stove',
    name: '4-Burner Gas Stove',
    shortTag: 'STOVE',
    widthMm: 740,
    depthMm: 500,
    heightMm: 80,
    defaultPosZ: 860,
    placementSurface: 'COUNTERTOP',
    accentColor: '#f97316',
    fillColor: '#0f172a',
    notes: '4-burner toughened glass gas stove / hob top'
  },
  {
    kind: 'chimney',
    name: 'Chimney Extractor Hood',
    shortTag: 'CHIMNEY',
    widthMm: 840,
    depthMm: 460,
    heightMm: 700,
    defaultPosZ: 1560,
    placementSurface: 'WALL',
    chimneyStyle: 'CURVED',
    accentColor: '#38bdf8',
    fillColor: '#1e293b',
    notes: 'Curved / T-shape glass kitchen chimney extractor hood'
  },
  {
    kind: 'oven',
    name: 'Convection / OTG Oven',
    shortTag: 'OVEN',
    widthMm: 460,
    depthMm: 340,
    heightMm: 290,
    defaultPosZ: 860,
    placementSurface: 'COUNTERTOP',
    accentColor: '#fb923c',
    fillColor: '#18181b',
    notes: 'Countertop or built-in convection microwave / OTG oven'
  },
  {
    kind: 'airFryer',
    name: 'Digital Air Fryer',
    shortTag: 'AIR FRYER',
    widthMm: 280,
    depthMm: 280,
    heightMm: 330,
    defaultPosZ: 860,
    placementSurface: 'COUNTERTOP',
    accentColor: '#38bdf8',
    fillColor: '#111827',
    notes: 'Compact digital countertop air fryer'
  },
  {
    kind: 'mixer',
    name: 'Mixer Grinder',
    shortTag: 'MIXER',
    widthMm: 220,
    depthMm: 220,
    heightMm: 360,
    defaultPosZ: 860,
    placementSurface: 'COUNTERTOP',
    accentColor: '#a3e635',
    fillColor: '#475569',
    notes: 'Countertop kitchen mixer grinder with glass jar'
  },
  {
    kind: 'dishwasher',
    name: 'Stainless Dishwasher',
    shortTag: 'DW',
    widthMm: 600,
    depthMm: 600,
    heightMm: 860,
    defaultPosZ: 0,
    placementSurface: 'FLOOR',
    accentColor: '#38bdf8',
    fillColor: '#64748b',
    notes: '600mm stainless steel front dishwasher unit'
  },
  {
    kind: 'fridge',
    name: 'Double-Door Fridge',
    shortTag: 'FRIDGE',
    widthMm: 880,
    depthMm: 650,
    heightMm: 2050,
    defaultPosZ: 0,
    placementSurface: 'FLOOR',
    accentColor: '#22d3ee',
    fillColor: '#475569',
    notes: 'Freestanding French double-door refrigerator'
  }
];

export const APPLIANCE_SPEC_MAP = APPLIANCE_CATALOG.reduce((acc, item) => {
  acc[item.kind] = item;
  return acc;
}, {});

export const getApplianceSpec = (kind) =>
  APPLIANCE_SPEC_MAP[kind] || APPLIANCE_CATALOG[0];

/**
 * Safely parse design.layoutDataJson into an object.
 */
export const parseLayoutDataJson = (layoutDataJson) => {
  if (!layoutDataJson) return {};
  if (typeof layoutDataJson === 'object') return { ...layoutDataJson };
  try {
    const parsed = JSON.parse(layoutDataJson);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

/**
 * Read placed appliances list from design (stored inside layoutDataJson.appliances).
 */
export const getDesignAppliances = (design) => {
  const meta = parseLayoutDataJson(design?.layoutDataJson);
  return Array.isArray(meta.appliances) ? meta.appliances : [];
};

/**
 * Return an updated design object with updated appliances list serialized into layoutDataJson.
 */
export const withDesignAppliances = (design, nextAppliances) => {
  const meta = parseLayoutDataJson(design?.layoutDataJson);
  const nextMeta = {
    ...meta,
    appliances: Array.isArray(nextAppliances) ? nextAppliances : []
  };
  return {
    ...design,
    layoutDataJson: JSON.stringify(nextMeta)
  };
};

let tempAppCounter = 1;
export const generateApplianceId = () =>
  `app_${Date.now()}_${tempAppCounter++}`;

/**
 * If a floor footprint overlaps any Base or Corner cabinet, return its top height (mm), else null.
 */
export const findSupportingBaseHeightMm = (
  posX,
  posY,
  widthMm,
  depthMm,
  rotation = 0,
  cabinets = []
) => {
  const isRot = rotation === 90 || rotation === 270;
  const effW = isRot ? depthMm : widthMm;
  const effD = isRot ? widthMm : depthMm;
  const cx = posX + effW / 2;
  const cy = posY + effD / 2;

  for (const cab of cabinets || []) {
    if (!isBaseCabinetType(cab.cabinetType) && !isCornerCabinetType(cab.cabinetType)) continue;
    if (cab.cabinetType === 'WALL_CORNER') continue;
    const rects = getCabinetFloorRects(cab);
    const hits = rects.some(
      (r) => cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom
    );
    if (hits) {
      return cab.heightMm || 860;
    }
  }
  return null;
};

/**
 * Create a normalized placed appliance object clamped and snapped inside the room.
 */
export const createPlacedAppliance = (specOrKind, dropCoords = {}, design = {}) => {
  const spec =
    typeof specOrKind === 'string'
      ? getApplianceSpec(specOrKind)
      : { ...getApplianceSpec(specOrKind?.kind), ...(specOrKind || {}) };

  const roomWidthMm = design.roomWidthMm || 4500;
  const roomLengthMm = design.roomLengthMm || 3600;
  const roomHeightMm = design.roomHeightMm || 2800;
  const cabinets = design.cabinets || [];

  const widthMm = spec.widthMm || 600;
  const depthMm = spec.depthMm || 500;
  const heightMm = spec.heightMm || 860;
  const rotation = Number(dropCoords.rotation ?? spec.rotation ?? 0) || 0;

  let rawX =
    dropCoords.posX !== undefined
      ? dropCoords.posX
      : Math.round(roomWidthMm / 2 - widthMm / 2);
  let rawY =
    dropCoords.posY !== undefined
      ? dropCoords.posY
      : Math.min(100, Math.max(0, roomLengthMm - depthMm));

  // Smart auto-placement on click-Add (when no explicit dropCoords provided)
  if (dropCoords.posX === undefined && dropCoords.posY === undefined) {
    if (spec.placementSurface === 'COUNTERTOP') {
      const baseCab = cabinets.find(
        (c) =>
          isBaseCabinetType(c.cabinetType) &&
          c.cabinetType !== 'SINK_BASE'
      );
      if (baseCab) {
        const isRot = baseCab.rotation === 90 || baseCab.rotation === 270;
        const bw = isRot ? baseCab.depthMm : baseCab.widthMm;
        const bd = isRot ? baseCab.widthMm : baseCab.depthMm;
        rawX = baseCab.posX + Math.round((bw - widthMm) / 2);
        rawY = baseCab.posY + Math.round((bd - depthMm) / 2);
      }
    } else if (spec.placementSurface === 'WALL') {
      const hobCab =
        cabinets.find((c) => c.cabinetType === 'HOB_BASE') ||
        cabinets.find((c) => isBaseCabinetType(c.cabinetType));
      if (hobCab) {
        const isRot = hobCab.rotation === 90 || hobCab.rotation === 270;
        const bw = isRot ? hobCab.depthMm : hobCab.widthMm;
        rawX = hobCab.posX + Math.round((bw - widthMm) / 2);
        rawY = hobCab.posY;
      }
    }
  }

  const snappedX = snapToGridMm(rawX, 50);
  const snappedY = snapToGridMm(rawY, 50);
  const clamped = clampWithinRoom(
    snappedX,
    snappedY,
    widthMm,
    depthMm,
    roomWidthMm,
    roomLengthMm,
    rotation
  );

  let posZ = dropCoords.posZ;
  if (posZ === undefined || posZ === null) {
    if (spec.placementSurface === 'COUNTERTOP') {
      const baseH = findSupportingBaseHeightMm(
        clamped.posX,
        clamped.posY,
        widthMm,
        depthMm,
        rotation,
        cabinets
      );
      posZ = baseH ?? spec.defaultPosZ ?? 860;
    } else {
      posZ = spec.defaultPosZ ?? 0;
    }
  }
  posZ = Math.max(0, Math.min(roomHeightMm - 50, Math.round(posZ)));

  return {
    id: generateApplianceId(),
    kind: spec.kind,
    name: spec.name,
    widthMm,
    depthMm,
    heightMm,
    posX: clamped.posX,
    posY: clamped.posY,
    posZ,
    rotation,
    chimneyStyle: spec.kind === 'chimney' ? spec.chimneyStyle || 'CURVED' : undefined
  };
};

/**
 * Whether an appliance's 3D Three.js component origin sits at its bottom (y=0)
 * vs volumetric center (y=height/2).
 */
export const isBottomAnchoredApplianceKind = (kind) =>
  kind === 'stove' ||
  kind === 'oven' ||
  kind === 'airFryer' ||
  kind === 'mixer' ||
  kind === 'chimney';

/**
 * Convert an appliance domain record (mm, top-left origin) into Three.js world coordinates.
 * Returns both center position and mesh anchor position aligned with StudioAppliances components.
 */
export const getAppliance3DTransform = (appliance, roomWidthMm, roomLengthMm) => {
  const base = to3DCoordinates(appliance, roomWidthMm, roomLengthMm);
  const bottomAnchored = isBottomAnchoredApplianceKind(appliance.kind);
  const bottomY = (appliance.posZ || 0) / 1000;
  const anchorY = bottomAnchored ? bottomY : base.position[1];

  return {
    centerPosition: base.position,
    anchorPosition: [base.position[0], anchorY, base.position[2]],
    dimensions: base.dimensions,
    rotationY: base.rotationY,
    bottomAnchored
  };
};

/**
 * Convert Three.js mesh anchor (x, y, z in m) back into clamped/snapped 2D+Z mm coordinates for any appliance.
 */
export const from3DCoordinatesForAppliance = (
  xM,
  anchorYM,
  zM,
  appliance,
  roomWidthMm,
  roomLengthMm,
  roomHeightMm = 2800,
  snapGrid = true,
  stepMm = 50
) => {
  const roomWm = roomWidthMm / 1000;
  const roomLm = roomLengthMm / 1000;

  const isRot = appliance.rotation === 90 || appliance.rotation === 270;
  const effWidthMm = isRot ? appliance.depthMm : appliance.widthMm;
  const effDepthMm = isRot ? appliance.widthMm : appliance.depthMm;

  let posX = Math.round((xM + roomWm / 2) * 1000 - effWidthMm / 2);
  let posY = Math.round((zM + roomLm / 2) * 1000 - effDepthMm / 2);

  const bottomAnchored = isBottomAnchoredApplianceKind(appliance.kind);
  let posZ = bottomAnchored
    ? Math.round(anchorYM * 1000)
    : Math.round(anchorYM * 1000 - (appliance.heightMm || 860) / 2);

  if (snapGrid && stepMm > 0) {
    posX = snapToGridMm(posX, stepMm);
    posY = snapToGridMm(posY, stepMm);
    posZ = snapToGridMm(posZ, 10);
  }

  const clamped = clampWithinRoom(
    posX,
    posY,
    appliance.widthMm,
    appliance.depthMm,
    roomWidthMm,
    roomLengthMm,
    appliance.rotation || 0
  );

  const maxZ = Math.max(0, roomHeightMm - Math.min(appliance.heightMm || 100, 150));
  return {
    posX: clamped.posX,
    posY: clamped.posY,
    posZ: Math.max(0, Math.min(maxZ, posZ))
  };
};
