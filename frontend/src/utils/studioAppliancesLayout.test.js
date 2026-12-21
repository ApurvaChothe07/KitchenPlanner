import assert from 'node:assert';
import {
  DEFAULT_STUDIO_APPLIANCES,
  EMPTY_STUDIO_APPLIANCES,
  CHIMNEY_STYLES,
  OVEN_PLACEMENT_OPTIONS,
  AIR_FRYER_PLACEMENT_OPTIONS,
  APPLIANCE_FOOTPRINTS_M,
  DEFAULT_APPLIANCE_OFFSETS,
  computeStudioApplianceLayout
} from './studioAppliancesLayout.js';
import {
  CABINET_HANDLE_TYPES,
  isOpenShelfCabinet,
  getCabinetHandleType,
  withCabinetHandleType,
  getCabinetShelfConfig,
  withCabinetShelfConfig,
  isChimneyWallCabinet,
  getCabinetChimneyStyle,
  withCabinetChimneyStyle,
  getTallApplianceType,
  withTallApplianceType,
  ROLLING_SHUTTER_COLORS,
  getRollingShutterColor,
  withRollingShutterColor,
  isRollingComboCabinet,
  isRollingShutterCabinet,
  isMeshDrawerCabinet
} from './coordinates.js';

console.log('Running Studio Appliances Non-Overlapping & Options Verification...');

const assertNoCountertopOverlaps = (layout, label) => {
  const counterTypes = ['stove', 'oven', 'airFryer', 'mixer'];
  const items = layout.placements.filter((p) => counterTypes.includes(p.type));
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i];
      const b = items[j];
      const fpA = APPLIANCE_FOOTPRINTS_M[a.type];
      const fpB = APPLIANCE_FOOTPRINTS_M[b.type];
      const dx = Math.abs(a.position[0] - b.position[0]);
      const dz = Math.abs(a.position[2] - b.position[2]);
      const sepX = (fpA.w + fpB.w) / 2 + 0.04;
      const sepZ = (fpA.d + fpB.d) / 2 + 0.04;
      assert.ok(
        dx >= sepX || dz >= sepZ,
        `${label}: Countertop overlap detected between ${a.type} and ${b.type} (dx=${dx.toFixed(3)}, dz=${dz.toFixed(3)})`
      );
    }
  }
};

const assertDistinctBaseAssignments = (layout, label) => {
  const assigned = [
    layout.stoveCabId,
    layout.dishwasherCabId,
    layout.underCounterOvenCabId
  ].filter((v) => v != null);
  assert.strictEqual(
    new Set(assigned).size,
    assigned.length,
    `${label}: Duplicate base cabinet assignment detected: ${JSON.stringify(assigned)}`
  );
};

// 1. Design with Tall/Wall only (no Base cabinets) -> should spawn separate non-overlapping bays for Stove, Dishwasher, Fridge, Oven, Air Fryer, Mixer
const tallOnlyDesign = {
  roomWidthMm: 4500,
  roomLengthMm: 3600,
  roomHeightMm: 2800,
  layoutType: 'L_SHAPED',
  cabinets: [
    { id: 1, cabinetType: 'SPLIT_GLASS_TALL', posX: 3600, posY: 0, posZ: 0, widthMm: 800, depthMm: 600, heightMm: 2100, rotation: 0 },
    { id: 2, cabinetType: 'WALL', posX: 2500, posY: 0, posZ: 1400, widthMm: 900, depthMm: 350, heightMm: 720, rotation: 0 }
  ]
};

const tallOnlyLayout = computeStudioApplianceLayout(tallOnlyDesign, DEFAULT_STUDIO_APPLIANCES, true, {
  chimneyStyle: 'CURVED',
  ovenPlacement: 'COUNTERTOP_LEFT',
  airFryerPlacement: 'COUNTERTOP_RIGHT'
});
assert.ok(tallOnlyLayout.placements.some((p) => p.type === 'oven'), 'Countertop Oven placed in tall-only room');
assert.ok(tallOnlyLayout.placements.some((p) => p.type === 'airFryer'), 'Air Fryer placed cleanly without being dropped');
assert.ok(tallOnlyLayout.placements.some((p) => p.type === 'mixer'), 'Mixer placed cleanly without being dropped');
assertNoCountertopOverlaps(tallOnlyLayout, 'Tall-only design');
console.log('✓ Tall-only design spawns non-overlapping bays for all 7 appliances');

