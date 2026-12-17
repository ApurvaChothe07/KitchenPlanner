import {
  isBaseCabinetType,
  isWallElevatedType,
  isTallCabinetType,
  isRollingShutterCabinet,
  isRollingComboCabinet,
  isMeshDrawerCabinet,
  isGlassDoorCabinet,
  getCabinetHandleType,
  getTallApplianceType,
  isChimneyWallCabinet
} from './coordinates.js';

export const QUOTATION_TIERS = {
  ONYX: {
    id: 'ONYX',
    label: 'ONYX',
    subtitle: 'Modular Hardware System',
    plainDrawerRate: 4000,
    singleDrawerRate: 4500,
    pulloutRate: 8000,
    cornerRate: 15000,
    handleRate: 300,
    laminateRatePerSqft: 550,
    acrylicRatePerSqft: 1100,
    paymentTerms: '60% Advance, 30% Before Delivery, 10% After Fitting.',
    deliveryTerms: 'Delivery within 2 to 3 weeks After Confirmation.'
  },
  SLEEK: {
    id: 'SLEEK',
    label: 'SLEEK',
    subtitle: 'Asian Paints Sleek System',
    plainDrawerRate: 3650,
    singleDrawerRate: 4300,
    pulloutRate: 9500,
    cornerRate: 15000,
    handleRate: 300,
    laminateRatePerSqft: 550,
    acrylicRatePerSqft: 1150,
    includePvcBaseBack: true,
    paymentTerms: '70% Amount Advance & Balance After Fitting',
    deliveryTerms: 'Delivery within 2 to 3 weeks'
  },
  HETTICH: {
    id: 'HETTICH',
    label: 'HETTICH',
    subtitle: 'German Soft-Close Hardware',
    plainDrawerRate: 6850,
    singleDrawerRate: 7850,
    pulloutRate: 13000,
    cornerRate: 25000,
    handleRate: 300,
    laminateRatePerSqft: 550,
    acrylicRatePerSqft: 1100,
    paymentTerms: '60% Advance, 30% Before Delivery, 10% After Fitting.',
    deliveryTerms: 'Delivery within 2 to 3 weeks After Confirmation.'
  },
  HAFELE: {
    id: 'HAFELE',
    label: 'HAFELE',
    subtitle: 'Premium Architectural Hardware',
    plainDrawerRate: 8000,
    singleDrawerRate: 8620,
    pulloutRate: 15000,
    cornerRate: 25000,
    handleRate: 300,
    laminateRatePerSqft: 550,
    acrylicRatePerSqft: 1100,
    paymentTerms: '60% Advance, 30% Before Delivery, 10% After Fitting.',
    deliveryTerms: 'Delivery within 2 to 3 weeks After Confirmation.'
  },
  STAINLESS_STEEL: {
    id: 'STAINLESS_STEEL',
    label: 'STAINLESS STEEL',
    subtitle: 'SS Wire Baskets & Telescopic Channels',
    handleRate: 150,
    laminateRatePerSqft: 550,
    acrylicRatePerSqft: 1100,
    paymentTerms: '60% Advance, 30% Before Delivery, 10% After Fitting.',
    deliveryTerms: 'Delivery within 2 to 3 weeks After Confirmation.'
  }
};

export const VENDOR_PRESETS = [
  {
    id: 'KITCHENCRAFT',
    name: 'KITCHENCRAFT STUDIO',
    tagline: 'Modular Kitchens & Interior Solutions',
    addressLine1: 'Architectural CAD & Cost Estimation Platform',
    addressLine2: 'Precision Modular Hardware & Carcass Engineering',
    phone: ''
  },
  {
    id: 'VD_KITCHEN',
    name: 'VD KITCHEN WEAR',
    tagline: 'Modular Kitchen & Hardware Specialists',
    addressLine1: 'Rokade Galli, Power House Road Vita',
    addressLine2: 'Tal. Khanapur, Dist. Sangli 415311',
    phone: '7507352525'
  },
  {
    id: 'THE_KITCHEN_STUDIO',
    name: 'THE KITCHEN STUDIO',
    tagline: 'Bespoke Modular Kitchens',
    addressLine1: 'Custom Sleek & Architectural Kitchens',
    addressLine2: '',
    phone: ''
  }
];

const MM2_TO_SQFT = 92903.04;

const roundTo50 = (val) => Math.max(0, Math.round(val / 50) * 50);

const getCabinetTypeUpper = (cab) => String(cab?.cabinetType || '').toUpperCase();

/**
 * Inspect a design's cabinets and compute real geometric/component counts
 * matching Indian modular kitchen quotation structures.
 */
