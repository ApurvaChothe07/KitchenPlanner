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
  cabinetType === 'DOUBLE_DOOR_WALL';

export const isWallElevatedType = (cabinetType) =>
  isWallCabinetType(cabinetType) || cabinetType === 'WALL_CORNER';

export const isTallCabinetType = (cabinetType) =>
  cabinetType === 'TALL' ||
  cabinetType === 'SINGLE_DOOR_TALL' ||
  cabinetType === 'DOUBLE_DOOR_TALL';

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
  if (type === 'BASE' || type === 'WALL' || type === 'TALL') {
    return (cabinet.widthMm || 0) >= 600;
  }
  return false;
};

export const isGlassDoorCabinet = (cabinet) => {
  if (!cabinet) return false;
  if ((cabinet.shutterMaterial || '').toUpperCase() === 'GLASS') return true;
  const notes = (cabinet.notes || '').toLowerCase();
  return notes.includes('glass door') || notes.includes('fluted glass');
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
        name: 'L-Corner Carousel Base',
        widthMm: 900,
        depthMm: 900,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#475569',
        notes: '90° L-shaped corner base cabinet with 360° carousel swing trays'
      },
      {
        cabinetType: 'CORNER',
        name: 'L-Corner Magic Pull-Out',
        widthMm: 1000,
        depthMm: 1000,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#334155',
        notes: 'Wide 90° L-shaped corner cabinet with dual magic-corner pull-out baskets'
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
      }
    ]
  },
  {
    category: 'Tall Units',
    items: [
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
        name: 'Built-in Oven Tall Unit',
        widthMm: 600,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'ACRYLIC',
        finishColor: '#1e293b',
        notes: 'Mid-height appliance niche for built-in microwave and oven'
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
      }
    ]
  },
  {
    category: 'Glass Door Cabinets',
    items: [
      {
        cabinetType: 'SINGLE_DOOR_BASE',
        name: 'Glass Single Door Base',
        widthMm: 450,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'GLASS',
        finishColor: '#1e293b',
        notes: 'Base unit with aluminum-framed fluted glass door shutter'
      },
      {
        cabinetType: 'DOUBLE_DOOR_BASE',
        name: 'Glass Double Door Base',
        widthMm: 600,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'GLASS',
        finishColor: '#1e293b',
        notes: 'Twin-shutter base unit with tempered glass door panels'
      },
      {
        cabinetType: 'BASE',
        name: 'Glass Modular Base',
        widthMm: 600,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'GLASS',
        finishColor: '#334155',
        notes: 'Standard modular base cabinet fitted with glass door'
      },
      {
        cabinetType: 'ONE_DRAWER_BASE',
        name: 'Glass 1-Drawer Base',
        widthMm: 600,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'GLASS',
        finishColor: '#334155',
        notes: 'Single deep pull-out unit with glass door front'
      },
      {
        cabinetType: 'TWO_DRAWER_BASE',
        name: 'Glass 2-Drawer Base',
        widthMm: 600,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'GLASS',
        finishColor: '#1e293b',
        notes: 'Dual tandem drawer unit with tinted glass door fronts'
      },
      {
        cabinetType: 'DRAWER_BASE',
        name: 'Glass 3-Drawer Base',
        widthMm: 600,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'GLASS',
        finishColor: '#334155',
        notes: 'Triple drawer base cabinet with aluminum glass front panels'
      },
      {
        cabinetType: 'SINK_BASE',
        name: 'Glass Sink Base Unit',
        widthMm: 900,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'GLASS',
        finishColor: '#0c4a6e',
        notes: 'Waterproof sink base cabinet with frosted glass doors'
      },
      {
        cabinetType: 'HOB_BASE',
        name: 'Glass Hob & Cooktop Base',
        widthMm: 900,
        depthMm: 600,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'GLASS',
        finishColor: '#1e293b',
        notes: 'Cooktop base unit with toughened black glass door panels'
      },
      {
        cabinetType: 'CORNER',
        name: 'Glass L-Corner Base',
        widthMm: 900,
        depthMm: 900,
        heightMm: 860,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'GLASS',
        finishColor: '#334155',
        notes: '90° L-shaped corner base cabinet with fluted glass doors'
      },
      {
        cabinetType: 'SINGLE_DOOR_WALL',
        name: 'Glass Single Door Wall',
        widthMm: 450,
        depthMm: 350,
        heightMm: 720,
        posZ: 1450,
        carcassMaterial: 'MDF',
        shutterMaterial: 'GLASS',
        finishColor: '#312e81',
        notes: 'Single-shutter overhead display cabinet with fluted glass door'
      },
      {
        cabinetType: 'DOUBLE_DOOR_WALL',
        name: 'Glass Double Door Wall',
        widthMm: 600,
        depthMm: 350,
        heightMm: 720,
        posZ: 1450,
        carcassMaterial: 'MDF',
        shutterMaterial: 'GLASS',
        finishColor: '#312e81',
        notes: 'Twin-shutter overhead display cabinet with frosted glass doors'
      },
      {
        cabinetType: 'WALL',
        name: 'Glass Wide Bi-Fold Wall',
        widthMm: 900,
        depthMm: 350,
        heightMm: 720,
        posZ: 1450,
        carcassMaterial: 'MDF',
        shutterMaterial: 'GLASS',
        finishColor: '#1e293b',
        notes: 'Wide lift-up overhead showcase with black-framed glass door'
      },
      {
        cabinetType: 'WALL_CORNER',
        name: 'Glass L-Corner Wall',
        widthMm: 600,
        depthMm: 600,
        heightMm: 720,
        posZ: 1450,
        carcassMaterial: 'MDF',
        shutterMaterial: 'GLASS',
        finishColor: '#312e81',
        notes: '90° L-shaped overhead corner showcase with glass doors'
      },
      {
        cabinetType: 'SINGLE_DOOR_TALL',
        name: 'Glass Single Door Tall',
        widthMm: 450,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'GLASS',
        finishColor: '#1e293b',
        notes: 'Slim full-height tall cabinet with full-length glass door'
      },
      {
        cabinetType: 'TALL',
        name: 'Glass Pantry Tall Showcase',
        widthMm: 600,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'GLASS',
        finishColor: '#334155',
        notes: 'Full-height crockery & bar showcase with fluted glass door'
      },
      {
        cabinetType: 'DOUBLE_DOOR_TALL',
        name: 'Glass Double Door Tall',
        widthMm: 900,
        depthMm: 600,
        heightMm: 2100,
        posZ: 0,
        carcassMaterial: 'BWR_PLYWOOD',
        shutterMaterial: 'GLASS',
        finishColor: '#0f172a',
        notes: 'Grand twin-shutter tall crockery showcase with glass doors'
      }
    ]
  }
];

/**
 * High-end architectural kitchen finishes and modular shutter colors
 */
export const CABINET_COLOR_PALETTE = [
  // Whites & Creams
  { name: 'Pure White', hex: '#f8fafc', category: 'Whites & Creams' },
  { name: 'Warm Alabaster', hex: '#f1ede4', category: 'Whites & Creams' },
  { name: 'Linen Oat', hex: '#e2ded8', category: 'Whites & Creams' },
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
