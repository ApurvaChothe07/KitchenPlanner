/**
 * KitchenCraft Architectural Layout Templates & Auto-Arrangement Engine
 * Generates modular cabinet layouts based on architectural kitchen shapes:
 * - STRAIGHT (Single Wall)
 * - L_SHAPED (Corner adjacent runs)
 * - U_SHAPED (Three surrounding walls)
 * - PARALLEL (Galley opposing runs)
 * - ISLAND (Perimeter run + freestanding center island)
 */

import { isCabinetColliding } from './coordinates.js';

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
    description: 'Perimeter preparation run with dedicated cooking, prep, and washing zones along perimeter walls.',
    activeWalls: ['TOP', 'LEFT', 'RIGHT'],
    badge: 'Luxury & Spacious'
  }
};

/**
 * Generate starter modular cabinets configured for the specified layout shape
 */
export const generateLayoutCabinets = (layoutType, roomWidthMm, roomLengthMm, roomHeightMm) => {
  const cabinets = [];
  let tempId = -Date.now();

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
      // Perimeter Run along Back Wall (posY = 0, rotation = 0 -> handles face South into room)
      cabinets.push(
        createCab({
          cabinetType: 'TALL',
          widthMm: 600,
          depthMm: 600,
          heightMm: 2100,
          posX: 600,
          posY: 0,
          finishColor: '#1e293b',
          notes: 'Integrated refrigerator / oven tall unit',
          rotation: 0
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'BASE',
          widthMm: 600,
          depthMm: 600,
          heightMm: 860,
          posX: 1200,
          posY: 0,
          finishColor: '#38bdf8',
          rotation: 0
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'WALL',
          widthMm: 600,
          depthMm: 350,
          heightMm: 720,
          posX: 1200,
          posY: 0,
          posZ: 1450,
          finishColor: '#94a3b8',
          rotation: 0
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'SINK_BASE',
          widthMm: 900,
          depthMm: 600,
          heightMm: 860,
          posX: 1800,
          posY: 0,
          finishColor: '#0284c7',
          rotation: 0
        })
      );
      cabinets.push(
        createCab({
          cabinetType: 'WALL',
          widthMm: 900,
          depthMm: 350,
          heightMm: 720,
          posX: 1800,
          posY: 0,
          posZ: 1450,
          finishColor: '#cbd5e1',
          rotation: 0
        })
      );
      if (2700 + 600 <= roomWidthMm) {
        cabinets.push(
          createCab({
            cabinetType: 'BASE',
            widthMm: 600,
            depthMm: 600,
            heightMm: 860,
            posX: 2700,
            posY: 0,
            finishColor: '#38bdf8',
            rotation: 0
          })
        );
      }

      // Left Wall Run (Cooking & Drawer Storage attached to Left Wall: posX = 0, rotation = 270 -> handles face East into room)
      cabinets.push(
        createCab({
          cabinetType: 'HOB_BASE',
          widthMm: 900,
          depthMm: 600,
          heightMm: 860,
          posX: 0,
          posY: 600,
          finishColor: '#f97316',
          notes: 'Hob cooktop station',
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
          notes: 'Island deep drawer storage',
          rotation: 270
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
  const sinkUnits = [];
  const hobUnits = [];
  const drawerUnits = [];
  const baseUnits = [];
  const wallUnits = [];
  const otherUnits = [];

  cabinets.forEach((cab) => {
    const type = (cab.cabinetType || 'BASE').toUpperCase();
    if (type === 'TALL') {
      tallUnits.push(cab);
    } else if (type === 'WALL') {
      wallUnits.push(cab);
    } else if (type === 'SINK_BASE') {
      sinkUnits.push(cab);
    } else if (type === 'HOB_BASE') {
      hobUnits.push(cab);
    } else if (type === 'DRAWER_BASE') {
      drawerUnits.push(cab);
    } else if (type.includes('BASE')) {
      baseUnits.push(cab);
    } else {
      otherUnits.push(cab);
    }
  });

  const wallElevZ = Math.min(1450, Math.max(1200, roomHeightMm - 1350));
  const arranged = [];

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

    // Check collision with already arranged units
    const hasCollision = arranged.some((other) => isCabinetColliding(candidate, other));
    if (!hasCollision) {
      arranged.push(candidate);
      return true;
    }
    return false;
  };

  // Helper methods to place on specific walls (handles face opposite to walls)
  const placeOnTopWall = (cab, curX, posZ = 0) => {
    const maxX = roomWidthMm - cab.widthMm;
    let x = Math.min(curX, maxX);
    x = Math.max(0, Math.round(x / 50) * 50);
    return tryPlaceCab(cab, x, 0, posZ, 0);
  };

  const placeOnLeftWall = (cab, curY, posZ = 0) => {
    const maxY = roomLengthMm - cab.widthMm;
    let y = Math.min(curY, maxY);
    y = Math.max(0, Math.round(y / 50) * 50);
    return tryPlaceCab(cab, 0, y, posZ, 270);
  };

  const placeOnRightWall = (cab, curY, posZ = 0) => {
    const rightX = Math.max(0, roomWidthMm - cab.depthMm);
    const maxY = roomLengthMm - cab.widthMm;
    let y = Math.min(curY, maxY);
    y = Math.max(0, Math.round(y / 50) * 50);
    return tryPlaceCab(cab, rightX, y, posZ, 90);
  };

  const placeOnBottomWall = (cab, curX, posZ = 0) => {
    const bottomY = Math.max(0, roomLengthMm - cab.depthMm);
    const maxX = roomWidthMm - cab.widthMm;
    let x = Math.min(curX, maxX);
    x = Math.max(0, Math.round(x / 50) * 50);
    return tryPlaceCab(cab, x, bottomY, posZ, 180);
  };

  // Combine floor units in ergonomic sequence:
  // Storage/Tall -> Sink/Wet prep -> Workspace/Prep -> Drawers -> Cooktop/Hob -> Misc
  const floorUnits = [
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
        if (curX + cab.widthMm <= roomWidthMm) {
          const placed = placeOnTopWall(cab, curX, 0);
          if (placed) curX += cab.widthMm;
          else {
            if (bottomX + cab.widthMm <= roomWidthMm) {
              const pBot = placeOnBottomWall(cab, bottomX, 0);
              if (pBot) bottomX += cab.widthMm;
            }
          }
        } else {
          if (bottomX + cab.widthMm <= roomWidthMm) {
            const placed = placeOnBottomWall(cab, bottomX, 0);
            if (placed) bottomX += cab.widthMm;
          }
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
          if (topX + cab.widthMm <= roomWidthMm) {
            placed = placeOnTopWall(cab, topX, 0);
            if (placed) topX += cab.widthMm;
          }
          if (!placed && leftY + cab.widthMm <= roomLengthMm) {
            placed = placeOnLeftWall(cab, leftY, 0);
            if (placed) leftY += cab.widthMm;
          }
        } else {
          if (leftY + cab.widthMm <= roomLengthMm) {
            placed = placeOnLeftWall(cab, leftY, 0);
            if (placed) leftY += cab.widthMm;
          }
          if (!placed && topX + cab.widthMm <= roomWidthMm) {
            placed = placeOnTopWall(cab, topX, 0);
            if (placed) topX += cab.widthMm;
          }
        }

        // Spillover to opposite walls if active walls full
        if (!placed && rightY + cab.widthMm <= roomLengthMm) {
          placed = placeOnRightWall(cab, rightY, 0);
          if (placed) rightY += cab.widthMm;
        }
        if (!placed && bottomX + cab.widthMm <= roomWidthMm - 600) {
          placed = placeOnBottomWall(cab, bottomX, 0);
          if (placed) bottomX += cab.widthMm;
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
          if (topX + cab.widthMm <= roomWidthMm) {
            placed = placeOnTopWall(cab, topX, 0);
            if (placed) topX += cab.widthMm;
          }
        } else if (target === 0) {
          if (leftY + cab.widthMm <= roomLengthMm) {
            placed = placeOnLeftWall(cab, leftY, 0);
            if (placed) leftY += cab.widthMm;
          }
        } else {
          if (rightY + cab.widthMm <= roomLengthMm) {
            placed = placeOnRightWall(cab, rightY, 0);
            if (placed) rightY += cab.widthMm;
          }
        }

        // Spillover across active walls
        if (!placed && topX + cab.widthMm <= roomWidthMm) {
          placed = placeOnTopWall(cab, topX, 0);
          if (placed) topX += cab.widthMm;
        }
        if (!placed && leftY + cab.widthMm <= roomLengthMm) {
          placed = placeOnLeftWall(cab, leftY, 0);
          if (placed) leftY += cab.widthMm;
        }
        if (!placed && rightY + cab.widthMm <= roomLengthMm) {
          placed = placeOnRightWall(cab, rightY, 0);
          if (placed) rightY += cab.widthMm;
        }
        if (!placed && bottomX + cab.widthMm <= roomWidthMm - 600) {
          placed = placeOnBottomWall(cab, bottomX, 0);
          if (placed) bottomX += cab.widthMm;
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
          if (leftY + cab.widthMm <= roomLengthMm) {
            placed = placeOnLeftWall(cab, leftY, 0);
            if (placed) leftY += cab.widthMm;
          }
          if (!placed && rightY + cab.widthMm <= roomLengthMm) {
            placed = placeOnRightWall(cab, rightY, 0);
            if (placed) rightY += cab.widthMm;
          }
        } else {
          if (rightY + cab.widthMm <= roomLengthMm) {
            placed = placeOnRightWall(cab, rightY, 0);
            if (placed) rightY += cab.widthMm;
          }
          if (!placed && leftY + cab.widthMm <= roomLengthMm) {
            placed = placeOnLeftWall(cab, leftY, 0);
            if (placed) leftY += cab.widthMm;
          }
        }

        if (!placed && topX + cab.widthMm <= roomWidthMm - 600) {
          placed = placeOnTopWall(cab, topX, 0);
          if (placed) topX += cab.widthMm;
        }
        if (!placed && bottomX + cab.widthMm <= roomWidthMm - 600) {
          placed = placeOnBottomWall(cab, bottomX, 0);
          if (placed) bottomX += cab.widthMm;
        }
      });
      break;
    }

    case 'ISLAND': {
      // All components attached to perimeter walls (Top, Left, Right, Bottom) - no middle floor units
      let topX = 0;
      let leftY = 600;
      let rightY = 600;
      let bottomX = 600;

      floorUnits.forEach((cab, idx) => {
        let placed = false;
        if (cab.cabinetType === 'HOB_BASE' || cab.cabinetType === 'DRAWER_BASE') {
          if (leftY + cab.widthMm <= roomLengthMm) {
            placed = placeOnLeftWall(cab, leftY, 0);
            if (placed) leftY += cab.widthMm;
          }
        } else if (cab.cabinetType === 'SINK_BASE' || cab.cabinetType === 'TALL') {
          if (topX + cab.widthMm <= roomWidthMm) {
            placed = placeOnTopWall(cab, topX, 0);
            if (placed) topX += cab.widthMm;
          }
        }

        if (!placed) {
          if (idx % 2 === 0) {
            if (topX + cab.widthMm <= roomWidthMm) {
              placed = placeOnTopWall(cab, topX, 0);
              if (placed) topX += cab.widthMm;
            }
          } else {
            if (leftY + cab.widthMm <= roomLengthMm) {
              placed = placeOnLeftWall(cab, leftY, 0);
              if (placed) leftY += cab.widthMm;
            }
          }
        }

        // Spillover to Right, Top, Left, and Bottom perimeter walls
        if (!placed && rightY + cab.widthMm <= roomLengthMm) {
          placed = placeOnRightWall(cab, rightY, 0);
          if (placed) rightY += cab.widthMm;
        }
        if (!placed && topX + cab.widthMm <= roomWidthMm) {
          placed = placeOnTopWall(cab, topX, 0);
          if (placed) topX += cab.widthMm;
        }
        if (!placed && leftY + cab.widthMm <= roomLengthMm) {
          placed = placeOnLeftWall(cab, leftY, 0);
          if (placed) leftY += cab.widthMm;
        }
        if (!placed && bottomX + cab.widthMm <= roomWidthMm - 600) {
          placed = placeOnBottomWall(cab, bottomX, 0);
          if (placed) bottomX += cab.widthMm;
        }
      });
      break;
    }

    default: {
      let curX = 0;
      floorUnits.forEach((cab) => {
        const placed = placeOnTopWall(cab, curX, 0);
        if (placed) curX += cab.widthMm;
      });
      break;
    }
  }

  // 2. Arrange Overhead Wall Units along perimeter walls
  switch (layoutType) {
    case 'STRAIGHT': {
      let wallX = 0;
      wallUnits.forEach((cab) => {
        if (wallX + cab.widthMm <= roomWidthMm) {
          const placed = placeOnTopWall(cab, wallX, wallElevZ);
          if (placed) wallX += cab.widthMm;
        }
      });
      break;
    }

    case 'L_SHAPED':
    case 'ISLAND': {
      let wallX = 0;
      let wallLeftY = 400;
      let wallRightY = 400;
      wallUnits.forEach((cab, idx) => {
        let placed = false;
        if (idx % 2 === 0) {
          if (wallX + cab.widthMm <= roomWidthMm) {
            placed = placeOnTopWall(cab, wallX, wallElevZ);
            if (placed) wallX += cab.widthMm;
          }
        } else {
          if (wallLeftY + cab.widthMm <= roomLengthMm) {
            placed = placeOnLeftWall(cab, wallLeftY, wallElevZ);
            if (placed) wallLeftY += cab.widthMm;
          }
        }
        if (!placed && wallX + cab.widthMm <= roomWidthMm) {
          placed = placeOnTopWall(cab, wallX, wallElevZ);
          if (placed) wallX += cab.widthMm;
        }
        if (!placed && wallLeftY + cab.widthMm <= roomLengthMm) {
          placed = placeOnLeftWall(cab, wallLeftY, wallElevZ);
          if (placed) wallLeftY += cab.widthMm;
        }
        if (!placed) {
          if (wallRightY + cab.widthMm <= roomLengthMm) {
            placed = placeOnRightWall(cab, wallRightY, wallElevZ);
            if (placed) wallRightY += cab.widthMm;
          }
        }
      });
      break;
    }

    case 'U_SHAPED': {
      let wallX = 0;
      let wallLeftY = 400;
      let wallRightY = 400;
      wallUnits.forEach((cab, idx) => {
        let placed = false;
        const target = idx % 3;
        if (target === 1) {
          if (wallX + cab.widthMm <= roomWidthMm) {
            placed = placeOnTopWall(cab, wallX, wallElevZ);
            if (placed) wallX += cab.widthMm;
          }
        } else if (target === 0) {
          if (wallLeftY + cab.widthMm <= roomLengthMm) {
            placed = placeOnLeftWall(cab, wallLeftY, wallElevZ);
            if (placed) wallLeftY += cab.widthMm;
          }
        } else {
          if (wallRightY + cab.widthMm <= roomLengthMm) {
            placed = placeOnRightWall(cab, wallRightY, wallElevZ);
            if (placed) wallRightY += cab.widthMm;
          }
        }
        if (!placed && wallX + cab.widthMm <= roomWidthMm) {
          placed = placeOnTopWall(cab, wallX, wallElevZ);
          if (placed) wallX += cab.widthMm;
        }
        if (!placed && wallLeftY + cab.widthMm <= roomLengthMm) {
          placed = placeOnLeftWall(cab, wallLeftY, wallElevZ);
          if (placed) wallLeftY += cab.widthMm;
        }
        if (!placed) {
          if (wallRightY + cab.widthMm <= roomLengthMm) {
            placed = placeOnRightWall(cab, wallRightY, wallElevZ);
            if (placed) wallRightY += cab.widthMm;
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
          if (wallLeftY + cab.widthMm <= roomLengthMm) {
            placed = placeOnLeftWall(cab, wallLeftY, wallElevZ);
            if (placed) wallLeftY += cab.widthMm;
          }
        } else {
          if (wallRightY + cab.widthMm <= roomLengthMm) {
            placed = placeOnRightWall(cab, wallRightY, wallElevZ);
            if (placed) wallRightY += cab.widthMm;
          }
        }
        if (!placed && wallLeftY + cab.widthMm <= roomLengthMm) {
          placed = placeOnLeftWall(cab, wallLeftY, wallElevZ);
          if (placed) wallLeftY += cab.widthMm;
        }
        if (!placed) {
          if (wallRightY + cab.widthMm <= roomLengthMm) {
            placed = placeOnRightWall(cab, wallRightY, wallElevZ);
            if (placed) wallRightY += cab.widthMm;
          }
        }
      });
      break;
    }

    default: {
      let wallX = 0;
      wallUnits.forEach((cab) => {
        const placed = placeOnTopWall(cab, wallX, wallElevZ);
        if (placed) wallX += cab.widthMm;
      });
      break;
    }
  }

  // 3. Guaranteed Non-Overlapping Fallback for any excess components
  const placedIds = new Set(arranged.map((c) => c.id));
  const unplaced = cabinets.filter((c) => !placedIds.has(c.id));

  unplaced.forEach((cab) => {
    const isWall = cab.cabinetType === 'WALL';
    const posZ = isWall ? wallElevZ : 0;
    let placed = false;

    // Search open slots along perimeter walls first
    for (let x = 0; x <= roomWidthMm - cab.widthMm && !placed; x += 50) {
      placed = placeOnTopWall(cab, x, posZ);
    }
    for (let y = 0; y <= roomLengthMm - cab.widthMm && !placed; y += 50) {
      placed = placeOnLeftWall(cab, y, posZ);
    }
    for (let y = 0; y <= roomLengthMm - cab.widthMm && !placed; y += 50) {
      placed = placeOnRightWall(cab, y, posZ);
    }
    for (let x = 0; x <= roomWidthMm - cab.widthMm && !placed; x += 50) {
      placed = placeOnBottomWall(cab, x, posZ);
    }

    // If all walls are full, place in open floor space
    if (!placed) {
      for (let y = 0; y <= roomLengthMm - cab.depthMm && !placed; y += 50) {
        for (let x = 0; x <= roomWidthMm - cab.widthMm && !placed; x += 50) {
          placed = tryPlaceCab(cab, x, y, posZ, 0);
        }
      }
    }
  });

  return arranged;
};
