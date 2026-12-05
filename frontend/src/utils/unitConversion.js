/**
 * Deterministic unit conversion utilities matching backend MeasurementUnit enum.
 * All internal room dimensions and coordinates are stored in millimetres (mm).
 */

export const UNIT_FACTORS_MM = {
  MM: 1,
  CM: 10,
  FEET: 304.8,
  INCHES: 25.4
};

export const UNIT_LABELS = {
  MM: 'Millimetres (mm)',
  CM: 'Centimetres (cm)',
  FEET: 'Feet (ft)',
  INCHES: 'Inches (in)'
};

export const convertToMm = (value, unit = 'MM') => {
  const numeric = Number(value);
  const factor = UNIT_FACTORS_MM[unit];
  if (!Number.isFinite(numeric) || numeric <= 0 || !factor) {
    return null;
  }
  return Math.round(numeric * factor);
};

export const convertFromMm = (mm, unit = 'MM') => {
  const numeric = Number(mm);
  const factor = UNIT_FACTORS_MM[unit];
  if (!Number.isFinite(numeric) || !factor) {
    return '';
  }
  if (unit === 'MM') return String(Math.round(numeric));
  return (numeric / factor).toFixed(2);
};

export const validateRoomMeasurements = ({ roomWidth, roomLength, ceilingHeight, unit }) => {
  const errors = {};
  const widthMm = convertToMm(roomWidth, unit);
  const lengthMm = convertToMm(roomLength, unit);
  const heightMm = convertToMm(ceilingHeight, unit);

  if (!widthMm) {
    errors.roomWidth = 'Room width must be a positive number.';
  } else if (widthMm < 1500 || widthMm > 30000) {
    errors.roomWidth = `Converted width (${widthMm} mm) must be between 1500 mm and 30000 mm.`;
  }

  if (!lengthMm) {
    errors.roomLength = 'Room length must be a positive number.';
  } else if (lengthMm < 1500 || lengthMm > 30000) {
    errors.roomLength = `Converted length (${lengthMm} mm) must be between 1500 mm and 30000 mm.`;
  }

  if (!heightMm) {
    errors.ceilingHeight = 'Ceiling height must be a positive number.';
  } else if (heightMm < 1800 || heightMm > 6000) {
    errors.ceilingHeight = `Converted ceiling height (${heightMm} mm) must be between 1800 mm and 6000 mm.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    widthMm,
    lengthMm,
    heightMm
  };
};
