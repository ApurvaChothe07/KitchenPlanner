import React from 'react';
import {
  to3DCoordinates,
  isCabinetColliding,
  isBaseCabinetType,
  isTallCabinetType,
  isGlassDoorCabinet,
  isMeshDrawerCabinet,
  isRollingShutterCabinet,
  isSplitGlassTallType
} from '../../utils/coordinates';

export const DEFAULT_STUDIO_APPLIANCES = {
  oven: true,
  airFryer: true,
  dishwasher: true,
  fridge: true,
  stove: true,
  chimney: true,
  mixer: true
};

export const STUDIO_APPLIANCE_ITEMS = [
  { id: 'oven', label: 'Oven', desc: 'Built-in / OTG Convection Oven' },
  { id: 'airFryer', label: 'Air Fryer', desc: 'Digital Smart Air Fryer' },
  { id: 'dishwasher', label: 'Dishwasher', desc: 'Stainless Steel Dishwasher' },
  { id: 'fridge', label: 'Fridge', desc: 'French Double-Door Refrigerator' },
  { id: 'stove', label: 'Stove', desc: '4-Burner Glass Gas Stove' },
  { id: 'chimney', label: 'Chimney', desc: 'Glass & Steel Chimney Hood' },
  { id: 'mixer', label: 'Mixer', desc: 'Countertop Mixer Grinder' }
];

const localToWorldXZ = (cx, cz, rotationY, lx, lz) => ({
  x: cx + lx * Math.cos(rotationY) + lz * Math.sin(rotationY),
  z: cz - lx * Math.sin(rotationY) + lz * Math.cos(rotationY)
});

/**
 * 1. 4-Burner Toughened Glass Gas Stove
 */
export const StoveAppliance = ({ width = 0.72, depth = 0.48, position = [0, 0, 0], rotationY = 0 }) => {
  const w = Math.min(0.76, Math.max(0.45, width));
  const d = Math.min(0.5, Math.max(0.36, depth));
  const burnerOffsets = [
    [-w * 0.25, -d * 0.16, 0.068],
    [w * 0.25, -d * 0.16, 0.074],
    [-w * 0.25, d * 0.14, 0.056],
    [w * 0.25, d * 0.14, 0.064]
  ];

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Stainless Base Pan */}
      <mesh position={[0, 0.012, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.024, d]} />
        <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.28} />
      </mesh>
      {/* Black Toughened Glass Cooktop Plate */}
      <mesh position={[0, 0.028, 0]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.012, 0.008, d - 0.012]} />
        <meshPhysicalMaterial color="#050505" roughness={0.08} metalness={0.3} clearcoat={1} />
      </mesh>
      {/* 4 Burners + Cast Iron Grates */}
      {burnerOffsets.map(([bx, bz, r], idx) => (
        <group key={idx} position={[bx, 0.036, bz]}>
          <mesh>
            <cylinderGeometry args={[r, r * 1.08, 0.008, 20]} />
            <meshStandardMaterial color="#18181b" roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.005, 0]}>
            <cylinderGeometry args={[r * 0.55, r * 0.65, 0.005, 16]} />
            <meshStandardMaterial color="#b45309" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.008, 0]}>
            <boxGeometry args={[r * 2.2, 0.006, 0.01]} />
            <meshStandardMaterial color="#09090b" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.008, 0]}>
            <boxGeometry args={[0.01, 0.006, r * 2.2]} />
            <meshStandardMaterial color="#09090b" roughness={0.7} />
          </mesh>
        </group>
      ))}
      {/* 4 Front Control Knobs */}
      {[-0.27, -0.09, 0.09, 0.27].map((kx, idx) => (
        <mesh key={idx} position={[kx * w, 0.018, d / 2 + 0.006]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.013, 0.014, 0.014, 14]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
        </mesh>
      ))}
    </group>
  );
};

/**
 * 2. Black Glass + Stainless T-Hood Kitchen Chimney
 */
