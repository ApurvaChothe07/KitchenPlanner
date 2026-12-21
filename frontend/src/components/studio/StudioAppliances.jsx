import React from 'react';
import * as THREE from 'three';
import {
  DEFAULT_STUDIO_APPLIANCES,
  EMPTY_STUDIO_APPLIANCES,
  STUDIO_APPLIANCE_ITEMS,
  CHIMNEY_STYLES,
  OVEN_PLACEMENT_OPTIONS,
  AIR_FRYER_PLACEMENT_OPTIONS,
  DEFAULT_APPLIANCE_OPTIONS,
  DEFAULT_APPLIANCE_OFFSETS,
  getApplianceOffsetMeters,
  computeStudioApplianceLayout
} from '../../utils/studioAppliancesLayout';

export {
  DEFAULT_STUDIO_APPLIANCES,
  EMPTY_STUDIO_APPLIANCES,
  STUDIO_APPLIANCE_ITEMS,
  CHIMNEY_STYLES,
  OVEN_PLACEMENT_OPTIONS,
  AIR_FRYER_PLACEMENT_OPTIONS,
  DEFAULT_APPLIANCE_OPTIONS,
  DEFAULT_APPLIANCE_OFFSETS,
  getApplianceOffsetMeters,
  computeStudioApplianceLayout
};

/**
 * 1. 4-Burner Toughened Glass Gas Stove
 */
export const StoveAppliance = ({
  width = 0.72,
  depth = 0.48,
  position = [0, 0, 0],
  rotationY = 0
}) => {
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
      <mesh position={[0, 0.012, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.024, d]} />
        <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.028, 0]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.012, 0.008, d - 0.012]} />
        <meshPhysicalMaterial color="#050505" roughness={0.08} metalness={0.3} clearcoat={1} />
      </mesh>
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
 * 2. Kitchen Chimney Extractor Hood ('CURVED' Curved Glass Arch | 'T_SHAPE' Flat T-Hood)
 */