// 2. Chimney Style Options: CURVED vs T_SHAPE
for (const styleObj of CHIMNEY_STYLES) {
  const l = computeStudioApplianceLayout(tallOnlyDesign, DEFAULT_STUDIO_APPLIANCES, true, {
    chimneyStyle: styleObj.id,
    ovenPlacement: 'AUTO',
    airFryerPlacement: 'AUTO'
  });
  const ch = l.placements.find((p) => p.type === 'chimney');
  assert.ok(ch, `Chimney rendered for style ${styleObj.id}`);
  assert.strictEqual(ch.chimneyStyle, styleObj.id, `Chimney style matches ${styleObj.id}`);
}
console.log('✓ Chimney styles (CURVED and T_SHAPE) verified');

// 3. Full L-Shaped Kitchen across ALL 5x5 combinations of Oven & Air Fryer placements
const fullKitchenDesign = {
  roomWidthMm: 4500,
  roomLengthMm: 3600,
  roomHeightMm: 2800,
  layoutType: 'L_SHAPED',
  cabinets: [
    { id: 10, cabinetType: 'TALL', posX: 0, posY: 0, posZ: 0, widthMm: 900, depthMm: 650, heightMm: 2100, rotation: 0, notes: 'Fridge unit' },
    { id: 11, cabinetType: 'TALL', posX: 900, posY: 0, posZ: 0, widthMm: 600, depthMm: 600, heightMm: 2100, rotation: 0, notes: 'Oven & Microwave' },
    { id: 12, cabinetType: 'BASE', posX: 1500, posY: 0, posZ: 0, widthMm: 900, depthMm: 600, heightMm: 860, rotation: 0 },
    { id: 13, cabinetType: 'HOB_BASE', posX: 2400, posY: 0, posZ: 0, widthMm: 800, depthMm: 600, heightMm: 860, rotation: 0 },
    { id: 14, cabinetType: 'DOUBLE_DOOR_BASE', posX: 3200, posY: 0, posZ: 0, widthMm: 900, depthMm: 600, heightMm: 860, rotation: 0 },
    { id: 15, cabinetType: 'SINK_BASE', posX: 3900, posY: 700, posZ: 0, widthMm: 800, depthMm: 600, heightMm: 860, rotation: 90 },
    { id: 16, cabinetType: 'WALL', posX: 1500, posY: 0, posZ: 1400, widthMm: 900, depthMm: 350, heightMm: 720, rotation: 0 }
  ]
};

for (const ovenOpt of OVEN_PLACEMENT_OPTIONS) {
  for (const afOpt of AIR_FRYER_PLACEMENT_OPTIONS) {
    const label = `${ovenOpt.id} + ${afOpt.id}`;
    const res = computeStudioApplianceLayout(fullKitchenDesign, DEFAULT_STUDIO_APPLIANCES, true, {
      chimneyStyle: 'T_SHAPE',
      ovenPlacement: ovenOpt.id,
      airFryerPlacement: afOpt.id
    });
    assertDistinctBaseAssignments(res, label);
    assertNoCountertopOverlaps(res, label);

    if (ovenOpt.id === 'TALL_BUILTIN') {
      assert.strictEqual(res.ovenTallCabId, 11, `${label}: Oven assigned to tall oven tower`);
    } else if (ovenOpt.id === 'UNDER_COUNTER') {
      assert.ok(res.underCounterOvenCabId != null, `${label}: Oven assigned under-counter`);
    } else if (ovenOpt.id === 'COUNTERTOP_LEFT' || ovenOpt.id === 'COUNTERTOP_RIGHT') {
      assert.ok(res.placements.some((p) => p.type === 'oven'), `${label}: Countertop Oven placed`);
    }

    assert.ok(res.placements.some((p) => p.type === 'airFryer'), `${label}: Air Fryer placed`);
    assert.ok(res.placements.some((p) => p.type === 'mixer'), `${label}: Mixer placed`);
  }
}
console.log('✓ All 25 Oven × Air Fryer placement combinations verified with zero overlaps');

