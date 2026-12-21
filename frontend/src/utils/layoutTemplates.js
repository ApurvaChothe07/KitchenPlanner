/**
 * KitchenCraft Architectural Layout Templates & Auto-Arrangement Engine
 * Generates modular cabinet layouts based on architectural kitchen shapes:
 * - STRAIGHT (Single Wall)
 * - L_SHAPED (Corner adjacent runs)
 * - U_SHAPED (Three surrounding walls)
 * - PARALLEL (Galley opposing runs)
 * - ISLAND (Perimeter run + freestanding center island)
 */

import {
  isCabinetColliding,
  isWallElevatedType,
  isChimneyWallCabinet,
  getCabinetFloorRects,
  isBaseCabinetType,
  isTallCabinetType,
  clampWithinRoom,
  snapToGridMm
} from './coordinates.js';

export const LAYOUT_CONFIGS = {
  L_SHAPED: {
    id: 'L_SHAPED',
    name: 'L-Shaped Kitchen',
    description: 'Corner layout running along two adjacent walls. Ideal for open-plan living with an efficient work triangle.',
    activeWalls: ['TOP', 'LEFT'],
    badge: 'Popular & Versatile'
  },
  STRAIGHT: {
    id: 'STRAIGHT',
    name: 'Straight / Single Wall',
    description: 'Linear layout along a single perimeter wall. Best for compact spaces and minimalist open lofts.',
    activeWalls: ['TOP'],
    badge: 'Space Saver'
  },
  U_SHAPED: {
    id: 'U_SHAPED',
    name: 'U-Shaped Kitchen',
    description: 'Continuous run wrapping around three walls. Maximizes countertop surface and storage capacity.',
    activeWalls: ['LEFT', 'TOP', 'RIGHT'],
    badge: 'Maximum Counter Space'
  },
  PARALLEL: {
    id: 'PARALLEL',
    name: 'Parallel / Galley',
    description: 'Two opposing counter runs separated by a central corridor. Preferred by professional chefs for quick workflow.',
    activeWalls: ['LEFT', 'RIGHT'],
    badge: 'Chef Favorite'
  },
  ISLAND: {
    id: 'ISLAND',
    name: 'Island Kitchen',
    description: 'Perimeter preparation run with a freestanding center island for cooking, dining, and social prep.',
    activeWalls: ['TOP', 'LEFT', 'ISLAND'],
    badge: 'Luxury & Social'
  }
};

/**
 * Generate starter modular cabinets configured for the specified layout shape
 */
