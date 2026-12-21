import assert from 'node:assert';
import {
  mmToPx,
  pxToMm,
  snapToGridMm,
  clampWithinRoom,
  isCabinetColliding,
  findCollisions,
  to3DCoordinates,
  from3DCoordinates,
  from3DRotation,
  getCabinetFloorRects,
  isDoubleDoorCabinet,
  isGlassDoorCabinet,
  isMeshDrawerCabinet,
  isRollingShutterCabinet,
  getCornerLayoutMode,
  withCornerLayoutMode,
  getCabinetDrawerCount,
  getDrawerHeightsConfig,
  withDrawerHeightsConfig,
  withDrawerHeightPreset,
  PREDEFINED_CABINETS
} from './coordinates.js';
import { autoArrangeExistingCabinets, generateLayoutCabinets } from './layoutTemplates.js';

console.log('Running 2D Kitchen Editor Coordinates & Physics Verification...');

// 1. mm to Px and Px to mm conversions
const scale = 0.2; // 1 mm = 0.2 px (1000 mm = 200 px)
assert.strictEqual(mmToPx(1000, scale), 200, '1000mm at 0.2 scale must be 200px');
assert.strictEqual(pxToMm(200, scale), 1000, '200px at 0.2 scale must be 1000mm');
console.log('✓ mm <-> px conversions verified');

// 2. Grid Snapping
assert.strictEqual(snapToGridMm(448, 50), 450, '448mm should snap to 450mm with 50mm step');
assert.strictEqual(snapToGridMm(422, 50), 400, '422mm should snap to 400mm with 50mm step');
console.log('✓ 50mm grid snapping verified');

// 3. Room boundary clamping (4500 x 3600 mm room, 600 x 600 mm cabinet)
// Inside room: (1000, 1000) -> remains (1000, 1000)
const inside = clampWithinRoom(1000, 1000, 600, 600, 4500, 3600);
assert.strictEqual(inside.posX, 1000);
assert.strictEqual(inside.posY, 1000);

// Negative out of bounds: (-200, -100) -> clamped to (0, 0)
const negative = clampWithinRoom(-200, -100, 600, 600, 4500, 3600);
assert.strictEqual(negative.posX, 0);
assert.strictEqual(negative.posY, 0);

// Exceeding room max: (4200, 3400) -> maxX = 4500 - 600 = 3900; maxY = 3600 - 600 = 3000
const overflow = clampWithinRoom(4200, 3400, 600, 600, 4500, 3600);
assert.strictEqual(overflow.posX, 3900, 'Should clamp right edge to 3900mm');
assert.strictEqual(overflow.posY, 3000, 'Should clamp bottom edge to 3000mm');
console.log('✓ Boundary clamping within room walls verified');

// 4. Overlap & Collision Detection
const baseCab1 = { id: 1, cabinetType: 'BASE', posX: 0, posY: 0, widthMm: 600, depthMm: 600, posZ: 0 };
const baseCab2Overlapping = { id: 2, cabinetType: 'BASE', posX: 400, posY: 200, widthMm: 600, depthMm: 600, posZ: 0 };
const baseCab3NonOverlapping = { id: 3, cabinetType: 'BASE', posX: 700, posY: 0, widthMm: 600, depthMm: 600, posZ: 0 };

assert.strictEqual(isCabinetColliding(baseCab1, baseCab2Overlapping), true, 'Overlapping base cabinets must be detected');
assert.strictEqual(isCabinetColliding(baseCab1, baseCab3NonOverlapping), false, 'Non-overlapping base cabinets must not collide');

// 5. Vertical Elevation separation (Base vs Wall cabinet at same floor coordinates)
const wallCab = { id: 4, cabinetType: 'WALL', posX: 0, posY: 0, widthMm: 600, depthMm: 350, posZ: 1450 };
assert.strictEqual(
  isCabinetColliding(baseCab1, wallCab),
  false,
  'Wall cabinet above base cabinet must NOT trigger collision'
);
console.log('✓ 2D AABB & Vertical elevation collision logic verified');

