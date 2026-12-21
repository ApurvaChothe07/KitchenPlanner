/**
 * KitchenCraft 2D Coordinate & Unit Transformation Utilities
 * All internal domain units are stored in Millimetres (mm).
 * Screen rendering converts mm to canvas pixels using dynamic scale.
 */

// Convert millimetres to canvas screen pixels
export const mmToPx = (mm, scale) => mm * scale;

// Convert canvas screen pixels to millimetres
export const pxToMm = (px, scale) => Math.round(px / scale);

// Snap millimetre value to grid step (e.g. 50mm or 100mm)
export const snapToGridMm = (valMm, stepMm = 50) => {
  return Math.round(valMm / stepMm) * stepMm;
};

// Clamp cabinet position within room walls (in mm), taking rotation into account
export const clampWithinRoom = (posX, posY, widthMm, depthMm, roomWidthMm, roomLengthMm, rotation = 0) => {
  const isRotated = rotation === 90 || rotation === 270;
  const effW = isRotated ? depthMm : widthMm;
  const effD = isRotated ? widthMm : depthMm;
  const maxX = Math.max(0, roomWidthMm - effW);
  const maxY = Math.max(0, roomLengthMm - effD);
  return {
    posX: Math.max(0, Math.min(posX, maxX)),
    posY: Math.max(0, Math.min(posY, maxY))
  };
};

export const isCornerCabinetType = (cabinetType) =>
  cabinetType === 'CORNER' || cabinetType === 'WALL_CORNER';

export const isBaseCabinetType = (cabinetType) =>
  cabinetType === 'BASE' ||
  cabinetType === 'SINGLE_DOOR_BASE' ||
  cabinetType === 'DOUBLE_DOOR_BASE' ||
  cabinetType === 'SINK_BASE' ||
  cabinetType === 'HOB_BASE' ||
  cabinetType === 'DRAWER_BASE' ||
  cabinetType === 'ONE_DRAWER_BASE' ||
  cabinetType === 'TWO_DRAWER_BASE';

export const isWallCabinetType = (cabinetType) =>
  cabinetType === 'WALL' ||
  cabinetType === 'SINGLE_DOOR_WALL' ||
  cabinetType === 'DOUBLE_DOOR_WALL' ||
  cabinetType === 'TRIPLE_DOOR_WALL';

export const isWallElevatedType = (cabinetType) =>
  isWallCabinetType(cabinetType) || cabinetType === 'WALL_CORNER';

export const isTallCabinetType = (cabinetType) =>
  cabinetType === 'TALL' ||
  cabinetType === 'SINGLE_DOOR_TALL' ||
  cabinetType === 'DOUBLE_DOOR_TALL' ||
  cabinetType === 'SPLIT_GLASS_TALL' ||
  cabinetType === 'LOFT_GLASS_TALL';

export const isSplitGlassTallType = (cabinetType) =>
  cabinetType === 'SPLIT_GLASS_TALL' || cabinetType === 'LOFT_GLASS_TALL';

export const isDoubleDoorCabinet = (cabinet) => {
  if (!cabinet) return false;
  const type = cabinet.cabinetType;
  if (
    type === 'DOUBLE_DOOR_BASE' ||
    type === 'DOUBLE_DOOR_WALL' ||
    type === 'DOUBLE_DOOR_TALL' ||
    type === 'SINK_BASE'
  ) {
    return true;
  }
  if (
    type === 'SINGLE_DOOR_BASE' ||
    type === 'SINGLE_DOOR_WALL' ||
    type === 'SINGLE_DOOR_TALL'
  ) {
    return false;
  }
  if (
    type === 'BASE' ||
    type === 'WALL' ||
    type === 'TALL' ||
    type === 'SPLIT_GLASS_TALL' ||
    type === 'LOFT_GLASS_TALL'
  ) {
    return (cabinet.widthMm || 0) >= 600;
  }
  return false;
};

export const getCabinetDoorCount = (cabinet) => {
  if (!cabinet) return 1;
  if (cabinet.cabinetType === 'TRIPLE_DOOR_WALL') return 3;
  return isDoubleDoorCabinet(cabinet) ? 2 : 1;
};

const EXPLICIT_SPECIALTY_MATERIALS = ['GLASS', 'MESH_DRAWER', 'ROLLING_SHUTTER', 'OPEN_SHELF'];

export const isGlassDoorCabinet = (cabinet) => {
  if (!cabinet) return false;
  const mat = (cabinet.shutterMaterial || '').toUpperCase();
  if (EXPLICIT_SPECIALTY_MATERIALS.includes(mat)) return mat === 'GLASS';
  const notes = (cabinet.notes || '').toLowerCase();
  return notes.includes('glass door') || notes.includes('fluted glass');
};

export const isMeshDrawerCabinet = (cabinet) => {
  if (!cabinet) return false;
  const mat = (cabinet.shutterMaterial || '').toUpperCase();
  if (EXPLICIT_SPECIALTY_MATERIALS.includes(mat)) return mat === 'MESH_DRAWER';
  const notes = (cabinet.notes || '').toLowerCase();
  return notes.includes('mesh drawer') || notes.includes('wire mesh');
};

export const isRollingShutterCabinet = (cabinet) => {
  if (!cabinet) return false;
  const mat = (cabinet.shutterMaterial || '').toUpperCase();
  if (EXPLICIT_SPECIALTY_MATERIALS.includes(mat)) return mat === 'ROLLING_SHUTTER';
  const notes = (cabinet.notes || '').toLowerCase();
  return notes.includes('rolling shutter') || notes.includes('tambour shutter');
};

export const ROLLING_SHUTTER_COLORS = [
  { id: 'SILVER', label: 'Silver', hex: '#cbd5e1', desc: 'Brushed satin anodized silver tambour slats & frame' },
  { id: 'BLACK', label: 'Black', hex: '#18181b', desc: 'Matte anodized obsidian black tambour slats & frame' }
];

export const getRollingShutterColor = (cabinet) => {
  if (!cabinet) return 'SILVER';
  const raw = (cabinet.rollingColor || readNoteTag(cabinet.notes, 'rollingColor') || '').toUpperCase();
  if (raw === 'BLACK' || raw === 'SILVER') return raw;
  const n = (cabinet.notes || '').toLowerCase();
  if (n.includes('black rolling') || n.includes('matte black shutter')) return 'BLACK';
  return 'SILVER';
};

export const withRollingShutterColor = (cabinet, rollingColor) => {
  const valid = rollingColor === 'BLACK' ? 'BLACK' : 'SILVER';
  return {
    ...cabinet,
    rollingColor: valid,
    notes: replaceNoteTag(cabinet.notes, 'rollingColor', valid)
  };
};

export const isRollingComboCabinet = (cabinet) =>
  Boolean(
    cabinet &&
      isRollingShutterCabinet(cabinet) &&
      (readNoteTag(cabinet.notes, 'rollingCombo') === '3_DRAWER' ||
        (cabinet.notes || '').toLowerCase().includes('3 cane') ||
        (cabinet.notes || '').toLowerCase().includes('3 mesh'))
  );