export const ChimneyAppliance = ({
  width = 0.84,
  depth = 0.46,
  roomHeightM = 2.8,
  mountBaseY = 1.56,
  position = [0, 0, 0],
  rotationY = 0
}) => {
  const hoodH = 0.085;
  const ductH = Math.max(0.35, roomHeightM - (mountBaseY + hoodH));

  return (
    <group position={[position[0], mountBaseY, position[2]]} rotation={[0, rotationY, 0]}>
      {/* Main Sleek Tempered Black Glass & Steel Canopy */}
      <mesh position={[0, hoodH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, hoodH, depth]} />
        <meshPhysicalMaterial color="#0f172a" metalness={0.75} roughness={0.2} clearcoat={0.8} />
      </mesh>
      {/* Front Angled Black Glass Fascia */}
      <mesh position={[0, hoodH * 0.55, depth / 2 + 0.003]}>
        <boxGeometry args={[width - 0.02, hoodH * 0.72, 0.006]} />
        <meshPhysicalMaterial color="#020617" roughness={0.08} clearcoat={1} />
      </mesh>
      {/* Touch Control LED Dots */}
      {[-0.08, -0.04, 0, 0.04, 0.08].map((dx, i) => (
        <mesh key={i} position={[dx, hoodH * 0.52, depth / 2 + 0.008]}>
          <boxGeometry args={[0.014, 0.008, 0.002]} />
          <meshBasicMaterial color={i === 2 ? '#38bdf8' : '#e2e8f0'} />
        </mesh>
      ))}
      {/* Brushed Stainless Chimney Flue Shaft extending to Ceiling */}
      <mesh position={[0, hoodH + ductH / 2, -depth * 0.12]} castShadow>
        <boxGeometry args={[Math.min(0.32, width * 0.38), ductH, Math.min(0.28, depth * 0.6)]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.82} roughness={0.22} />
      </mesh>
      {/* Dual Under-Hood LED Task Lamps */}
      <mesh position={[-width * 0.28, -0.002, depth * 0.1]}>
        <boxGeometry args={[0.12, 0.004, 0.035]} />
        <meshBasicMaterial color="#fef08a" />
      </mesh>
      <mesh position={[width * 0.28, -0.002, depth * 0.1]}>
        <boxGeometry args={[0.12, 0.004, 0.035]} />
        <meshBasicMaterial color="#fef08a" />
      </mesh>
      <pointLight color="#fef08a" intensity={0.45} distance={1.5} decay={2} position={[0, -0.08, 0.05]} />
    </group>
  );
};

/**
 * 3. Countertop Convection / OTG Oven
 */
