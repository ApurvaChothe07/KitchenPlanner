import assert from 'assert';
import {
  APPLIANCE_CATALOG,
  getDesignAppliances,
  withDesignAppliances,
  createPlacedAppliance,
  findSupportingBaseHeightMm,
  getAppliance3DTransform,
  from3DCoordinatesForAppliance
} from './applianceHelpers.js';
import { isCabinetColliding } from './coordinates.js';
import {
  generateLayoutCabinets,
  autoArrangeLayoutAndAppliances,
  generateAestheticReferenceKitchen,
  buildLayoutSignature
} from './layoutTemplates.js';

console.log('Running Appliance Helpers & 2D/3D Sync Unit Tests...');

assert.strictEqual(APPLIANCE_CATALOG.length, 7, 'Catalog must expose all 7 kitchen appliances');

const sampleDesign = {
  roomWidthMm: 4500,
  roomLengthMm: 3600,
  roomHeightMm: 2800,
  layoutDataJson: JSON.stringify({ roomNotes: 'existing metadata' }),
  cabinets: [
    {
      id: 1,
      cabinetType: 'BASE',
      widthMm: 900,
      depthMm: 600,
      heightMm: 860,
      posX: 500,
      posY: 0,
      posZ: 0,
      rotation: 0
    }
  ]
};

// 1. Auto-snap countertop appliance elevation when dropped over base cabinet
const droppedStove = createPlacedAppliance(
  'stove',
  { posX: 550, posY: 50 },
  sampleDesign
);
assert.strictEqual(droppedStove.posZ, 860, 'Dropped stove snaps to supporting base cabinet height');

// 2. Floor appliance stays on floor (posZ = 0)
const droppedFridge = createPlacedAppliance(
  'fridge',
  { posX: 2000, posY: 0 },
  sampleDesign
);
assert.strictEqual(droppedFridge.posZ, 0, 'Dropped fridge defaults to floor level (0mm)');

// 3. Round-trip storage in layoutDataJson preserves existing keys
const updatedDesign = withDesignAppliances(sampleDesign, [droppedStove, droppedFridge]);
const parsedMeta = JSON.parse(updatedDesign.layoutDataJson);
assert.strictEqual(parsedMeta.roomNotes, 'existing metadata', 'Existing layout metadata preserved');
assert.strictEqual(getDesignAppliances(updatedDesign).length, 2);

// 4. 3D <-> 2D coordinate transform round-trip preserves countertop elevation
const tr = getAppliance3DTransform(droppedStove, 4500, 3600);
assert.ok(Math.abs(tr.anchorPosition[1] - 0.86) < 0.001, 'Bottom-anchored stove renders at 0.86m');
const backToMm = from3DCoordinatesForAppliance(
  tr.anchorPosition[0] + 0.25,
  tr.anchorPosition[1],
  tr.anchorPosition[2] + 0.1,
  droppedStove,
  4500,
  3600,
  2800,
  true,
  50
);
assert.strictEqual(backToMm.posX, droppedStove.posX + 250);
assert.strictEqual(backToMm.posY, droppedStove.posY + 100);
assert.strictEqual(backToMm.posZ, 860);

// 5. Supporting base detection helper
assert.strictEqual(
  findSupportingBaseHeightMm(550, 50, 740, 500, 0, sampleDesign.cabinets),
  860
);
assert.strictEqual(
  findSupportingBaseHeightMm(3000, 2000, 740, 500, 0, sampleDesign.cabinets),
  null
);

console.log('✓ Appliance catalog, metadata serialization, countertop snapping, and 2D<->3D roundtrip verified');

// 6. Auto-Arrange must resolve overlapping appliances across all 5 layouts AND empty rooms
const overlappingAll7 = APPLIANCE_CATALOG.map((spec, idx) => ({
  ...createPlacedAppliance(spec, { posX: 0, posY: 0 }, sampleDesign),
  id: `overlap_${idx}`
}));

['STRAIGHT', 'L_SHAPED', 'U_SHAPED', 'PARALLEL', 'ISLAND'].forEach((layout) => {
  const starters = generateLayoutCabinets(layout, 4500, 3600, 2800);
  const { cabinets: arrCabs, appliances: arrApps } = autoArrangeLayoutAndAppliances(
    starters,
    overlappingAll7,
    layout,
    4500,
    3600,
    2800
  );
  assert.strictEqual(arrApps.length, 7, `All 7 appliances preserved in ${layout}`);

  const appBoxes = arrApps.map((a) => ({
    id: a.id,
    cabinetType: a.kind === 'chimney' ? 'WALL' : 'BASE',
    widthMm: a.widthMm,
    depthMm: a.depthMm,
    heightMm: a.heightMm,
    posX: a.posX,
    posY: a.posY,
    posZ: a.posZ || 0,
    rotation: a.rotation || 0
  }));

  for (let i = 0; i < appBoxes.length; i++) {
    for (let j = i + 1; j < appBoxes.length; j++) {
      assert.strictEqual(
        isCabinetColliding(appBoxes[i], appBoxes[j]),
        false,
        `Appliances ${arrApps[i].kind} and ${arrApps[j].kind} must not overlap after Auto-Arrange in ${layout}`
      );
    }
    arrCabs.forEach((cab) => {
      assert.strictEqual(
        isCabinetColliding(appBoxes[i], cab),
        false,
        `Appliance ${arrApps[i].kind} must not collide with cabinet ${cab.cabinetType} in ${layout}`
      );
    });
  }
});