// 6. Predefined Catalogue Integrity
assert.ok(PREDEFINED_CABINETS.length >= 3, 'Must have at least Base, Wall, Tall categories');
for (const cat of PREDEFINED_CABINETS) {
  for (const item of cat.items) {
    assert.ok(item.widthMm >= 150 && item.widthMm <= 3000, `${item.name} width within bounds`);
    assert.ok(item.depthMm >= 150 && item.depthMm <= 1200, `${item.name} depth within bounds`);
    assert.ok(item.heightMm >= 200 && item.heightMm <= 3000, `${item.name} height within bounds`);
  }
}
console.log('✓ Predefined architectural catalogue integrity verified');

// 7. 2D to 3D Coordinate Mapping Verification
// Room: 4000mm (4m) width, 3000mm (3m) length
// Cabinet at (0, 0) with width 600mm, depth 600mm, height 860mm, posZ 0
const cornerCab = {
  posX: 0,
  posY: 0,
  posZ: 0,
  widthMm: 600,
  depthMm: 600,
  heightMm: 860,
  rotation: 0
};
const res3D = to3DCoordinates(cornerCab, 4000, 3000);

// X center: (0 + 300) / 1000 - 4/2 = 0.3 - 2.0 = -1.7 m
// Y center: (0 + 430) / 1000 = 0.43 m
// Z center: (0 + 300) / 1000 - 3/2 = 0.3 - 1.5 = -1.2 m
assert.strictEqual(Math.round(res3D.position[0] * 100) / 100, -1.7, '3D X should be -1.7m');
assert.strictEqual(Math.round(res3D.position[1] * 100) / 100, 0.43, '3D Y should be 0.43m (half height above floor)');
assert.strictEqual(Math.round(res3D.position[2] * 100) / 100, -1.2, '3D Z should be -1.2m');
assert.strictEqual(res3D.dimensions[0], 0.6, '3D width should be 0.6m');
assert.strictEqual(res3D.dimensions[1], 0.86, '3D height should be 0.86m');
assert.strictEqual(res3D.dimensions[2], 0.6, '3D depth should be 0.6m');
console.log('✓ 2D to 3D metric coordinate and centering transform verified');

// 8. 3D to 2D Inverse Transform Verification
const back2D = from3DCoordinates(
  res3D.position[0],
  res3D.position[1],
  res3D.position[2],
  cornerCab,
  4000,
  3000,
  false // No snapping for exact inverse check
);
assert.strictEqual(back2D.posX, cornerCab.posX, 'Inverse X must match original posX 0mm');
assert.strictEqual(back2D.posY, cornerCab.posY, 'Inverse Y must match original posY 0mm');
assert.strictEqual(back2D.posZ, 0, 'Base cabinet posZ must be 0mm');

// Test with off-center cabinet, 50mm grid snapping and boundary clamping
const offCenterCab = {
  posX: 1250,
  posY: 850,
  posZ: 0,
  widthMm: 600,
  depthMm: 600,
  heightMm: 860,
  cabinetType: 'BASE'
};
const off3D = to3DCoordinates(offCenterCab, 4000, 3000);
const recovered = from3DCoordinates(
  off3D.position[0] + 0.02, // Add slight 20mm jitter
  off3D.position[1],
  off3D.position[2] - 0.02,
  offCenterCab,
  4000,
  3000,
  true, // snapGrid
  50
);
assert.strictEqual(recovered.posX, 1250, 'Jittered X should snap to 1250mm');
assert.strictEqual(recovered.posY, 850, 'Jittered Y should snap to 850mm');

// Test rotation conversion
assert.strictEqual(from3DRotation(0), 0);
assert.strictEqual(from3DRotation(-Math.PI / 2), 90);
assert.strictEqual(from3DRotation(-Math.PI), 180);
assert.strictEqual(from3DRotation(-Math.PI * 1.5), 270);
console.log('✓ 3D to 2D inverse coordinate, snapping, and rotation transform verified');