export const analyzeDesignForQuotation = (design) => {
  const cabinets = Array.isArray(design?.cabinets) ? design.cabinets : [];
  const layoutType = String(design?.layoutType || 'L_SHAPED').toUpperCase();

  let baseCount = 0;
  let wallCount = 0;
  let tallCount = 0;
  let twoDrawerCount = 0;
  let singleDrawerCount = 0;
  let multiDrawerCount = 0;
  let cornerCount = 0;
  let rollingCount = 0;
  let wickerCount = 0;
  let glassCount = 0;
  let handleUnits = 0;
  let gProfileWidthMm = 0;
  let acrylicShutterCount = 0;
  let shutterAreaSqft = 0;
  let carcassLengthMm = 0;

  cabinets.forEach((cab) => {
    const type = getCabinetTypeUpper(cab);
    const w = Number(cab.widthMm) || 600;
    const h = Number(cab.heightMm) || 860;
    const areaSqft = (w * h) / MM2_TO_SQFT;
    shutterAreaSqft += areaSqft;

    const shutterMat = String(cab.shutterMaterial || '').toUpperCase();
    const isGlass = isGlassDoorCabinet(cab) || type.includes('GLASS');
    const isRolling =
      isRollingShutterCabinet(cab) || isRollingComboCabinet(cab) || type.includes('ROLLING');
    const isMesh = isMeshDrawerCabinet(cab) || type.includes('MESH') || type.includes('WICKER');

    if (shutterMat.includes('ACRYLIC') || isGlass) {
      acrylicShutterCount += 1;
    }

    const handleType = getCabinetHandleType(cab);
    if (handleType === 'G_PROFILE') {
      gProfileWidthMm += w;
    }

    if (isBaseCabinetType(type) || type === 'CORNER' || type === 'L_CORNER') {
      baseCount += 1;
      carcassLengthMm += w;
    } else if (isWallElevatedType(type) || type.startsWith('WALL')) {
      wallCount += 1;
      carcassLengthMm += Math.round(w * 0.75);
    } else if (isTallCabinetType(type) || isRolling) {
      tallCount += 1;
      carcassLengthMm += Math.round(w * 1.4);
    }

    if (type.includes('CORNER')) {
      cornerCount += 1;
      handleUnits += 2;
    } else if (type.includes('TWO_DRAWER')) {
      twoDrawerCount += 1;
      handleUnits += 2;
    } else if (type.includes('ONE_DRAWER')) {
      singleDrawerCount += 1;
      handleUnits += 1;
    } else if (isRollingComboCabinet(cab) || type === 'ROLLING_SHUTTER_COMBO') {
      rollingCount += 1;
      multiDrawerCount += 1;
      handleUnits += 3;
    } else if (isRolling) {
      rollingCount += 1;
      handleUnits += 1;
    } else if (isMesh) {
      wickerCount += 1;
      handleUnits += 2;
    } else if (type.includes('DRAWER')) {
      multiDrawerCount += 1;
      handleUnits += 3;
    } else if (type.includes('DOUBLE') || w >= 750) {
      handleUnits += 2;
    } else if (!type.includes('OPEN') && !isChimneyWallCabinet(cab)) {
      handleUnits += 1;
    }

    if (isGlass) {
      glassCount += 1;
    }
  });

  // Fallback sensible counts when a brand-new design has 0 cabinets placed yet
  const effectiveShutterSqft = cabinets.length > 0 ? Math.max(12, Math.round(shutterAreaSqft)) : 28;
  const plainDrawerNos = cabinets.length > 0
    ? Math.max(twoDrawerCount > 0 ? twoDrawerCount : 1, Math.min(4, Math.max(2, Math.ceil(baseCount / 2))))
    : 2;
  const singleDrawerNos = cabinets.length > 0
    ? Math.max(singleDrawerCount + multiDrawerCount * 2, Math.max(2, baseCount))
    : 3;
  const effectiveHandles = cabinets.length > 0 ? Math.max(8, handleUnits) : 18;
  const hasCorner = cornerCount > 0 || layoutType === 'L_SHAPED' || layoutType === 'U_SHAPED';
  const gProfileFeet = Math.round(gProfileWidthMm / 304.8);
  const preferAcrylic = acrylicShutterCount > 0 && acrylicShutterCount >= cabinets.length / 3;

  return {
    cabinetCount: cabinets.length,
    baseCount,
    wallCount,
    tallCount,
    cornerCount,
    rollingCount,
    wickerCount,
    glassCount,
    hasCorner,
    plainDrawerNos,
    singleDrawerNos,
    effectiveShutterSqft,
    effectiveHandles,
    gProfileFeet,
    preferAcrylic,
    carcassLengthMm,
    layoutType
  };
};

