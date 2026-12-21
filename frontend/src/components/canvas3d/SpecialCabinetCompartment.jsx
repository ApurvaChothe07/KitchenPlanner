import React from 'react';
import {
  GlassDoorCompartment,
  GlassCornerCompartment,
  SplitGlassTallCompartment
} from './GlassDoorCompartment';

const OpenCarcassShell = ({ width, height, depth, carcassColor, interiorColor, roughness }) => {
  const t = Math.min(0.018, width * 0.06, depth * 0.06);
  const innerW = Math.max(0.05, width - t * 2);
  const innerH = Math.max(0.05, height - t * 2);

  return (
    <group>
      {/* Outer Left / Right / Top / Bottom Box Panels */}
      <mesh position={[-width / 2 + t / 2, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[t, height, depth]} />
        <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.1} />
      </mesh>
      <mesh position={[width / 2 - t / 2, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[t, height, depth]} />
        <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.1} />
      </mesh>
      <mesh position={[0, height / 2 - t / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[innerW, t, depth]} />
        <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.1} />
      </mesh>
      <mesh position={[0, -height / 2 + t / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[innerW, t, depth]} />
        <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.1} />
      </mesh>
      {/* Illuminated Interior Back & Side Liners */}
      <mesh position={[0, 0, -depth / 2 + t / 2]} receiveShadow>
        <boxGeometry args={[innerW, innerH, t]} />
        <meshStandardMaterial color={interiorColor} roughness={0.65} />
      </mesh>
      <mesh position={[-width / 2 + t + 0.001, 0, -t / 2]} receiveShadow>
        <boxGeometry args={[0.002, innerH, depth - t]} />
        <meshStandardMaterial color={interiorColor} roughness={0.65} />
      </mesh>
      <mesh position={[width / 2 - t - 0.001, 0, -t / 2]} receiveShadow>
        <boxGeometry args={[0.002, innerH, depth - t]} />
        <meshStandardMaterial color={interiorColor} roughness={0.65} />
      </mesh>
    </group>
  );
};

const WireBasketFace = ({ width, height, depth, yOffset, wireColor, frameColor }) => {
  const cols = Math.max(4, Math.min(10, Math.round(width / 0.07)));
  const rows = Math.max(2, Math.min(5, Math.round(height / 0.065)));
  const colPositions = Array.from({ length: cols - 1 }, (_, i) => -width / 2 + ((i + 1) * width) / cols);
  const rowPositions = Array.from({ length: rows - 1 }, (_, i) => -height / 2 + ((i + 1) * height) / rows);

  return (
    <group position={[0, yOffset, 0]}>
      {/* Basket Bottom & Perimeter Frame */}
      <mesh position={[0, -height / 2 + 0.005, 0]} castShadow>
        <boxGeometry args={[width, 0.008, depth]} />
        <meshStandardMaterial color={frameColor} metalness={0.65} roughness={0.35} />
      </mesh>
      <mesh position={[0, height / 2 - 0.006, depth / 2 - 0.006]} castShadow>
        <boxGeometry args={[width, 0.012, 0.012]} />
        <meshStandardMaterial color={frameColor} metalness={0.75} roughness={0.25} />
      </mesh>
      <mesh position={[-width / 2 + 0.006, 0, depth / 2 - 0.006]}>
        <boxGeometry args={[0.01, height, 0.01]} />
        <meshStandardMaterial color={frameColor} metalness={0.75} roughness={0.25} />
      </mesh>
      <mesh position={[width / 2 - 0.006, 0, depth / 2 - 0.006]}>
        <boxGeometry args={[0.01, height, 0.01]} />
        <meshStandardMaterial color={frameColor} metalness={0.75} roughness={0.25} />
      </mesh>

      {/* Open Wire Mesh Cross Grid (Front Face) */}
      {colPositions.map((cx, i) => (
        <mesh key={`v-${i}`} position={[cx, 0, depth / 2 - 0.005]}>
          <boxGeometry args={[0.004, height - 0.012, 0.004]} />
          <meshStandardMaterial color={wireColor} metalness={0.7} roughness={0.3} />
        </mesh>
      ))}
      {rowPositions.map((ry, i) => (
        <mesh key={`h-${i}`} position={[0, ry, depth / 2 - 0.005]}>
          <boxGeometry args={[width - 0.012, 0.004, 0.004]} />
          <meshStandardMaterial color={wireColor} metalness={0.7} roughness={0.3} />
        </mesh>
      ))}

      {/* Pull-Out Handle Grip */}
      <mesh position={[0, height * 0.2, depth / 2 + 0.008]}>
        <boxGeometry args={[Math.min(0.16, width * 0.45), 0.01, 0.014]} />
        <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.2} />
      </mesh>
    </group>
  );
};