// 8. Auto-Arrange for User-Added Components
const userAddedCabinets = [
  { id: 101, cabinetType: 'SINK_BASE', widthMm: 800, depthMm: 600, heightMm: 860, finishColor: '#1e3a8a', posX: 100, posY: 100 },
  { id: 102, cabinetType: 'HOB_BASE', widthMm: 900, depthMm: 600, heightMm: 860, finishColor: '#f97316', posX: 100, posY: 100 },
  { id: 103, cabinetType: 'DRAWER_BASE', widthMm: 600, depthMm: 600, heightMm: 860, finishColor: '#475569', posX: 100, posY: 100 },
  { id: 104, cabinetType: 'TALL', widthMm: 600, depthMm: 600, heightMm: 2100, finishColor: '#0f172a', posX: 100, posY: 100 },
  { id: 105, cabinetType: 'WALL', widthMm: 600, depthMm: 350, heightMm: 720, finishColor: '#f8fafc', posX: 100, posY: 100 },
  { id: 106, cabinetType: 'BASE', widthMm: 600, depthMm: 600, heightMm: 860, finishColor: '#38bdf8', posX: 100, posY: 100 }
];

['STRAIGHT', 'L_SHAPED', 'U_SHAPED', 'PARALLEL', 'ISLAND'].forEach((layout) => {
  const arranged = autoArrangeExistingCabinets(userAddedCabinets, layout, 4500, 3600, 2800);
  assert.strictEqual(arranged.length, userAddedCabinets.length, `All ${userAddedCabinets.length} cabinets must be preserved in ${layout}`);

  // Verify IDs and custom finish colors are strictly preserved
  arranged.forEach((cab) => {
    const original = userAddedCabinets.find((u) => u.id === cab.id);
    assert.ok(original, `Original cabinet ${cab.id} must exist in arranged output`);
    assert.strictEqual(cab.finishColor, original.finishColor, `Custom color on cab ${cab.id} must be preserved`);
    
    // Verify within room boundaries based on effective rotated footprint
    const isRot = cab.rotation === 90 || cab.rotation === 270;
    const effW = isRot ? cab.depthMm : cab.widthMm;
    const effD = isRot ? cab.widthMm : cab.depthMm;
    assert.ok(cab.posX >= 0 && cab.posX <= 4500 - effW, `Cabinet ${cab.id} posX (${cab.posX}) must be within room`);
    assert.ok(cab.posY >= 0 && cab.posY <= 3600 - effD, `Cabinet ${cab.id} posY (${cab.posY}) must be within room`);

    // Verify wall elevation
    if (cab.cabinetType === 'WALL') {
      assert.ok(cab.posZ >= 1200, `Wall cabinet ${cab.id} posZ (${cab.posZ}) must be at overhead elevation`);
    } else {
      assert.strictEqual(cab.posZ, 0, `Floor cabinet ${cab.id} posZ must be 0`);
    }

    // Verify wall alignment and handle orientation (handles facing opposite to wall)
    if (cab.posX === 0 && cab.posY > 0) {
      // Left wall run: handles must face EAST (opposite to left wall) -> 270°
      assert.strictEqual(cab.rotation, 270, `Cabinet ${cab.id} on Left wall in ${layout} must have rotation 270° so handles face into room`);
    } else if (cab.posX >= 4500 - 650) {
      // Right wall run: handles must face WEST (opposite to right wall) -> 90°
      assert.strictEqual(cab.rotation, 90, `Cabinet ${cab.id} on Right wall in ${layout} must have rotation 90° so handles face into room`);
    } else if (cab.posY === 0 && cab.posX > 0) {
      // Top wall run: handles must face SOUTH (opposite to top wall) -> 0°
      assert.strictEqual(cab.rotation, 0, `Cabinet ${cab.id} on Top wall in ${layout} must have rotation 0° so handles face into room`);
    } else if (cab.posY >= 3600 - 650) {
      // Bottom wall run: handles must face NORTH (opposite to bottom wall) -> 180°
      assert.strictEqual(cab.rotation, 180, `Cabinet ${cab.id} on Bottom wall in ${layout} must have rotation 180° so handles face into room`);
    }

    // In ISLAND layout: verify freestanding center island placement for island units
    if (layout === 'ISLAND') {
      if (cab.cabinetType === 'HOB_BASE' || cab.cabinetType === 'DRAWER_BASE') {
        assert.ok(cab.posY >= 1000, `Island unit ${cab.id} (${cab.cabinetType}) in ISLAND layout should be in freestanding center island`);
      }
    }
  });
});
console.log('✓ Auto-arrange for dynamically added components across all 5 layout shapes verified');