/**
 * Build Page 1 Main Kitchen Quotation Sheet matching the reference
 * `SR.No. | PARTICULARS | <TIER>` layout (SLEEK, ONYX, HETTICH, HAFELE, or STAINLESS_STEEL).
 */
export const buildMainQuotationSheet = (design, options = {}) => {
  const tierKey = QUOTATION_TIERS[options.tierId] ? options.tierId : 'ONYX';
  const tier = QUOTATION_TIERS[tierKey];
  const stats = analyzeDesignForQuotation(design);

  const shutterFinish =
    options.shutterFinish === 'LAMINATE' || options.shutterFinish === 'ACRYLIC_GLASS'
      ? options.shutterFinish
      : stats.preferAcrylic
        ? 'ACRYLIC_GLASS'
        : 'LAMINATE';

  const includeCornerUnit = options.includeCornerUnit ?? stats.hasCorner;
  const includePullout = options.includePullout ?? true;
  const pulloutQty = Math.max(1, Number(options.pulloutQty) || (stats.baseCount >= 5 ? 2 : 1));

  // Stainless Steel Wire Basket + Channel Structure (matches reference q_06, q_19, q_30)
  if (tierKey === 'STAINLESS_STEEL') {
    const plainBasketCount = Math.max(2, stats.singleDrawerNos);
    const tele24Count = Math.max(3, stats.plainDrawerNos + 1);
    const tele20Count = Math.max(1, Math.min(5, Math.floor(plainBasketCount / 2)));

    const basketSection = [
      { srNo: '1)', subLabel: 'a)', particular: 'Detergent Rack', amount: 650, section: 'BASKET' },
      { srNo: '2)', subLabel: 'a)', particular: 'Dustbin Holder', amount: 350, section: 'BASKET' },
      { srNo: '3)', subLabel: 'a)', particular: 'Cup & Saucer', amount: 1740, section: 'BASKET' },
      { srNo: '', subLabel: 'b)', particular: 'Thali Basket', amount: 1995, section: 'BASKET' },
      { srNo: '4)', subLabel: 'a)', particular: 'Perforated Cutlery', amount: 3060, section: 'BASKET' },
      { srNo: '', subLabel: 'b)', particular: 'Plain Basket (1st)', amount: 1630, section: 'BASKET' },
      { srNo: '', subLabel: 'c)', particular: 'Plain Basket (2nd)', amount: 1955, section: 'BASKET' },
      {
        srNo: '5)',
        subLabel: 'a)',
        particular: `${String(plainBasketCount).padStart(2, '0')} Plain Baskets`,
        amount: plainBasketCount * 1650,
        section: 'BASKET'
      },
      ...(includePullout
        ? [{ srNo: '6)', subLabel: 'a)', particular: `Multipurpose Pullout ${String(pulloutQty).padStart(2, '0')} nos.`, amount: pulloutQty * 2250, section: 'BASKET' }]
        : []),
      { srNo: '', subLabel: '', particular: 'Channel (tele.)', amount: null, isHeader: true, section: 'BASKET' },
      {
        srNo: '',
        subLabel: '',
        particular: `24" Tele (${String(tele24Count).padStart(2, '0')} nos. X 500/-)`,
        amount: tele24Count * 500,
        section: 'BASKET'
      },
      {
        srNo: '',
        subLabel: '',
        particular: `20" Tele (${String(tele20Count).padStart(2, '0')} nos. X 400/-)`,
        amount: tele20Count * 400,
        section: 'BASKET'
      }
    ];

    const basketFittingTotal = basketSection.reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
    const shutterRate = shutterFinish === 'ACRYLIC_GLASS' ? tier.acrylicRatePerSqft : tier.laminateRatePerSqft;
    const shutterLabel = shutterFinish === 'ACRYLIC_GLASS' ? 'Acrylic Glass shutter' : 'Laminate shutter';
    const shutterAmount = stats.effectiveShutterSqft * shutterRate;
    const handleAmount = stats.effectiveHandles * tier.handleRate;
    const battonSupport = roundTo50(1900 + stats.effectiveShutterSqft * 75);
    const fittingCharges = roundTo50(2200 + stats.effectiveShutterSqft * 85);

    const fittingSection = [
      {
        srNo: '',
        subLabel: 'a)',
        particular: `${shutterLabel} ${stats.effectiveShutterSqft} sq.ft. X ${shutterRate}/-`,
        amount: shutterAmount,
        section: 'FITTING'
      },
      {
        srNo: '',
        subLabel: 'b)',
        particular: `Handle ${String(stats.effectiveHandles).padStart(2, '0')} nos. X ${tier.handleRate}/-`,
        amount: handleAmount,
        section: 'FITTING'
      },
      { srNo: '', subLabel: 'c)', particular: 'Batton support', amount: battonSupport, section: 'FITTING' },
      { srNo: '', subLabel: 'd)', particular: 'Fitting charges', amount: fittingCharges, section: 'FITTING' }
    ];

    const totalAmount =
      basketFittingTotal + fittingSection.reduce((sum, row) => sum + (Number(row.amount) || 0), 0);

    const notes = [
      `1) Payment Terms: ${tier.paymentTerms}`,
      `2) ${tier.deliveryTerms}`
    ];
    if (stats.gProfileFeet > 0) {
      notes.push(`3) G Profile Handle ${stats.gProfileFeet} feet X 300/- = ${stats.gProfileFeet * 300}/-`);
    }

    return {
      tierKey,
      columnHeader: tier.label,
      shutterFinish,
      isStainlessSteel: true,
      basketSection,
      basketFittingTotal,
      fittingSection,
      rows: [...basketSection, ...fittingSection],
      totalAmount,
      notes,
      stats
    };
  }

  // Branded Tandem System Quotations: SLEEK, ONYX, HETTICH, HAFELE
  const rows = [];
  let idx = 1;
  const pushRow = (particular, amount) => {
    rows.push({
      srNo: `${idx++})`,
      particular,
      amount: Math.round(amount)
    });
  };

  pushRow(
    `Plain Drawer ${String(stats.plainDrawerNos).padStart(2, '0')} nos. X ${tier.plainDrawerRate}/-`,
    stats.plainDrawerNos * tier.plainDrawerRate
  );
  pushRow(
    `Plain Drawer with single ${String(stats.singleDrawerNos).padStart(2, '0')} nos. X ${tier.singleDrawerRate}/-`,
    stats.singleDrawerNos * tier.singleDrawerRate
  );

  if (tier.includePvcBaseBack) {
    const pvcBaseAmount = roundTo50(4500 + stats.effectiveShutterSqft * 150);
    pushRow('PVC Base & Back', pvcBaseAmount);
  }

  if (includePullout) {
    pushRow(
      `Multipurpose Pullout ${String(pulloutQty).padStart(2, '0')} nos.`,
      pulloutQty * tier.pulloutRate
    );
  }

  if (includeCornerUnit) {
    const cornerLabel =
      tierKey === 'HAFELE' || tierKey === 'HETTICH'
        ? 'Corner Unit (SLEEK / Magic)'
        : 'Swing Corner Unit';
    pushRow(cornerLabel, tier.cornerRate);
  }

  const shutterRate = shutterFinish === 'ACRYLIC_GLASS' ? tier.acrylicRatePerSqft : tier.laminateRatePerSqft;
  const shutterAmount = stats.effectiveShutterSqft * shutterRate;
  const shutterTitle = shutterFinish === 'ACRYLIC_GLASS' ? 'ACRYLIC GLASS Shutter' : 'LAMINATE Shutter';
  pushRow(`${shutterTitle} ${stats.effectiveShutterSqft} sq.ft`, shutterAmount);

  pushRow(
    `Handle ${String(stats.effectiveHandles).padStart(2, '0')} nos X ${tier.handleRate}/-`,
    stats.effectiveHandles * tier.handleRate
  );

  const accessorySetCount = Math.max(1, Math.round(stats.effectiveShutterSqft / 35));
  pushRow(accessorySetCount > 1 ? `PVC Cutlery ${String(accessorySetCount).padStart(2, '0')}` : 'PVC Cutlery', 1600 * accessorySetCount);
  pushRow(accessorySetCount > 1 ? `Cup & Saucer Stand ${String(accessorySetCount).padStart(2, '0')}` : 'Cup & Saucer Stand', 1250 * accessorySetCount);
  pushRow(accessorySetCount > 1 ? `Thali Stand ${String(accessorySetCount).padStart(2, '0')}` : 'Thali Stand', 1450 * accessorySetCount);

  const antiskidAmount = roundTo50(1500 + (stats.plainDrawerNos + stats.singleDrawerNos) * 200);
  pushRow('Antiskid Matt', antiskidAmount);
  pushRow('Detergent & Dustbin Holder', 1000);

  const carcaseVerticalAmount = roundTo50(3500 + stats.effectiveShutterSqft * 180);
  pushRow(
    stats.wallCount === 0 ? 'Carcase Vertical & Shelf (half)' : 'Carcase Vertical & Shelf',
    carcaseVerticalAmount
  );

  if (stats.glassCount > 0) {
    pushRow('Glass Tray Plate Tray', 1800 * stats.glassCount);
  }
  if (stats.rollingCount > 0) {
    pushRow('PVC Rolling Shutter', 15500 * stats.rollingCount);
  }
  if (stats.wickerCount > 0) {
    pushRow('Wicker Baskets', 9500 * stats.wickerCount);
  }

  const hardwareFittingAmount = roundTo50(3500 + stats.effectiveShutterSqft * 145);
  pushRow('Hardware & Fitting', hardwareFittingAmount);

  const totalAmount = rows.reduce((sum, r) => sum + r.amount, 0);

  // Reference NOTE lines (Payment terms, delivery, alternate finish/corner comparisons)
  const notes = [
    `1) Payment Terms: ${tier.paymentTerms}`,
    `2) ${tier.deliveryTerms}`
  ];

  let noteIdx = 3;
  if (shutterFinish === 'LAMINATE') {
    const acrylicAltAmount = stats.effectiveShutterSqft * tier.acrylicRatePerSqft;
    const altTotal = totalAmount - shutterAmount + acrylicAltAmount;
    notes.push(`${noteIdx++}) Acrylic Glass Shutters = ${acrylicAltAmount}/- (Total: ${altTotal}/-)`);
  }
  if (!includeCornerUnit) {
    notes.push(`${noteIdx++}) Swing Corner = 15000/- | Magic Corner = 25000/-`);
  }
  if (stats.gProfileFeet > 0) {
    notes.push(`${noteIdx++}) G Profile Handle = ${stats.gProfileFeet} feet X 300/- = ${stats.gProfileFeet * 300}/-`);
  }

  return {
    tierKey,
    columnHeader: tier.label,
    shutterFinish,
    isStainlessSteel: false,
    rows,
    totalAmount,
    notes,
    stats
  };
};