const ROLLING_PALETTES = {
  SILVER: {
    frame: '#e2e8f0',
    slatA: '#eef2f6',
    slatB: '#d5dde6',
    backing: '#64748b',
    midSeam: '#94a3b8',
    grip: '#f1f5f9',
    gripGroove: '#475569',
    badge: '#dc2626',
    metalness: 0.42,
    roughness: 0.32
  },
  BLACK: {
    frame: '#18181b',
    slatA: '#27272a',
    slatB: '#18181b',
    backing: '#020617',
    midSeam: '#09090b',
    grip: '#27272a',
    gripGroove: '#09090b',
    badge: '#cbd5e1',
    metalness: 0.45,
    roughness: 0.34
  }
};

const RollingSlatFace = ({ width, height, depthZ, rollingColor = 'SILVER' }) => {
  const pal = ROLLING_PALETTES[rollingColor === 'BLACK' ? 'BLACK' : 'SILVER'];
  const trackW = Math.min(0.028, width * 0.06);
  const valanceH = Math.min(0.075, Math.max(0.036, height * 0.065));
  const sillH = Math.min(0.024, height * 0.04);
  const availH = Math.max(0.08, height - valanceH - sillH);
  const slatCount = Math.max(8, Math.min(72, Math.round(availH / 0.017)));
  const pitch = availH / slatCount;
  const slatH = pitch * 0.78;
  const innerW = Math.max(0.04, width - trackW * 2);

  return (
    <group position={[0, 0, depthZ]}>
      {/* Dark Shadow Backing Recessed Behind Tight Tambour Slats */}
      <mesh position={[0, -(valanceH - sillH) / 2, -0.004]}>
        <boxGeometry args={[innerW, availH + 0.006, 0.006]} />
        <meshStandardMaterial color={pal.backing} roughness={0.85} />
      </mesh>

      {/* Left & Right Vertical Anodized Guide Channels (Reference Perimeter Frame) */}
      <mesh position={[-width / 2 + trackW / 2, 0, 0.003]} castShadow>
        <boxGeometry args={[trackW, height, 0.02]} />
        <meshStandardMaterial color={pal.frame} metalness={pal.metalness} roughness={pal.roughness} />
      </mesh>
      <mesh position={[width / 2 - trackW / 2, 0, 0.003]} castShadow>
        <boxGeometry args={[trackW, height, 0.02]} />
        <meshStandardMaterial color={pal.frame} metalness={pal.metalness} roughness={pal.roughness} />
      </mesh>

      {/* Inner Shadow Hairline Inside Side Tracks */}
      <mesh position={[-width / 2 + trackW + 0.002, -(valanceH - sillH) / 2, 0.001]}>
        <boxGeometry args={[0.004, availH, 0.012]} />
        <meshStandardMaterial color={pal.backing} roughness={0.9} />
      </mesh>
      <mesh position={[width / 2 - trackW - 0.002, -(valanceH - sillH) / 2, 0.001]}>
        <boxGeometry args={[0.004, availH, 0.012]} />
        <meshStandardMaterial color={pal.backing} roughness={0.9} />
      </mesh>

      {/* Top Tambour Roller Cassette Header */}
      <mesh position={[0, height / 2 - valanceH / 2, 0.005]} castShadow>
        <boxGeometry args={[width - 0.002, valanceH, 0.024]} />
        <meshStandardMaterial color={pal.frame} metalness={pal.metalness} roughness={pal.roughness} />
      </mesh>
      <mesh position={[0, height / 2 - valanceH, 0.006]}>
        <boxGeometry args={[innerW, 0.004, 0.014]} />
        <meshStandardMaterial color={pal.backing} roughness={0.8} />
      </mesh>

      {/* Fine Tightly-Spaced Horizontal Tambour Micro-Slats */}
      {Array.from({ length: slatCount }, (_, idx) => {
        const y = height / 2 - valanceH - (idx + 0.5) * pitch;
        return (
          <mesh key={idx} position={[0, y, 0.0015]} castShadow>
            <boxGeometry args={[innerW - 0.004, slatH, 0.011]} />
            <meshPhysicalMaterial
              color={idx % 2 === 0 ? pal.slatA : pal.slatB}
              metalness={pal.metalness}
              roughness={pal.roughness}
              clearcoat={0.25}
            />
          </mesh>
        );
      })}

      {/* Reference Mid-Span Horizontal Stiffener Crease */}
      <mesh position={[0, -(valanceH - sillH) / 2 + availH * 0.02, 0.008]}>
        <boxGeometry args={[innerW - 0.004, 0.005, 0.004]} />
        <meshStandardMaterial color={pal.midSeam} metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Bottom Anodized Shutter Grip Rail + Recessed Pull Slot + Corner Badge */}
      <mesh position={[0, -height / 2 + sillH / 2, 0.005]} castShadow>
        <boxGeometry args={[width - 0.002, sillH, 0.022]} />
        <meshStandardMaterial color={pal.frame} metalness={pal.metalness} roughness={pal.roughness} />
      </mesh>
      <mesh position={[0, -height / 2 + sillH * 0.55, 0.017]}>
        <boxGeometry args={[Math.min(0.22, innerW * 0.45), 0.007, 0.008]} />
        <meshStandardMaterial color={pal.gripGroove} metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[width / 2 - trackW - 0.022, -height / 2 + sillH * 0.5, 0.017]}>
        <boxGeometry args={[0.024, 0.008, 0.002]} />
        <meshBasicMaterial color={pal.badge} />
      </mesh>
    </group>
  );
};