// 9. Starter Template Layouts Verification (Handles and Wall Alignment)
['STRAIGHT', 'L_SHAPED', 'U_SHAPED', 'PARALLEL', 'ISLAND'].forEach((layout) => {
  const starter = generateLayoutCabinets(layout, 4500, 3600, 2800);
  assert.ok(starter.length >= 4, `Starter template for ${layout} must contain components`);
  starter.forEach((cab) => {
    if (cab.posX === 0 && cab.posY > 0) {
      assert.strictEqual(cab.rotation, 270, `Starter ${cab.id} on Left wall in ${layout} must have rotation 270°`);
    } else if (cab.posX >= 4500 - 650 && cab.posY > 0) {
      assert.strictEqual(cab.rotation, 90, `Starter ${cab.id} on Right wall in ${layout} must have rotation 90°`);
    } else if (cab.posY === 0 && cab.posX > 0 && cab.posX < 4500 - 650) {
      assert.strictEqual(cab.rotation, 0, `Starter ${cab.id} on Top wall in ${layout} must have rotation 0°`);
    }

    if (layout === 'ISLAND') {
      if (cab.cabinetType === 'HOB_BASE' || cab.cabinetType === 'DRAWER_BASE') {
        assert.ok(cab.posY >= 1000, `Starter cabinet ${cab.id} (${cab.cabinetType}) in ISLAND layout should be in freestanding center island`);
      } else {
        assert.strictEqual(cab.posY, 0, `Starter cabinet ${cab.id} (${cab.cabinetType}) in ISLAND layout should be on perimeter wall`);
      }
    }
  });
});
console.log('✓ Starter templates handle orientation opposite to active walls verified');