/**
 * Derive a clean human unit title for Page 2 Unit-by-Unit breakdown.
 */
const classifyCabinetToUnitGroup = (cab) => {
  const type = getCabinetTypeUpper(cab);
  if (isRollingShutterCabinet(cab) || isRollingComboCabinet(cab) || type.includes('ROLLING')) {
    return 'ROLLING SHUTTER';
  }
  if (isWallElevatedType(type) || type.startsWith('WALL')) {
    if (type.includes('CORNER')) return 'KITCHEN WALLCABINATE L CORNER';
    if (isGlassDoorCabinet(cab) || type.includes('GLASS')) return 'KITCHEN WALLCABINATE (GTPT)';
    return 'KITCHEN WALLCABINATE';
  }
  if (isTallCabinetType(type)) {
    const app = getTallApplianceType(cab);
    if (app === 'OVEN_MW') return 'OVEN UNIT';
    if (app === 'FRIDGE') return 'REFRIGERATOR UNIT';
    if (app === 'MULTI_APPLIANCE') return 'OVEN & APPLIANCE UNIT';
    return 'PANTRY UNIT';
  }
  if (isMeshDrawerCabinet(cab) || type.includes('MESH') || type.includes('WICKER')) {
    return 'WICKER / MESH UNIT';
  }
  return 'KITCHEN BASE & SERVICE COUNTER';
};