export const isOpenShelfCabinet = (cabinet) => {
  if (!cabinet) return false;
  if ((cabinet.shutterMaterial || '').toUpperCase() === 'OPEN_SHELF') return true;
  const notes = (cabinet.notes || '').toLowerCase();
  return (
    notes.includes('open shelf') ||
    notes.includes('without door') ||
    notes.includes('no door') ||
    notes.includes('doorless')
  );
};

export const CABINET_HANDLE_TYPES = [
  { id: 'G_PROFILE', label: 'G-Profile', desc: 'Full-width machined aluminum G-channel profile' },
  { id: 'TOP_EDGE', label: 'Top-Edge', desc: 'Sleek flush anodized finger-pull lip along edge' },
  { id: 'SLIM_HANDLE', label: 'Slim Handle', desc: 'Minimalist thin architectural bar pull' }
];

const replaceNoteTag = (notes, key, val) => {
  const base = (notes || '').replace(new RegExp(`\\s*\\[${key}:[^\\]]*\\]`, 'gi'), '').trim();
  if (val === null || val === undefined || val === '') return base;
  return base ? `${base} [${key}:${val}]` : `[${key}:${val}]`;
};

const readNoteTag = (notes, key) => {
  if (!notes) return null;
  const m = String(notes).match(new RegExp(`\\[${key}:([^\\]]+)\\]`, 'i'));
  return m ? m[1].trim() : null;
};

export const getCabinetHandleType = (cabinet) => {
  if (!cabinet) return 'SLIM_HANDLE';
  const raw = (cabinet.handleType || readNoteTag(cabinet.notes, 'handle') || '').toUpperCase();
  if (raw === 'G_PROFILE' || raw === 'TOP_EDGE' || raw === 'SLIM_HANDLE') return raw;
  const n = (cabinet.notes || '').toLowerCase();
  if (n.includes('g-profile') || n.includes('g profile')) return 'G_PROFILE';
  if (n.includes('top-edge') || n.includes('topedge') || n.includes('top edge')) return 'TOP_EDGE';
  return 'SLIM_HANDLE';
};

export const withCabinetHandleType = (cabinet, handleType) => {
  const valid = ['G_PROFILE', 'TOP_EDGE', 'SLIM_HANDLE'].includes(handleType)
    ? handleType
    : 'SLIM_HANDLE';
  return {
    ...cabinet,
    handleType: valid,
    notes: replaceNoteTag(cabinet.notes, 'handle', valid)
  };
};

export const getCabinetShelfConfig = (cabinet) => {
  const heightMm = cabinet?.heightMm || 2100;
  const depthMm = cabinet?.depthMm || 600;
  const defaultCount = isTallCabinetType(cabinet?.cabinetType)
    ? Math.max(3, Math.min(7, Math.round((heightMm - 200) / 360)))
    : isWallElevatedType(cabinet?.cabinetType)
    ? 1
    : 1;

  const rawCount = cabinet?.shelfCount ?? readNoteTag(cabinet?.notes, 'shelves');
  const rawThick = cabinet?.shelfThicknessMm ?? readNoteTag(cabinet?.notes, 'shelfThick');
  const rawDepth = cabinet?.shelfDepthMm ?? readNoteTag(cabinet?.notes, 'shelfDepth');

  const shelfCount = Math.max(0, Math.min(10, parseInt(rawCount, 10) || defaultCount));
  const shelfThicknessMm = Math.max(10, Math.min(60, parseInt(rawThick, 10) || 20));
  const shelfDepthMm = Math.max(
    150,
    Math.min(depthMm - 10, parseInt(rawDepth, 10) || Math.max(180, depthMm - 35))
  );
  const innerHeightMm = Math.max(150, heightMm - (isTallCabinetType(cabinet?.cabinetType) ? 140 : 40));
  const spacingMm = Math.round(innerHeightMm / (shelfCount + 1));

  return {
    shelfCount,
    shelfThicknessMm,
    shelfDepthMm,
    spacingMm
  };
};

export const withCabinetShelfConfig = (cabinet, nextCfg) => {
  const cur = getCabinetShelfConfig(cabinet);
  const shelfCount = Math.max(1, Math.min(10, parseInt(nextCfg.shelfCount ?? cur.shelfCount, 10) || 1));
  const shelfThicknessMm = Math.max(
    10,
    Math.min(60, parseInt(nextCfg.shelfThicknessMm ?? cur.shelfThicknessMm, 10) || 20)
  );
  const maxD = Math.max(200, (cabinet?.depthMm || 600) - 10);
  const shelfDepthMm = Math.max(
    150,
    Math.min(maxD, parseInt(nextCfg.shelfDepthMm ?? cur.shelfDepthMm, 10) || maxD)
  );
  let notes = replaceNoteTag(cabinet.notes, 'shelves', shelfCount);
  notes = replaceNoteTag(notes, 'shelfThick', shelfThicknessMm);
  notes = replaceNoteTag(notes, 'shelfDepth', shelfDepthMm);
  return {
    ...cabinet,
    shelfCount,
    shelfThicknessMm,
    shelfDepthMm,
    notes
  };
};

export const isChimneyWallCabinet = (cabinet) =>
  Boolean(
    cabinet &&
      isWallCabinetType(cabinet.cabinetType) &&
      (cabinet.notes || '').toLowerCase().includes('chimney')
  );

export const getCabinetChimneyStyle = (cabinet) => {
  if (!cabinet) return 'CURVED';
  const raw = (cabinet.chimneyStyle || readNoteTag(cabinet.notes, 'chimney') || '').toUpperCase();
  if (raw === 'T_SHAPE' || raw === 'TSHAPE') return 'T_SHAPE';
  if (raw === 'CURVED' || raw === 'CURVE') return 'CURVED';
  const n = (cabinet.notes || '').toLowerCase();
  if (n.includes('t-shape') || n.includes('t shape')) return 'T_SHAPE';
  return 'CURVED';
};

export const withCabinetChimneyStyle = (cabinet, chimneyStyle) => {
  const valid = chimneyStyle === 'T_SHAPE' ? 'T_SHAPE' : 'CURVED';
  return {
    ...cabinet,
    chimneyStyle: valid,
    notes: replaceNoteTag(cabinet.notes, 'chimney', valid)
  };
};

export const TALL_APPLIANCE_TYPES = [
  { id: 'NONE', label: 'None (Normal Tall Pantry)', desc: 'Standard pantry or showcase tall unit without built-in appliances' },
  { id: 'OVEN_MW', label: 'Built-in Oven & Microwave', desc: 'Recessed microwave & convection oven stack inside tall unit' },
  { id: 'FRIDGE', label: 'Double-Door Refrigerator', desc: 'Built-in French double-door refrigerator tall housing' },
  { id: 'MULTI_APPLIANCE', label: 'Appliance Tower (Oven + Air Fryer + Mixer)', desc: 'Tall appliance unit with oven + backlit air fryer & mixer niche' }
];