// 10. Comprehensive Zero-Collision Verification (User-Added Cabinets Across Layouts)
const extraCabinetsToTest = [
  { id: 901, cabinetType: 'BASE', widthMm: 600, depthMm: 600, heightMm: 860, posX: 100, posY: 100 },
  { id: 902, cabinetType: 'SINK_BASE', widthMm: 900, depthMm: 600, heightMm: 860, posX: 100, posY: 100 },
  { id: 903, cabinetType: 'WALL', widthMm: 600, depthMm: 350, heightMm: 720, posZ: 1450, posX: 100, posY: 100 },
  { id: 904, cabinetType: 'TALL', widthMm: 600, depthMm: 600, heightMm: 2100, posX: 100, posY: 100 },
  { id: 905, cabinetType: 'DRAWER_BASE', widthMm: 600, depthMm: 600, heightMm: 860, posX: 100, posY: 100 },
  { id: 906, cabinetType: 'HOB_BASE', widthMm: 900, depthMm: 600, heightMm: 860, posX: 100, posY: 100 },
  { id: 907, cabinetType: 'ONE_DRAWER_BASE', widthMm: 600, depthMm: 600, heightMm: 860, posX: 100, posY: 100 },
  { id: 908, cabinetType: 'TWO_DRAWER_BASE', widthMm: 900, depthMm: 600, heightMm: 860, posX: 100, posY: 100 },
  { id: 909, cabinetType: 'CORNER', widthMm: 900, depthMm: 900, heightMm: 860, posX: 0, posY: 0 },
  { id: 910, cabinetType: 'WALL_CORNER', widthMm: 600, depthMm: 600, heightMm: 720, posZ: 1450, posX: 0, posY: 0 },
  { id: 911, cabinetType: 'SINGLE_DOOR_BASE', widthMm: 450, depthMm: 600, heightMm: 860, posX: 100, posY: 100 },
  { id: 912, cabinetType: 'DOUBLE_DOOR_BASE', widthMm: 800, depthMm: 600, heightMm: 860, posX: 100, posY: 100 },
  { id: 913, cabinetType: 'SINGLE_DOOR_WALL', widthMm: 450, depthMm: 350, heightMm: 720, posZ: 1450, posX: 100, posY: 100 },
  { id: 914, cabinetType: 'DOUBLE_DOOR_WALL', widthMm: 900, depthMm: 350, heightMm: 720, posZ: 1450, posX: 100, posY: 100 },
  { id: 915, cabinetType: 'SINGLE_DOOR_TALL', widthMm: 450, depthMm: 600, heightMm: 2100, posX: 100, posY: 100 },
  { id: 916, cabinetType: 'DOUBLE_DOOR_TALL', widthMm: 900, depthMm: 600, heightMm: 2100, posX: 100, posY: 100 },
  { id: 917, cabinetType: 'SPLIT_GLASS_TALL', widthMm: 900, depthMm: 600, heightMm: 2100, posX: 100, posY: 100 },
  { id: 918, cabinetType: 'LOFT_GLASS_TALL', widthMm: 900, depthMm: 600, heightMm: 2550, posX: 100, posY: 100 },
  { id: 919, cabinetType: 'TRIPLE_DOOR_WALL', widthMm: 1200, depthMm: 350, heightMm: 720, posZ: 1450, posX: 100, posY: 100 }
];

// Verify catalog contains 1-Drawer, 2-Drawer, L-Corner, Single/Double Door, and Split/Loft Glass Tall options
const baseCatalogItems = PREDEFINED_CABINETS.find((c) => c.category === 'Base Cabinets').items;
const wallCatalogItems = PREDEFINED_CABINETS.find((c) => c.category === 'Wall Cabinets (Overhead)').items;
const tallCatalogItems = PREDEFINED_CABINETS.find((c) => c.category === 'Tall Units').items;
assert.ok(baseCatalogItems.some((item) => item.cabinetType === 'ONE_DRAWER_BASE'), 'Catalog must include 1-Drawer options');
assert.ok(baseCatalogItems.some((item) => item.cabinetType === 'TWO_DRAWER_BASE'), 'Catalog must include 2-Drawer options');
assert.ok(baseCatalogItems.some((item) => item.cabinetType === 'SINGLE_DOOR_BASE'), 'Catalog must include Single Door Base options');
assert.ok(baseCatalogItems.some((item) => item.cabinetType === 'DOUBLE_DOOR_BASE'), 'Catalog must include Double Door Base options');
assert.ok(baseCatalogItems.some((item) => item.cabinetType === 'CORNER'), 'Catalog must include L-Corner Base options');
assert.ok(wallCatalogItems.some((item) => item.cabinetType === 'SINGLE_DOOR_WALL'), 'Catalog must include Single Door Wall options');
assert.ok(wallCatalogItems.some((item) => item.cabinetType === 'DOUBLE_DOOR_WALL'), 'Catalog must include Double Door Wall options');
assert.ok(wallCatalogItems.some((item) => item.cabinetType === 'TRIPLE_DOOR_WALL'), 'Catalog must include 3-Door Glass Wall Showcase options');
assert.ok(wallCatalogItems.some((item) => item.cabinetType === 'WALL_CORNER'), 'Catalog must include L-Corner Wall options');
assert.ok(tallCatalogItems.some((item) => item.cabinetType === 'SINGLE_DOOR_TALL'), 'Catalog must include Single Door Tall options');
assert.ok(tallCatalogItems.some((item) => item.cabinetType === 'DOUBLE_DOOR_TALL'), 'Catalog must include Double Door Tall options');
assert.ok(tallCatalogItems.some((item) => item.cabinetType === 'SPLIT_GLASS_TALL'), 'Catalog must include Split Glass Tall options');
assert.ok(tallCatalogItems.some((item) => item.cabinetType === 'LOFT_GLASS_TALL'), 'Catalog must include Loft Glass Tall options');
assert.strictEqual(isDoubleDoorCabinet({ cabinetType: 'SINGLE_DOOR_BASE', widthMm: 600 }), false, 'Wide SINGLE_DOOR_BASE remains single door');
assert.strictEqual(isDoubleDoorCabinet({ cabinetType: 'DOUBLE_DOOR_BASE', widthMm: 600 }), true, 'DOUBLE_DOOR_BASE renders twin doors');
assert.strictEqual(isDoubleDoorCabinet({ cabinetType: 'LOFT_GLASS_TALL', widthMm: 900 }), true, '900mm LOFT_GLASS_TALL uses double doors');
assert.strictEqual(isDoubleDoorCabinet({ cabinetType: 'SPLIT_GLASS_TALL', widthMm: 450 }), false, '450mm SPLIT_GLASS_TALL uses single door');