export const OvenAppliance = ({ position = [0, 0, 0], rotationY = 0 }) => {
  const w = 0.46;
  const h = 0.29;
  const d = 0.34;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Charcoal Metallic Body */}
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color="#18181b" metalness={0.65} roughness={0.28} />
      </mesh>
      {/* Left Glass Door + Warm Glowing Interior Cavity */}
      <mesh position={[-w * 0.09, h * 0.48, d / 2 + 0.002]}>
        <boxGeometry args={[w * 0.68, h * 0.78, 0.008]} />
        <meshStandardMaterial color="#09090b" metalness={0.75} roughness={0.18} />
      </mesh>
      <mesh position={[-w * 0.09, h * 0.48, d / 2 + 0.007]}>
        <boxGeometry args={[w * 0.54, h * 0.56, 0.003]} />
        <meshStandardMaterial color="#fb923c" emissive="#ea580c" emissiveIntensity={0.35} transparent opacity={0.45} roughness={0.1} />
      </mesh>
      {/* Door Pull Handle */}
      <mesh position={[-w * 0.09, h * 0.8, d / 2 + 0.018]}>
        <boxGeometry args={[w * 0.56, 0.012, 0.016]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.15} />
      </mesh>
      {/* Right Stainless Control Strip + 3 Dials */}
      <mesh position={[w * 0.37, h * 0.48, d / 2 + 0.002]}>
        <boxGeometry args={[w * 0.16, h * 0.78, 0.006]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
      </mesh>
      {[0.68, 0.48, 0.28].map((ky, i) => (
        <mesh key={i} position={[w * 0.37, h * ky, d / 2 + 0.012]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.014, 0.015, 0.014, 16]} />
          <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
};

/**
 * 3B. Built-In Tall Tower Oven & Microwave Stack
 */
export const BuiltInTallOvenModule = ({ width, height, depth, carcassColor, roughness = 0.25 }) => {
  const ovenW = Math.max(0.42, width - 0.04);
  return (
    <group>
      {/* Solid Surrounding Cabinet Box */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.08} />
      </mesh>
      {/* Recessed Microwave (Upper Mid) */}
      <group position={[0, height * 0.14, depth / 2 + 0.004]}>
        <mesh>
          <boxGeometry args={[ovenW, 0.36, 0.018]} />
          <meshStandardMaterial color="#09090b" metalness={0.75} roughness={0.2} />
        </mesh>
        <mesh position={[0, -0.02, 0.01]}>
          <boxGeometry args={[ovenW * 0.72, 0.22, 0.004]} />
          <meshStandardMaterial color="#38bdf8" transparent opacity={0.22} roughness={0.1} />
        </mesh>
        <mesh position={[ovenW * 0.4, 0, 0.014]}>
          <boxGeometry args={[0.014, 0.22, 0.012]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.15} />
        </mesh>
      </group>
      {/* Recessed Convection Oven (Lower Mid) */}
      <group position={[0, -height * 0.16, depth / 2 + 0.004]}>
        <mesh>
          <boxGeometry args={[ovenW, 0.56, 0.018]} />
          <meshStandardMaterial color="#09090b" metalness={0.75} roughness={0.2} />
        </mesh>
        {/* Top Stainless Fascia + Knobs */}
        <mesh position={[0, 0.22, 0.01]}>
          <boxGeometry args={[ovenW - 0.01, 0.08, 0.006]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
        </mesh>
        {/* Illuminated Glass Oven Window */}
        <mesh position={[0, -0.04, 0.011]}>
          <boxGeometry args={[ovenW * 0.8, 0.34, 0.004]} />
          <meshStandardMaterial color="#fb923c" emissive="#ea580c" emissiveIntensity={0.28} transparent opacity={0.4} roughness={0.1} />
        </mesh>
        {/* Horizontal Chrome Oven Handle */}
        <mesh position={[0, 0.15, 0.024]}>
          <boxGeometry args={[ovenW * 0.82, 0.014, 0.02]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.14} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * 4. Smart Digital Countertop Air Fryer
 */
export const AirFryerAppliance = ({ position = [0, 0, 0], rotationY = 0 }) => {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Main Glossy Charcoal Cylindrical Body */}
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.13, 0.14, 0.32, 24]} />
        <meshPhysicalMaterial color="#111827" roughness={0.22} metalness={0.35} clearcoat={0.75} />
      </mesh>
      {/* Brushed Steel Top Collar */}
      <mesh position={[0, 0.27, 0]}>
        <cylinderGeometry args={[0.134, 0.134, 0.025, 24]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.18} />
      </mesh>
      {/* Angled Digital Touch Ring Display */}
      <mesh position={[0, 0.322, 0.02]}>
        <cylinderGeometry args={[0.09, 0.095, 0.012, 24]} />
        <meshStandardMaterial color="#020617" roughness={0.1} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.329, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.042, 0.052, 24]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
      {/* Front Pull-Out Drawer Basket Seam & Ergonomic Handle */}
      <mesh position={[0, 0.095, 0.128]}>
        <boxGeometry args={[0.16, 0.14, 0.022]} />
        <meshStandardMaterial color="#1f2937" roughness={0.35} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.105, 0.155]}>
        <boxGeometry args={[0.032, 0.095, 0.024]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.88} roughness={0.18} />
      </mesh>
    </group>
  );
};

/**
 * 5. Countertop Kitchen Mixer Grinder
 */