/**
 * 3D Pull-Out Mesh Drawer / Wire Basket Cabinet Compartment
 */
export const MeshDrawerCompartment = ({
  width,
  height,
  depth,
  position = [0, 0, 0],
  carcassColor = '#475569',
  interiorColor = '#f4f4df',
  drawerCount = 0,
  drawerRatios = null,
  roughness = 0.4
}) => {
  const t = Math.min(0.018, width * 0.06, depth * 0.06);
  const innerW = Math.max(0.05, width - t * 2 - 0.012);
  const innerH = Math.max(0.05, height - t * 2);
  const basketCount = drawerCount > 0 ? drawerCount : height >= 1.65 ? 4 : height <= 0.78 ? 2 : 3;
  const gap = 0.025;
  const usableH = Math.max(0.08 * basketCount, innerH - gap * (basketCount + 1));
  const basketD = Math.max(0.08, depth - t - 0.02);

  const normalizedRatios =
    Array.isArray(drawerRatios) && drawerRatios.length === basketCount
      ? (() => {
          const s = drawerRatios.reduce((acc, r) => acc + (Number(r) || 0), 0);
          return s > 0 ? drawerRatios.map((r) => (Number(r) || 0) / s) : Array.from({ length: basketCount }, () => 1 / basketCount);
        })()
      : Array.from({ length: basketCount }, () => 1 / basketCount);

  let cursorY = height / 2 - t - gap;
  const baskets = normalizedRatios.map((ratio) => {
    const basketH = Math.max(0.075, usableH * ratio);
    const yOffset = cursorY - basketH / 2;
    cursorY -= basketH + gap;
    return { basketH, yOffset };
  });

  return (
    <group position={position}>
      <OpenCarcassShell
        width={width}
        height={height}
        depth={depth}
        carcassColor={carcassColor}
        interiorColor={interiorColor}
        roughness={roughness}
      />
      {baskets.map(({ basketH, yOffset }, idx) => (
        <WireBasketFace
          key={idx}
          width={innerW}
          height={basketH}
          depth={basketD}
          yOffset={yOffset}
          wireColor="#d4a373"
          frameColor="#cbd5e1"
        />
      ))}
    </group>
  );
};