export const getTallApplianceType = (cabinet) => {
  if (!cabinet || !isTallCabinetType(cabinet.cabinetType)) return 'NONE';
  if (
    isOpenShelfCabinet(cabinet) ||
    isGlassDoorCabinet(cabinet) ||
    isMeshDrawerCabinet(cabinet) ||
    isRollingShutterCabinet(cabinet) ||
    isSplitGlassTallType(cabinet.cabinetType)
  ) {
    return 'NONE';
  }
  const raw = (cabinet.tallApplianceType || readNoteTag(cabinet.notes, 'tallAppliance') || '').toUpperCase();
  if (['NONE', 'OVEN_MW', 'FRIDGE', 'MULTI_APPLIANCE'].includes(raw)) {
    return raw;
  }
  const n = (cabinet.notes || '').toLowerCase();
  if (n.includes('fridge') || n.includes('refrigerator')) return 'FRIDGE';
  if (n.includes('oven') || n.includes('microwave')) return 'OVEN_MW';
  if (n.includes('air fryer') || n.includes('appliance tower')) return 'MULTI_APPLIANCE';
  return 'NONE';
};

export const withTallApplianceType = (cabinet, tallApplianceType) => {
  const valid = ['NONE', 'OVEN_MW', 'FRIDGE', 'MULTI_APPLIANCE'].includes(tallApplianceType)
    ? tallApplianceType
    : 'NONE';
  return {
    ...cabinet,
    tallApplianceType: valid,
    notes: replaceNoteTag(cabinet.notes, 'tallAppliance', valid)
  };
};

export const CORNER_LAYOUT_MODES = [
  { id: 'BLOCK_LEFT_DRAWERS', label: 'Half Blocked · Right Drawers', desc: 'Blind blocked left half with adjustable drawers in right half' },
  { id: 'BLOCK_RIGHT_DRAWERS', label: 'Half Blocked · Left Drawers', desc: 'Blind blocked right half with adjustable drawers in left half' },
  { id: 'DOORS', label: 'Classic Corner Doors', desc: 'Traditional dual hinged L-corner shutters' }
];

export const getCornerLayoutMode = (cabinet) => {
  if (!cabinet || !isCornerCabinetType(cabinet.cabinetType)) return 'DOORS';
  const raw = (cabinet.cornerMode || readNoteTag(cabinet.notes, 'cornerMode') || '').toUpperCase();
  if (['BLOCK_LEFT_DRAWERS', 'BLOCK_RIGHT_DRAWERS', 'DOORS'].includes(raw)) {
    return raw;
  }
  const n = (cabinet.notes || '').toLowerCase();
  if (n.includes('carousel') || n.includes('bi-fold doors')) return 'BLOCK_LEFT_DRAWERS';
  return cabinet.cabinetType === 'CORNER' ? 'BLOCK_LEFT_DRAWERS' : 'DOORS';
};

export const withCornerLayoutMode = (cabinet, cornerMode) => {
  const valid = ['BLOCK_LEFT_DRAWERS', 'BLOCK_RIGHT_DRAWERS', 'DOORS'].includes(cornerMode)
    ? cornerMode
    : 'BLOCK_LEFT_DRAWERS';
  return {
    ...cabinet,
    cornerMode: valid,
    notes: replaceNoteTag(cabinet.notes, 'cornerMode', valid)
  };
};

export const getCabinetDrawerCount = (cabinet) => {
  if (!cabinet) return 0;
  const type = cabinet.cabinetType;
  if (isRollingComboCabinet(cabinet)) return 3;
  if (isMeshDrawerCabinet(cabinet)) {
    if (type === 'ONE_DRAWER_BASE') return 1;
    if (type === 'TWO_DRAWER_BASE') return 2;
    const h = cabinet.heightMm || 860;
    return h >= 1650 ? 4 : h <= 780 ? 2 : 3;
  }
  if (type === 'ONE_DRAWER_BASE') return 1;
  if (type === 'TWO_DRAWER_BASE' || type === 'HOB_BASE') return 2;
  if (type === 'DRAWER_BASE') return 3;
  if (type === 'CORNER' && getCornerLayoutMode(cabinet) !== 'DOORS' && !isOpenShelfCabinet(cabinet) && !isGlassDoorCabinet(cabinet) && !isRollingShutterCabinet(cabinet)) {
    return 3;
  }
  return 0;
};

const getDrawerStackBodyHeightMm = (cabinet) => {
  const h = cabinet?.heightMm || 860;
  if (isRollingComboCabinet(cabinet)) {
    return Math.max(240, Math.round((h - 100) * 0.38));
  }
  if (isBaseCabinetType(cabinet?.cabinetType) || cabinet?.cabinetType === 'CORNER') {
    return Math.max(180, h - 140);
  }
  return Math.max(180, h - 40);
};

const normalizeDrawerHeights = (rawValues, bodyHeightMm, count) => {
  if (count <= 0) return [];
  const minSlot = Math.min(80, Math.floor(bodyHeightMm / count));
  let parsed = Array.isArray(rawValues) && rawValues.length === count
    ? rawValues.map((v) => Math.max(minSlot, Number(v) || Math.round(bodyHeightMm / count)))
    : Array.from({ length: count }, () => Math.round(bodyHeightMm / count));

  const rawSum = parsed.reduce((s, v) => s + v, 0) || bodyHeightMm;
  const scaled = parsed.map((v) => Math.max(minSlot, Math.round((v / rawSum) * bodyHeightMm)));
  const diff = bodyHeightMm - scaled.reduce((s, v) => s + v, 0);
  scaled[scaled.length - 1] = Math.max(minSlot, scaled[scaled.length - 1] + diff);
  return scaled;
};

export const getDrawerHeightsConfig = (cabinet) => {
  const count = getCabinetDrawerCount(cabinet);
  const bodyHeightMm = getDrawerStackBodyHeightMm(cabinet);
  if (count <= 0) {
    return { count: 0, bodyHeightMm, heightsMm: [], ratios: [] };
  }
  let rawList = cabinet?.drawerHeightsMm;
  if (!Array.isArray(rawList) || rawList.length !== count) {
    const tag = readNoteTag(cabinet?.notes, 'drawerHeights');
    if (tag) {
      rawList = tag.split(',').map((s) => parseInt(s.trim(), 10));
    }
  }
  const heightsMm = normalizeDrawerHeights(rawList, bodyHeightMm, count);
  const total = heightsMm.reduce((s, v) => s + v, 0) || bodyHeightMm;
  return {
    count,
    bodyHeightMm,
    heightsMm,
    ratios: heightsMm.map((h) => h / total)
  };
};