export const ChimneyAppliance = ({
  width = 0.84,
  depth = 0.46,
  roomHeightM = 2.8,
  mountBaseY = 1.56,
  maxTopY = null,
  chimneyStyle = 'CURVED',
  position = [0, 0, 0],
  rotationY = 0
}) => {
  const isCurved = chimneyStyle === 'CURVED';
  const hoodH = isCurved ? 0.09 : 0.085;
  const ceilingTop = maxTopY != null ? Math.min(roomHeightM, maxTopY) : roomHeightM;
  const ductH = Math.max(0.24, ceilingTop - (mountBaseY + hoodH));

  return (
    <group position={[position[0], mountBaseY, position[2]]} rotation={[0, rotationY, 0]}>
      {isCurved ? (
        /* CURVED TEMPERED GLASS ARCH CHIMNEY */
        <group>
          {/* Smooth Curved Smoked Glass Barrel Canopy spanning X (rotated CylinderGeometry arc) */}
          <mesh position={[0, -0.38, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
            <cylinderGeometry
              args={[0.45, 0.45, width, 32, 1, true, Math.PI / 2 - 0.52, 1.04]}
            />
            <meshPhysicalMaterial
              color="#0f172a"
              transparent
              opacity={0.78}
              roughness={0.07}
              metalness={0.2}
              clearcoat={1}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Curved Brushed Stainless Edge Trim Lip (Front & Rear subtle framing bars) */}
          <mesh position={[0, 0.01, 0.224]}>
            <boxGeometry args={[width, 0.008, 0.008]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.01, -0.224]}>
            <boxGeometry args={[width, 0.008, 0.008]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.18} />
          </mesh>
          {/* Central Stainless Extractor Housing Box */}
          <mesh position={[0, 0.042, -0.02]} castShadow receiveShadow>
            <boxGeometry args={[Math.min(0.46, width * 0.58), 0.078, 0.28]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.24} />
          </mesh>
          {/* Curved-Hood Front Black Glass Touch Panel */}
          <mesh position={[0, 0.032, 0.13]} rotation={[-0.22, 0, 0]}>
            <boxGeometry args={[Math.min(0.42, width * 0.52), 0.052, 0.012]} />
            <meshPhysicalMaterial color="#020617" roughness={0.08} clearcoat={1} />
          </mesh>
          {/* 5 Digital Touch Control LEDs */}
          {[-0.08, -0.04, 0, 0.04, 0.08].map((dx, i) => (
            <mesh key={i} position={[dx, 0.032, 0.137]} rotation={[-0.22, 0, 0]}>
              <boxGeometry args={[0.013, 0.007, 0.002]} />
              <meshBasicMaterial color={i === 2 ? '#38bdf8' : '#e2e8f0'} />
            </mesh>
          ))}
          {/* Baffle Filter Underside Plate */}
          <mesh position={[0, 0.002, -0.02]}>
            <boxGeometry args={[Math.min(0.42, width * 0.52), 0.006, 0.24]} />
            <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.3} />
          </mesh>
        </group>
      ) : (
        /* SLEEK T-SHAPE FLAT TEMPERED GLASS CHIMNEY */
        <group>
          <mesh position={[0, hoodH / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[width, hoodH, depth]} />
            <meshPhysicalMaterial color="#0f172a" metalness={0.75} roughness={0.2} clearcoat={0.8} />
          </mesh>
          <mesh position={[0, hoodH * 0.55, depth / 2 + 0.003]}>
            <boxGeometry args={[width - 0.02, hoodH * 0.72, 0.006]} />
            <meshPhysicalMaterial color="#020617" roughness={0.08} clearcoat={1} />
          </mesh>
          {[-0.08, -0.04, 0, 0.04, 0.08].map((dx, i) => (
            <mesh key={i} position={[dx, hoodH * 0.52, depth / 2 + 0.008]}>
              <boxGeometry args={[0.014, 0.008, 0.002]} />
              <meshBasicMaterial color={i === 2 ? '#38bdf8' : '#e2e8f0'} />
            </mesh>
          ))}
        </group>
      )}

      {/* Brushed Stainless Chimney Flue Shaft extending cleanly to Ceiling / Loft underside */}
      <mesh position={[0, hoodH + ductH / 2 - 0.01, -depth * 0.12]} castShadow>
        <boxGeometry args={[Math.min(0.32, width * 0.38), ductH + 0.02, Math.min(0.28, depth * 0.6)]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.82} roughness={0.22} />
      </mesh>

      {/* Dual Under-Hood LED Task Lamps */}
      <mesh position={[-width * 0.26, -0.002, depth * 0.1]}>
        <boxGeometry args={[0.11, 0.004, 0.032]} />
        <meshBasicMaterial color="#fef08a" />
      </mesh>
      <mesh position={[width * 0.26, -0.002, depth * 0.1]}>
        <boxGeometry args={[0.11, 0.004, 0.032]} />
        <meshBasicMaterial color="#fef08a" />
      </mesh>
      <pointLight
        color="#fef08a"
        intensity={0.45}
        distance={1.5}
        decay={2}
        position={[0, -0.08, 0.05]}
      />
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
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color="#18181b" metalness={0.65} roughness={0.28} />
      </mesh>
      <mesh position={[-w * 0.09, h * 0.48, d / 2 + 0.002]}>
        <boxGeometry args={[w * 0.68, h * 0.78, 0.008]} />
        <meshStandardMaterial color="#09090b" metalness={0.75} roughness={0.18} />
      </mesh>
      <mesh position={[-w * 0.09, h * 0.48, d / 2 + 0.007]}>
        <boxGeometry args={[w * 0.54, h * 0.56, 0.003]} />
        <meshStandardMaterial
          color="#fb923c"
          emissive="#ea580c"
          emissiveIntensity={0.35}
          transparent
          opacity={0.45}
          roughness={0.1}
        />
      </mesh>
      <mesh position={[-w * 0.09, h * 0.8, d / 2 + 0.018]}>
        <boxGeometry args={[w * 0.56, 0.012, 0.016]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.15} />
      </mesh>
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
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.08} />
      </mesh>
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
      <group position={[0, -height * 0.16, depth / 2 + 0.004]}>
        <mesh>
          <boxGeometry args={[ovenW, 0.56, 0.018]} />
          <meshStandardMaterial color="#09090b" metalness={0.75} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.22, 0.01]}>
          <boxGeometry args={[ovenW - 0.01, 0.08, 0.006]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[0, -0.04, 0.011]}>
          <boxGeometry args={[ovenW * 0.8, 0.34, 0.004]} />
          <meshStandardMaterial
            color="#fb923c"
            emissive="#ea580c"
            emissiveIntensity={0.28}
            transparent
            opacity={0.4}
            roughness={0.1}
          />
        </mesh>
        <mesh position={[0, 0.15, 0.024]}>
          <boxGeometry args={[ovenW * 0.82, 0.014, 0.02]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.14} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * 3D. Multi-Appliance Tall Tower (Built-in Oven + Open Backlit Niche with Air Fryer & Mixer)
 */
