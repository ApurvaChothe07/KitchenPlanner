/**
 * KitchenCraft Architectural Layout Templates & Auto-Arrangement Engine
 * Generates modular cabinet layouts based on architectural kitchen shapes:
 * - STRAIGHT (Single Wall)
 * - L_SHAPED (Corner adjacent runs)
 * - U_SHAPED (Three surrounding walls)
 * - PARALLEL (Galley opposing runs)
 * - ISLAND (Perimeter run + freestanding center island)
 */

import { isCabinetColliding, isWallElevatedType } from './coordinates.js';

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
  const wallUnits = [];
  const otherUnits = [];

  cabinets.forEach((cab) => {
    const type = (cab.cabinetType || 'BASE').toUpperCase();
    if (type === 'TALL' || type === 'SINGLE_DOOR_TALL' || type === 'DOUBLE_DOOR_TALL') {
      tallUnits.push(cab);
    } else if (type === 'CORNER') {
      cornerBaseUnits.push(cab);
    } else if (type === 'WALL_CORNER') {
      wallCornerUnits.push(cab);
    } else if (type === 'WALL' || type === 'SINGLE_DOOR_WALL' || type === 'DOUBLE_DOOR_WALL') {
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
