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
console.log('\nALL APPLIANCE HELPER TESTS PASSED SUCCESSFULLY!');