export const withDrawerHeightsConfig = (cabinet, nextHeightsMm, changedIndex = null) => {
  const cfg = getDrawerHeightsConfig(cabinet);
  if (cfg.count <= 0) return cabinet;
  const { count, bodyHeightMm } = cfg;
  const minSlot = Math.min(80, Math.floor(bodyHeightMm / count));

  let adjusted = [...cfg.heightsMm];
  if (
    changedIndex !== null &&
    changedIndex >= 0 &&
    changedIndex < count &&
    count > 1
  ) {
    const maxForOne = bodyHeightMm - minSlot * (count - 1);
    const targetVal = Math.max(minSlot, Math.min(maxForOne, Math.round(Number(nextHeightsMm[changedIndex]) || minSlot)));
    adjusted[changedIndex] = targetVal;
    const remainingTarget = bodyHeightMm - targetVal;
    const otherIndices = adjusted.map((_, idx) => idx).filter((idx) => idx !== changedIndex);
    const otherSum = otherIndices.reduce((s, idx) => s + cfg.heightsMm[idx], 0) || 1;
    let allocated = 0;
    otherIndices.forEach((idx, pos) => {
      if (pos === otherIndices.length - 1) {
        adjusted[idx] = Math.max(minSlot, remainingTarget - allocated);
      } else {
        const share = Math.max(minSlot, Math.round((cfg.heightsMm[idx] / otherSum) * remainingTarget));
        adjusted[idx] = share;
        allocated += share;
      }
    });
  } else {
    adjusted = normalizeDrawerHeights(nextHeightsMm, bodyHeightMm, count);
  }

  return {
    ...cabinet,
    drawerHeightsMm: adjusted,
    notes: replaceNoteTag(cabinet.notes, 'drawerHeights', adjusted.join(','))
  };
};

export const withDrawerHeightPreset = (cabinet, presetId) => {
  const cfg = getDrawerHeightsConfig(cabinet);
  if (cfg.count <= 0) return cabinet;
  const { count, bodyHeightMm } = cfg;
  if (presetId === 'CUTLERY_DEEP' && count >= 2) {
    if (count === 2) {
      const topH = Math.max(120, Math.round(bodyHeightMm * 0.34));
      return withDrawerHeightsConfig(cabinet, [topH, bodyHeightMm - topH]);
    }
    const topH = Math.max(110, Math.round(bodyHeightMm * 0.22));
    const midH = Math.max(140, Math.round(bodyHeightMm * 0.33));
    const restCount = count - 2;
    const rem = bodyHeightMm - topH - midH;
    const rest = Array.from({ length: restCount }, (_, i) =>
      i === restCount - 1 ? rem - Math.floor(rem / restCount) * (restCount - 1) : Math.floor(rem / restCount)
    );
    return withDrawerHeightsConfig(cabinet, [topH, midH, ...rest]);
  }
  const equal = Array.from({ length: count }, () => Math.round(bodyHeightMm / count));
  return withDrawerHeightsConfig(cabinet, equal);
};

export const getCornerWingDepthMm = (cabinet) => {
  const minDim = Math.min(cabinet.widthMm || 900, cabinet.depthMm || 900);
  if (cabinet.cabinetType === 'WALL_CORNER') {
    return Math.min(350, Math.round(minDim * 0.6));
  }
  return Math.min(600, Math.round(minDim * 0.67));
};

const transformLocalRectByRotation = (lx, ly, lw, ld, widthMm, depthMm, rotation = 0) => {
  switch (((rotation % 360) + 360) % 360) {
    case 90:
      return { x: depthMm - (ly + ld), y: lx, w: ld, d: lw };
    case 180:
      return { x: widthMm - (lx + lw), y: depthMm - (ly + ld), w: lw, d: ld };
    case 270:
      return { x: ly, y: widthMm - (lx + lw), w: ld, d: lw };
    default:
      return { x: lx, y: ly, w: lw, d: ld };
  }
};

/**
 * Returns world-space 2D floor rectangles (mm) occupied by a cabinet.
 * L-shaped CORNER and WALL_CORNER units decompose into two perpendicular arms
 * so the open inner front corner remains non-blocking.
 */
export const getCabinetFloorRects = (cabinet) => {
  const w = cabinet.widthMm || 600;
  const d = cabinet.depthMm || 600;
  const rot = cabinet.rotation || 0;

  if (!isCornerCabinetType(cabinet.cabinetType)) {
    const isRot = rot === 90 || rot === 270;
    const effW = isRot ? d : w;
    const effD = isRot ? w : d;
    return [{
      left: cabinet.posX,
      top: cabinet.posY,
      right: cabinet.posX + effW,
      bottom: cabinet.posY + effD
    }];
  }

  const wing = getCornerWingDepthMm(cabinet);
  if (wing >= w || wing >= d) {
    const isRot = rot === 90 || rot === 270;
    return [{
      left: cabinet.posX,
      top: cabinet.posY,
      right: cabinet.posX + (isRot ? d : w),
      bottom: cabinet.posY + (isRot ? w : d)
    }];
  }

  const arm1 = transformLocalRectByRotation(0, 0, w, wing, w, d, rot);
  const arm2 = transformLocalRectByRotation(0, wing, wing, d - wing, w, d, rot);

  return [arm1, arm2].map((arm) => ({
    left: cabinet.posX + arm.x,
    top: cabinet.posY + arm.y,
    right: cabinet.posX + arm.x + arm.w,
    bottom: cabinet.posY + arm.y + arm.d
  }));
};

/**
 * Axis-Aligned Bounding Box (AABB) 2D Collision Detection
 * Checks if cabinetA and cabinetB overlap in floor space.
 * Wall cabinets (Z >= 1400mm) do not collide with Base cabinets (Z < 1000mm).
 * Supports both rectangular and L-shaped CORNER / WALL_CORNER cabinets.
 */
export const isCabinetColliding = (cabA, cabB) => {
  // If exact same object instance in memory, do not collide with self
  if (cabA === cabB) return false;

  // Vertical elevation check:
  // If vertical ranges do not overlap (e.g. overhead wall cabinet above standard base cabinet), no collision
  const aHeight = cabA.heightMm || (isTallCabinetType(cabA.cabinetType) ? 2100 : isWallElevatedType(cabA.cabinetType) ? 720 : 860);
  const bHeight = cabB.heightMm || (isTallCabinetType(cabB.cabinetType) ? 2100 : isWallElevatedType(cabB.cabinetType) ? 720 : 860);
  const aBottomZ = cabA.posZ || 0;
  const aTopZ = aBottomZ + aHeight;
  const bBottomZ = cabB.posZ || 0;
  const bTopZ = bBottomZ + bHeight;

  if (aTopZ <= bBottomZ || aBottomZ >= bTopZ) {
    return false; // Non-overlapping vertical elevation
  }

  const rectsA = getCabinetFloorRects(cabA);
  const rectsB = getCabinetFloorRects(cabB);

  for (const rA of rectsA) {
    for (const rB of rectsB) {
      if (rA.left < rB.right && rA.right > rB.left && rA.top < rB.bottom && rA.bottom > rB.top) {
        return true;
      }
    }
  }
  return false;
};

// Check if a target cabinet collides with any other cabinet in the design
export const findCollisions = (targetCabinet, allCabinets) => {
  return allCabinets.filter(other => {
    if (other === targetCabinet) return false;
    if (targetCabinet.id != null && other.id != null && targetCabinet.id === other.id) return false;
    return isCabinetColliding(targetCabinet, other);
  });
};

/**
 * 2D (mm, top-left room origin) to 3D (metres, centered room origin) Coordinate Transform
 * Converts millimeter cabinet position and dimensions into centered Three.js world space coordinates.
 * Handles rotated cabinet footprints so the 3D center matches 2D floor position exactly.
 */
