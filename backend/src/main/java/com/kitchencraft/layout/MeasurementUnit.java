package com.kitchencraft.layout;

/**
 * Supported measurement units for room & obstacle entry.
 * All internal geometry calculations convert inputs deterministically into millimetres (mm).
 */
public enum MeasurementUnit {
    MM(1.0),
    CM(10.0),
    FEET(304.8),
    INCHES(25.4);

    private final double millimetresPerUnit;

    MeasurementUnit(double millimetresPerUnit) {
        this.millimetresPerUnit = millimetresPerUnit;
    }

    public double getMillimetresPerUnit() {
        return millimetresPerUnit;
    }

    /**
     * Converts a positive measurement in this unit to rounded integer millimetres.
     */
    public int toMillimetres(double value) {
        if (Double.isNaN(value) || Double.isInfinite(value) || value <= 0) {
            throw new IllegalArgumentException("Measurement value must be a finite positive number");
        }
        long rounded = Math.round(value * millimetresPerUnit);
        if (rounded <= 0 || rounded > Integer.MAX_VALUE) {
            throw new IllegalArgumentException("Converted measurement exceeds valid integer millimetre range");
        }
        return (int) rounded;
    }
}
