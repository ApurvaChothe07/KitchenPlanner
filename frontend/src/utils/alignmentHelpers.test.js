import assert from 'assert';
import { alignComponentWithNearby } from './alignmentHelpers.js';
import { isCabinetColliding } from './coordinates.js';

console.log('Running Nearby Component Alignment Tests...');

const roomCtx = {
  roomWidthMm: 4500,
  roomLengthMm: 3600,
  roomHeightMm: 2800
};

const baseCab1 = {
  id: 1,
  cabinetType: 'BASE',
  widthMm: 600,
  depthMm: 600,
  heightMm: 860,
  posX: 0,
  posY: 0,
  posZ: 0,
  rotation: 0
};

// 1. Base cabinet dropped near right side of existing base snaps flush side-by-side (X=600, Y=0)
const cab2Raw = {
  id: 2,
  cabinetType: 'BASE',
  widthMm: 600,
  depthMm: 600,
  heightMm: 860,
  posX: 690,
  posY: 75,
  posZ: 0,
  rotation: 0
};
const cab2Aligned = alignComponentWithNearby(cab2Raw, {
  ...roomCtx,
  cabinets: [baseCab1]
});
assert.strictEqual(cab2Aligned.posX, 600, 'Cabinet snaps flush to neighbor right edge (600)');
assert.strictEqual(cab2Aligned.posY, 0, 'Cabinet aligns flush with neighbor back edge (0)');
assert.strictEqual(isCabinetColliding(cab2Aligned, baseCab1), false);

// 2. Slightly overlapping drop gets pushed flush beside neighbor without collision
const cabOverlapRaw = {
  id: 3,
  cabinetType: 'BASE',
  widthMm: 600,
  depthMm: 600,
  heightMm: 860,
  posX: 520,
  posY: 40,
  posZ: 0,
  rotation: 0
};
const cabOverlapAligned = alignComponentWithNearby(cabOverlapRaw, {
  ...roomCtx,
  cabinets: [baseCab1]
});
assert.strictEqual(cabOverlapAligned.posX, 600, 'Overlapping drop escapes cleanly to flush X=600');
assert.strictEqual(cabOverlapAligned.posY, 0);
assert.strictEqual(isCabinetColliding(cabOverlapAligned, baseCab1), false);

// 3. Overhead wall cabinet aligns X & Y cleanly above base cabinet below
const wallRaw = {
  id: 4,
  cabinetType: 'WALL',
  widthMm: 600,
  depthMm: 350,
  heightMm: 720,
  posX: 670,
  posY: 50,
  posZ: 1450,
  rotation: 0
};
const wallAligned = alignComponentWithNearby(wallRaw, {
  ...roomCtx,
  cabinets: [baseCab1, cab2Aligned]
});
assert.strictEqual(wallAligned.posX, 600, 'Wall cabinet aligns left edge cleanly with base cabinet X=600');
assert.strictEqual(wallAligned.posY, 0, 'Wall cabinet aligns to back wall Y=0');

// 4. Floor appliance (Fridge) snaps flush next to adjacent base cabinet without overlap
const fridgeRaw = {
  id: 'app_fridge',
  kind: 'fridge',
  widthMm: 880,
  depthMm: 650,
  heightMm: 2050,
  posX: 1290,
  posY: 60,
  posZ: 0,
  rotation: 0
};
const fridgeAligned = alignComponentWithNearby(fridgeRaw, {
  ...roomCtx,
  cabinets: [baseCab1, cab2Aligned],
  isAppliance: true
});
assert.strictEqual(fridgeAligned.posX, 1200, 'Fridge snaps flush next to 1200mm cabinet run end');
assert.strictEqual(fridgeAligned.posY, 0, 'Fridge aligns cleanly to back wall Y=0');

// 5. Countertop appliance dropped near base cabinet snaps onto countertop height & aligns depth,
// and second countertop appliance avoids colliding with the first
const airFryerRaw = {
  id: 'app_af',
  kind: 'airFryer',
  widthMm: 280,
  depthMm: 280,
  heightMm: 330,
  posX: 120,
  posY: 40,
  posZ: 0,
  rotation: 0
};
const airFryerAligned = alignComponentWithNearby(airFryerRaw, {
  ...roomCtx,
  cabinets: [baseCab1, cab2Aligned],
  appliances: [],
  isAppliance: true
});
assert.strictEqual(airFryerAligned.posZ, 860, 'Countertop Air Fryer snaps onto 860mm countertop height');
assert.strictEqual(airFryerAligned.posY, 150, 'Countertop Air Fryer centers along 600mm counter depth (25mm snapped)');

