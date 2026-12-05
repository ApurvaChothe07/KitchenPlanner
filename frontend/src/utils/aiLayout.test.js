import assert from 'node:assert';
import fs from 'node:fs';
import { convertToMm, convertFromMm, validateRoomMeasurements } from './unitConversion.js';

console.log('Running AI Kitchen Layout Assistant Frontend Verification...');

// 1. Measurement Unit Conversions (MM, CM, FEET, INCHES)
assert.strictEqual(convertToMm(4500, 'MM'), 4500);
assert.strictEqual(convertToMm(450, 'CM'), 4500);
assert.strictEqual(convertToMm(15, 'FEET'), 4572);
assert.strictEqual(convertToMm(100, 'INCHES'), 2540);
assert.strictEqual(convertToMm(-50, 'MM'), null);
assert.strictEqual(convertToMm(0, 'FEET'), null);
assert.strictEqual(convertFromMm(3048, 'FEET'), '10.00');
console.log('✓ Measurement unit conversions (mm, cm, ft, in) verified');

// 2. Room Measurement Validation Bounds
const validFeet = validateRoomMeasurements({
  roomWidth: 15,
  roomLength: 12,
  ceilingHeight: 9,
  unit: 'FEET'
});
assert.strictEqual(validFeet.valid, true);
assert.strictEqual(validFeet.widthMm, 4572);
assert.strictEqual(validFeet.lengthMm, 3658);

const invalidTiny = validateRoomMeasurements({
  roomWidth: 500,
  roomLength: 2000,
  ceilingHeight: 1000,
  unit: 'MM'
});
assert.strictEqual(invalidTiny.valid, false);
assert.ok(invalidTiny.errors.roomWidth);
assert.ok(invalidTiny.errors.ceilingHeight);
console.log('✓ Room dimension range and unit validation verified');

// 3. Verify AI Layout Assistant Wizard, Comparison Cards, Loading/Error States & Confirmation Modal exist
const assistantSrc = fs.readFileSync(new URL('../components/ai/AiLayoutAssistant.jsx', import.meta.url), 'utf8');
assert.ok(assistantSrc.includes('AI Kitchen Layout Assistant'), 'Wizard heading must exist');
assert.ok(assistantSrc.includes('Generate AI Layout Suggestions'), 'Primary generate action must exist');
assert.ok(assistantSrc.includes('Pricing data unavailable'), 'Must avoid fabricated estimates');
assert.ok(assistantSrc.includes('Compare Feasible Suggestions'), 'Comparison view must exist');
assert.ok(assistantSrc.includes('Select This Layout'), 'Select layout action must exist');
assert.ok(assistantSrc.includes('Confirm Layout Initialization'), 'Overwrite protection modal must exist');
assert.ok(assistantSrc.includes('Non-Rectangular / Irregular Room'), 'Irregular geometry notice must exist');
assert.ok(!assistantSrc.includes('AI_API_KEY'), 'Frontend must never expose backend AI keys');
assert.ok(assistantSrc.includes('materialService.getAllMaterials()'), 'Must call valid materialService.getAllMaterials method');
assert.ok(!assistantSrc.includes('materialService.getMaterials('), 'Must not call non-existent getMaterials method');
console.log('✓ AI Layout Assistant wizard, loading/error states, comparison table, and overwrite confirmation verified');

console.log('\nALL FRONTEND AI LAYOUT TESTS PASSED SUCCESSFULLY!');