// 4. Handle Styles, Open Shelf Tall (No Door) & Adjustable Shelf Config, Wall Chimney Presets
let testTall = {
  id: 99,
  cabinetType: 'TALL',
  widthMm: 900,
  depthMm: 600,
  heightMm: 2100,
  shutterMaterial: 'OPEN_SHELF',
  notes: 'Doorless open tall unit'
};
assert.strictEqual(isOpenShelfCabinet(testTall), true);
testTall = withCabinetShelfConfig(testTall, { shelfCount: 6, shelfThicknessMm: 28, shelfDepthMm: 450 });
const shelfCfg = getCabinetShelfConfig(testTall);
assert.strictEqual(shelfCfg.shelfCount, 6);
assert.strictEqual(shelfCfg.shelfThicknessMm, 28);
assert.strictEqual(shelfCfg.shelfDepthMm, 450);

for (const ht of CABINET_HANDLE_TYPES) {
  const updated = withCabinetHandleType({ id: 50, notes: 'Base cab' }, ht.id);
  assert.strictEqual(getCabinetHandleType(updated), ht.id);
}

const chimneyWall = withCabinetChimneyStyle(
  { id: 77, cabinetType: 'WALL', posX: 1500, posY: 0, posZ: 1550, widthMm: 900, depthMm: 450, heightMm: 700, notes: 'Chimney extractor hood' },
  'T_SHAPE'
);
assert.strictEqual(isChimneyWallCabinet(chimneyWall), true);
assert.strictEqual(getCabinetChimneyStyle(chimneyWall), 'T_SHAPE');

const openTallLayout = computeStudioApplianceLayout(
  {
    roomWidthMm: 4500,
    roomLengthMm: 3600,
    roomHeightMm: 2800,
    cabinets: [testTall, chimneyWall]
  },
  DEFAULT_STUDIO_APPLIANCES,
  true
);
assert.strictEqual(openTallLayout.ovenTallCabId, null, 'Doorless OPEN_SHELF tall unit must stay open (not oven)');
assert.strictEqual(
  openTallLayout.placements.filter((p) => p.type === 'chimney').length,
  0,
  'Existing chimney wall hood suppresses duplicate studio chimney'
);
console.log('✓ Open shelf tall unit, adjustable shelf sizes, 3 handle profiles, and wall chimney presets verified');

// 5. Normal Tall Unit vs Explicit Tall Appliance Units (MUST NOT inject appliances into normal tall unit!)
const normalTallWide = {
  id: 201,
  cabinetType: 'TALL',
  posX: 0,
  posY: 0,
  posZ: 0,
  widthMm: 900,
  depthMm: 600,
  heightMm: 2100,
  notes: 'Normal tall pantry cabinet'
};
assert.strictEqual(getTallApplianceType(normalTallWide), 'NONE');

const normalTallLayout = computeStudioApplianceLayout(
  {
    roomWidthMm: 4500,
    roomLengthMm: 3600,
    roomHeightMm: 2800,
    cabinets: [normalTallWide]
  },
  DEFAULT_STUDIO_APPLIANCES,
  true
);
assert.strictEqual(normalTallLayout.ovenTallCabId, null, 'Normal Tall pantry MUST NOT get assigned built-in oven');
assert.ok(
  normalTallLayout.placements.some((p) => p.type === 'fridge'),
  'Normal wide Tall unit is NOT hijacked as built-in Fridge'
);

const explicitFridgeTall = withTallApplianceType({ ...normalTallWide, id: 202 }, 'FRIDGE');
const explicitMultiTall = withTallApplianceType({ ...normalTallWide, id: 203, posX: 950, widthMm: 750 }, 'MULTI_APPLIANCE');
assert.strictEqual(getTallApplianceType(explicitFridgeTall), 'FRIDGE');
assert.strictEqual(getTallApplianceType(explicitMultiTall), 'MULTI_APPLIANCE');