export const BuiltInTallMultiApplianceModule = ({
  width = 0.75,
  height = 2.0,
  depth = 0.6,
  carcassColor = '#1e293b',
  roughness = 0.28
}) => {
  const ovenW = Math.max(0.42, width - 0.04);
  const botH = height * 0.24;
  const ovenSecH = height * 0.28;
  const nicheH = height * 0.28;
  const topH = height - botH - ovenSecH - nicheH;

  const botY = -height / 2 + botH / 2;
  const ovenY = -height / 2 + botH + ovenSecH / 2;
  const nicheY = -height / 2 + botH + ovenSecH + nicheH / 2;
  const topY = height / 2 - topH / 2;
  const t = 0.018;
  const nicheInnerW = Math.max(0.2, width - t * 2);

  return (
    <group>
      {/* Lower Base Storage Section */}
      <mesh position={[0, botY, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, botH - 0.004, depth]} />
        <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.08} />
      </mesh>
      {/* Lower-Mid Oven Housing */}
      <mesh position={[0, ovenY, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, ovenSecH - 0.004, depth]} />
        <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.08} />
      </mesh>
      <group position={[0, ovenY, depth / 2 + 0.004]}>
        <mesh>
          <boxGeometry args={[ovenW, ovenSecH * 0.84, 0.018]} />
          <meshStandardMaterial color="#09090b" metalness={0.75} roughness={0.2} />
        </mesh>
        <mesh position={[0, ovenSecH * 0.3, 0.01]}>
          <boxGeometry args={[ovenW - 0.01, 0.06, 0.006]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[0, -0.03, 0.011]}>
          <boxGeometry args={[ovenW * 0.78, ovenSecH * 0.48, 0.004]} />
          <meshStandardMaterial
            color="#fb923c"
            emissive="#ea580c"
            emissiveIntensity={0.3}
            transparent
            opacity={0.42}
            roughness={0.1}
          />
        </mesh>
        <mesh position={[0, ovenSecH * 0.2, 0.022]}>
          <boxGeometry args={[ovenW * 0.8, 0.012, 0.018]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.15} />
        </mesh>
      </group>

      {/* Open Illuminated Middle Appliance Niche (Air Fryer + Mixer) */}
      <group position={[0, nicheY, 0]}>
        <mesh position={[-width / 2 + t / 2, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[t, nicheH, depth]} />
          <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.08} />
        </mesh>
        <mesh position={[width / 2 - t / 2, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[t, nicheH, depth]} />
          <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.08} />
        </mesh>
        <mesh position={[0, -nicheH / 2 + t / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[nicheInnerW, t, depth]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.2} metalness={0.05} />
        </mesh>
        <mesh position={[0, 0, -depth / 2 + t / 2]} receiveShadow>
          <boxGeometry args={[nicheInnerW, nicheH, t]} />
          <meshStandardMaterial color="#f1ede4" roughness={0.65} />
        </mesh>
        <mesh position={[0, nicheH / 2 - 0.012, -depth / 2 + 0.08]}>
          <boxGeometry args={[nicheInnerW - 0.02, 0.006, 0.014]} />
          <meshBasicMaterial color="#fef9c3" />
        </mesh>
        <pointLight
          color="#fef08a"
          intensity={0.5}
          distance={1.2}
          decay={2}
          position={[0, nicheH * 0.3, 0.05]}
        />
        {/* Built-in Niche Countertop Appliances: Air Fryer (left) + Mixer (right) */}
        <AirFryerAppliance position={[-nicheInnerW * 0.24, -nicheH / 2 + t, 0.02]} />
        <MixerAppliance position={[nicheInnerW * 0.24, -nicheH / 2 + t, 0.02]} />
      </group>

      {/* Upper Storage Section */}
      <mesh position={[0, topY, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, topH - 0.004, depth]} />
        <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.08} />
      </mesh>
    </group>
  );
};

/**
 * 3C. Built-In Under-Counter Base Convection Oven
 */