const mixerNearAfRaw = {
  id: 'app_mx',
  kind: 'mixer',
  widthMm: 220,
  depthMm: 220,
  heightMm: 360,
  posX: 180,
  posY: 160,
  posZ: 860,
  rotation: 0
};
const mixerAligned = alignComponentWithNearby(mixerNearAfRaw, {
  ...roomCtx,
  cabinets: [baseCab1, cab2Aligned],
  appliances: [airFryerAligned],
  isAppliance: true
});
assert.strictEqual(
  isCabinetColliding(
    { ...mixerAligned, cabinetType: 'BASE' },
    { ...airFryerAligned, cabinetType: 'BASE' }
  ),
  false,
  'Second countertop appliance snaps non-overlapping beside first appliance'
);

// 6. Chimney dropped near stove centers directly over the stove
const stoveUnit = {
  id: 'app_stove',
  kind: 'stove',
  widthMm: 740,
  depthMm: 500,
  heightMm: 80,
  posX: 600,
  posY: 50,
  posZ: 860,
  rotation: 0
};
const chimneyRaw = {
  id: 'app_chimney',
  kind: 'chimney',
  widthMm: 840,
  depthMm: 460,
  heightMm: 700,
  posX: 720,
  posY: 90,
  posZ: 1560,
  rotation: 0
};
const chimneyAligned = alignComponentWithNearby(chimneyRaw, {
  ...roomCtx,
  cabinets: [baseCab1],
  appliances: [stoveUnit],
  isAppliance: true
});
assert.strictEqual(chimneyAligned.posX, 550, 'Chimney centers horizontally over 740mm stove');
assert.strictEqual(chimneyAligned.posY, 50, 'Chimney aligns with stove wall edge');

// 7. Component dropped far away from neighbors stays where placed
const islandCabRaw = {
  id: 5,
  cabinetType: 'BASE',
  widthMm: 900,
  depthMm: 600,
  heightMm: 860,
  posX: 2000,
  posY: 1600,
  posZ: 0,
  rotation: 0
};
const islandAligned = alignComponentWithNearby(islandCabRaw, {
  ...roomCtx,
  cabinets: [baseCab1]
});
assert.strictEqual(islandAligned.posX, 2000);
assert.strictEqual(islandAligned.posY, 1600);

console.log('✓ Edge-to-edge attach, overlap escape, wall/countertop/chimney alignment, and free drop verified');

// 8. Wall component dragged/dropped near another wall component (with base cabinet below):
//    - MUST align flush with nearby wall component (NOT pulled off wall to base cabinet's 600mm front)
//    - MUST match nearby wall component's elevation (posZ)
const wallHostElevated = {
  id: 201,
  cabinetType: 'WALL',
  widthMm: 600,
  depthMm: 350,
  heightMm: 720,
  posX: 0,
  posY: 0,
  posZ: 1550,
  rotation: 0
};
const wallDroppedNearBaseAndWall = {
  id: 202,
  cabinetType: 'DOUBLE_DOOR_WALL',
  widthMm: 600,
  depthMm: 350,
  heightMm: 720,
  posX: 710,
  posY: 200,
  posZ: 1450,
  rotation: 0
};
const wallAlignedToWall = alignComponentWithNearby(wallDroppedNearBaseAndWall, {
  ...roomCtx,
  cabinets: [baseCab1, wallHostElevated]
});
assert.strictEqual(wallAlignedToWall.posX, 600, 'Wall unit snaps flush beside nearby wall unit (X=600)');
assert.strictEqual(wallAlignedToWall.posY, 0, 'Wall unit stays flush on back wall (not pulled to base 600mm front)');
assert.strictEqual(wallAlignedToWall.posZ, 1550, 'Wall unit aligns elevation posZ with nearby wall unit (1550)');

// 9. Wall unit dropped along rotated Left Wall run (rot=270) aligns orientation & depth seamlessly
const leftWallCab = {
  id: 203,
  cabinetType: 'WALL',
  widthMm: 600,
  depthMm: 350,
  heightMm: 720,
  posX: 0,
  posY: 600,
  posZ: 1450,
  rotation: 270
};
const freshLeftWallDrop = {
  id: 204,
  cabinetType: 'SINGLE_DOOR_WALL',
  widthMm: 450,
  depthMm: 350,
  heightMm: 720,
  posX: 40,
  posY: 1280,
  posZ: 1450,
  rotation: 0
};
const leftWallAligned = alignComponentWithNearby(freshLeftWallDrop, {
  ...roomCtx,
  cabinets: [leftWallCab],
  allowAutoRotate: true
});
assert.strictEqual(leftWallAligned.rotation, 270, 'Fresh wall drop rotates to match adjacent Left Wall run (270°)');
assert.strictEqual(leftWallAligned.posX, 0, 'Left Wall unit aligns flush at X=0');
assert.strictEqual(leftWallAligned.posY, 1200, 'Left Wall unit attaches flush below 600..1200 neighbor (Y=1200)');

console.log('✓ Wall-to-wall alignment, elevation sync, base-depth isolation, and rotated wall-run matching verified');
console.log('\nALL NEARBY ALIGNMENT TESTS PASSED SUCCESSFULLY!');