export const MixerAppliance = ({ position = [0, 0, 0], rotationY = 0 }) => {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Base Motor Unit */}
      <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.088, 0.105, 0.18, 20]} />
        <meshPhysicalMaterial color="#e2e8f0" roughness={0.25} metalness={0.2} clearcoat={0.6} />
      </mesh>
      {/* Dark Accent Band + Speed Rotary Dial */}
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.106, 0.108, 0.045, 20]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.06, 0.102]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.02, 0.022, 0.018, 16]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
      </mesh>
      {/* Translucent Grinding Jar */}
      <mesh position={[0, 0.26, 0]} castShadow>
        <cylinderGeometry args={[0.078, 0.064, 0.17, 20]} />
        <meshPhysicalMaterial color="#f8fafc" transparent opacity={0.55} roughness={0.12} clearcoat={0.9} depthWrite={false} />
      </mesh>
      {/* Stainless Blade Post Visible Inside */}
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.008, 0.012, 0.08, 12]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.15} />
      </mesh>
      {/* Jar Lid & Side Handle */}
      <mesh position={[0, 0.352, 0]}>
        <cylinderGeometry args={[0.072, 0.08, 0.024, 20]} />
        <meshStandardMaterial color="#0f172a" roughness={0.35} />
      </mesh>
      <mesh position={[0.09, 0.26, 0]}>
        <boxGeometry args={[0.032, 0.11, 0.018]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>
    </group>
  );
};

/**
 * 6. Built-In / Freestanding Stainless Dishwasher Front
 */
export const DishwasherAppliance = ({
  width = 0.6,
  height = 0.86,
  depth = 0.6,
  position = [0, 0, 0],
  rotationY = 0,
  standalone = false,
  countertopColor = '#ffffff'
}) => {
  const plinthH = 0.1;
  const topH = 0.04;
  const bodyH = height - plinthH - topH;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Toe-Kick Plinth */}
      <mesh position={[0, -height / 2 + plinthH / 2, -0.025]}>
        <boxGeometry args={[width - 0.02, plinthH, depth - 0.05]} />
        <meshStandardMaterial color="#020617" roughness={0.9} />
      </mesh>
      {/* Brushed Stainless Steel Dishwasher Door Body */}
      <mesh position={[0, plinthH / 2 - topH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width - 0.004, bodyH, depth]} />
        <meshPhysicalMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} clearcoat={0.25} />
      </mesh>
      {/* Top Dark Digital Control Fascia */}
      <mesh position={[0, height / 2 - topH - 0.045, depth / 2 + 0.003]}>
        <boxGeometry args={[width - 0.015, 0.075, 0.008]} />
        <meshStandardMaterial color="#09090b" metalness={0.6} roughness={0.2} />
      </mesh>
      {/* Pocket Handle Strip & Cycle LED */}
      <mesh position={[0, height / 2 - topH - 0.095, depth / 2 + 0.012]}>
        <boxGeometry args={[width * 0.72, 0.016, 0.018]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.15} />
      </mesh>
      <mesh position={[width * 0.25, height / 2 - topH - 0.045, depth / 2 + 0.009]}>
        <boxGeometry args={[0.045, 0.012, 0.002]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
      {/* Countertop Cap when rendered standalone */}
      {standalone && (
        <mesh position={[0, height / 2 - topH / 2, 0.012]} castShadow receiveShadow>
          <boxGeometry args={[width + 0.004, topH, depth + 0.025]} />
          <meshStandardMaterial color={countertopColor} roughness={0.25} metalness={0.15} />
        </mesh>
      )}
    </group>
  );
};

/**
 * 7. Double-Door French Refrigerator
 */