export const BuiltInUnderCounterOvenModule = ({
  width = 0.65,
  height = 0.72,
  depth = 0.6,
  carcassColor = '#334155',
  roughness = 0.25
}) => {
  const ovenW = Math.max(0.42, width - 0.04);
  const ovenH = Math.min(0.58, height - 0.08);
  return (
    <group>
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.08} />
      </mesh>
      <group position={[0, 0.02, depth / 2 + 0.005]}>
        <mesh>
          <boxGeometry args={[ovenW, ovenH, 0.018]} />
          <meshStandardMaterial color="#09090b" metalness={0.78} roughness={0.18} />
        </mesh>
        {/* Top Stainless Control Panel + Knobs */}
        <mesh position={[0, ovenH * 0.38, 0.01]}>
          <boxGeometry args={[ovenW - 0.01, 0.08, 0.006]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.86} roughness={0.2} />
        </mesh>
        {[-0.25, 0, 0.25].map((kx, i) => (
          <mesh key={i} position={[ovenW * kx, ovenH * 0.38, 0.018]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.014, 16]} />
            <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.25} />
          </mesh>
        ))}
        {/* Illuminated Glass Oven Window */}
        <mesh position={[0, -0.045, 0.011]}>
          <boxGeometry args={[ovenW * 0.8, ovenH * 0.56, 0.004]} />
          <meshStandardMaterial
            color="#fb923c"
            emissive="#ea580c"
            emissiveIntensity={0.32}
            transparent
            opacity={0.42}
            roughness={0.1}
          />
        </mesh>
        {/* Horizontal Chrome Door Handle */}
        <mesh position={[0, ovenH * 0.24, 0.024]}>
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
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.13, 0.14, 0.32, 24]} />
        <meshPhysicalMaterial color="#111827" roughness={0.22} metalness={0.35} clearcoat={0.75} />
      </mesh>
      <mesh position={[0, 0.27, 0]}>
        <cylinderGeometry args={[0.134, 0.134, 0.025, 24]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.18} />
      </mesh>
      <mesh position={[0, 0.322, 0.02]}>
        <cylinderGeometry args={[0.09, 0.095, 0.012, 24]} />
        <meshStandardMaterial color="#020617" roughness={0.1} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.329, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.042, 0.052, 24]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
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
      <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.088, 0.105, 0.18, 20]} />
        <meshPhysicalMaterial color="#e2e8f0" roughness={0.25} metalness={0.2} clearcoat={0.6} />
      </mesh>
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.106, 0.108, 0.045, 20]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.06, 0.102]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.02, 0.022, 0.018, 16]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.26, 0]} castShadow>
        <cylinderGeometry args={[0.078, 0.064, 0.17, 20]} />
        <meshPhysicalMaterial
          color="#f8fafc"
          transparent
          opacity={0.55}
          roughness={0.12}
          clearcoat={0.9}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.008, 0.012, 0.08, 12]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.15} />
      </mesh>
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
      <mesh position={[0, -height / 2 + plinthH / 2, -0.025]}>
        <boxGeometry args={[width - 0.02, plinthH, depth - 0.05]} />
        <meshStandardMaterial color="#020617" roughness={0.9} />
      </mesh>
      <mesh position={[0, plinthH / 2 - topH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width - 0.004, bodyH, depth]} />
        <meshPhysicalMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} clearcoat={0.25} />
      </mesh>
      <mesh position={[0, height / 2 - topH - 0.045, depth / 2 + 0.003]}>
        <boxGeometry args={[width - 0.015, 0.075, 0.008]} />
        <meshStandardMaterial color="#09090b" metalness={0.6} roughness={0.2} />
      </mesh>
      <mesh position={[0, height / 2 - topH - 0.095, depth / 2 + 0.012]}>
        <boxGeometry args={[width * 0.72, 0.016, 0.018]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.15} />
      </mesh>
      <mesh position={[width * 0.25, height / 2 - topH - 0.045, depth / 2 + 0.009]}>
        <boxGeometry args={[0.045, 0.012, 0.002]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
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
      <mesh position={[0, 0.14, depth / 2 + 0.002]}>
        <boxGeometry args={[0.008, height * 0.72, 0.006]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0, -height * 0.24, depth / 2 + 0.002]}>
        <boxGeometry args={[width - 0.01, 0.008, 0.006]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[-0.042, 0.16, depth / 2 + 0.024]}>
        <cylinderGeometry args={[0.012, 0.012, height * 0.45, 16]} />
        <meshStandardMaterial color="#09090b" roughness={0.3} metalness={0.9} />
      </mesh>
      <mesh position={[0.042, 0.16, depth / 2 + 0.024]}>
        <cylinderGeometry args={[0.012, 0.012, height * 0.45, 16]} />
        <meshStandardMaterial color="#09090b" roughness={0.3} metalness={0.9} />
      </mesh>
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