/**
 * Build Page 2 Unit-by-Unit Breakdown Sheet matching the reference
 * numbered unit cards (`1) WALLCABINATE`, `2) PANTRY UNIT`, `3) ROLLING SHUTTER`, etc.)
 * with sub-items `a) Shutter`, `b) Carcase Acrylic/Laminate`, `c) Carcase White`,
 * unit-specific fittings, `Handle`, `Hardware & Fittings`, and per-unit Subtotal.
 */
export const buildUnitBreakdownSheet = (design, options = {}) => {
  const cabinets = Array.isArray(design?.cabinets) ? design.cabinets : [];
  const tierKey = QUOTATION_TIERS[options.tierId] ? options.tierId : 'ONYX';
  const tier = QUOTATION_TIERS[tierKey];
  const stats = analyzeDesignForQuotation(design);

  const shutterFinish =
    options.shutterFinish === 'LAMINATE' || options.shutterFinish === 'ACRYLIC_GLASS'
      ? options.shutterFinish
      : stats.preferAcrylic
        ? 'ACRYLIC_GLASS'
        : 'LAMINATE';

  const shutterTitle = shutterFinish === 'ACRYLIC_GLASS' ? 'Acrylic shutter' : 'Laminate shutter';
  const carcassColorTitle = shutterFinish === 'ACRYLIC_GLASS' ? 'Carcase Acrylic' : 'Carcase Laminate';
  const shutterRate = shutterFinish === 'ACRYLIC_GLASS' ? tier.acrylicRatePerSqft : tier.laminateRatePerSqft;

  const grouped = new Map();
  cabinets.forEach((cab) => {
    const groupTitle = classifyCabinetToUnitGroup(cab);
    if (!grouped.has(groupTitle)) grouped.set(groupTitle, []);
    grouped.get(groupTitle).push(cab);
  });

  // Ensure meaningful sample structure even on a blank design
  if (grouped.size === 0) {
    grouped.set('KITCHEN WALLCABINATE', [
      { cabinetType: 'WALL', widthMm: 900, depthMm: 350, heightMm: 720, notes: '' },
      { cabinetType: 'WALL', widthMm: 900, depthMm: 350, heightMm: 720, notes: '' }
    ]);
    grouped.set('PANTRY UNIT', [
      { cabinetType: 'TALL', widthMm: 600, depthMm: 600, heightMm: 2100, notes: '' }
    ]);
  }

  const units = [];
  let srCounter = 1;

  grouped.forEach((cabs, title) => {
    const totalSqft = cabs.reduce(
      (sum, c) => sum + ((Number(c.widthMm) || 600) * (Number(c.heightMm) || 720)) / MM2_TO_SQFT,
      0
    );
    const totalDepthSqft = cabs.reduce(
      (sum, c) => sum + ((Number(c.depthMm) || 450) * (Number(c.heightMm) || 720) * 2) / MM2_TO_SQFT,
      0
    );

    const isRolling = title === 'ROLLING SHUTTER';
    const isPantry = title === 'PANTRY UNIT';
    const isGtpt = title.includes('GTPT');
    const isWicker = title.includes('WICKER');

    const shutterAmt = isRolling ? 0 : roundTo50(totalSqft * shutterRate);
    const carcaseExteriorAmt = roundTo50(totalDepthSqft * 550);
    const carcaseWhiteAmt = roundTo50(Math.max(2550, totalSqft * 480));
    const handleCount = cabs.reduce((sum, c) => sum + ((Number(c.widthMm) || 600) >= 750 ? 2 : 1), 0);
    const handleAmt = isRolling ? 0 : handleCount * (tier.handleRate || 300);
    const hardwareAmt = roundTo50(1500 + cabs.length * 1000);

    const items = [
      { code: 'a)', label: shutterTitle, amount: shutterAmt },
      { code: 'b)', label: carcassColorTitle, amount: carcaseExteriorAmt },
      { code: 'c)', label: 'Carcase White', amount: carcaseWhiteAmt }
    ];

    let nextChar = 100; // 'd'
    const nextCode = () => `${String.fromCharCode(nextChar++)})`;

    if (isGtpt) {
      items.push({ code: nextCode(), label: 'GTPT Dish Rack', amount: 3000 * cabs.length });
    }
    if (isPantry) {
      items.push({ code: nextCode(), label: 'Pantry Unit Mechanism', amount: 30000 });
    }
    if (isRolling) {
      items.push({ code: nextCode(), label: 'Rolling Shutters', amount: 15000 * cabs.length });
      if (cabs.some((c) => isRollingComboCabinet(c) || getCabinetTypeUpper(c) === 'ROLLING_SHUTTER_COMBO')) {
        items.push({ code: nextCode(), label: 'Drawer 3 nos.', amount: 5950 * 2 });
      }
    }
    if (isWicker) {
      items.push({ code: nextCode(), label: 'Wicker Baskets', amount: 9000 * cabs.length });
    }

    items.push({ code: nextCode(), label: 'Handle', amount: handleAmt });
    items.push({ code: nextCode(), label: 'Hardware & Fittings', amount: hardwareAmt });

    const subtotal = items.reduce((sum, it) => sum + it.amount, 0);
    units.push({
      srNo: `${srCounter++})`,
      title,
      moduleCount: cabs.length,
      items,
      subtotal
    });
  });

  const grandTotal = units.reduce((sum, u) => sum + u.subtotal, 0);

  return {
    tierKey,
    shutterFinish,
    units,
    grandTotal
  };
};