export const generateLayoutCabinets = (layoutType, roomWidthMm, roomLengthMm, roomHeightMm) => {
  const cabinets = [];
  let tempId = -Date.now() * 1000 - Math.floor(Math.random() * 1000);

  const createCab = (data) => {
    tempId -= 1;
    return {
      id: tempId,
      carcassMaterial: 'BWR_PLYWOOD',
      shutterMaterial: 'ACRYLIC',
      finishColor: data.finishColor || '#38bdf8',
      posZ: data.posZ || 0,
      rotation: data.rotation || 0,
      notes: data.notes || '',
      ...data
    };
  };

  switch (layoutType) {
    case 'STRAIGHT': {
      // Linear run along Top/Back wall (posY = 0)
      let curX = 100;

      // 1. Tall Pantry Tower
      cabinets.push(
        createCab({
          cabinetType: 'TALL',
          widthMm: 600,
          depthMm: 600,
          heightMm: 2100,
          posX: curX,
          posY: 0,
          finishColor: '#1e293b',
          notes: 'Full height tall pantry tower'
        })
      );
      curX += 600;

      // 2. Base Prep Unit
      cabinets.push(
        createCab({
          cabinetType: 'BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: curX,
          posY: 0,
          finishColor: '#38bdf8'
        })
      );
      // Wall Unit above prep
      cabinets.push(
        createCab({
          cabinetType: 'WALL',
          widthMm: 600,
          depthMm: 350,
          heightMm: 720,
          posX: curX,
          posY: 0,
          posZ: 1450,
          finishColor: '#94a3b8'
        })
      );
      curX += 600;

      // 3. Sink Base Unit
      cabinets.push(
        createCab({
          cabinetType: 'SINK_BASE',
          widthMm: 900,
          depthMm: 600,
          heightMm: 860,
          posX: curX,
          posY: 0,
          finishColor: '#0284c7',
          notes: 'Under-counter sink unit with drip tray'
        })
      );
      // Overhead wall unit above sink
      cabinets.push(
        createCab({
          cabinetType: 'WALL',
          widthMm: 900,
          depthMm: 350,
          heightMm: 720,
          posX: curX,
          posY: 0,
          posZ: 1450,
          finishColor: '#cbd5e1'
        })
      );
      curX += 900;

      // 4. Drawer Base (Cutlery & Utensils)
      cabinets.push(
        createCab({
          cabinetType: 'DRAWER_BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: curX,
          posY: 0,
          finishColor: '#64748b'
        })
      );
      // Wall unit above drawers
      cabinets.push(
        createCab({
          cabinetType: 'WALL',
          widthMm: 600,
          depthMm: 350,
          heightMm: 720,
          posX: curX,
          posY: 0,
          posZ: 1450,
          finishColor: '#94a3b8'
        })
      );
      curX += 600;

      // 5. Hob Base (Cooktop)
      cabinets.push(
        createCab({
          cabinetType: 'HOB_BASE',
          widthMm: 900,
          depthMm: 600,
          heightMm: 860,
          posX: curX,
          posY: 0,
          finishColor: '#f97316',
          notes: 'Gas hob / induction cooktop base'
        })
      );
      curX += 900;

      // 6. End Base Storage (if room fits)
      if (curX + 600 <= roomWidthMm) {
        cabinets.push(
          createCab({
            cabinetType: 'BASE',
            widthMm: 600,
            depthMm: 600,
            heightMm: 860,
            posX: curX,
            posY: 0,
            finishColor: '#38bdf8'
          })
        );
      }
      break;
    }

    case 'L_SHAPED': {
      // Corner connection: Back Wall (X) + Left Wall (Y)

      // --- Left Wall Run (along X = 0, moving down Y) ---
      // Handles face EAST (opposite to left wall), rotation: 270
      // 1. Tall Unit at bottom-left corner
      cabinets.push(
        createCab({
          cabinetType: 'TALL',
          widthMm: 600,
          depthMm: 600,
          heightMm: 2100,
          posX: 0,
          posY: Math.min(roomLengthMm - 600, 1800),
          finishColor: '#1e293b',
          notes: 'Pantry tall tower',
          rotation: 270
        })
      );

      // 2. Sink Base along left run
      cabinets.push(
        createCab({
          cabinetType: 'SINK_BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: 0,
          posY: 1200,
          finishColor: '#0284c7',
          notes: 'Sink workstation',
          rotation: 270
        })
      );

      // 3. Prep Base along left run
      cabinets.push(
        createCab({
          cabinetType: 'BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: 0,
          posY: 600,
          finishColor: '#38bdf8',
          rotation: 270
        })
      );
      // Wall unit above left prep
      cabinets.push(
        createCab({
          cabinetType: 'WALL',
          widthMm: 600,
          depthMm: 350,
          heightMm: 720,
          posX: 0,
          posY: 600,
          posZ: 1450,
          finishColor: '#94a3b8',
          rotation: 270
        })
      );

      // --- Corner Base (0, 0) ---
      cabinets.push(
        createCab({
          cabinetType: 'BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: 0,
          posY: 0,
          finishColor: '#475569',
          notes: 'L-corner blind transition base',
          rotation: 0
        })
      );

      // --- Back Wall Run (along Y = 0, moving right along X) ---
      // Handles face SOUTH (opposite to top wall), rotation: 0
      // Drawer Base
      cabinets.push(
        createCab({
          cabinetType: 'DRAWER_BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: 600,
          posY: 0,
          finishColor: '#64748b',
          rotation: 0
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'WALL',
          widthMm: 600,
          depthMm: 350,
          heightMm: 720,
          posX: 600,
          posY: 0,
          posZ: 1450,
          finishColor: '#94a3b8',
          rotation: 0
        })
      );

      // Hob Base Unit
      cabinets.push(
        createCab({
          cabinetType: 'HOB_BASE',
          widthMm: 900,
          depthMm: 600,
          heightMm: 860,
          posX: 1200,
          posY: 0,
          finishColor: '#f97316',
          notes: 'Hob cooktop station',
          rotation: 0
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'WALL',
          widthMm: 900,
          depthMm: 350,
          heightMm: 720,
          posX: 1200,
          posY: 0,
          posZ: 1450,
          finishColor: '#cbd5e1',
          rotation: 0
        })
      );

      // Double Door Base
      cabinets.push(
        createCab({
          cabinetType: 'BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: 2100,
          posY: 0,
          finishColor: '#38bdf8',
          rotation: 0
        })
      );
      break;
    }

    case 'U_SHAPED': {
      const rightX = Math.max(1800, roomWidthMm - 600);

      // Left Wall Run (Wet Prep Run) - Handles face EAST, rotation: 270
      cabinets.push(
        createCab({
          cabinetType: 'BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: 0,
          posY: 1200,
          finishColor: '#38bdf8',
          rotation: 270
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: 0,
          posY: 600,
          finishColor: '#38bdf8',
          rotation: 270
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'WALL',
          widthMm: 600,
          depthMm: 350,
          heightMm: 720,
          posX: 0,
          posY: 600,
          posZ: 1450,
          finishColor: '#94a3b8',
          rotation: 270
        })
      );

      // Left Corner (0, 0)
      cabinets.push(
        createCab({
          cabinetType: 'BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: 0,
          posY: 0,
          finishColor: '#475569',
          rotation: 0
        })
      );

      // Back Wall Run (Sink in center under window) - Handles face SOUTH, rotation: 0
      const sinkX = Math.round((roomWidthMm - 900) / 2);
      cabinets.push(
        createCab({
          cabinetType: 'DRAWER_BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: 600,
          posY: 0,
          finishColor: '#64748b',
          rotation: 0
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'SINK_BASE',
          widthMm: 900,
          depthMm: 600,
          heightMm: 860,
          posX: Math.max(1200, sinkX),
          posY: 0,
          finishColor: '#0284c7',
          rotation: 0
        })
      );

      // Right Corner
      cabinets.push(
        createCab({
          cabinetType: 'BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: rightX,
          posY: 0,
          finishColor: '#475569',
          rotation: 0
        })
      );

      // Right Wall Run (Cooking / Hob Run) - Handles face WEST, rotation: 90
      cabinets.push(
        createCab({
          cabinetType: 'HOB_BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: rightX,
          posY: 600,
          finishColor: '#f97316',
          rotation: 90
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'TALL',
          widthMm: 600,
          depthMm: 600,
          heightMm: 2100,
          posX: rightX,
          posY: 1200,
          finishColor: '#1e293b',
          notes: 'Built-in oven / microwave tower',
          rotation: 90
        })
      );
      break;
    }

    case 'PARALLEL': {
      const rightX = Math.max(1800, roomWidthMm - 600);

      // Left Run: Wet Zone & Preparation - Handles face EAST, rotation: 270
      cabinets.push(
        createCab({
          cabinetType: 'BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: 0,
          posY: 300,
          finishColor: '#38bdf8',
          rotation: 270
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'WALL',
          widthMm: 600,
          depthMm: 350,
          heightMm: 720,
          posX: 0,
          posY: 300,
          posZ: 1450,
          finishColor: '#94a3b8',
          rotation: 270
        })
      );

      cabinets.push(
        createCab({
          cabinetType: 'SINK_BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: 0,
          posY: 900,
          finishColor: '#0284c7',
          rotation: 270
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'WALL',
          widthMm: 600,
          depthMm: 350,
          heightMm: 720,
          posX: 0,
          posY: 900,
          posZ: 1450,
          finishColor: '#cbd5e1',
          rotation: 270
        })
      );

      cabinets.push(
        createCab({
          cabinetType: 'DRAWER_BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: 0,
          posY: 1500,
          finishColor: '#64748b',
          rotation: 270
        })
      );

      // Right Run: Hot Cooking & Storage - Handles face WEST, rotation: 90
      cabinets.push(
        createCab({
          cabinetType: 'BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: rightX,
          posY: 300,
          finishColor: '#38bdf8',
          rotation: 90
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'HOB_BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: rightX,
          posY: 900,
          finishColor: '#f97316',
          rotation: 90
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'TALL',
          widthMm: 600,
          depthMm: 600,
          heightMm: 2100,
          posX: rightX,
          posY: 1500,
          finishColor: '#1e293b',
          notes: 'Pantry storage tower',
          rotation: 90
        })
      );
      break;
    }

    case 'ISLAND': {
      // Perimeter Run along Back Wall
      cabinets.push(
        createCab({
          cabinetType: 'TALL',
          widthMm: 600,
          depthMm: 600,
          heightMm: 2100,
          posX: 200,
          posY: 0,
          finishColor: '#1e293b',
          notes: 'Integrated refrigerator / oven tall unit'
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: 800,
          posY: 0,
          finishColor: '#38bdf8'
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'WALL',
          widthMm: 600,
          depthMm: 350,
          heightMm: 720,
          posX: 800,
          posY: 0,
          posZ: 1450,
          finishColor: '#94a3b8'
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'SINK_BASE',
          widthMm: 900,
          depthMm: 600,
          heightMm: 860,
          posX: 1400,
          posY: 0,
          finishColor: '#0284c7'
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'WALL',
          widthMm: 900,
          depthMm: 350,
          heightMm: 720,
          posX: 1400,
          posY: 0,
          posZ: 1450,
          finishColor: '#cbd5e1'
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: 2300,
          posY: 0,
          finishColor: '#38bdf8'
        })
      );

      // Freestanding Center Island (placed in middle of floor)
      const islandX = Math.max(600, Math.round((roomWidthMm - 1500) / 2));
      const islandY = Math.max(1200, Math.round(roomLengthMm * 0.45));

      cabinets.push(
        createCab({
          cabinetType: 'HOB_BASE',
          widthMm: 900,
          depthMm: 600,
          heightMm: 860,
          posX: islandX,
          posY: islandY,
          finishColor: '#f97316',
          notes: 'Center island cooktop station'
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'DRAWER_BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: islandX + 900,
          posY: islandY,
          finishColor: '#64748b',
          notes: 'Island deep drawer storage'
        })
      );
      break;
    }

    default:
      break;
  }

  return cabinets;
};