// Verify Glass Door Cabinets category covers every cabinet type including Tall units
const glassCatalogCategory = PREDEFINED_CABINETS.find((c) => c.category === 'Glass Door Cabinets');
assert.ok(glassCatalogCategory, 'Catalog must include dedicated Glass Door Cabinets category');
const expectedGlassTypes = [
  'BASE',
  'SINGLE_DOOR_BASE',
  'DOUBLE_DOOR_BASE',
  'ONE_DRAWER_BASE',
  'TWO_DRAWER_BASE',
  'DRAWER_BASE',
  'SINK_BASE',
  'HOB_BASE',
  'CORNER',
  'WALL',
  'SINGLE_DOOR_WALL',
  'DOUBLE_DOOR_WALL',
  'WALL_CORNER',
  'TALL',
  'SINGLE_DOOR_TALL',
  'DOUBLE_DOOR_TALL'
];
expectedGlassTypes.forEach((cabType) => {
  assert.ok(
    glassCatalogCategory.items.some((item) => item.cabinetType === cabType && item.shutterMaterial === 'GLASS'),
    `Glass Door catalog must cover cabinetType ${cabType}`
  );
});
assert.strictEqual(isGlassDoorCabinet({ cabinetType: 'TALL', shutterMaterial: 'GLASS' }), true, 'Detects GLASS shutter material');
assert.strictEqual(isGlassDoorCabinet({ cabinetType: 'BASE', shutterMaterial: 'ACRYLIC' }), false, 'Non-glass shutter returns false');

// Verify Mesh Drawer and Rolling Shutter categories cover all cabinet types including Tall units
const meshCatalogCategory = PREDEFINED_CABINETS.find((c) => c.category === 'Mesh Drawer Cabinets');
const rollingCatalogCategory = PREDEFINED_CABINETS.find((c) => c.category === 'Rolling Shutter Cabinets');
assert.ok(meshCatalogCategory, 'Catalog must include Mesh Drawer Cabinets category');
assert.ok(rollingCatalogCategory, 'Catalog must include Rolling Shutter Cabinets category');
expectedGlassTypes.forEach((cabType) => {
  assert.ok(
    meshCatalogCategory.items.some((item) => item.cabinetType === cabType && item.shutterMaterial === 'MESH_DRAWER'),
    `Mesh Drawer catalog must cover cabinetType ${cabType}`
  );
  assert.ok(
    rollingCatalogCategory.items.some((item) => item.cabinetType === cabType && item.shutterMaterial === 'ROLLING_SHUTTER'),
    `Rolling Shutter catalog must cover cabinetType ${cabType}`
  );
});
assert.strictEqual(isMeshDrawerCabinet({ cabinetType: 'TALL', shutterMaterial: 'MESH_DRAWER' }), true, 'Detects MESH_DRAWER shutter material');
assert.strictEqual(isRollingShutterCabinet({ cabinetType: 'WALL', shutterMaterial: 'ROLLING_SHUTTER' }), true, 'Detects ROLLING_SHUTTER shutter material');
assert.strictEqual(isMeshDrawerCabinet({ cabinetType: 'BASE', shutterMaterial: 'GLASS' }), false, 'Glass shutter is not mesh drawer');