export const formatInrInteger = (val) => {
  const num = Math.round(Number(val) || 0);
  return new Intl.NumberFormat('en-IN').format(num);
};

/**
 * Create a new editable row for Page 1 Main Quotation Sheet.
 */
export const createEmptyQuotationRow = (existingRows = [], section = null) => {
  const rows = Array.isArray(existingRows) ? existingRows : [];
  if (section === 'BASKET' || section === 'FITTING') {
    const sectionCount = rows.filter((r) => r.section === section).length;
    return {
      srNo: section === 'BASKET' ? `${sectionCount + 1})` : '',
      subLabel: section === 'FITTING' ? `${String.fromCharCode(97 + sectionCount)})` : 'a)',
      particular: section === 'BASKET' ? 'Custom SS Basket' : 'Additional Fitting / Work',
      amount: 0,
      section
    };
  }
  const numberedCount = rows.filter((r) => !r.isHeader).length;
  return {
    srNo: `${numberedCount + 1})`,
    particular: 'Custom Kitchen Particular',
    amount: 0
  };
};

/**
 * Create a new editable sub-item inside a Page 2 Unit block.
 */
export const createEmptyUnitSubItem = (existingItems = []) => {
  const count = Array.isArray(existingItems) ? existingItems.length : 0;
  return {
    code: `${String.fromCharCode(97 + Math.min(25, count))})`,
    label: 'Custom Component',
    amount: 0
  };
};

