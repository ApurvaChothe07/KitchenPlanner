import assert from 'node:assert';
import {
  QUOTATION_TIERS,
  analyzeDesignForQuotation,
  buildMainQuotationSheet,
  buildUnitBreakdownSheet,
  buildKitchenLineArtSvg,
  createEmptyQuotationRow,
  createEmptyUnitSubItem,
  createEmptyUnitBlock,
  recomputeUnitBreakdownTotals
} from './quotationStructure.js';

console.log('Running Indian Modular Kitchen Quotation Structure Verification...');

const sampleDesign = {
  id: 1,
  name: 'Modern L Kitchen',
  layoutType: 'L_SHAPED',
  cabinets: [
    { cabinetType: 'TWO_DRAWER_BASE', widthMm: 600, depthMm: 600, heightMm: 860, shutterMaterial: 'ACRYLIC' },
    { cabinetType: 'ONE_DRAWER_BASE', widthMm: 600, depthMm: 600, heightMm: 860, shutterMaterial: 'LAMINATE' },
    { cabinetType: 'CORNER', widthMm: 900, depthMm: 900, heightMm: 860, shutterMaterial: 'LAMINATE' },
    { cabinetType: 'DOUBLE_DOOR_WALL', widthMm: 900, depthMm: 350, heightMm: 720, shutterMaterial: 'GLASS' },
    { cabinetType: 'TALL', widthMm: 600, depthMm: 600, heightMm: 2100, shutterMaterial: 'ROLLING_SHUTTER', notes: '[rollingCombo:3_DRAWER] [rollingColor:BLACK]' },
    { cabinetType: 'TALL', widthMm: 600, depthMm: 600, heightMm: 2100, shutterMaterial: 'ACRYLIC' }
  ]
};

// 1. Design analysis counts
const stats = analyzeDesignForQuotation(sampleDesign);
assert.strictEqual(stats.cabinetCount, 6);
assert.strictEqual(stats.hasCorner, true);
assert.strictEqual(stats.rollingCount, 1);
assert.strictEqual(stats.glassCount, 1);
assert.ok(stats.effectiveShutterSqft > 0);

// 2. SLEEK & ONYX & HETTICH & HAFELE structures
['SLEEK', 'ONYX', 'HETTICH', 'HAFELE'].forEach((tierId) => {
  const sheet = buildMainQuotationSheet(sampleDesign, { tierId });
  assert.strictEqual(sheet.columnHeader, QUOTATION_TIERS[tierId].label);
  assert.strictEqual(sheet.isStainlessSteel, false);
  const sum = sheet.rows.reduce((s, r) => s + r.amount, 0);
  assert.strictEqual(sheet.totalAmount, sum);
  assert.ok(sheet.rows.some((r) => r.particular.includes('Plain Drawer')));
  assert.ok(sheet.rows.some((r) => r.particular.includes('Handle')));
  assert.ok(sheet.rows.some((r) => r.particular.includes('PVC Rolling Shutter')));
  assert.ok(sheet.notes.length >= 2);
});

// SLEEK includes PVC Base & Back
const sleekSheet = buildMainQuotationSheet(sampleDesign, { tierId: 'SLEEK', shutterFinish: 'LAMINATE' });
assert.ok(sleekSheet.rows.some((r) => r.particular === 'PVC Base & Back'));
assert.ok(sleekSheet.notes.some((n) => n.includes('Acrylic Glass Shutters')));

// 3. STAINLESS_STEEL basket + channel + fitting structure
const ssSheet = buildMainQuotationSheet(sampleDesign, { tierId: 'STAINLESS_STEEL' });
assert.strictEqual(ssSheet.isStainlessSteel, true);
assert.ok(ssSheet.basketFittingTotal > 0);
assert.ok(ssSheet.totalAmount > ssSheet.basketFittingTotal);
assert.ok(ssSheet.basketSection.some((r) => r.particular.includes('24" Tele')));

// 4. Page 2 Unit-by-Unit breakdown sheet
const breakdown = buildUnitBreakdownSheet(sampleDesign, { tierId: 'ONYX' });
assert.ok(breakdown.units.length >= 3);
assert.ok(breakdown.units.some((u) => u.title.includes('WALLCABINATE')));
assert.ok(breakdown.units.some((u) => u.title === 'PANTRY UNIT'));
assert.ok(breakdown.units.some((u) => u.title === 'ROLLING SHUTTER'));
const unitSum = breakdown.units.reduce((s, u) => s + u.subtotal, 0);
assert.strictEqual(breakdown.grandTotal, unitSum);

// 5. Line-art SVG renders cleanly for all layout shapes
['L_SHAPED', 'U_SHAPED', 'STRAIGHT'].forEach((layoutType) => {
  const svg = buildKitchenLineArtSvg({ ...sampleDesign, layoutType });
  assert.ok(svg.startsWith('<svg') && svg.includes('</svg>'));
});

// 6. Editable row & unit helpers recompute subtotals & grand totals accurately
const addedRow = createEmptyQuotationRow(sleekSheet.rows);
assert.strictEqual(addedRow.srNo, `${sleekSheet.rows.length + 1})`);
const newUnit = createEmptyUnitBlock(breakdown.units, 'ACRYLIC_GLASS');
assert.strictEqual(newUnit.srNo, `${breakdown.units.length + 1})`);
newUnit.items.push(createEmptyUnitSubItem(newUnit.items));
newUnit.items[0].amount = 12000;
newUnit.items[newUnit.items.length - 1].amount = 3000;
const recomputed = recomputeUnitBreakdownTotals([...breakdown.units, newUnit]);
assert.strictEqual(recomputed.units[recomputed.units.length - 1].subtotal, 15000);
assert.strictEqual(recomputed.grandTotal, breakdown.grandTotal + 15000);

console.log('ALL QUOTATION STRUCTURE TESTS PASSED SUCCESSFULLY!');