/**
 * 3D Rolling Tambour Shutter Cabinet Compartment
 */
export const RollingShutterCompartment = ({
  width,
  height,
  depth,
  position = [0, 0, 0],
  carcassColor = '#334155',
  rollingColor = 'SILVER',
  hasComboDrawers = false,
  drawerRatios = null,
  roughness = 0.35
}) => {
  if (hasComboDrawers && height >= 1.2) {
    const gap = 0.006;
    const upperH = height * 0.62 - gap / 2;
    const lowerH = height * 0.38 - gap / 2;
    const upperY = height / 2 - upperH / 2;
    const lowerY = -height / 2 + lowerH / 2;
    const usableLowerH = lowerH - gap * 2;
    const insetW = Math.max(0.12, width * 0.68);
    const comboRatios =
      Array.isArray(drawerRatios) && drawerRatios.length === 3
        ? (() => {
            const s = drawerRatios.reduce((acc, r) => acc + (Number(r) || 0), 0);
            return s > 0 ? drawerRatios.map((r) => (Number(r) || 0) / s) : [1 / 3, 1 / 3, 1 / 3];
          })()
        : [1 / 3, 1 / 3, 1 / 3];

    let cursorY = lowerH / 2;
    const comboSlots = comboRatios.map((ratio) => {
      const drawerH = Math.max(0.08, usableLowerH * ratio);
      const dy = cursorY - drawerH / 2;
      const dTopY = dy + drawerH / 2;
      cursorY -= drawerH + gap;
      return { drawerH, dy, dTopY };
    });

    return (
      <group position={position}>
        {/* Upper Tambour Rolling Shutter Housing */}
        <group position={[0, upperY, 0]}>
          <OpenCarcassShell
            width={width}
            height={upperH}
            depth={depth}
            carcassColor={carcassColor}
            interiorColor="#1e293b"
            roughness={roughness}
          />
          <RollingSlatFace
            width={width}
            height={upperH}
            depthZ={depth / 2 - 0.004}
            rollingColor={rollingColor}
          />
        </group>

        {/* Lower 3 Drawers with Woven Cane/Mesh Rectangular Windows (Reference Photo Look) */}
        <group position={[0, lowerY, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[width, lowerH, depth]} />
            <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.08} />
          </mesh>
          {comboSlots.map(({ drawerH, dy, dTopY }, idx) => {
            const insetH = Math.max(0.04, drawerH * 0.32);
            return (
              <group key={idx}>
                {/* Sleek Champagne/Metallic Top-Edge Drawer Pull Trim */}
                <mesh position={[0, dTopY - 0.006, depth / 2 + 0.004]}>
                  <boxGeometry args={[width - 0.004, 0.012, 0.01]} />
                  <meshStandardMaterial
                    color={rollingColor === 'BLACK' ? '#18181b' : '#b8a990'}
                    metalness={0.82}
                    roughness={0.25}
                  />
                </mesh>
                {/* Recessed Dark Backing Behind Ventilated Cane/Mesh Window */}
                <mesh position={[0, dy - 0.004, depth / 2 + 0.002]}>
                  <boxGeometry args={[insetW, insetH, 0.006]} />
                  <meshStandardMaterial color="#451a03" roughness={0.8} />
                </mesh>
                {/* Horizontal & Vertical Woven Mesh/Cane Slats */}
                {[-0.25, 0, 0.25].map((hy, hi) => (
                  <mesh key={`ch-${hi}`} position={[0, dy - 0.004 + insetH * hy, depth / 2 + 0.006]}>
                    <boxGeometry args={[insetW - 0.006, 0.004, 0.004]} />
                    <meshStandardMaterial color="#d4a373" roughness={0.5} />
                  </mesh>
                ))}
                {Array.from({ length: 12 }, (_, ci) => {
                  const cx = -insetW / 2 + ((ci + 0.5) * insetW) / 12;
                  return (
                    <mesh key={`cv-${ci}`} position={[cx, dy - 0.004, depth / 2 + 0.006]}>
                      <boxGeometry args={[0.005, insetH - 0.004, 0.004]} />
                      <meshStandardMaterial color="#c28e5c" roughness={0.55} />
                    </mesh>
                  );
                })}
              </group>
            );
          })}
        </group>
      </group>
    );
  }

  return (
    <group position={position}>
      <OpenCarcassShell
        width={width}
        height={height}
        depth={depth}
        carcassColor={carcassColor}
        interiorColor="#1e293b"
        roughness={roughness}
      />
      <RollingSlatFace
        width={width}
        height={height}
        depthZ={depth / 2 - 0.004}
        rollingColor={rollingColor}
      />
    </group>
  );
};

