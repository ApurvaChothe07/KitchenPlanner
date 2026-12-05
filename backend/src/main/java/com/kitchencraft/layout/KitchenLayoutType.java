package com.kitchencraft.layout;

import com.kitchencraft.entity.LayoutType;

/**
 * Supported modular kitchen layout topologies evaluated by the deterministic geometry engine.
 */
public enum KitchenLayoutType {
    STRAIGHT("Straight / Single Wall"),
    L_SHAPED("L-Shaped Kitchen"),
    U_SHAPED("U-Shaped Kitchen"),
    PARALLEL("Parallel / Galley"),
    ISLAND("Island Kitchen");

    private final String displayName;

    KitchenLayoutType(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }

    public LayoutType toEntityLayoutType() {
        return LayoutType.valueOf(this.name());
    }

    public static KitchenLayoutType fromEntityLayoutType(LayoutType layoutType) {
        return KitchenLayoutType.valueOf(layoutType.name());
    }
}