const explicitTallLayout = computeStudioApplianceLayout(
  {
    roomWidthMm: 4500,
    roomLengthMm: 3600,
    roomHeightMm: 2800,
    cabinets: [explicitFridgeTall, explicitMultiTall]
  },
  DEFAULT_STUDIO_APPLIANCES,
  true
);
assert.strictEqual(explicitTallLayout.ovenTallCabId, 203, 'Multi-Appliance tall handles built-in oven');
assert.strictEqual(
  explicitTallLayout.placements.some((p) => p.type === 'fridge'),
  false,
  'Explicit Fridge Tall unit avoids duplicate freestanding fridge'
);
assert.strictEqual(
  explicitTallLayout.placements.some((p) => p.type === 'airFryer'),
  false,
  'Multi-Appliance tall houses Air Fryer inside its tower in AUTO mode'
);
console.log('✓ Normal tall pantry exclusion & dedicated Tall Appliance integration verified');

// 6. Silver & Black Rolling Shutter Colors + Reference Combo Tall Unit
assert.strictEqual(ROLLING_SHUTTER_COLORS.length, 2);
let rollingCab = {
  id: 301,
  cabinetType: 'TALL',
  shutterMaterial: 'ROLLING_SHUTTER',
  notes: 'Upper silver tambour rolling shutter above 3 ventilated cane-mesh drawers [rollingCombo:3_DRAWER]'
};
assert.strictEqual(isRollingShutterCabinet(rollingCab), true);
assert.strictEqual(isMeshDrawerCabinet(rollingCab), false, 'ROLLING_SHUTTER material must not be misclassified as MESH_DRAWER');
assert.strictEqual(getRollingShutterColor(rollingCab), 'SILVER');
assert.strictEqual(isRollingComboCabinet(rollingCab), true);
rollingCab = withRollingShutterColor(rollingCab, 'BLACK');
assert.strictEqual(getRollingShutterColor(rollingCab), 'BLACK');
rollingCab = withRollingShutterColor(rollingCab, 'SILVER');
assert.strictEqual(getRollingShutterColor(rollingCab), 'SILVER');
console.log('✓ Silver & Black rolling shutter color helpers & combo drawer tower verified');

// 7. Adjustable 3D Appliance Position Offsets
const baseStudioDesign = {
  roomWidthMm: 4500,
  roomLengthMm: 3600,
  roomHeightMm: 2800,
  cabinets: [
    { id: 401, cabinetType: 'BASE', widthMm: 800, depthMm: 600, heightMm: 860, posX: 1200, posY: 0, posZ: 0 }
  ]
};
const baselineLayout = computeStudioApplianceLayout(
  baseStudioDesign,
  DEFAULT_STUDIO_APPLIANCES,
  true,
  undefined,
  DEFAULT_APPLIANCE_OFFSETS
);
const customOffsets = {
  ...DEFAULT_APPLIANCE_OFFSETS,
  airFryer: { xMm: 250, yMm: 100, zMm: 50, rotDeg: 90 },
  chimney: { xMm: -200, yMm: 120, zMm: 0, rotDeg: 0 }
};
const shiftedLayout = computeStudioApplianceLayout(
  baseStudioDesign,
  DEFAULT_STUDIO_APPLIANCES,
  true,
  undefined,
  customOffsets
);
const baseAf = baselineLayout.placements.find((p) => p.type === 'airFryer');
const shiftedAf = shiftedLayout.placements.find((p) => p.type === 'airFryer');
assert.ok(baseAf && shiftedAf, 'Air Fryer placement must exist');
assert.ok(Math.abs((shiftedAf.position[0] - baseAf.position[0]) - 0.25) < 0.001, 'Air Fryer X shifts by +250mm');
assert.ok(Math.abs((shiftedAf.position[1] - baseAf.position[1]) - 0.1) < 0.001, 'Air Fryer Y shifts by +100mm');
assert.ok(Math.abs((shiftedAf.rotationY - baseAf.rotationY) - Math.PI / 2) < 0.001, 'Air Fryer rotates by 90 deg');