/**
 * 3D Open Doorless Shelving Compartment with Adjustable Shelf Count, Thickness & Depth
 */
export const OpenShelfCompartment = ({
  width,
  height,
  depth,
  position = [0, 0, 0],
  carcassColor = '#d4a373',
  interiorColor = '#f1ede4',
  shelfCount = 4,
  shelfThicknessMm = 20,
  shelfDepthMm = null,
  verticalLed = false,
  enablePointLight = false,
  realistic = false,
  roughness = 0.38
}) => {
  const t = Math.min(0.02, width * 0.06, depth * 0.06);
  const innerW = Math.max(0.05, width - t * 2);
  const innerH = Math.max(0.05, height - t * 2);
  const count = Math.max(1, shelfCount || 4);
  const shelfThickM = Math.max(0.01, Math.min(0.06, (shelfThicknessMm || 20) / 1000));
  const maxShelfD = Math.max(0.06, depth - t - 0.01);
  const shelfDepthM = shelfDepthMm
    ? Math.max(0.06, Math.min(maxShelfD, shelfDepthMm / 1000))
    : maxShelfD;
  const shelfCenterZ = -depth / 2 + t + shelfDepthM / 2;

  return (
    <group position={position}>
      <OpenCarcassShell
        width={width}
        height={height}
        depth={depth}
        carcassColor={carcassColor}
        interiorColor={interiorColor}
        roughness={roughness}
      />

      {Array.from({ length: count }, (_, i) => {
        const shelfY = -height / 2 + t + (innerH * (i + 1)) / (count + 1);
        return (
          <group key={i} position={[0, shelfY, shelfCenterZ]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[innerW - 0.002, shelfThickM, shelfDepthM]} />
              <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.08} />
            </mesh>
            {/* Front beveled edge trim */}
            <mesh position={[0, 0, shelfDepthM / 2 + 0.001]}>
              <boxGeometry args={[innerW - 0.002, shelfThickM, 0.003]} />
              <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.25} />
            </mesh>
          </group>
        );
      })}

      {/* Warm Overhead LED Accent Bar */}
      <mesh position={[0, height / 2 - t - 0.004, -depth / 2 + t + 0.035]}>
        <boxGeometry args={[Math.max(0.04, innerW - 0.02), 0.005, 0.012]} />
        <meshBasicMaterial color="#fef9c3" />
      </mesh>
      {verticalLed && (
        <mesh position={[width / 2 - t - 0.02, 0, -depth / 2 + t + 0.006]}>
          <boxGeometry args={[0.007, Math.max(0.05, innerH - 0.02), 0.006]} />
          <meshBasicMaterial color="#fefce8" />
        </mesh>
      )}
      {enablePointLight && (
        <pointLight
          color="#fef08a"
          intensity={realistic ? 0.5 : 0.3}
          distance={1.6}
          decay={2}
          position={[0, height * 0.25, 0]}
        />
      )}
    </group>
  );
};

/**
 * Shared 3D L-Corner Mesh Drawer or Rolling Shutter Compartment
 */
