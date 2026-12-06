import React from 'react';

/**
 * Shared 3D transparent glass-door cabinet box with hollow interior,
 * clear/tinted glass shelves, warm interior LED strips, matte-black aluminum
 * door profile frame, and clear transparent glass panes.
 */
export const GlassDoorCompartment = ({
  width,
  height,
  depth,
  position = [0, 0, 0],
  carcassColor = '#334155',
  interiorColor = '#f4f4df',
  hasDoubleDoor = false,
  shelfCount = 1,
  drawerCount = 0,
  verticalLed = false,
  enablePointLight = false,
  realistic = false,
  roughness = 0.35
}) => {
  const t = Math.min(0.018, width * 0.06, depth * 0.06);
  const innerW = Math.max(0.05, width - t * 2);
  const innerH = Math.max(0.05, height - t * 2);
  const fw = Math.min(0.026, width * 0.075);
  const ft = 0.014;
  const doorZ = depth / 2 - ft / 2 + 0.002;
  const glassW = Math.max(0.04, width - fw * 2 - 0.004);
  const glassH = Math.max(0.04, height - fw * 2);

  const shelfIndices = Array.from({ length: Math.max(0, shelfCount) }, (_, i) => i + 1);
  const drawerDividerYs =
    drawerCount === 2
      ? [0]
      : drawerCount === 3
      ? [height * 0.16, -height * 0.16]
      : [];

  const frameMaterialProps = {
    color: '#09090b',
    metalness: 0.85,
    roughness: 0.22
  };

  return (
    <group position={position}>
      {/* 1. Hollow 5-Sided Carcass Shell (No solid front wall) */}
      {/* Left Side */}
      <mesh position={[-width / 2 + t / 2, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[t, height, depth]} />
        <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.1} />
      </mesh>
      {/* Right Side */}
      <mesh position={[width / 2 - t / 2, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[t, height, depth]} />
        <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.1} />
      </mesh>
      {/* Top Panel */}
      <mesh position={[0, height / 2 - t / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[innerW, t, depth]} />
        <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.1} />
      </mesh>
      {/* Bottom Panel */}
      <mesh position={[0, -height / 2 + t / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[innerW, t, depth]} />
        <meshStandardMaterial color={carcassColor} roughness={roughness} metalness={0.1} />
      </mesh>

      {/* Warm Illuminated Interior Back & Side Liners */}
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

      {/* 2. Interior Transparent Tempered Glass Shelves */}
      {shelfIndices.map((idx) => {
        const shelfY = -height / 2 + t + (innerH * idx) / (shelfCount + 1);
        const shelfW = Math.max(0.04, innerW - 0.006);
        const shelfD = Math.max(0.04, depth - t - 0.025);
        return (
          <group key={idx} position={[0, shelfY, 0.004]}>
            <mesh renderOrder={1}>
              <boxGeometry args={[shelfW, 0.007, shelfD]} />
              <meshStandardMaterial
                color="#d9f99d"
                transparent
                opacity={0.42}
                roughness={0.1}
                metalness={0.15}
                depthWrite={false}
              />
            </mesh>
            {/* Polished front glass shelf edge */}
            <mesh position={[0, 0, shelfD / 2 - 0.003]} renderOrder={1}>
              <boxGeometry args={[shelfW, 0.007, 0.006]} />
              <meshStandardMaterial
                color="#ecfccb"
                transparent
                opacity={0.78}
                roughness={0.08}
              />
            </mesh>
          </group>
        );
      })}

      {/* 3. Warm Interior LED Profile Strips (Top + Optional Vertical Showcase) */}
      <mesh position={[0, height / 2 - t - 0.004, -depth / 2 + t + 0.035]}>
        <boxGeometry args={[Math.max(0.04, innerW - 0.02), 0.005, 0.012]} />
        <meshBasicMaterial color="#fef9c3" />
      </mesh>
      {verticalLed && (
        <mesh position={[width / 2 - t - 0.025, 0, -depth / 2 + t + 0.006]}>
          <boxGeometry args={[0.008, Math.max(0.05, innerH - 0.02), 0.006]} />
          <meshBasicMaterial color="#fefce8" />
        </mesh>
      )}
      {enablePointLight && (
        <pointLight
          color="#fef08a"
          intensity={realistic ? 0.55 : 0.35}
          distance={1.6}
          decay={2}
          position={[0, height * 0.25, 0]}
        />
      )}

      {/* 4. Slim Matte-Black Aluminum Profile Door Frame + Clear Glass Pane */}
      <group position={[0, 0, doorZ]}>
        {/* Perimeter Aluminum Frame Rails */}
        <mesh position={[0, height / 2 - fw / 2, 0]} castShadow>
          <boxGeometry args={[width - 0.004, fw, ft]} />
          <meshStandardMaterial {...frameMaterialProps} />
        </mesh>
        <mesh position={[0, -height / 2 + fw / 2, 0]} castShadow>
          <boxGeometry args={[width - 0.004, fw, ft]} />
          <meshStandardMaterial {...frameMaterialProps} />
        </mesh>
        <mesh position={[-width / 2 + fw / 2 + 0.002, 0, 0]} castShadow>
          <boxGeometry args={[fw, glassH, ft]} />
          <meshStandardMaterial {...frameMaterialProps} />
        </mesh>
        <mesh position={[width / 2 - fw / 2 - 0.002, 0, 0]} castShadow>
          <boxGeometry args={[fw, glassH, ft]} />
          <meshStandardMaterial {...frameMaterialProps} />
        </mesh>

        {/* Center Double-Door Aluminum Mullion */}
        {hasDoubleDoor && drawerCount === 0 && (
          <mesh position={[0, 0, 0]} castShadow>
            <boxGeometry args={[fw * 0.9, glassH, ft]} />
            <meshStandardMaterial {...frameMaterialProps} />
          </mesh>
        )}

        {/* Drawer Horizontal Aluminum Frame Dividers */}
        {drawerDividerYs.map((divY, idx) => (
          <mesh key={idx} position={[0, divY, 0.001]} castShadow>
            <boxGeometry args={[glassW, fw * 0.6, ft]} />
            <meshStandardMaterial {...frameMaterialProps} />
          </mesh>
        ))}

        {/* Crystal-Clear Transparent Glass Sheet */}
        <mesh position={[0, 0, 0]} renderOrder={2}>
          <boxGeometry args={[glassW, glassH, 0.004]} />
          {realistic ? (
            <meshPhysicalMaterial
              color="#f8fafc"
              transparent
              opacity={0.18}
              roughness={0.05}
              metalness={0.05}
              clearcoat={1.0}
              clearcoatRoughness={0.04}
              reflectivity={0.9}
              depthWrite={false}
            />
          ) : (
            <meshStandardMaterial
              color="#e0f2fe"
              transparent
              opacity={0.22}
              roughness={0.08}
              metalness={0.25}
              depthWrite={false}
            />
          )}
        </mesh>

        {/* Door / Drawer Handles */}
        {drawerCount === 1 ? (
          <mesh position={[0, height * 0.25, ft / 2 + 0.006]}>
            <boxGeometry args={[Math.min(width * 0.55, width - 0.08), 0.01, 0.012]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
          </mesh>
        ) : drawerCount === 2 ? (
          <>
            <mesh position={[0, height * 0.24, ft / 2 + 0.006]}>
              <boxGeometry args={[Math.min(width * 0.55, width - 0.08), 0.01, 0.012]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
            </mesh>
            <mesh position={[0, -height * 0.14, ft / 2 + 0.006]}>
              <boxGeometry args={[Math.min(width * 0.55, width - 0.08), 0.01, 0.012]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
            </mesh>
          </>
        ) : drawerCount === 3 ? (
          <>
            <mesh position={[0, height * 0.28, ft / 2 + 0.006]}>
              <boxGeometry args={[Math.min(width * 0.55, width - 0.08), 0.01, 0.012]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0, ft / 2 + 0.006]}>
              <boxGeometry args={[Math.min(width * 0.55, width - 0.08), 0.01, 0.012]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
            </mesh>
            <mesh position={[0, -height * 0.28, ft / 2 + 0.006]}>
              <boxGeometry args={[Math.min(width * 0.55, width - 0.08), 0.01, 0.012]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
            </mesh>
          </>
        ) : hasDoubleDoor ? (
          <>
            <mesh position={[-Math.min(0.045, width * 0.1), 0, ft / 2 + 0.006]}>
              <boxGeometry args={[0.008, Math.min(0.32, height * 0.28), 0.012]} />
              <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.2} />
            </mesh>
            <mesh position={[Math.min(0.045, width * 0.1), 0, ft / 2 + 0.006]}>
              <boxGeometry args={[0.008, Math.min(0.32, height * 0.28), 0.012]} />
              <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.2} />
            </mesh>
          </>
        ) : (
          <mesh position={[width / 2 - fw - 0.012, 0, ft / 2 + 0.006]}>
            <boxGeometry args={[0.008, Math.min(0.32, height * 0.28), 0.012]} />
            <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.2} />
          </mesh>
        )}
      </group>
    </group>
  );
};

/**
 * Hollow L-Corner transparent glass cabinet shell + inner glass panes & shelf.
 */
export const GlassCornerCompartment = ({
  width,
  height,
  depth,
  wing,
  position = [0, 0, 0],
  carcassColor = '#334155',
  interiorColor = '#f4f4df',
  realistic = false,
  roughness = 0.35
}) => {
  const t = Math.min(0.018, wing * 0.08);
  const fw = 0.024;
  const ft = 0.012;
  const armExtW = Math.max(0.08, width - wing);
  const armExtD = Math.max(0.08, depth - wing);
  const innerH = Math.max(0.05, height - t * 2);

  return (
    <group position={position}>
      {/* Outer L-Shaped Carcass Back & End Walls (hollow inside) */}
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

      {/* L-Shaped Top & Bottom Carcass Plates */}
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

      {/* Interior L-Shaped Transparent Glass Shelf */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0, -depth / 2 + wing / 2]} renderOrder={1}>
          <boxGeometry args={[width - t * 2, 0.007, wing - t * 2]} />
          <meshStandardMaterial color="#d9f99d" transparent opacity={0.42} roughness={0.1} depthWrite={false} />
        </mesh>
        <mesh position={[-width / 2 + wing / 2, 0, wing / 2]} renderOrder={1}>
          <boxGeometry args={[wing - t * 2, 0.007, armExtD - t]} />
          <meshStandardMaterial color="#d9f99d" transparent opacity={0.42} roughness={0.1} depthWrite={false} />
        </mesh>
      </group>

      {/* Warm Interior LED Strips */}
      <mesh position={[0, height / 2 - t - 0.004, -depth / 2 + t + 0.03]}>
        <boxGeometry args={[Math.max(0.08, width - t * 2 - 0.02), 0.005, 0.012]} />
        <meshBasicMaterial color="#fef9c3" />
      </mesh>
      <mesh position={[-width / 2 + t + 0.03, height / 2 - t - 0.004, wing / 2]}>
        <boxGeometry args={[0.012, 0.005, Math.max(0.08, armExtD - t)]} />
        <meshBasicMaterial color="#fef9c3" />
      </mesh>

      {/* Inner Front Face 1: Horizontal Arm Glass Door + Black Frame */}
      <group position={[width / 2 - armExtW / 2, 0, -depth / 2 + wing - ft / 2]}>
        <mesh position={[0, height / 2 - fw / 2, 0]}>
          <boxGeometry args={[armExtW, fw, ft]} />
          <meshStandardMaterial color="#09090b" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0, -height / 2 + fw / 2, 0]}>
          <boxGeometry args={[armExtW, fw, ft]} />
          <meshStandardMaterial color="#09090b" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[armExtW / 2 - fw / 2, 0, 0]}>
          <boxGeometry args={[fw, innerH, ft]} />
          <meshStandardMaterial color="#09090b" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh renderOrder={2}>
          <boxGeometry args={[Math.max(0.04, armExtW - fw), Math.max(0.04, height - fw * 2), 0.004]} />
          {realistic ? (
            <meshPhysicalMaterial color="#f8fafc" transparent opacity={0.18} roughness={0.05} clearcoat={1} depthWrite={false} />
          ) : (
            <meshStandardMaterial color="#e0f2fe" transparent opacity={0.22} roughness={0.08} depthWrite={false} />
          )}
        </mesh>
      </group>

      {/* Inner Front Face 2: Perpendicular Arm Glass Door + Black Frame */}
      <group position={[-width / 2 + wing - ft / 2, 0, depth / 2 - armExtD / 2]}>
        <mesh position={[0, height / 2 - fw / 2, 0]}>
          <boxGeometry args={[ft, fw, armExtD]} />
          <meshStandardMaterial color="#09090b" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0, -height / 2 + fw / 2, 0]}>
          <boxGeometry args={[ft, fw, armExtD]} />
          <meshStandardMaterial color="#09090b" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0, armExtD / 2 - fw / 2]}>
          <boxGeometry args={[ft, innerH, fw]} />
          <meshStandardMaterial color="#09090b" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh renderOrder={2}>
          <boxGeometry args={[0.004, Math.max(0.04, height - fw * 2), Math.max(0.04, armExtD - fw)]} />
          {realistic ? (
            <meshPhysicalMaterial color="#f8fafc" transparent opacity={0.18} roughness={0.05} clearcoat={1} depthWrite={false} />
          ) : (
            <meshStandardMaterial color="#e0f2fe" transparent opacity={0.22} roughness={0.08} depthWrite={false} />
          )}
        </mesh>
      </group>
    </group>
  );
};