export const to3DCoordinates = (cabinet, roomWidthMm, roomLengthMm) => {
  const roomWm = roomWidthMm / 1000;
  const roomLm = roomLengthMm / 1000;

  // Convert dimensions from mm to metres
  const widthM = cabinet.widthMm / 1000;
  const depthM = cabinet.depthMm / 1000;
  const heightM = cabinet.heightMm / 1000;

  const isRotated = cabinet.rotation === 90 || cabinet.rotation === 270;
  const effWidthMm = isRotated ? cabinet.depthMm : cabinet.widthMm;
  const effDepthMm = isRotated ? cabinet.widthMm : cabinet.depthMm;

  // 2D center point in mm from top-left room origin
  const centerXMm = cabinet.posX + effWidthMm / 2;
  const centerYMm = cabinet.posY + effDepthMm / 2;
  const centerZElevationMm = (cabinet.posZ || 0) + cabinet.heightMm / 2;

  // Transform to 3D world space in metres (room centered on X and Z, Y sits on floor = 0)
  const x = centerXMm / 1000 - roomWm / 2;
  const y = centerZElevationMm / 1000;
  const z = centerYMm / 1000 - roomLm / 2;

  // Rotation around vertical Y axis in radians
  const rotationY = -((cabinet.rotation || 0) * Math.PI) / 180;

  return {
    position: [x, y, z],
    dimensions: [widthM, heightM, depthM],
    rotationY
  };
};

/**
 * 3D (metres, centered room origin) to 2D (mm, top-left room origin) Coordinate Transform
 * Converts 3D world position (x, y, z) in metres back into 2D millimeter domain coordinates.
 * Also clamps within room walls and optionally snaps to grid step.
 */
export const from3DCoordinates = (
  xM,
  yM,
  zM,
  cabinet,
  roomWidthMm,
  roomLengthMm,
  snapGrid = true,
  stepMm = 50
) => {
  const roomWm = roomWidthMm / 1000;
  const roomLm = roomLengthMm / 1000;

  const isRotated = cabinet.rotation === 90 || cabinet.rotation === 270;
  const effWidthMm = isRotated ? cabinet.depthMm : cabinet.widthMm;
  const effDepthMm = isRotated ? cabinet.widthMm : cabinet.depthMm;

  // Inverse X transform: centerXMm / 1000 - roomWm / 2 = xM
  const centerXMm = (xM + roomWm / 2) * 1000;
  let posX = Math.round(centerXMm - effWidthMm / 2);

  // Inverse Z transform: centerYMm / 1000 - roomLm / 2 = zM
  const centerYMm = (zM + roomLm / 2) * 1000;
  let posY = Math.round(centerYMm - effDepthMm / 2);

  // Inverse Y elevation transform: (posZ + heightMm / 2) / 1000 = yM
  const centerZElevationMm = yM * 1000;
  let posZ = Math.round(centerZElevationMm - cabinet.heightMm / 2);

  // For Base/Tall cabinets, posZ sits on the floor (0)
  if (!isWallElevatedType(cabinet.cabinetType)) {
    posZ = 0;
  } else {
    posZ = Math.max(0, posZ);
  }

  // Snap to grid if requested
  if (snapGrid && stepMm > 0) {
    posX = snapToGridMm(posX, stepMm);
    posY = snapToGridMm(posY, stepMm);
    if (isWallElevatedType(cabinet.cabinetType)) {
      posZ = snapToGridMm(posZ, stepMm);
    }
  }

  // Clamp within room boundaries
  const clamped = clampWithinRoom(
    posX,
    posY,
    cabinet.widthMm,
    cabinet.depthMm,
    roomWidthMm,
    roomLengthMm,
    cabinet.rotation || 0
  );

  return {
    posX: clamped.posX,
    posY: clamped.posY,
    posZ
  };
};

/**
 * 3D rotation (radians around Y) to 2D rotation (degrees 0-360)
 */
export const from3DRotation = (rotationYRad, snapTo90 = false) => {
  let deg = (-Math.round((rotationYRad * 180) / Math.PI)) % 360;
  if (deg < 0) deg += 360;
  if (deg === 0 || Object.is(deg, -0)) deg = 0;

  if (snapTo90) {
    deg = (Math.round(deg / 90) * 90) % 360;
    if (deg === 0) deg = 0;
  }
  return deg;
};

const SPECIALTY_CATALOG_TEMPLATES = [
  { cabinetType: 'SINGLE_DOOR_BASE', label: 'Single Door Base', widthMm: 450, depthMm: 600, heightMm: 860, posZ: 0, carcassMaterial: 'BWR_PLYWOOD' },
  { cabinetType: 'DOUBLE_DOOR_BASE', label: 'Double Door Base', widthMm: 600, depthMm: 600, heightMm: 860, posZ: 0, carcassMaterial: 'BWR_PLYWOOD' },
  { cabinetType: 'BASE', label: 'Modular Base', widthMm: 600, depthMm: 600, heightMm: 860, posZ: 0, carcassMaterial: 'BWR_PLYWOOD' },
  { cabinetType: 'ONE_DRAWER_BASE', label: '1-Drawer Base', widthMm: 600, depthMm: 600, heightMm: 860, posZ: 0, carcassMaterial: 'BWR_PLYWOOD' },
  { cabinetType: 'TWO_DRAWER_BASE', label: '2-Drawer Base', widthMm: 600, depthMm: 600, heightMm: 860, posZ: 0, carcassMaterial: 'BWR_PLYWOOD' },
  { cabinetType: 'DRAWER_BASE', label: '3-Drawer Base', widthMm: 600, depthMm: 600, heightMm: 860, posZ: 0, carcassMaterial: 'BWR_PLYWOOD' },
  { cabinetType: 'SINK_BASE', label: 'Sink Base Unit', widthMm: 900, depthMm: 600, heightMm: 860, posZ: 0, carcassMaterial: 'BWR_PLYWOOD' },
  { cabinetType: 'HOB_BASE', label: 'Hob & Cooktop Base', widthMm: 900, depthMm: 600, heightMm: 860, posZ: 0, carcassMaterial: 'BWR_PLYWOOD' },
  { cabinetType: 'CORNER', label: 'L-Corner Base', widthMm: 900, depthMm: 900, heightMm: 860, posZ: 0, carcassMaterial: 'BWR_PLYWOOD' },
  { cabinetType: 'SINGLE_DOOR_WALL', label: 'Single Door Wall', widthMm: 450, depthMm: 350, heightMm: 720, posZ: 1450, carcassMaterial: 'MDF' },
  { cabinetType: 'DOUBLE_DOOR_WALL', label: 'Double Door Wall', widthMm: 600, depthMm: 350, heightMm: 720, posZ: 1450, carcassMaterial: 'MDF' },
  { cabinetType: 'TRIPLE_DOOR_WALL', label: '3-Door Overhead Wall', widthMm: 1200, depthMm: 350, heightMm: 720, posZ: 1450, carcassMaterial: 'MDF' },
  { cabinetType: 'WALL', label: 'Wide Overhead Wall', widthMm: 900, depthMm: 350, heightMm: 720, posZ: 1450, carcassMaterial: 'MDF' },
  { cabinetType: 'WALL_CORNER', label: 'L-Corner Wall', widthMm: 600, depthMm: 600, heightMm: 720, posZ: 1450, carcassMaterial: 'MDF' },
  { cabinetType: 'SINGLE_DOOR_TALL', label: 'Single Door Tall', widthMm: 450, depthMm: 600, heightMm: 2100, posZ: 0, carcassMaterial: 'BWR_PLYWOOD' },
  { cabinetType: 'TALL', label: 'Pantry Tall Unit', widthMm: 600, depthMm: 600, heightMm: 2100, posZ: 0, carcassMaterial: 'BWR_PLYWOOD' },
  { cabinetType: 'DOUBLE_DOOR_TALL', label: 'Double Door Tall', widthMm: 900, depthMm: 600, heightMm: 2100, posZ: 0, carcassMaterial: 'BWR_PLYWOOD' }
];