const baseChimney = baselineLayout.placements.find((p) => p.type === 'chimney');
const shiftedChimney = shiftedLayout.placements.find((p) => p.type === 'chimney');
assert.ok(Math.abs((shiftedChimney.position[0] - baseChimney.position[0]) + 0.2) < 0.001, 'Chimney X shifts by -200mm');
assert.ok(Math.abs((shiftedChimney.mountBaseY - baseChimney.mountBaseY) - 0.12) < 0.001, 'Chimney mountBaseY shifts by +120mm');
console.log('✓ Adjustable 3D appliance X/Y/Z and rotation offsets verified');

// 8. Explicitly Placed Appliances Sync (No duplicate auto-placed copies)
const designWithPlacedStove = {
  ...baseStudioDesign,
  layoutDataJson: JSON.stringify({
    appliances: [
      {
        id: 'app_test_stove',
        kind: 'stove',
        name: '4-Burner Gas Stove',
        widthMm: 740,
        depthMm: 500,
        heightMm: 80,
        posX: 2500,
        posY: 100,
        posZ: 860,
        rotation: 0
      }
    ]
  })
};
const placedSyncedLayout = computeStudioApplianceLayout(designWithPlacedStove, DEFAULT_STUDIO_APPLIANCES, true);
assert.strictEqual(placedSyncedLayout.stoveCabId, null, 'Explicitly placed stove suppresses auto-assigned cabinet stove');
const studioStoves = placedSyncedLayout.placements.filter((p) => p.type === 'stove');
assert.strictEqual(studioStoves.length, 1, 'Exactly 1 stove rendered (no duplicate)');
assert.strictEqual(studioStoves[0].isPlacedAppliance, true);
assert.strictEqual(studioStoves[0].applianceId, 'app_test_stove');
console.log('✓ Explicit 2D/3D placed appliance sync verified inside Realistic Studio layout');

// 9. EMPTY_STUDIO_APPLIANCES (default Realistic Studio state) MUST NOT auto-add extra appliances
const cleanDesign = {
  roomWidthMm: 4500,
  roomLengthMm: 3600,
  roomHeightMm: 2800,
  cabinets: [
    { id: 501, cabinetType: 'BASE', widthMm: 800, depthMm: 600, heightMm: 860, posX: 1200, posY: 0, posZ: 0 },
    { id: 502, cabinetType: 'HOB_BASE', widthMm: 900, depthMm: 600, heightMm: 860, posX: 2000, posY: 0, posZ: 0 }
  ],
  layoutDataJson: JSON.stringify({
    appliances: [
      {
        id: 'app_user_af',
        kind: 'airFryer',
        name: 'Digital Air Fryer',
        widthMm: 280,
        depthMm: 280,
        heightMm: 330,
        posX: 1400,
        posY: 150,
        posZ: 860,
        rotation: 0
      }
    ]
  })
};
const noExtrasLayout = computeStudioApplianceLayout(cleanDesign, EMPTY_STUDIO_APPLIANCES, true);
assert.strictEqual(noExtrasLayout.dishwasherCabId, null, 'No unrequested dishwasher hijacks base cabinet');
assert.strictEqual(noExtrasLayout.ovenTallCabId, null, 'No unrequested tall oven');
assert.strictEqual(noExtrasLayout.underCounterOvenCabId, null, 'No unrequested under-counter oven');
assert.strictEqual(noExtrasLayout.stoveCabId, 502, 'Explicit HOB_BASE retains its cooktop');
assert.strictEqual(noExtrasLayout.placements.length, 1, 'Only user-placed Air Fryer renders, ZERO extra appliances or consoles');
assert.strictEqual(noExtrasLayout.placements[0].applianceId, 'app_user_af');
console.log('✓ Zero unrequested extra appliances verified in Realistic Studio default mode');

console.log('\nALL STUDIO APPLIANCE LAYOUT TESTS PASSED SUCCESSFULLY!');