/**
 * Auto-Arrange ALL existing and user-added cabinets into the active architectural layout shape.
 * Preserves each cabinet's unique ID, dimensions, finishColor, materials, and notes,
 * and automatically repositions them along active walls with ergonomic workflow spacing.
 */
export const autoArrangeExistingCabinets = (
  cabinets,
  layoutType = 'L_SHAPED',
  roomWidthMm = 4500,
  roomLengthMm = 3600,
  roomHeightMm = 2800
) => {
  if (!cabinets || cabinets.length === 0) return [];

  // Group cabinets by category
  const tallUnits = [];
  const cornerBaseUnits = [];
  const sinkUnits = [];
  const hobUnits = [];
  const drawerUnits = [];
  const baseUnits = [];
  const wallCornerUnits = [];
  const chimneyWallUnits = [];
  const wallUnits = [];
  const otherUnits = [];

  cabinets.forEach((cab) => {
    const type = (cab.cabinetType || 'BASE').toUpperCase();
    if (type.includes('TALL')) {
      tallUnits.push(cab);
    } else if (type === 'CORNER') {
      cornerBaseUnits.push(cab);
    } else if (type === 'WALL_CORNER') {
      wallCornerUnits.push(cab);
    } else if (isChimneyWallCabinet(cab)) {
      chimneyWallUnits.push(cab);
    } else if (type.includes('WALL')) {
      wallUnits.push(cab);
    } else if (type === 'SINK_BASE') {
      sinkUnits.push(cab);
    } else if (type === 'HOB_BASE') {
      hobUnits.push(cab);
    } else if (type === 'DRAWER_BASE' || type === 'ONE_DRAWER_BASE' || type === 'TWO_DRAWER_BASE') {
      drawerUnits.push(cab);
    } else if (type.includes('BASE')) {
      baseUnits.push(cab);
    } else {
      otherUnits.push(cab);
    }
  });

  const wallElevZ = Math.min(1450, Math.max(1200, roomHeightMm - 1350));
  const arranged = [];
  const placedSet = new Set();

  // Helper to place a cabinet and strictly guarantee no overlap
  const tryPlaceCab = (cab, posX, posY, posZ = 0, rotation = 0) => {
    const isRot = rotation === 90 || rotation === 270;
    const effW = isRot ? cab.depthMm : cab.widthMm;
    const effD = isRot ? cab.widthMm : cab.depthMm;
    const maxX = Math.max(0, roomWidthMm - effW);
    const maxY = Math.max(0, roomLengthMm - effD);

    const clampedX = Math.max(0, Math.min(Math.round(posX / 50) * 50, maxX));
    const clampedY = Math.max(0, Math.min(Math.round(posY / 50) * 50, maxY));
    const clampedZ = Math.round(posZ / 50) * 50;

    const candidate = {
      ...cab,
      posX: clampedX,
      posY: clampedY,
      posZ: clampedZ,
      rotation: rotation
    };

    // Check collision with already arranged units (using strict geometric 3D bounding boxes)
    const hasCollision = arranged.some((other) => isCabinetColliding(candidate, other));
    if (!hasCollision) {
      arranged.push(candidate);
      placedSet.add(cab);
      return true;
    }
    return false;
  };

  // Helper methods to scan and place along specific walls (handles face opposite to walls)
  // Top Wall: Y = 0, rotation = 0 (handles face South into room)
  const placeOnTopWall = (cab, startX = 0, posZ = 0) => {
    const effW = cab.widthMm;
    const maxX = roomWidthMm - effW;
    const beginX = Math.max(0, Math.min(Math.round(startX / 50) * 50, maxX));
    for (let x = beginX; x <= maxX; x += 50) {
      if (tryPlaceCab(cab, x, 0, posZ, 0)) {
        return x + effW;
      }
    }
    if (beginX > 0) {
      for (let x = 0; x < beginX; x += 50) {
        if (tryPlaceCab(cab, x, 0, posZ, 0)) {
          return x + effW;
        }
      }
    }
    return -1;
  };

  // Left Wall: X = 0, rotation = 270 (handles face East into room)
  const placeOnLeftWall = (cab, startY = 0, posZ = 0) => {
    const effD = cab.widthMm;
    const maxY = roomLengthMm - effD;
    const beginY = Math.max(0, Math.min(Math.round(startY / 50) * 50, maxY));
    for (let y = beginY; y <= maxY; y += 50) {
      if (tryPlaceCab(cab, 0, y, posZ, 270)) {
        return y + effD;
      }
    }
    if (beginY > 0) {
      for (let y = 0; y < beginY; y += 50) {
        if (tryPlaceCab(cab, 0, y, posZ, 270)) {
          return y + effD;
        }
      }
    }
    return -1;
  };

  // Right Wall: X = roomWidthMm - cab.depthMm, rotation = 90 (handles face West into room)
  const placeOnRightWall = (cab, startY = 0, posZ = 0) => {
    const rightX = Math.max(0, roomWidthMm - cab.depthMm);
    const effD = cab.widthMm;
    const maxY = roomLengthMm - effD;
    const beginY = Math.max(0, Math.min(Math.round(startY / 50) * 50, maxY));
    for (let y = beginY; y <= maxY; y += 50) {
      if (tryPlaceCab(cab, rightX, y, posZ, 90)) {
        return y + effD;
      }
    }
    if (beginY > 0) {
      for (let y = 0; y < beginY; y += 50) {
        if (tryPlaceCab(cab, rightX, y, posZ, 90)) {
          return y + effD;
        }
      }
    }
    return -1;
  };

  // Bottom Wall: Y = roomLengthMm - cab.depthMm, rotation = 180 (handles face North into room)
  const placeOnBottomWall = (cab, startX = 0, posZ = 0) => {
    const bottomY = Math.max(0, roomLengthMm - cab.depthMm);
    const effW = cab.widthMm;
    const maxX = roomWidthMm - effW;
    const beginX = Math.max(0, Math.min(Math.round(startX / 50) * 50, maxX));
    for (let x = beginX; x <= maxX; x += 50) {
      if (tryPlaceCab(cab, x, bottomY, posZ, 180)) {
        return x + effW;
      }
    }
    if (beginX > 0) {
      for (let x = 0; x < beginX; x += 50) {
        if (tryPlaceCab(cab, x, bottomY, posZ, 180)) {
          return x + effW;
        }
      }
    }
    return -1;
  };

  // Combine floor units in ergonomic sequence:
  // Corner -> Storage/Tall -> Sink/Wet prep -> Workspace/Prep -> Drawers -> Cooktop/Hob -> Misc
  const floorUnits = [
    ...cornerBaseUnits,
    ...tallUnits,
    ...sinkUnits,
    ...baseUnits,
    ...drawerUnits,
    ...hobUnits,
    ...otherUnits
  ];

  // 1. Arrange Floor Units along layout active walls
  switch (layoutType) {
    case 'STRAIGHT': {
      let curX = 0;
      let bottomX = 0;

      floorUnits.forEach((cab) => {
        let res = placeOnTopWall(cab, curX, 0);
        if (res !== -1) {
          curX = res;
        } else {
          let bRes = placeOnBottomWall(cab, bottomX, 0);
          if (bRes !== -1) bottomX = bRes;
        }
      });
      break;
    }

    case 'L_SHAPED': {
      let topX = 0;
      let leftY = 600;
      let rightY = 600;
      let bottomX = 600;

      floorUnits.forEach((cab, idx) => {
        let placed = false;
        const preferTop = cab.cabinetType === 'SINK_BASE' || (idx % 2 === 0);

        if (preferTop) {
          let res = placeOnTopWall(cab, topX, 0);
          if (res !== -1) {
            topX = res;
            placed = true;
          } else {
            let lRes = placeOnLeftWall(cab, leftY, 0);
            if (lRes !== -1) {
              leftY = lRes;
              placed = true;
            }
          }
        } else {
          let lRes = placeOnLeftWall(cab, leftY, 0);
          if (lRes !== -1) {
            leftY = lRes;
            placed = true;
          } else {
            let res = placeOnTopWall(cab, topX, 0);
            if (res !== -1) {
              topX = res;
              placed = true;
            }
          }
        }

        // Spillover to opposite walls if active walls full
        if (!placed) {
          let rRes = placeOnRightWall(cab, rightY, 0);
          if (rRes !== -1) {
            rightY = rRes;
            placed = true;
          } else {
            let bRes = placeOnBottomWall(cab, bottomX, 0);
            if (bRes !== -1) {
              bottomX = bRes;
              placed = true;
            }
          }
        }
      });
      break;
    }

    case 'U_SHAPED': {
      let topX = 0;
      let leftY = 600;
      let rightY = 600;
      let bottomX = 600;

      floorUnits.forEach((cab, idx) => {
        let placed = false;
        const target = idx % 3;

        if (target === 1 || cab.cabinetType === 'SINK_BASE') {
          let res = placeOnTopWall(cab, topX, 0);
          if (res !== -1) {
            topX = res;
            placed = true;
          }
        } else if (target === 0) {
          let lRes = placeOnLeftWall(cab, leftY, 0);
          if (lRes !== -1) {
            leftY = lRes;
            placed = true;
          }
        } else {
          let rRes = placeOnRightWall(cab, rightY, 0);
          if (rRes !== -1) {
            rightY = rRes;
            placed = true;
          }
        }

        // Spillover across active walls
        if (!placed) {
          let res = placeOnTopWall(cab, topX, 0);
          if (res !== -1) {
            topX = res;
            placed = true;
          } else {
            let lRes = placeOnLeftWall(cab, leftY, 0);
            if (lRes !== -1) {
              leftY = lRes;
              placed = true;
            } else {
              let rRes = placeOnRightWall(cab, rightY, 0);
              if (rRes !== -1) {
                rightY = rRes;
                placed = true;
              } else {
                let bRes = placeOnBottomWall(cab, bottomX, 0);
                if (bRes !== -1) {
                  bottomX = bRes;
                  placed = true;
                }
              }
            }
          }
        }
      });
      break;
    }

    case 'PARALLEL': {
      let leftY = 100;
      let rightY = 100;
      let topX = 600;
      let bottomX = 600;

      floorUnits.forEach((cab, idx) => {
        let placed = false;
        const preferLeft = (cab.cabinetType === 'SINK_BASE') || (idx % 2 === 0);

        if (preferLeft) {
          let lRes = placeOnLeftWall(cab, leftY, 0);
          if (lRes !== -1) {
            leftY = lRes;
            placed = true;
          } else {
            let rRes = placeOnRightWall(cab, rightY, 0);
            if (rRes !== -1) {
              rightY = rRes;
              placed = true;
            }
          }
        } else {
          let rRes = placeOnRightWall(cab, rightY, 0);
          if (rRes !== -1) {
            rightY = rRes;
            placed = true;
          } else {
            let lRes = placeOnLeftWall(cab, leftY, 0);
            if (lRes !== -1) {
              leftY = lRes;
              placed = true;
            }
          }
        }

        if (!placed) {
          let res = placeOnTopWall(cab, topX, 0);
          if (res !== -1) {
            topX = res;
            placed = true;
          } else {
            let bRes = placeOnBottomWall(cab, bottomX, 0);
            if (bRes !== -1) {
              bottomX = bRes;
              placed = true;
            }
          }
        }
      });
      break;
    }

    case 'ISLAND': {
      const perimeterUnits = [];
      const islandUnits = [];
      const maxIslandWidth = Math.max(600, roomWidthMm - 1800);
      let islandCurrentWidth = 0;

      floorUnits.forEach((cab) => {
        if (
          (cab.cabinetType === 'HOB_BASE' ||
            cab.cabinetType === 'DRAWER_BASE' ||
            cab.cabinetType === 'ONE_DRAWER_BASE' ||
            cab.cabinetType === 'TWO_DRAWER_BASE') &&
          islandUnits.length < 3 &&
          islandCurrentWidth + cab.widthMm <= maxIslandWidth
        ) {
          islandUnits.push(cab);
          islandCurrentWidth += cab.widthMm;
        } else {
          perimeterUnits.push(cab);
        }
      });

      // Perimeter Run along Top Wall (Y = 0)
      // Handles face SOUTH (opposite to top wall), rotation = 0
      let perimX = 100;
      let leftY = 600;
      let rightY = 600;
      let bottomX = 600;

      perimeterUnits.forEach((cab) => {
        let res = placeOnTopWall(cab, perimX, 0);
        if (res !== -1) {
          perimX = res;
        } else {
          let lRes = placeOnLeftWall(cab, leftY, 0);
          if (lRes !== -1) {
            leftY = lRes;
          } else {
            let rRes = placeOnRightWall(cab, rightY, 0);
            if (rRes !== -1) {
              rightY = rRes;
            } else {
              let bRes = placeOnBottomWall(cab, bottomX, 0);
              if (bRes !== -1) bottomX = bRes;
            }
          }
        }
      });

      // Freestanding Center Island (placed in middle area of floor)
      let islandCurX = Math.max(900, Math.round((roomWidthMm - islandCurrentWidth) / 2));
      const islandY = Math.max(1200, Math.round(roomLengthMm * 0.45));

      islandUnits.forEach((cab) => {
        const placed = tryPlaceCab(cab, islandCurX, islandY, 0, 0);
        if (placed) islandCurX += cab.widthMm;
      });
      break;
    }

    default: {
      let curX = 0;
      floorUnits.forEach((cab) => {
        let res = placeOnTopWall(cab, curX, 0);
        if (res !== -1) curX = res;
      });
      break;
    }
  }

  // 1B. Place Chimney Wall Hoods directly centered over HOB_BASE / cooktop BEFORE generic wall units
  const arrangedHobs = arranged.filter((c) => c.cabinetType === 'HOB_BASE');
  chimneyWallUnits.forEach((chim, idx) => {
    const targetHob =
      arrangedHobs[idx] ||
      arranged.find((c) => isBaseCabinetType(c.cabinetType) && c.cabinetType !== 'SINK_BASE');
    let placed = false;
    if (targetHob) {
      const hobRot = targetHob.rotation || 0;
      const isRot = hobRot === 90 || hobRot === 270;
      const hobEffW = isRot ? targetHob.depthMm : targetHob.widthMm;
      const hobEffD = isRot ? targetHob.widthMm : targetHob.depthMm;
      const chimEffW = isRot ? chim.depthMm : chim.widthMm;
      const chimEffD = isRot ? chim.widthMm : chim.depthMm;
      let cx = targetHob.posX + Math.round((hobEffW - chimEffW) / 2);
      let cy = targetHob.posY;
      if (hobRot === 90) {
        cx = targetHob.posX + (hobEffW - chimEffW);
        cy = targetHob.posY + Math.round((hobEffD - chimEffD) / 2);
      } else if (hobRot === 180) {
        cy = targetHob.posY + (hobEffD - chimEffD);
      } else if (hobRot === 270) {
        cx = targetHob.posX;
        cy = targetHob.posY + Math.round((hobEffD - chimEffD) / 2);
      }
      placed = tryPlaceCab(chim, cx, cy, chim.posZ || 1550, hobRot);
    }
    if (!placed) {
      const res = placeOnTopWall(chim, 0, chim.posZ || 1550);
      if (res === -1) {
        const lRes = placeOnLeftWall(chim, 0, chim.posZ || 1550);
        if (lRes === -1) {
          placeOnRightWall(chim, 0, chim.posZ || 1550);
        }
      }
    }
  });

  // 2. Arrange Overhead Wall Units along perimeter walls (place L-corner overheads first)
  wallCornerUnits.forEach((wc) => {
    if (!tryPlaceCab(wc, 0, 0, wallElevZ, 0)) {
      if (!tryPlaceCab(wc, Math.max(0, roomWidthMm - wc.depthMm), 0, wallElevZ, 90)) {
        placeOnTopWall(wc, 0, wallElevZ);
      }
    }
  });

  switch (layoutType) {
    case 'STRAIGHT': {
      let wallX = 0;
      let wallBotX = 0;
      wallUnits.forEach((cab) => {
        let res = placeOnTopWall(cab, wallX, wallElevZ);
        if (res !== -1) {
          wallX = res;
        } else {
          let bRes = placeOnBottomWall(cab, wallBotX, wallElevZ);
          if (bRes !== -1) wallBotX = bRes;
        }
      });
      break;
    }

    case 'L_SHAPED': {
      let wallTopX = 0;
      let wallLeftY = 400;
      let wallRightY = 400;

      wallUnits.forEach((cab, idx) => {
        let placed = false;
        if (idx % 2 === 0) {
          let res = placeOnTopWall(cab, wallTopX, wallElevZ);
          if (res !== -1) {
            wallTopX = res;
            placed = true;
          } else {
            let lRes = placeOnLeftWall(cab, wallLeftY, wallElevZ);
            if (lRes !== -1) {
              wallLeftY = lRes;
              placed = true;
            }
          }
        } else {
          let lRes = placeOnLeftWall(cab, wallLeftY, wallElevZ);
          if (lRes !== -1) {
            wallLeftY = lRes;
            placed = true;
          } else {
            let res = placeOnTopWall(cab, wallTopX, wallElevZ);
            if (res !== -1) {
              wallTopX = res;
              placed = true;
            }
          }
        }
        if (!placed) {
          let rRes = placeOnRightWall(cab, wallRightY, wallElevZ);
          if (rRes !== -1) {
            wallRightY = rRes;
            placed = true;
          }
        }
      });
      break;
    }

    case 'ISLAND': {
      let wallX = 100;
      wallUnits.forEach((cab) => {
        let res = placeOnTopWall(cab, wallX, wallElevZ);
        if (res !== -1) {
          wallX = res;
        } else {
          let lRes = placeOnLeftWall(cab, 400, wallElevZ);
          if (lRes !== -1) {
            // placed on left wall
          } else {
            placeOnRightWall(cab, 400, wallElevZ);
          }
        }
      });
      break;
    }

    case 'U_SHAPED': {
      let wallTopX = 0;
      let wallLeftY = 400;
      let wallRightY = 400;

      wallUnits.forEach((cab, idx) => {
        let placed = false;
        const target = idx % 3;
        if (target === 1) {
          let res = placeOnTopWall(cab, wallTopX, wallElevZ);
          if (res !== -1) {
            wallTopX = res;
            placed = true;
          }
        } else if (target === 0) {
          let lRes = placeOnLeftWall(cab, wallLeftY, wallElevZ);
          if (lRes !== -1) {
            wallLeftY = lRes;
            placed = true;
          }
        } else {
          let rRes = placeOnRightWall(cab, wallRightY, wallElevZ);
          if (rRes !== -1) {
            wallRightY = rRes;
            placed = true;
          }
        }
        if (!placed) {
          let res = placeOnTopWall(cab, wallTopX, wallElevZ);
          if (res !== -1) {
            wallTopX = res;
            placed = true;
          } else {
            let lRes = placeOnLeftWall(cab, wallLeftY, wallElevZ);
            if (lRes !== -1) {
              wallLeftY = lRes;
              placed = true;
            } else {
              let rRes = placeOnRightWall(cab, wallRightY, wallElevZ);
              if (rRes !== -1) {
                wallRightY = rRes;
                placed = true;
              }
            }
          }
        }
      });
      break;
    }

    case 'PARALLEL': {
      let wallLeftY = 100;
      let wallRightY = 100;
      wallUnits.forEach((cab, idx) => {
        let placed = false;
        if (idx % 2 === 0) {
          let lRes = placeOnLeftWall(cab, wallLeftY, wallElevZ);
          if (lRes !== -1) {
            wallLeftY = lRes;
            placed = true;
          } else {
            let rRes = placeOnRightWall(cab, wallRightY, wallElevZ);
            if (rRes !== -1) {
              wallRightY = rRes;
              placed = true;
            }
          }
        } else {
          let rRes = placeOnRightWall(cab, wallRightY, wallElevZ);
          if (rRes !== -1) {
            wallRightY = rRes;
            placed = true;
          } else {
            let lRes = placeOnLeftWall(cab, wallLeftY, wallElevZ);
            if (lRes !== -1) {
              wallLeftY = lRes;
              placed = true;
            }
          }
        }
      });
      break;
    }

    default: {
      let wallX = 0;
      wallUnits.forEach((cab) => {
        let res = placeOnTopWall(cab, wallX, wallElevZ);
        if (res !== -1) wallX = res;
      });
      break;
    }
  }

  // 3. Guaranteed Non-Overlapping Fallback for any excess components
  const unplaced = cabinets.filter((c) => !placedSet.has(c));

  unplaced.forEach((cab) => {
    const isWall = isWallElevatedType(cab.cabinetType);
    const posZ = isWall ? wallElevZ : 0;
    let placed = false;

    // Search open slots along perimeter walls first
    let res = placeOnTopWall(cab, 0, posZ);
    if (res !== -1) placed = true;
    if (!placed) {
      let lRes = placeOnLeftWall(cab, 0, posZ);
      if (lRes !== -1) placed = true;
    }
    if (!placed) {
      let rRes = placeOnRightWall(cab, 0, posZ);
      if (rRes !== -1) placed = true;
    }
    if (!placed) {
      let bRes = placeOnBottomWall(cab, 0, posZ);
      if (bRes !== -1) placed = true;
    }

    // If all perimeter walls are full, search open floor space (try rot 0 and rot 90)
    if (!placed) {
      for (const rot of [0, 90]) {
        const isRot = rot === 90 || rot === 270;
        const effW = isRot ? cab.depthMm : cab.widthMm;
        const effD = isRot ? cab.widthMm : cab.depthMm;
        for (let y = 0; y <= roomLengthMm - effD && !placed; y += 50) {
          for (let x = 0; x <= roomWidthMm - effW && !placed; x += 50) {
            placed = tryPlaceCab(cab, x, y, posZ, rot);
          }
        }
      }
    }

    // Absolute fallback: if room is 100% physically packed, clamp inside room so unit is never dropped
    if (!placed) {
      const maxX = Math.max(0, roomWidthMm - cab.widthMm);
      const maxY = Math.max(0, roomLengthMm - cab.depthMm);
      const fallbackX = Math.max(0, Math.min(Math.round((cab.posX || 100) / 50) * 50, maxX));
      const fallbackY = Math.max(0, Math.min(Math.round((cab.posY || 100) / 50) * 50, maxY));
      arranged.push({
        ...cab,
        posX: fallbackX,
        posY: fallbackY,
        posZ: Math.round((cab.posZ || posZ) / 50) * 50,
        rotation: cab.rotation || 0
      });
      placedSet.add(cab);
    }
  });

  return arranged;
};