// Verify L-Shaped CORNER geometry leaves inner open quadrant non-colliding while detecting arm overlap
const lCornerCab = { id: 950, cabinetType: 'CORNER', widthMm: 900, depthMm: 900, heightMm: 860, posX: 0, posY: 0, rotation: 0 };
assert.strictEqual(getCabinetFloorRects(lCornerCab).length, 2, 'L-Corner should decompose into 2 floor arms');
assert.strictEqual(
  isCabinetColliding(lCornerCab, { id: 951, cabinetType: 'BASE', widthMm: 250, depthMm: 250, heightMm: 860, posX: 650, posY: 650 }),
  false,
  'Inner open corner notch (650,650) must NOT collide with 900x900 L-Corner'
);
assert.strictEqual(
  isCabinetColliding(lCornerCab, { id: 952, cabinetType: 'BASE', widthMm: 600, depthMm: 600, heightMm: 860, posX: 650, posY: 0 }),
  true,
  'Cabinet overlapping back arm (650,0) MUST collide with 900x900 L-Corner'
);
assert.strictEqual(
  isCabinetColliding(lCornerCab, { id: 953, cabinetType: 'BASE', widthMm: 600, depthMm: 600, heightMm: 860, posX: 900, posY: 0 }),
  false,
  'Adjacent cabinet starting at x=900 must NOT collide with 900x900 L-Corner'
);

['STRAIGHT', 'L_SHAPED', 'U_SHAPED', 'PARALLEL', 'ISLAND'].forEach((layout) => {
  const starters = generateLayoutCabinets(layout, 4500, 3600, 2800);
  for (let count = 0; count <= extraCabinetsToTest.length; count++) {
    const combined = count === 0 ? starters : [...starters, ...extraCabinetsToTest.slice(0, count)];
    const arranged = autoArrangeExistingCabinets(combined, layout, 4500, 3600, 2800);

    // Verify all cabinets preserved
    assert.strictEqual(arranged.length, combined.length, `No cabinets should be lost in ${layout} (+${count} extra)`);

    // Verify ZERO collisions / overlapping between any pair of cabinets
    for (let i = 0; i < arranged.length; i++) {
      for (let j = i + 1; j < arranged.length; j++) {
        const colliding = isCabinetColliding(arranged[i], arranged[j]);
        assert.strictEqual(
          colliding,
          false,
          `Cabinet ${arranged[i].id} (${arranged[i].cabinetType}) and Cabinet ${arranged[j].id} (${arranged[j].cabinetType}) must NOT overlap in ${layout}`
        );
      }
    }
  }
});
console.log('✓ Zero-collision guarantee for auto-arrange verified across all 5 layout shapes with dynamic user components');

// 11. Edge-Case Verification: Cabinets added with identical or undefined IDs
const trickyCabinets = [
  { id: undefined, cabinetType: 'TALL', widthMm: 600, depthMm: 600, heightMm: 2100, posX: 50, posY: 50 },
  { id: undefined, cabinetType: 'WALL', widthMm: 600, depthMm: 350, heightMm: 720, posZ: 1450, posX: 50, posY: 50 },
  { id: -999, cabinetType: 'BASE', widthMm: 600, depthMm: 600, heightMm: 860, posX: 50, posY: 50 },
  { id: -999, cabinetType: 'WALL', widthMm: 600, depthMm: 350, heightMm: 720, posZ: 1450, posX: 50, posY: 50 },
  { id: 'same', cabinetType: 'DRAWER_BASE', widthMm: 600, depthMm: 600, heightMm: 860, posX: 50, posY: 50 },
  { id: 'same', cabinetType: 'HOB_BASE', widthMm: 900, depthMm: 600, heightMm: 860, posX: 50, posY: 50 }
];