export const SpecialCornerCompartment = ({
  variant = 'MESH_DRAWER',
  width,
  height,
  depth,
  wing,
  position = [0, 0, 0],
  carcassColor = '#334155',
  interiorColor = '#f4f4df',
  rollingColor = 'SILVER',
  roughness = 0.38
}) => {
  const t = Math.min(0.018, wing * 0.08);
  const armExtW = Math.max(0.08, width - wing);
  const armExtD = Math.max(0.08, depth - wing);
  const innerH = Math.max(0.05, height - t * 2);

  return (
    <group position={position}>
      {/* Open L-Corner Carcass */}
      <mesh position={[0, 0, -depth / 2 + t / 2]} castShadow receiveShadow>
        <boxGeometry args={[width, height, t]} />
        <meshStandardMaterial color={interiorColor} roughness={0.65} />
      </mesh>
      <mesh position={[-width / 2 + t / 2, 0, t / 2]} castShadow receiveShadow>
        <boxGeometry args={[t, height, Math.max(0.04, depth - t)]} />
        <meshStandardMaterial color={interiorColor} roughness={0.65} />
      </mesh>
      <mesh position={[width / 2 - t / 2, 0, -depth / 2 + wing / 2]} castShadow receiveShadow>
        <boxGeometry args={[t, height, wing]} />
        <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.1} />
      </mesh>
      <mesh position={[-width / 2 + wing / 2, 0, depth / 2 - t / 2]} castShadow receiveShadow>
        <boxGeometry args={[wing, height, t]} />
        <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.1} />
      </mesh>
      {[height / 2 - t / 2, -height / 2 + t / 2].map((py, idx) => (
        <group key={idx} position={[0, py, 0]}>
          <mesh position={[0, 0, -depth / 2 + wing / 2]} castShadow receiveShadow>
            <boxGeometry args={[width, t, wing]} />
            <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.1} />
          </mesh>
          <mesh position={[-width / 2 + wing / 2, 0, wing / 2]} castShadow receiveShadow>
            <boxGeometry args={[wing, t, armExtD]} />
            <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.1} />
          </mesh>
        </group>
      ))}

      {/* Inner Corner Arm Front Faces */}
      <group position={[width / 2 - armExtW / 2, 0, -depth / 2 + wing - 0.004]}>
        {variant === 'ROLLING_SHUTTER' ? (
          <RollingSlatFace width={armExtW} height={innerH} depthZ={0} rollingColor={rollingColor} />
        ) : (
          <group position={[0, 0, -(wing - t) / 2]}>
            <WireBasketFace
              width={Math.max(0.08, armExtW - 0.02)}
              height={innerH * 0.4}
              depth={Math.max(0.08, wing - t - 0.02)}
              yOffset={innerH * 0.22}
              wireColor="#d4a373"
              frameColor="#cbd5e1"
            />
            <WireBasketFace
              width={Math.max(0.08, armExtW - 0.02)}
              height={innerH * 0.4}
              depth={Math.max(0.08, wing - t - 0.02)}
              yOffset={-innerH * 0.22}
              wireColor="#d4a373"
              frameColor="#cbd5e1"
            />
          </group>
        )}
      </group>

      <group position={[-width / 2 + wing - 0.004, 0, depth / 2 - armExtD / 2]} rotation={[0, Math.PI / 2, 0]}>
        {variant === 'ROLLING_SHUTTER' ? (
          <RollingSlatFace width={armExtD} height={innerH} depthZ={0} rollingColor={rollingColor} />
        ) : (
          <group position={[0, 0, -(wing - t) / 2]}>
            <WireBasketFace
              width={Math.max(0.08, armExtD - 0.02)}
              height={innerH * 0.4}
              depth={Math.max(0.08, wing - t - 0.02)}
              yOffset={innerH * 0.22}
              wireColor="#d4a373"
              frameColor="#cbd5e1"
            />
            <WireBasketFace
              width={Math.max(0.08, armExtD - 0.02)}
              height={innerH * 0.4}
              depth={Math.max(0.08, wing - t - 0.02)}
              yOffset={-innerH * 0.22}
              wireColor="#d4a373"
              frameColor="#cbd5e1"
            />
          </group>
        )}
      </group>
    </group>
  );
};