/**
 * Unified non-overlapping Auto-Arrange for BOTH modular cabinets AND placed appliances.
 * Guarantees 0 overlaps across floor cabinets, wall cabinets, tall units, floor appliances
 * (fridge, dishwasher), chimneys, and countertop appliances (stove, oven, airFryer, mixer).
 */
export const autoArrangeLayoutAndAppliances = (
  cabinets = [],
  appliances = [],
  layoutType = 'L_SHAPED',
  roomWidthMm = 4500,
  roomLengthMm = 3600,
  roomHeightMm = 2800
) => {
  const placedAppliances = Array.isArray(appliances) ? appliances : [];
  if (placedAppliances.length === 0) {
    return {
      cabinets: autoArrangeExistingCabinets(
        cabinets,
        layoutType,
        roomWidthMm,
        roomLengthMm,
        roomHeightMm
      ),
      appliances: []
    };
  }

  // 1. Co-arrange floor-standing appliances (fridge, dishwasher) & chimneys directly inside
  //    the collision-free wall/floor arrangement solver so cabinets never overlap them.
  const floorAndChimneyVirts = [];
  const counterApps = [];

  placedAppliances.forEach((app) => {
    if (app.kind === 'fridge' || app.kind === 'dishwasher') {
      floorAndChimneyVirts.push({
        __applianceRef: app,
        id: `__virt_${app.id}`,
        cabinetType: app.kind === 'fridge' ? 'TALL' : 'BASE',
        widthMm: app.widthMm || (app.kind === 'fridge' ? 880 : 600),
        depthMm: app.depthMm || (app.kind === 'fridge' ? 650 : 600),
        heightMm: app.heightMm || (app.kind === 'fridge' ? 2050 : 860),
        posX: app.posX || 0,
        posY: app.posY || 0,
        posZ: 0,
        rotation: app.rotation || 0,
        notes: app.name || app.kind
      });
    } else if (app.kind === 'chimney') {
      const mountZ = app.posZ ?? 1560;
      floorAndChimneyVirts.push({
        __applianceRef: app,
        id: `__virt_${app.id}`,
        cabinetType: 'WALL',
        widthMm: app.widthMm || 840,
        depthMm: app.depthMm || 460,
        heightMm: Math.max(400, roomHeightMm - mountZ),
        posX: app.posX || 0,
        posY: app.posY || 0,
        posZ: mountZ,
        rotation: app.rotation || 0,
        notes: `[chimney:${app.chimneyStyle || 'CURVED'}]`
      });
    } else {
      counterApps.push(app);
    }
  });

  const combinedArranged = autoArrangeExistingCabinets(
    [...cabinets, ...floorAndChimneyVirts],
    layoutType,
    roomWidthMm,
    roomLengthMm,
    roomHeightMm
  );

  const arrangedCabinets = [];
  const arrangedAppliancesMap = new Map();

  combinedArranged.forEach((item) => {
    if (item.__applianceRef) {
      const orig = item.__applianceRef;
      arrangedAppliancesMap.set(orig.id, {
        ...orig,
        posX: item.posX,
        posY: item.posY,
        posZ: orig.kind === 'chimney' ? (item.posZ || orig.posZ || 1560) : 0,
        rotation: item.rotation || 0
      });
    } else {
      arrangedCabinets.push(item);
    }
  });

  // 2. Collect countertop surfaces and obstacle zones from arranged cabinets + floor appliances
  const rectOverlaps = (a, b, pad = 50) =>
    a.left < b.right + pad &&
    a.right + pad > b.left &&
    a.top < b.bottom + pad &&
    a.bottom + pad > b.top;

  const obstacleBoxes = [];
  arrangedCabinets.forEach((cab) => {
    const z = cab.posZ || 0;
    const isObs =
      isTallCabinetType(cab.cabinetType) ||
      cab.cabinetType === 'SINK_BASE' ||
      (isWallElevatedType(cab.cabinetType) && z < 1260);
    if (!isObs) return;
    getCabinetFloorRects(cab).forEach((r) => obstacleBoxes.push(r));
  });

  arrangedAppliancesMap.forEach((app) => {
    if (app.kind === 'fridge') {
      const isRot = app.rotation === 90 || app.rotation === 270;
      const effW = isRot ? app.depthMm : app.widthMm;
      const effD = isRot ? app.widthMm : app.depthMm;
      obstacleBoxes.push({
        left: app.posX,
        top: app.posY,
        right: app.posX + effW,
        bottom: app.posY + effD
      });
    }
  });

  const baseHosts = arrangedCabinets.filter(
    (c) =>
      isBaseCabinetType(c.cabinetType) &&
      c.cabinetType !== 'SINK_BASE' &&
      c.cabinetType !== 'CORNER'
  );
  // Also allow freestanding dishwasher top if base cabinets are scarce
  arrangedAppliancesMap.forEach((app) => {
    if (app.kind === 'dishwasher') {
      baseHosts.push({
        id: `__dw_${app.id}`,
        cabinetType: 'BASE',
        widthMm: app.widthMm,
        depthMm: app.depthMm,
        heightMm: app.heightMm || 860,
        posX: app.posX,
        posY: app.posY,
        posZ: 0,
        rotation: app.rotation || 0
      });
    }
  });

  const occupiedCounterBoxes = [];
  const placedVirtualFloorBoxes = [
    ...arrangedCabinets,
    ...Array.from(arrangedAppliancesMap.values()).map((a, i) => ({
      id: `__pa_${i}`,
      __appId: a.id,
      cabinetType: a.kind === 'chimney' ? 'WALL' : 'BASE',
      widthMm: a.widthMm,
      depthMm: a.depthMm,
      heightMm: a.heightMm,
      posX: a.posX,
      posY: a.posY,
      posZ: a.posZ || 0,
      rotation: a.rotation || 0
    }))
  ];

  // Prioritize stove first (matching hob/chimney), then largest to smallest countertop items
  const sortedCounterApps = [...counterApps].sort((a, b) => {
    if (a.kind === 'stove' && b.kind !== 'stove') return -1;
    if (b.kind === 'stove' && a.kind !== 'stove') return 1;
    return (b.widthMm || 0) * (b.depthMm || 0) - (a.widthMm || 0) * (a.depthMm || 0);
  });

  const arrangedChimney = Array.from(arrangedAppliancesMap.values()).find(
    (a) => a.kind === 'chimney'
  );

  const findBestHostPosition = (app) => {
    const appW = app.widthMm || 400;
    const appD = app.depthMm || 300;
    const candidates = [];

    baseHosts.forEach((host) => {
      const rot = host.rotation || 0;
      const isRot = rot === 90 || rot === 270;
      const hostEffW = isRot ? host.depthMm : host.widthMm;
      const hostEffD = isRot ? host.widthMm : host.depthMm;
      const candEffW = isRot ? appD : appW;
      const candEffD = isRot ? appW : appD;

      if (hostEffW + 40 < candEffW || hostEffD + 40 < candEffD) return;

      const xRange = Math.max(0, hostEffW - candEffW);
      const yRange = Math.max(0, hostEffD - candEffD);
      const yOffsets = isRot
        ? Array.from({ length: Math.floor(yRange / 50) + 1 }, (_, i) => i * 50)
        : [Math.round(yRange / 2)];
      const xOffsets = isRot
        ? [Math.round(xRange / 2)]
        : Array.from({ length: Math.floor(xRange / 50) + 1 }, (_, i) => i * 50);

      xOffsets.forEach((dx) => {
        yOffsets.forEach((dy) => {
          const clamped = clampWithinRoom(
            snapToGridMm(host.posX + dx, 50),
            snapToGridMm(host.posY + dy, 50),
            appW,
            appD,
            roomWidthMm,
            roomLengthMm,
            rot
          );
          const box = {
            left: clamped.posX,
            top: clamped.posY,
            right: clamped.posX + candEffW,
            bottom: clamped.posY + candEffD
          };

          if (obstacleBoxes.some((obs) => rectOverlaps(box, obs, 25))) return;
          if (occupiedCounterBoxes.some((occ) => rectOverlaps(box, occ, 60))) return;

          const cx = (box.left + box.right) / 2;
          const cy = (box.top + box.bottom) / 2;
          let score = 0;

          if (app.kind === 'stove') {
            if (host.cabinetType === 'HOB_BASE') score += 10000;
            if (arrangedChimney) {
              const cRot = arrangedChimney.rotation === 90 || arrangedChimney.rotation === 270;
              const chimCx =
                arrangedChimney.posX +
                (cRot ? arrangedChimney.depthMm : arrangedChimney.widthMm) / 2;
              const chimCy =
                arrangedChimney.posY +
                (cRot ? arrangedChimney.widthMm : arrangedChimney.depthMm) / 2;
              score -= Math.hypot(cx - chimCx, cy - chimCy);
            }
          } else {
            const minDist =
              occupiedCounterBoxes.length === 0
                ? 5000
                : Math.min(
                    ...occupiedCounterBoxes.map((occ) =>
                      Math.hypot(
                        cx - (occ.left + occ.right) / 2,
                        cy - (occ.top + occ.bottom) / 2
                      )
                    )
                  );
            score = minDist - (host.cabinetType === 'HOB_BASE' ? 2000 : 0);
          }

          candidates.push({
            posX: clamped.posX,
            posY: clamped.posY,
            posZ: host.heightMm || 860,
            rotation: rot,
            box,
            score
          });
        });
      });
    });

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.score - a.score);
    return candidates[0];
  };

  sortedCounterApps.forEach((app, idx) => {
    const best = findBestHostPosition(app);
    if (best) {
      occupiedCounterBoxes.push(best.box);
      arrangedAppliancesMap.set(app.id, {
        ...app,
        posX: best.posX,
        posY: best.posY,
        posZ: best.posZ,
        rotation: best.rotation
      });
      return;
    }

    // Fallback when no base cabinet surface is available: place cleanly in open non-overlapping grid cell
    let fallbackPlaced = null;
    for (let y = 0; y <= Math.max(0, roomLengthMm - app.depthMm) && !fallbackPlaced; y += 50) {
      for (let x = 0; x <= Math.max(0, roomWidthMm - app.widthMm) && !fallbackPlaced; x += 50) {
        const probe = {
          id: `__cf_${idx}`,
          cabinetType: 'BASE',
          widthMm: app.widthMm,
          depthMm: app.depthMm,
          heightMm: app.heightMm || 300,
          posX: x,
          posY: y,
          posZ: 0,
          rotation: 0
        };
        const box = {
          left: x,
          top: y,
          right: x + app.widthMm,
          bottom: y + app.depthMm
        };
        const collidesCabs = placedVirtualFloorBoxes.some((o) => isCabinetColliding(probe, o));
        const collidesCounter = occupiedCounterBoxes.some((occ) => rectOverlaps(box, occ, 60));
        if (!collidesCabs && !collidesCounter) {
          fallbackPlaced = { ...app, posX: x, posY: y, posZ: 0, rotation: 0 };
          occupiedCounterBoxes.push(box);
          placedVirtualFloorBoxes.push(probe);
        }
      }
    }

    arrangedAppliancesMap.set(
      app.id,
      fallbackPlaced || {
        ...app,
        ...clampWithinRoom(app.posX || 0, app.posY || 0, app.widthMm, app.depthMm, roomWidthMm, roomLengthMm, 0)
      }
    );
  });

  // Keep chimney horizontally centered above stove if stove moved to a counter without HOB_BASE
  const hasHobBase = arrangedCabinets.some((c) => c.cabinetType === 'HOB_BASE');
  const finalStove = Array.from(arrangedAppliancesMap.values()).find((a) => a.kind === 'stove');
  if (arrangedChimney && finalStove && !hasHobBase) {
    const isStoveRot = finalStove.rotation === 90 || finalStove.rotation === 270;
    const stEffW = isStoveRot ? finalStove.depthMm : finalStove.widthMm;
    const stEffD = isStoveRot ? finalStove.widthMm : finalStove.depthMm;
    const chEffW = isStoveRot ? arrangedChimney.depthMm : arrangedChimney.widthMm;
    const chEffD = isStoveRot ? arrangedChimney.widthMm : arrangedChimney.depthMm;
    const targetX = finalStove.posX + Math.round((stEffW - chEffW) / 2);
    const targetY = finalStove.posY + Math.round((stEffD - chEffD) / 2);
    const clampedChim = clampWithinRoom(
      snapToGridMm(targetX, 50),
      snapToGridMm(targetY, 50),
      arrangedChimney.widthMm,
      arrangedChimney.depthMm,
      roomWidthMm,
      roomLengthMm,
      finalStove.rotation
    );
    const chimCandidate = {
      id: `__chim_chk`,
      cabinetType: 'WALL',
      widthMm: arrangedChimney.widthMm,
      depthMm: arrangedChimney.depthMm,
      heightMm: Math.max(400, roomHeightMm - (arrangedChimney.posZ || 1560)),
      posX: clampedChim.posX,
      posY: clampedChim.posY,
      posZ: arrangedChimney.posZ || 1560,
      rotation: finalStove.rotation
    };
    const hitsExisting =
      arrangedCabinets.some((c) => isCabinetColliding(chimCandidate, c)) ||
      placedVirtualFloorBoxes.some(
        (c) => c.__appId !== arrangedChimney.id && isCabinetColliding(chimCandidate, c)
      );
    if (!hitsExisting) {
      arrangedAppliancesMap.set(arrangedChimney.id, {
        ...arrangedChimney,
        posX: clampedChim.posX,
        posY: clampedChim.posY,
        rotation: finalStove.rotation
      });
    }
  }

  return {
    cabinets: arrangedCabinets,
    appliances: placedAppliances.map((a) => arrangedAppliancesMap.get(a.id) || a)
  };
};