['STRAIGHT', 'L_SHAPED', 'U_SHAPED', 'PARALLEL', 'ISLAND'].forEach((layout) => {
  const arranged = autoArrangeExistingCabinets(trickyCabinets, layout, 4500, 3600, 2800);
  assert.strictEqual(arranged.length, trickyCabinets.length, `Tricky cabinets must all be preserved in ${layout}`);

  for (let i = 0; i < arranged.length; i++) {
    for (let j = i + 1; j < arranged.length; j++) {
      const colliding = isCabinetColliding(arranged[i], arranged[j]);
      assert.strictEqual(
        colliding,
        false,
        `Tricky Cabinet ${i} (${arranged[i].cabinetType}) and Cabinet ${j} (${arranged[j].cabinetType}) must NOT overlap in ${layout}`
      );
    }
  }
});
console.log('✓ Edge-case identical and undefined ID cabinet non-overlap verified across all layouts');

// 12. Adjustable Drawer Heights & Half-Blocked L-Corner Verification
let drawerCab = { id: 1201, cabinetType: 'DRAWER_BASE', widthMm: 600, depthMm: 600, heightMm: 860, notes: '' };
const initDrawerCfg = getDrawerHeightsConfig(drawerCab);
assert.strictEqual(initDrawerCfg.count, 3);
assert.strictEqual(initDrawerCfg.bodyHeightMm, 720);
assert.strictEqual(initDrawerCfg.heightsMm.reduce((s, v) => s + v, 0), 720);

drawerCab = withDrawerHeightsConfig(drawerCab, [140, 240, 240], 0);
const editedDrawerCfg = getDrawerHeightsConfig(drawerCab);
assert.strictEqual(editedDrawerCfg.heightsMm[0], 140, 'Edited drawer height 140mm must be preserved');
assert.strictEqual(editedDrawerCfg.heightsMm.reduce((s, v) => s + v, 0), 720, 'Remaining drawers must redistribute to preserve body height');
assert.ok(drawerCab.notes.includes('[drawerHeights:'), 'Drawer heights persist via notes tag');

drawerCab = withDrawerHeightPreset(drawerCab, 'CUTLERY_DEEP');
const presetCfg = getDrawerHeightsConfig(drawerCab);
assert.ok(presetCfg.heightsMm[2] > presetCfg.heightsMm[0], 'Cutlery+Deep preset gives larger bottom pot drawer');
assert.strictEqual(presetCfg.heightsMm.reduce((s, v) => s + v, 0), 720);

let halfBlockedCornerCab = { id: 1202, cabinetType: 'CORNER', widthMm: 900, depthMm: 900, heightMm: 860, notes: '' };
assert.strictEqual(getCornerLayoutMode(halfBlockedCornerCab), 'BLOCK_LEFT_DRAWERS', 'L-Corner base defaults to half-blocked left + drawers right');
assert.strictEqual(getCabinetDrawerCount(halfBlockedCornerCab), 3, 'Half-blocked L-Corner exposes 3 adjustable drawers');
halfBlockedCornerCab = withCornerLayoutMode(halfBlockedCornerCab, 'BLOCK_RIGHT_DRAWERS');
assert.strictEqual(getCornerLayoutMode(halfBlockedCornerCab), 'BLOCK_RIGHT_DRAWERS');
assert.strictEqual(getCabinetDrawerCount(halfBlockedCornerCab), 3);
halfBlockedCornerCab = withCornerLayoutMode(halfBlockedCornerCab, 'DOORS');
assert.strictEqual(getCornerLayoutMode(halfBlockedCornerCab), 'DOORS');
assert.strictEqual(getCabinetDrawerCount(halfBlockedCornerCab), 0);
console.log('✓ Adjustable drawer heights & half-blocked L-Corner drawer mode verified');

console.log('\nALL 2D AND 3D COORDINATE TESTS PASSED SUCCESSFULLY!');