/**
 * Unified router for specialty door/front architectures across all straight and L-corner cabinets.
 */
export const SpecialtyCabinetBody = ({
  variant,
  isCorner = false,
  width,
  height,
  depth,
  wing,
  position = [0, 0, 0],
  carcassColor = '#334155',
  hasDoubleDoor = false,
  doorCount = 0,
  shelfCount = 1,
  shelfThicknessMm = 20,
  shelfDepthMm = null,
  drawerCount = 0,
  drawerRatios = null,
  handleType = 'SLIM_HANDLE',
  rollingColor = 'SILVER',
  hasRollingComboDrawers = false,
  isWall = false,
  isTall = false,
  verticalLed = false,
  enablePointLight = false,
  realistic = false,
  roughness = 0.35
}) => {
  if (isCorner) {
    if (variant === 'GLASS') {
      return (
        <GlassCornerCompartment
          width={width}
          height={height}
          depth={depth}
          wing={wing}
          position={position}
          carcassColor={carcassColor}
          realistic={realistic}
          roughness={roughness}
        />
      );
    }
    return (
      <SpecialCornerCompartment
        variant={variant}
        width={width}
        height={height}
        depth={depth}
        wing={wing}
        position={position}
        carcassColor={carcassColor}
        rollingColor={rollingColor}
        roughness={roughness}
      />
    );
  }

  if (variant === 'MESH_DRAWER') {
    return (
      <MeshDrawerCompartment
        width={width}
        height={height}
        depth={depth}
        position={position}
        carcassColor={carcassColor}
        drawerCount={drawerCount}
        drawerRatios={drawerRatios}
        roughness={roughness}
      />
    );
  }

  if (variant === 'OPEN_SHELF') {
    return (
      <OpenShelfCompartment
        width={width}
        height={height}
        depth={depth}
        position={position}
        carcassColor={carcassColor}
        shelfCount={shelfCount}
        shelfThicknessMm={shelfThicknessMm}
        shelfDepthMm={shelfDepthMm}
        verticalLed={verticalLed}
        enablePointLight={enablePointLight}
        realistic={realistic}
        roughness={roughness}
      />
    );
  }

  if (variant === 'ROLLING_SHUTTER') {
    return (
      <RollingShutterCompartment
        width={width}
        height={height}
        depth={depth}
        position={position}
        carcassColor={carcassColor}
        rollingColor={rollingColor}
        hasComboDrawers={hasRollingComboDrawers}
        drawerRatios={drawerRatios}
        roughness={roughness}
      />
    );
  }

  if (variant === 'SPLIT_GLASS_TALL' || variant === 'LOFT_GLASS_TALL') {
    return (
      <SplitGlassTallCompartment
        width={width}
        height={height}
        depth={depth}
        position={position}
        carcassColor={carcassColor}
        hasDoubleDoor={hasDoubleDoor}
        hasLoft={variant === 'LOFT_GLASS_TALL'}
        shelfCount={shelfCount}
        shelfThicknessMm={shelfThicknessMm}
        shelfDepthMm={shelfDepthMm}
        handleType={handleType}
        realistic={realistic}
        roughness={roughness}
      />
    );
  }

  return (
    <GlassDoorCompartment
      width={width}
      height={height}
      depth={depth}
      position={position}
      carcassColor={carcassColor}
      hasDoubleDoor={hasDoubleDoor}
      doorCount={doorCount}
      shelfCount={shelfCount}
      shelfThicknessMm={shelfThicknessMm}
      shelfDepthMm={shelfDepthMm}
      drawerCount={drawerCount}
      handleType={handleType}
      isWall={isWall}
      isTall={isTall}
      verticalLed={verticalLed}
      enablePointLight={enablePointLight}
      realistic={realistic}
      roughness={roughness}
    />
  );
};