const buildSpecialtyCatalogItems = (prefix, shutterMaterial, colors, noteSuffix) =>
  SPECIALTY_CATALOG_TEMPLATES.map((tpl) => ({
    cabinetType: tpl.cabinetType,
    name: `${prefix} ${tpl.label}`,
    widthMm: tpl.widthMm,
    depthMm: tpl.depthMm,
    heightMm: tpl.heightMm,
    posZ: tpl.posZ,
    carcassMaterial: tpl.carcassMaterial,
    shutterMaterial,
    finishColor: tpl.posZ > 0 ? colors.wall : tpl.heightMm >= 1800 ? colors.tall : colors.base,
    notes: `${tpl.label} ${noteSuffix}`
  }));

// Predefined Modular Cabinet Catalog (Standard architectural mm dimensions)
export const PREDEFINED_CABINETS = [
  {
    category: 'Base Cabinets',
    items: [
      {
        cabinetType: 'SINGLE_DOOR_BASE',
        name: 'Single Door Compact Base',
        widthMm: 300,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'LAMINATE',
        finishColor: '#475569',
        notes: 'Narrow single-door pull-out spice or tray cabinet with adjustable shelf'
      },
      {
        cabinetType: 'SINGLE_DOOR_BASE',
        name: 'Single Door Base',
        widthMm: 450,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'LAMINATE',
        finishColor: '#475569',
        notes: 'Standard single-door base unit with soft-close hinges and 1 shelf'
      },
      {
        cabinetType: 'SINGLE_DOOR_BASE',
        name: 'Single Door Wide Base',
        widthMm: 600,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#334155',
        notes: 'Wide single-door base cabinet for large cookware storage'
      },
      {
        cabinetType: 'DOUBLE_DOOR_BASE',
        name: 'Double Door Base',
        widthMm: 600,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'LAMINATE',
        finishColor: '#475569',
        notes: 'Classic twin-shutter double-door base storage cabinet'
      },
      {
        cabinetType: 'DOUBLE_DOOR_BASE',
        name: 'Double Door Wide Base',
        widthMm: 800,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#64748b',
        notes: 'Wide twin-shutter base cabinet with full-width adjustable shelf'
      },
      {
        cabinetType: 'DOUBLE_DOOR_BASE',
        name: 'Double Door Maxi Base',
        widthMm: 900,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#334155',
        notes: 'Extra-wide double-door base storage cabinet with dual hinges'
      },
      {
        cabinetType: 'SINK_BASE',
        name: 'Sink Base Unit',
        widthMm: 900,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#38bdf8',
        notes: 'Waterproof carcass base with stainless steel drip tray'
      },
      {
        cabinetType: 'HOB_BASE',
        name: 'Hob & Cooktop Base',
        widthMm: 900,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#f97316',
        notes: 'Heat-resistant hob base with reinforced drawer runners'
      },
      {
        cabinetType: 'DRAWER_BASE',
        name: '3-Drawer Base',
        widthMm: 600,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'LAMINATE',
        finishColor: '#64748b',
        notes: '1 cutlery drawer + 2 deep tandem box drawers'
      },
      {
        cabinetType: 'ONE_DRAWER_BASE',
        name: '1-Drawer Compact Base',
        widthMm: 450,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'LAMINATE',
        finishColor: '#475569',
        notes: 'Single deep pull-out spice, bottle, or waste bin drawer'
      },
      {
        cabinetType: 'ONE_DRAWER_BASE',
        name: '1-Drawer Deep Base',
        widthMm: 600,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#64748b',
        notes: 'Full-height single tandem drawer for tall jars and appliances'
      },
      {
        cabinetType: 'ONE_DRAWER_BASE',
        name: '1-Drawer Wide Pot Base',
        widthMm: 900,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#334155',
        notes: 'Extra-wide single deep pull-out drawer for oversized cookware'
      },
      {
        cabinetType: 'TWO_DRAWER_BASE',
        name: '2-Drawer Compact Base',
        widthMm: 450,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'LAMINATE',
        finishColor: '#64748b',
        notes: 'Dual equal tandem box drawers for compact kitchens'
      },
      {
        cabinetType: 'TWO_DRAWER_BASE',
        name: '2-Drawer Deep Base',
        widthMm: 600,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#475569',
        notes: 'Two stacked deep soft-close drawers for plates and pans'
      },
      {
        cabinetType: 'TWO_DRAWER_BASE',
        name: '2-Drawer Wide Pot Base',
        widthMm: 900,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#334155',
        notes: 'Wide dual-stack tandem drawers for dinnerware and pots'
      },
      {
        cabinetType: 'CORNER',
        name: 'L-Corner Half-Blocked Drawers',
        widthMm: 900,
        depthMm: 900,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#475569',
        notes: 'Half-blocked blind L-corner base cabinet with 3 adjustable drawers [cornerMode:BLOCK_LEFT_DRAWERS]'
      },
      {
        cabinetType: 'CORNER',
        name: 'L-Corner Wide Blind & Drawers',
        widthMm: 1000,
        depthMm: 1000,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#334155',
        notes: 'Wide half-blocked blind L-corner cabinet with pull-out drawers [cornerMode:BLOCK_LEFT_DRAWERS]'
      }
    ]
  },
  {
    category: 'Wall Cabinets (Overhead)',
    items: [
      {
        cabinetType: 'SINGLE_DOOR_WALL',
        name: 'Single Door Compact Wall',
        widthMm: 300,
        depthMm: 350,
        heightMm: 720,
        posZ: 1450,
        carcassMaterial: 'MDF',
        shutterMaterial: 'LAMINATE',
        finishColor: '#94a3b8',
        notes: 'Slim single-door overhead wall unit for spice & cup storage'
      },
      {
        cabinetType: 'SINGLE_DOOR_WALL',
        name: 'Single Door Wall',
        widthMm: 450,
        depthMm: 350,
        heightMm: 720,
        posZ: 1450,
        carcassMaterial: 'MDF',
        shutterMaterial: 'LAMINATE',
        finishColor: '#94a3b8',
        notes: 'Standard single-door overhead wall unit with soft-close hinges'
      },
      {
        cabinetType: 'DOUBLE_DOOR_WALL',
        name: 'Double Door Wall',
        widthMm: 600,
        depthMm: 350,
        heightMm: 720,
        posZ: 1450,
        carcassMaterial: 'MDF',
        shutterMaterial: 'LAMINATE',
        finishColor: '#94a3b8',
        notes: 'Twin-shutter double-door overhead storage cabinet'
      },
      {
        cabinetType: 'DOUBLE_DOOR_WALL',
        name: 'Double Door Wide Wall',
        widthMm: 900,
        depthMm: 350,
        heightMm: 720,
        posZ: 1450,
        carcassMaterial: 'MDF',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#cbd5e1',
        notes: 'Wide double-door overhead wall cabinet with center divider'
      },
      {
        cabinetType: 'TRIPLE_DOOR_WALL',
        name: '3-Door Framed Glass Wall Showcase',
        widthMm: 1200,
        depthMm: 350,
        heightMm: 720,
        posZ: 1450,
        carcassMaterial: 'MDF',
        shutterMaterial: 'GLASS',
        finishColor: '#0f172a',
        notes: '3-door overhead black-framed transparent glass wall cabinet with glass shelf & warm top LED light'
      },
      {
        cabinetType: 'TRIPLE_DOOR_WALL',
        name: '3-Door Framed Glass Wall (Wide)',
        widthMm: 1350,
        depthMm: 350,
        heightMm: 720,
        posZ: 1450,
        carcassMaterial: 'MDF',
        shutterMaterial: 'GLASS',
        finishColor: '#0f172a',
        notes: 'Extra-wide 3-door overhead black-framed glass showcase with interior glass shelf & warm top LED'
      },
      {
        cabinetType: 'DOUBLE_DOOR_WALL',
        name: '2-Door Framed Glass Wall Showcase',
        widthMm: 900,
        depthMm: 350,
        heightMm: 720,
        posZ: 1450,
        carcassMaterial: 'MDF',
        shutterMaterial: 'GLASS',
        finishColor: '#0f172a',
        notes: 'Twin black-framed transparent glass overhead wall cabinet with glass shelf & warm LED light'
      },
      {
        cabinetType: 'TRIPLE_DOOR_WALL',
        name: '3-Door Solid Overhead Wall',
        widthMm: 1200,
        depthMm: 350,
        heightMm: 720,
        posZ: 1450,
        carcassMaterial: 'MDF',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#cbd5e1',
        notes: 'Wide 3-shutter flush acrylic overhead storage wall cabinet'
      },
      {
        cabinetType: 'WALL',
        name: 'Wide Overhead Wall',
        widthMm: 900,
        depthMm: 350,
        heightMm: 720,
        posZ: 1450,
        carcassMaterial: 'MDF',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#cbd5e1',
        notes: 'Wide bi-fold lift-up wall cabinet'
      },
      {
        cabinetType: 'WALL_CORNER',
        name: 'L-Corner Overhead Wall',
        widthMm: 600,
        depthMm: 600,
        heightMm: 720,
        posZ: 1450,
        carcassMaterial: 'MDF',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#94a3b8',
        notes: '90° L-shaped overhead wall corner cabinet with bi-fold doors'
      },
      {
        cabinetType: 'WALL',
        name: 'Curved Glass Chimney Hood',
        widthMm: 900,
        depthMm: 450,
        heightMm: 700,
        posZ: 1550,
        carcassMaterial: 'MDF',
        shutterMaterial: 'GLASS',
        finishColor: '#0f172a',
        notes: 'Curved tempered glass chimney extractor hood over hob [chimney:CURVED]'
      },
      {
        cabinetType: 'WALL',
        name: 'T-Shape Glass Chimney Hood',
        widthMm: 900,
        depthMm: 450,
        heightMm: 700,
        posZ: 1550,
        carcassMaterial: 'MDF',
        shutterMaterial: 'GLASS',
        finishColor: '#0f172a',
        notes: 'Sleek T-shape flat black glass chimney hood over hob [chimney:T_SHAPE]'
      }
    ]
  },
  {
    category: 'Tall Units',
    items: [
      {
        cabinetType: 'TALL',
        name: 'Open Shelf Tall Unit (No Door)',
        widthMm: 600,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'OPEN_SHELF',
        finishColor: '#d4a373',
        notes: 'Doorless open tall shelving unit with adjustable shelf count & size [shelves:5][shelfThick:22][shelfDepth:560]'
      },
      {
        cabinetType: 'DOUBLE_DOOR_TALL',
        name: 'Wide Open Pantry Tall (No Door)',
        widthMm: 900,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'OPEN_SHELF',
        finishColor: '#8c5e3c',
        notes: 'Wide doorless open pantry shelf tower with adjustable shelves [shelves:5][shelfThick:24][shelfDepth:560]'
      },
      {
        cabinetType: 'SINGLE_DOOR_TALL',
        name: 'Single Door Pantry Tall',
        widthMm: 450,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#334155',
        notes: 'Slim full-height single-door pantry larder cabinet'
      },
      {
        cabinetType: 'DOUBLE_DOOR_TALL',
        name: 'Double Door Pantry Tall',
        widthMm: 900,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#334155',
        notes: 'Grand twin-shutter double-door full-height pantry tower'
      },
      {
        cabinetType: 'TALL',
        name: 'Pantry Tall Unit',
        widthMm: 600,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#334155',
        notes: 'Full-height pantry tower with internal pull-out wire baskets'
      },
      {
        cabinetType: 'TALL',
        name: 'Built-in Oven & Microwave Tall Unit',
        widthMm: 600,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#1e293b',
        notes: 'Mid-height appliance housing for built-in microwave and convection oven [tallAppliance:OVEN_MW]'
      },
      {
        cabinetType: 'TALL',
        name: 'Double-Door Refrigerator Tall Unit',
        widthMm: 900,
        depthMm: 650,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#475569',
        notes: 'Built-in French double-door refrigerator tall appliance housing [tallAppliance:FRIDGE]'
      },
      {
        cabinetType: 'TALL',
        name: 'Appliance Tower (Oven + Air Fryer + Mixer)',
        widthMm: 750,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#1e293b',
        notes: 'Multi-appliance tall tower with built-in oven and backlit niche for air fryer & mixer [tallAppliance:MULTI_APPLIANCE]'
      },
      {
        cabinetType: 'TALL',
        name: 'Glass Crockery Tall Showcase',
        widthMm: 600,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'GLASS',
        finishColor: '#334155',
        notes: 'Tall glass door crockery tower with aluminum frame and LED shelves'
      },
      {
        cabinetType: 'TALL',
        name: 'Mesh Drawer Pantry Tall',
        widthMm: 600,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'MESH_DRAWER',
        finishColor: '#334155',
        notes: 'Full-height tall larder with pull-out ventilated wire mesh drawer baskets'
      },
      {
        cabinetType: 'LOFT_GLASS_TALL',
        name: 'Split Glass Tall + Top Loft (Double)',
        widthMm: 900,
        depthMm: 600,
        heightMm: 2550,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#7cb5c9',
        notes: '3-tier ceiling tall unit: solid double base, black-framed transparent glass mid showcase & top loft doors'
      },
      {
        cabinetType: 'LOFT_GLASS_TALL',
        name: 'Split Glass Tall + Top Loft (Compact)',
        widthMm: 600,
        depthMm: 600,
        heightMm: 2550,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#7cb5c9',
        notes: 'Compact 3-tier ceiling tall unit with solid base, mid glass display & upper loft doors'
      },
      {
        cabinetType: 'SPLIT_GLASS_TALL',
        name: 'Split Glass Crockery Tall (Double)',
        widthMm: 900,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#7cb5c9',
        notes: 'Two-tier double-door tall crockery unit with solid lower doors & black-framed transparent glass upper showcase'
      },
      {
        cabinetType: 'SPLIT_GLASS_TALL',
        name: 'Split Glass Crockery Tall (Single)',
        widthMm: 450,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#7cb5c9',
        notes: 'Slim single-door split tall cabinet with solid lower door & black-framed glass upper door'
      },
      {
        cabinetType: 'TALL',
        name: 'Rolling Shutter Appliance Tall (Silver)',
        widthMm: 600,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ROLLING_SHUTTER',
        finishColor: '#f1ede4',
        notes: 'Full-height appliance garage tower with satin silver tambour shutter [rollingColor:SILVER]'
      },
      {
        cabinetType: 'TALL',
        name: 'Rolling Shutter Appliance Tall (Black)',
        widthMm: 600,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ROLLING_SHUTTER',
        finishColor: '#1e293b',
        notes: 'Full-height appliance garage tower with matte black tambour shutter [rollingColor:BLACK]'
      },
      {
        cabinetType: 'TALL',
        name: 'Rolling Shutter + 3 Mesh Drawers (Silver)',
        widthMm: 650,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ROLLING_SHUTTER',
        finishColor: '#fda4af',
        notes: 'Upper silver tambour rolling shutter above 3 ventilated cane-mesh drawers [rollingColor:SILVER][rollingCombo:3_DRAWER]'
      },
      {
        cabinetType: 'TALL',
        name: 'Rolling Shutter + 3 Mesh Drawers (Black)',
        widthMm: 650,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ROLLING_SHUTTER',
        finishColor: '#334155',
        notes: 'Upper black tambour rolling shutter above 3 ventilated cane-mesh drawers [rollingColor:BLACK][rollingCombo:3_DRAWER]'
      }
    ]
  },
  {
    category: 'Glass Door Cabinets',
    items: buildSpecialtyCatalogItems(
      'Glass',
      'GLASS',
      { base: '#1e293b', wall: '#312e81', tall: '#334155' },
      'with aluminum-framed transparent glass door & interior shelves'
    )
  },
  {
    category: 'Mesh Drawer Cabinets',
    items: buildSpecialtyCatalogItems(
      'Mesh Drawer',
      'MESH_DRAWER',
      { base: '#334155', wall: '#1e293b', tall: '#334155' },
      'with pull-out ventilated wire mesh drawer baskets & soft-close runners'
    )
  },
  {
    category: 'Rolling Shutter Cabinets',
    items: [
      {
        cabinetType: 'TALL',
        name: 'Rolling + 3 Mesh Drawers Tall (Silver)',
        widthMm: 650,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ROLLING_SHUTTER',
        finishColor: '#fda4af',
        notes: 'Upper satin silver tambour rolling shutter above 3 ventilated cane-mesh drawers [rollingColor:SILVER][rollingCombo:3_DRAWER]'
      },
      {
        cabinetType: 'TALL',
        name: 'Rolling + 3 Mesh Drawers Tall (Black)',
        widthMm: 650,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ROLLING_SHUTTER',
        finishColor: '#334155',
        notes: 'Upper matte black tambour rolling shutter above 3 ventilated cane-mesh drawers [rollingColor:BLACK][rollingCombo:3_DRAWER]'
      },
      ...buildSpecialtyCatalogItems(
        'Rolling Shutter (Silver)',
        'ROLLING_SHUTTER',
        { base: '#f1ede4', wall: '#cbd5e1', tall: '#334155' },
        'with brushed silver aluminum rolling tambour shutter & guide tracks [rollingColor:SILVER]'
      ),
      ...buildSpecialtyCatalogItems(
        'Rolling Shutter (Black)',
        'ROLLING_SHUTTER',
        { base: '#1e293b', wall: '#334155', tall: '#0f172a' },
        'with matte black anodized rolling tambour shutter & guide tracks [rollingColor:BLACK]'
      )
    ]
  }
];