/**
 * Create a new editable Unit card for Page 2 Unit-by-Unit Breakdown.
 */
export const createEmptyUnitBlock = (existingUnits = [], shutterFinish = 'LAMINATE') => {
  const count = Array.isArray(existingUnits) ? existingUnits.length : 0;
  const isAcrylic = shutterFinish === 'ACRYLIC_GLASS';
  return {
    srNo: `${count + 1})`,
    title: 'KITCHEN LOFT / CUSTOM UNIT',
    moduleCount: 1,
    items: [
      { code: 'a)', label: isAcrylic ? 'Acrylic shutter' : 'Laminate shutter', amount: 0 },
      { code: 'b)', label: isAcrylic ? 'Carcase Acrylic' : 'Carcase Laminate', amount: 0 },
      { code: 'c)', label: 'Carcase White', amount: 0 },
      { code: 'd)', label: 'Handle', amount: 0 },
      { code: 'e)', label: 'Hardware & Fittings', amount: 0 }
    ],
    subtotal: 0
  };
};

/**
 * Recompute per-unit subtotals and overall grand total after inline user edits.
 */
export const recomputeUnitBreakdownTotals = (units = []) => {
  const normalized = (Array.isArray(units) ? units : []).map((unit) => {
    const items = Array.isArray(unit.items) ? unit.items : [];
    const subtotal = items.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);
    return { ...unit, items, subtotal };
  });
  const grandTotal = normalized.reduce((sum, u) => sum + u.subtotal, 0);
  return { units: normalized, grandTotal };
};

/**
 * Generate a crisp architectural line-art SVG (black-on-white CAD perspective sketch)
 * matching the top drawing on every reference quotation page.
 */