export const FridgeAppliance = ({
  width = 0.88,
  height = 2.05,
  depth = 0.65,
  position = [0, 0, 0],
  rotationY = 0
}) => {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, -height / 2 + 0.03, -0.02]}>
        <boxGeometry args={[width - 0.02, 0.06, depth - 0.04]} />
        <meshStandardMaterial color="#09090b" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height - 0.06, depth]} />
        <meshPhysicalMaterial color="#cbd5e1" metalness={0.88} roughness={0.18} clearcoat={0.3} />
      </mesh>
      {/* Vertical French Door Split + Horizontal Freezer Split */}
      <mesh position={[0, 0.14, depth / 2 + 0.002]}>
        <boxGeometry args={[0.008, height * 0.72, 0.006]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0, -height * 0.24, depth / 2 + 0.002]}>
        <boxGeometry args={[width - 0.01, 0.008, 0.006]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      {/* Dual Vertical Door Handles */}
      <mesh position={[-0.042, 0.16, depth / 2 + 0.024]}>
        <cylinderGeometry args={[0.012, 0.012, height * 0.45, 16]} />
        <meshStandardMaterial color="#09090b" roughness={0.3} metalness={0.9} />
      </mesh>
      <mesh position={[0.042, 0.16, depth / 2 + 0.024]}>
        <cylinderGeometry args={[0.012, 0.012, height * 0.45, 16]} />
        <meshStandardMaterial color="#09090b" roughness={0.3} metalness={0.9} />
      </mesh>
      {/* Water & Ice Dispenser Recess */}
      <mesh position={[-width * 0.25, 0.14, depth / 2 + 0.004]}>
        <boxGeometry args={[0.18, 0.32, 0.012]} />
        <meshStandardMaterial color="#020617" roughness={0.2} metalness={0.5} />
      </mesh>
      <mesh position={[-width * 0.25, 0.22, depth / 2 + 0.012]}>
        <boxGeometry args={[0.1, 0.018, 0.004]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
    </group>
  );
};

/**
 * Compute smart non-overlapping 3D placements for all active Studio appliances
 * based on existing cabinets and room geometry.
 */