// Empty room with 7 stacked appliances -> zero overlaps after Auto-Arrange
const { appliances: emptyRoomApps } = autoArrangeLayoutAndAppliances(
  [],
  overlappingAll7,
  'L_SHAPED',
  4500,
  3600,
  2800
);
const emptyBoxes = emptyRoomApps.map((a) => ({
  id: a.id,
  cabinetType: a.kind === 'chimney' ? 'WALL' : 'BASE',
  widthMm: a.widthMm,
  depthMm: a.depthMm,
  heightMm: a.heightMm,
  posX: a.posX,
  posY: a.posY,
  posZ: a.posZ || 0,
  rotation: a.rotation || 0
}));
for (let i = 0; i < emptyBoxes.length; i++) {
  for (let j = i + 1; j < emptyBoxes.length; j++) {
    assert.strictEqual(
      isCabinetColliding(emptyBoxes[i], emptyBoxes[j]),
      false,
      `Empty-room auto-arranged ${emptyRoomApps[i].kind} & ${emptyRoomApps[j].kind} must not overlap`
    );
  }
}
console.log('✓ Zero-overlap Auto-Arrange verified for all 7 appliances across all 5 layouts and empty rooms');

// 7. Reference Aesthetic Kitchen Layout must have zero overlaps across standard & compact rooms
[
  [4500, 3600, 2800],
  [3300, 3000, 2700]
].forEach(([rw, rl, rh]) => {
  const ref = generateAestheticReferenceKitchen(rw, rl, rh);
  assert.strictEqual(ref.layoutType, 'L_SHAPED');
  assert.ok(ref.cabinets.length >= 10, 'Reference layout includes full base & upper composition');
  assert.ok(ref.appliances.some((a) => a.kind === 'stove'), 'Includes centered stove');
  assert.ok(ref.appliances.some((a) => a.kind === 'chimney' && a.chimneyStyle === 'T_SHAPE'), 'Includes slim T-shape chimney');
  assert.ok(ref.appliances.some((a) => a.kind === 'airFryer'), 'Includes countertop air fryer');

  for (let i = 0; i < ref.cabinets.length; i++) {
    for (let j = i + 1; j < ref.cabinets.length; j++) {
      assert.strictEqual(
        isCabinetColliding(ref.cabinets[i], ref.cabinets[j]),
        false,
        `Reference cabinets ${ref.cabinets[i].cabinetType} and ${ref.cabinets[j].cabinetType} must not overlap in ${rw}x${rl}`
      );
    }
  }
});
console.log('✓ Reference Aesthetic Kitchen layout integrity and zero-collision verified');

// 8. Sequential Auto-Arrange clicks generate distinct non-overlapping arrangements
['STRAIGHT', 'L_SHAPED', 'U_SHAPED', 'PARALLEL', 'ISLAND'].forEach((layout) => {
  let curCabs = generateLayoutCabinets(layout, 4500, 3600, 2800);
  let curApps = overlappingAll7.map((a) => ({ ...a }));
  const seenSigs = new Set([buildLayoutSignature(curCabs, curApps)]);

  for (let clickSeed = 1; clickSeed <= 4; clickSeed++) {
    const next = autoArrangeLayoutAndAppliances(
      curCabs,
      curApps,
      layout,
      4500,
      3600,
      2800,
      clickSeed
    );
    const sig = buildLayoutSignature(next.cabinets, next.appliances);
    assert.strictEqual(
      sig !== buildLayoutSignature(curCabs, curApps),
      true,
      `Auto-Arrange click ${clickSeed} in ${layout} must differ from previous arrangement`
    );
    seenSigs.add(sig);
    curCabs = next.cabinets;
    curApps = next.appliances;

    // Zero collisions between any cabinets on every variation click
    for (let i = 0; i < curCabs.length; i++) {
      for (let j = i + 1; j < curCabs.length; j++) {
        assert.strictEqual(
          isCabinetColliding(curCabs[i], curCabs[j]),
          false,
          `Variation click ${clickSeed} in ${layout} must not collide cabinets`
        );
      }
    }
  }
  assert.ok(seenSigs.size >= 3, `Expected multiple distinct variations for ${layout}, got ${seenSigs.size}`);
});
console.log('✓ Distinct multi-click Auto-Arrange variations with zero collisions verified across all 5 layouts');
console.log('\nALL APPLIANCE HELPER TESTS PASSED SUCCESSFULLY!');