export const buildKitchenLineArtSvg = (design) => {
  const layout = String(design?.layoutType || 'L_SHAPED').toUpperCase();
  const stats = analyzeDesignForQuotation(design);
  const hasTall = stats.tallCount > 0;
  const hasWall = stats.wallCount > 0;

  if (layout === 'U_SHAPED') {
    return `<svg viewBox="0 0 760 210" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#1e293b" stroke-width="1.35" stroke-linejoin="round">
      <!-- Room Perspective Lines -->
      <line x1="25" y1="15" x2="175" y2="55" stroke="#64748b"/>
      <line x1="735" y1="15" x2="585" y2="55" stroke="#64748b"/>
      <line x1="175" y1="55" x2="585" y2="55" stroke="#64748b"/>
      <!-- Window -->
      <rect x="295" y="34" width="110" height="58" fill="#ffffff"/>
      <rect x="303" y="42" width="94" height="42"/>
      <line x1="303" y1="63" x2="397" y2="63"/>
      <!-- Countertop U-shape -->
      <polygon points="35,115 185,100 575,100 725,115 725,123 575,108 185,108 35,123" fill="#ffffff"/>
      <!-- Back run drawers & shutters -->
      <rect x="185" y="108" width="390" height="62" fill="#ffffff"/>
      <line x1="260" y1="108" x2="260" y2="170"/>
      <line x1="345" y1="108" x2="345" y2="170"/>
      <line x1="435" y1="108" x2="435" y2="170"/>
      <line x1="510" y1="108" x2="510" y2="170"/>
      <line x1="345" y1="126" x2="435" y2="126"/>
      <line x1="345" y1="146" x2="435" y2="146"/>
      <line x1="435" y1="138" x2="510" y2="138"/>
      <!-- Left Wing -->
      <polygon points="35,123 185,108 185,170 35,192" fill="#ffffff"/>
      <line x1="105" y1="116" x2="105" y2="182"/>
      <!-- Right Wing -->
      <polygon points="575,108 725,123 725,192 575,170" fill="#ffffff"/>
      <line x1="645" y1="116" x2="645" y2="182"/>
      <!-- Hob & Sink -->
      <polygon points="355,95 425,95 430,101 350,101" fill="#ffffff"/>
      <polygon points="95,106 145,101 155,104 105,109" fill="#ffffff"/>
      ${hasWall ? `<rect x="445" y="26" width="135" height="44" fill="#ffffff"/><line x1="490" y1="26" x2="490" y2="70"/><line x1="535" y1="26" x2="535" y2="70"/>` : ''}
      ${hasTall ? `<rect x="645" y="30" width="78" height="160" fill="#ffffff"/><line x1="645" y1="110" x2="723" y2="110"/>` : ''}
    </svg>`;
  }

  if (layout === 'STRAIGHT') {
    return `<svg viewBox="0 0 760 210" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#1e293b" stroke-width="1.35" stroke-linejoin="round">
      <rect x="85" y="18" width="590" height="168" stroke="#cbd5e1"/>
      <!-- Window -->
      <rect x="315" y="32" width="130" height="62" fill="#ffffff"/>
      <rect x="323" y="40" width="114" height="46"/>
      <line x1="323" y1="63" x2="437" y2="63"/>
      <!-- Countertop -->
      <rect x="130" y="108" width="500" height="9" fill="#ffffff"/>
      <!-- Base modules -->
      <rect x="130" y="117" width="500" height="65" fill="#ffffff"/>
      <line x1="215" y1="117" x2="215" y2="182"/>
      <line x1="305" y1="117" x2="305" y2="182"/>
      <line x1="405" y1="117" x2="405" y2="182"/>
      <line x1="505" y1="117" x2="505" y2="182"/>
      <line x1="305" y1="136" x2="405" y2="136"/>
      <line x1="305" y1="158" x2="405" y2="158"/>
      <line x1="405" y1="149" x2="505" y2="149"/>
      <!-- Sink & Hob -->
      <rect x="155" y="101" width="70" height="7" fill="#ffffff"/>
      <path d="M188 101 v-12 h10 v6" />
      <rect x="385" y="102" width="80" height="6" fill="#ffffff"/>
      ${hasWall ? `<rect x="465" y="28" width="160" height="48" fill="#ffffff"/><line x1="520" y1="28" x2="520" y2="76"/><line x1="572" y1="28" x2="572" y2="76"/>` : ''}
      ${hasTall ? `<rect x="565" y="28" width="70" height="154" fill="#ffffff"/><line x1="565" y1="106" x2="635" y2="106"/>` : ''}
    </svg>`;
  }

  // Default L-Shaped / Parallel / Island perspective matching reference VD Kitchen Wear & Kitchen Studio header
  return `<svg viewBox="0 0 760 210" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#1e293b" stroke-width="1.35" stroke-linejoin="round">
    <!-- Room Corner Perspective -->
    <line x1="465" y1="10" x2="465" y2="112" stroke="#64748b"/>
    <line x1="465" y1="10" x2="70" y2="30" stroke="#94a3b8"/>
    <line x1="465" y1="10" x2="690" y2="28" stroke="#94a3b8"/>
    <!-- Window -->
    <rect x="260" y="26" width="128" height="68" fill="#ffffff"/>
    <rect x="269" y="34" width="110" height="52"/>
    <line x1="269" y1="60" x2="379" y2="60"/>
    <!-- L-Shape Countertop -->
    <polygon points="88,125 465,104 670,122 670,130 465,112 88,135" fill="#ffffff"/>
    <!-- Left Main Run Base Units -->
    <polygon points="88,135 465,112 465,172 88,200" fill="#ffffff"/>
    <line x1="168" y1="130" x2="168" y2="194"/>
    <line x1="248" y1="125" x2="248" y2="188"/>
    <line x1="340" y1="120" x2="340" y2="181"/>
    <line x1="420" y1="115" x2="420" y2="175"/>
    <!-- Drawers in middle -->
    <line x1="248" y1="143" x2="340" y2="138"/>
    <line x1="248" y1="163" x2="340" y2="158"/>
    <line x1="340" y1="148" x2="420" y2="143"/>
    <!-- Right Return Wing -->
    <polygon points="465,112 670,130 670,196 465,172" fill="#ffffff"/>
    <line x1="540" y1="119" x2="540" y2="181"/>
    <line x1="605" y1="125" x2="605" y2="188"/>
    <line x1="540" y1="150" x2="605" y2="156"/>
    <!-- Plinth Base -->
    <polygon points="96,199 465,172 664,195 664,202 465,179 96,206" fill="#f8fafc"/>
    <!-- Sink + Tap on Left, Hob on Middle -->
    <polygon points="120,119 185,115 198,119 133,124" fill="#ffffff"/>
    <path d="M155 117 v-11 h9 v6" />
    <polygon points="342,107 408,103 416,107 350,111" fill="#ffffff"/>
    ${hasWall ? `<polygon points="95,24 235,28 235,76 95,78" fill="#ffffff"/><line x1="165" y1="26" x2="165" y2="77"/>` : ''}
    ${hasTall ? `<polygon points="585,28 672,34 672,196 585,186" fill="#ffffff"/><line x1="585" y1="108" x2="672" y2="114"/>` : ''}
  </svg>`;
};