export const computeStudioApplianceLayout = (design, activeAppliances, includeAppliances = true) => {
  if (!includeAppliances || !design) {
    return {
      stoveCabId: null,
      dishwasherCabId: null,
      ovenTallCabId: null,
      placements: []
    };
  }

  const roomWidthMm = design.roomWidthMm || 4500;
  const roomLengthMm = design.roomLengthMm || 3600;
  const roomWm = roomWidthMm / 1000;
  const roomLm = roomLengthMm / 1000;
  const cabinets = design.cabinets || [];

  const existingFridgeTall = cabinets.find((c) => {
    if (c.cabinetType !== 'TALL') return false;
    const n = (c.notes || '').toLowerCase();
    return (
      !isGlassDoorCabinet(c) &&
      !isMeshDrawerCabinet(c) &&
      !isRollingShutterCabinet(c) &&
      !isSplitGlassTallType(c.cabinetType) &&
      (n.includes('fridge') || n.includes('refrigerator') || (c.widthMm || 0) >= 850)
    );
  });

  const existingOvenTall = cabinets.find((c) => {
    if (c.cabinetType !== 'TALL' || c.id === existingFridgeTall?.id) return false;
    if (isGlassDoorCabinet(c) || isMeshDrawerCabinet(c) || isRollingShutterCabinet(c)) return false;
    const n = (c.notes || '').toLowerCase();
    return n.includes('oven') || n.includes('microwave');
  }) || cabinets.find((c) =>
    c.cabinetType === 'TALL' &&
    c.id !== existingFridgeTall?.id &&
    !isGlassDoorCabinet(c) &&
    !isMeshDrawerCabinet(c) &&
    !isRollingShutterCabinet(c)
  );

  const hobBase = cabinets.find((c) => c.cabinetType === 'HOB_BASE');

  const baseCandidates = cabinets.filter(
    (c) =>
      isBaseCabinetType(c.cabinetType) &&
      c.cabinetType !== 'SINK_BASE' &&
      c.cabinetType !== 'HOB_BASE'
  );

  const solidDishwasherCand = baseCandidates.find(
    (c) =>
      (c.cabinetType === 'BASE' || c.cabinetType === 'DOUBLE_DOOR_BASE' || c.cabinetType === 'SINGLE_DOOR_BASE') &&
      !isGlassDoorCabinet(c) &&
      !isMeshDrawerCabinet(c) &&
      !isRollingShutterCabinet(c) &&
      (c.widthMm || 0) >= 500
  );

  const dishwasherCabId = activeAppliances.dishwasher && solidDishwasherCand ? solidDishwasherCand.id : null;
  const ovenTallCabId = activeAppliances.oven && existingOvenTall ? existingOvenTall.id : null;

  // Stove sits on HOB_BASE if present, else on widest open base cabinet
  const fallbackStoveCab = !hobBase && activeAppliances.stove
    ? baseCandidates.find((c) => (c.widthMm || 0) >= 600) || baseCandidates[0] || null
    : null;
  const stoveCabId = activeAppliances.stove ? (hobBase?.id || fallbackStoveCab?.id || null) : null;

  // Build list of available countertop slots (split wide cabinets >= 800mm into two spots)
  const counterSlots = [];
  baseCandidates.forEach((cab) => {
    if (cab.id === fallbackStoveCab?.id) return;
    const { position, dimensions, rotationY } = to3DCoordinates(cab, roomWidthMm, roomLengthMm);
    const [wM, hM, dM] = dimensions;
    const topY = position[1] + hM / 2;
    const localXs = wM >= 0.8 ? [-wM * 0.24, wM * 0.24] : [0];
    localXs.forEach((lx) => {
      const worldPt = localToWorldXZ(position[0], position[2], rotationY, lx, 0.02);
      counterSlots.push({
        position: [worldPt.x, topY, worldPt.z],
        rotationY,
        widthM: wM / localXs.length,
        depthM: dM
      });
    });
  });

  // Also include Corner Base countertop arms for countertop appliances
  cabinets
    .filter((c) => c.cabinetType === 'CORNER')
    .forEach((cab) => {
      const { position, dimensions, rotationY } = to3DCoordinates(cab, roomWidthMm, roomLengthMm);
      const [wM, hM, dM] = dimensions;
      const topY = position[1] + hM / 2;
      const worldPt = localToWorldXZ(position[0], position[2], rotationY, wM * 0.2, -dM * 0.2);
      counterSlots.push({ position: [worldPt.x, topY, worldPt.z], rotationY, widthM: 0.45, depthM: 0.55 });
    });

  const placements = [];
  const tempPlacedVirtualCabs = [...cabinets];

  const findOpenBackWallSlotMm = (unitW, unitD, unitH = 860) => {
    for (let x = 100; x <= roomWidthMm - unitW; x += 100) {
      const probe = { id: -99999 - placements.length, cabinetType: 'BASE', posX: x, posY: 0, posZ: 0, widthMm: unitW, depthMm: unitD, heightMm: unitH, rotation: 0 };
      if (!tempPlacedVirtualCabs.some((other) => isCabinetColliding(probe, other))) {
        tempPlacedVirtualCabs.push(probe);
        return probe;
      }
    }
    return null;
  };

  // Freestanding Dishwasher if no base cabinet converted
  if (activeAppliances.dishwasher && !dishwasherCabId) {
    const slot = findOpenBackWallSlotMm(600, 600, 860);
    if (slot) {
      const { position, rotationY } = to3DCoordinates(slot, roomWidthMm, roomLengthMm);
      placements.push({ key: 'studio-dishwasher', type: 'dishwasher', position, rotationY, standalone: true });
      const topY = position[1] + 0.43;
      counterSlots.push({ position: [position[0], topY, position[2]], rotationY, widthM: 0.6, depthM: 0.6 });
    }
  }

  // Freestanding Fridge if no fridge tall cabinet exists
  if (activeAppliances.fridge && !existingFridgeTall) {
    const slot = findOpenBackWallSlotMm(900, 650, 2050);
    if (slot) {
      const { position, rotationY } = to3DCoordinates(slot, roomWidthMm, roomLengthMm);
      placements.push({ key: 'studio-fridge', type: 'fridge', position, rotationY });
    }
  }

  // Fallback Stove Counter Bay if there were NO floor base cabinets for Stove + Chimney
  let activeStoveWorld = null;
  const activeStoveCab = hobBase || fallbackStoveCab;
  if (activeStoveCab && activeAppliances.stove) {
    const { position, dimensions, rotationY } = to3DCoordinates(activeStoveCab, roomWidthMm, roomLengthMm);
    activeStoveWorld = { x: position[0], y: position[1] + dimensions[1] / 2, z: position[2], rotationY, widthM: dimensions[0] };
  } else if (activeAppliances.stove) {
    const slot = findOpenBackWallSlotMm(800, 600, 860);
    if (slot) {
      const { position, dimensions, rotationY } = to3DCoordinates(slot, roomWidthMm, roomLengthMm);
      placements.push({ key: 'studio-stove-counter', type: 'counterBay', widthM: dimensions[0], heightM: dimensions[1], depthM: dimensions[2], position, rotationY });
      const stovePos = [position[0], position[1] + dimensions[1] / 2, position[2]];
      placements.push({ key: 'studio-stove', type: 'stove', position: stovePos, rotationY, widthM: 0.72, depthM: 0.48 });
      activeStoveWorld = { x: stovePos[0], y: stovePos[1], z: stovePos[2], rotationY, widthM: 0.8 };
    }
  }

  // Chimney mounted above Stove / HOB_BASE
  if (activeAppliances.chimney) {
    const refStove = activeStoveWorld || (hobBase ? (() => {
      const { position, dimensions, rotationY } = to3DCoordinates(hobBase, roomWidthMm, roomLengthMm);
      return { x: position[0], y: position[1] + dimensions[1] / 2, z: position[2], rotationY, widthM: dimensions[0] };
    })() : null);

    if (refStove) {
      placements.push({
        key: 'studio-chimney',
        type: 'chimney',
        position: [refStove.x, 0, refStove.z],
        rotationY: refStove.rotationY,
        width: Math.min(0.9, Math.max(0.75, refStove.widthM * 0.92)),
        mountBaseY: 1.56
      });
    } else {
      const wallProbe = findOpenBackWallSlotMm(850, 460, 860);
      if (wallProbe) {
        const { position, rotationY } = to3DCoordinates(wallProbe, roomWidthMm, roomLengthMm);
        placements.push({ key: 'studio-chimney', type: 'chimney', position: [position[0], 0, position[2]], rotationY, width: 0.84, mountBaseY: 1.56 });
      }
    }
  }

  // Countertop Appliances (Countertop Oven if not built into Tall, Air Fryer, Mixer)
  const counterQueue = [];
  if (activeAppliances.oven && !ovenTallCabId) counterQueue.push('oven');
  if (activeAppliances.airFryer) counterQueue.push('airFryer');
  if (activeAppliances.mixer) counterQueue.push('mixer');

  if (counterQueue.length > 0 && counterSlots.length === 0) {
    const consoleWidthMm = Math.min(1600, Math.max(900, counterQueue.length * 500));
    const slot = findOpenBackWallSlotMm(consoleWidthMm, 600, 860);
    if (slot) {
      const { position, dimensions, rotationY } = to3DCoordinates(slot, roomWidthMm, roomLengthMm);
      placements.push({ key: 'studio-appliance-console', type: 'counterBay', widthM: dimensions[0], heightM: dimensions[1], depthM: dimensions[2], position, rotationY });
      const topY = position[1] + dimensions[1] / 2;
      const step = dimensions[0] / counterQueue.length;
      counterQueue.forEach((_, idx) => {
        const lx = -dimensions[0] / 2 + step * (idx + 0.5);
        counterSlots.push({ position: [position[0] + lx, topY, position[2] + 0.02], rotationY });
      });
    }
  }

  counterQueue.forEach((appType, idx) => {
    const slot = counterSlots[idx];
    if (slot) {
      placements.push({
        key: `studio-${appType}`,
        type: appType,
        position: slot.position,
        rotationY: slot.rotationY
      });
    }
  });

  // Fallback safe clamp indicator if room completely empty
  void roomWm;
  void roomLm;

  return {
    stoveCabId,
    dishwasherCabId,
    ovenTallCabId,
    placements
  };
};