/**
 * High-end architectural kitchen finishes and modular shutter colors
 */
export const CABINET_COLOR_PALETTE = [
  // Whites & Creams
  { name: 'Pure White', hex: '#f8fafc', category: 'Whites & Creams' },
  { name: 'Cream Alabaster', hex: '#f4efe6', category: 'Whites & Creams' },
  { name: 'Warm Alabaster', hex: '#f1ede4', category: 'Whites & Creams' },
  { name: 'Linen Oat', hex: '#e2ded8', category: 'Whites & Creams' },
  { name: 'Warm Greige', hex: '#8b7e74', category: 'Greys & Slates' },
  { name: 'Cloud Grey', hex: '#94a3b8', category: 'Greys & Slates' },
  // Greys & Slates
  { name: 'Slate Grey', hex: '#64748b', category: 'Greys & Slates' },
  { name: 'Charcoal', hex: '#334155', category: 'Greys & Slates' },
  { name: 'Matte Anthracite', hex: '#1e293b', category: 'Greys & Slates' },
  { name: 'Pitch Black', hex: '#0f172a', category: 'Greys & Slates' },
  // Warm Woods & Earth Tones
  { name: 'Natural Oak', hex: '#d4a373', category: 'Woods & Earth' },
  { name: 'Warm Walnut', hex: '#8c5e3c', category: 'Woods & Earth' },
  { name: 'Espresso Bark', hex: '#4a2e1b', category: 'Woods & Earth' },
  { name: 'Terracotta Rust', hex: '#b45309', category: 'Woods & Earth' },
  // Designer Luxury Accents
  { name: 'Navy Blue', hex: '#1e3a5f', category: 'Designer Accents' },
  { name: 'Sky Aqua', hex: '#7cb5c9', category: 'Designer Accents' },
  { name: 'Sky Cyan', hex: '#38bdf8', category: 'Designer Accents' },
  { name: 'Sage Green', hex: '#65816b', category: 'Designer Accents' },
  { name: 'Emerald Green', hex: '#064e3b', category: 'Designer Accents' },
  { name: 'Warm Ochre', hex: '#d97706', category: 'Designer Accents' },
  { name: 'Blush Rose', hex: '#fda4af', category: 'Designer Accents' }
];

/**
 * Determine if a hex color is light or dark for high-contrast text rendering
 */
export const isLightColor = (hex) => {
  if (!hex || typeof hex !== 'string') return false;
  const cleanHex = hex.replace('#', '');
  if (cleanHex.length !== 6 && cleanHex.length !== 3) return false;
  const fullHex = cleanHex.length === 3
    ? cleanHex.split('').map(c => c + c).join('')
    : cleanHex;
  const r = parseInt(fullHex.substr(0, 2), 16) || 0;
  const g = parseInt(fullHex.substr(2, 2), 16) || 0;
  const b = parseInt(fullHex.substr(4, 2), 16) || 0;
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
};
