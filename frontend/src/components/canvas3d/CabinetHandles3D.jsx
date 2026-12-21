import React from 'react';

const HANDLE_COLORS = {
  G_PROFILE: { primary: '#94a3b8', groove: '#09090b', metalness: 0.88, roughness: 0.2 },
  TOP_EDGE: { primary: '#1e293b', groove: '#e2e8f0', metalness: 0.85, roughness: 0.22 },
  SLIM_HANDLE: { primary: '#cbd5e1', groove: '#0f172a', metalness: 0.92, roughness: 0.16 }
};

/**
 * Slim minimalist architectural bar handle (horizontal or vertical)
 */
const SlimBarHandle = ({ position, length = 0.16, vertical = true, color = '#cbd5e1' }) => {
  const barThickness = 0.007;
  const standoffDepth = 0.011;
  const postOffset = Math.max(0.02, length * 0.36);

  return (
    <group position={position}>
      {/* Main thin pull bar */}
      <mesh position={[0, 0, standoffDepth]} castShadow>
        <boxGeometry
          args={
            vertical
              ? [barThickness, length, barThickness]
              : [length, barThickness, barThickness]
          }
        />
        <meshStandardMaterial color={color} metalness={0.92} roughness={0.16} />
      </mesh>
      {/* Two sleek standoff posts */}
      {[-postOffset, postOffset].map((off, i) => (
        <mesh
          key={i}
          position={vertical ? [0, off, standoffDepth / 2] : [off, 0, standoffDepth / 2]}
        >
          <boxGeometry args={[0.005, 0.005, standoffDepth]} />
          <meshStandardMaterial color={color} metalness={0.9} roughness={0.2} />
        </mesh>
      ))}
    </group>
  );
};

/**
 * Door Handles supporting G-Profile, Top-Edge Lip, and Slim Handle
 */
export const DoorHandles3D = ({
  handleType = 'SLIM_HANDLE',
  doorCount = 1,
  width,
  height,
  doorZ,
  centerY = 0,
  isWall = false,
  isTall = false,
  renderSeams = true,
  metalColor
}) => {
  const palette = HANDLE_COLORS[handleType] || HANDLE_COLORS.SLIM_HANDLE;
  const barColor = metalColor || palette.primary;

  const seamXs =
    doorCount === 3
      ? [-width / 6, width / 6]
      : doorCount === 2
      ? [0]
      : [];

  const handleXs =
    doorCount === 3
      ? [
          -width / 6 - Math.min(0.045, width * 0.04),
          -width / 6 + Math.min(0.045, width * 0.04),
          width / 6 + Math.min(0.045, width * 0.04)
        ]
      : doorCount === 2
      ? [-Math.min(0.052, width * 0.11), Math.min(0.052, width * 0.11)]
      : [width * 0.35];

  const doorPanelCentersX =
    doorCount === 3
      ? [-width / 3, 0, width / 3]
      : doorCount === 2
      ? [-width / 4, width / 4]
      : [0];

  const eachDoorW = width / doorCount;
  const pullY = isWall
    ? centerY - height * 0.22
    : isTall
    ? centerY + 0.08
    : centerY + height * 0.14;
  const slimLen = isTall ? 0.36 : isWall ? 0.13 : 0.16;

  return (
    <group>
      {/* Door split shadow seams */}
      {renderSeams &&
        seamXs.map((sx, idx) => (
          <mesh key={`seam-${idx}`} position={[sx, centerY, doorZ + 0.002]}>
            <boxGeometry args={[0.005, Math.max(0.04, height - 0.015), 0.004]} />
            <meshStandardMaterial color="#09090b" />
          </mesh>
        ))}

      {handleType === 'G_PROFILE' ? (
        isTall ? (
          /* Vertical anodized G-Profile channel along Tall opening edge */
          <group>
            {(doorCount >= 2 ? [-0.016, 0.016] : [width / 2 - 0.014]).map((gx, i) => (
              <group key={`vg-${i}`} position={[gx, centerY, doorZ + 0.005]}>
                <mesh>
                  <boxGeometry args={[0.018, height - 0.025, 0.012]} />
                  <meshStandardMaterial color="#09090b" roughness={0.65} />
                </mesh>
                <mesh position={[0, 0, 0.007]} castShadow>
                  <boxGeometry args={[0.012, height - 0.025, 0.006]} />
                  <meshStandardMaterial
                    color={barColor}
                    metalness={palette.metalness}
                    roughness={palette.roughness}
                  />
                </mesh>
              </group>
            ))}
          </group>
        ) : (
          /* Full-width Horizontal G-Profile recessed aluminum channel */
          <group
            position={[
              0,
              isWall ? centerY - height / 2 + 0.013 : centerY + height / 2 - 0.014,
              doorZ + 0.005
            ]}
          >
            <mesh>
              <boxGeometry args={[width - 0.006, 0.022, 0.012]} />
              <meshStandardMaterial color="#09090b" roughness={0.7} />
            </mesh>
            <mesh
              position={[0, isWall ? -0.007 : 0.007, 0.007]}
              castShadow
            >
              <boxGeometry args={[width - 0.006, 0.006, 0.014]} />
              <meshStandardMaterial
                color={barColor}
                metalness={palette.metalness}
                roughness={palette.roughness}
              />
            </mesh>
          </group>
        )
      ) : handleType === 'TOP_EDGE' ? (
        isTall ? (
          /* Concealed Vertical Edge-Lip Pull on Tall Units */
          <group>
            {(doorCount >= 2 ? [-0.014, 0.014] : [width / 2 - 0.01]).map((gx, i) => (
              <mesh
                key={`te-tall-${i}`}
                position={[gx, centerY + 0.1, doorZ + 0.011]}
                castShadow
              >
                <boxGeometry args={[0.01, 0.24, 0.02]} />
                <meshStandardMaterial
                  color={barColor}
                  metalness={palette.metalness}
                  roughness={palette.roughness}
                />
              </mesh>
            ))}
          </group>
        ) : (
          /* Sleek Top-Edge (or Bottom-Edge on Wall) Lip Pull per Door */
          <group>
            {doorPanelCentersX.map((cx, i) => {
              const lipW = Math.min(0.24, eachDoorW * 0.52);
              const lipY = isWall
                ? centerY - height / 2 + 0.004
                : centerY + height / 2 - 0.004;
              return (
                <group key={`te-${i}`} position={[cx, lipY, doorZ + 0.01]}>
                  <mesh castShadow>
                    <boxGeometry args={[lipW, 0.007, 0.02]} />
                    <meshStandardMaterial
                      color={barColor}
                      metalness={palette.metalness}
                      roughness={palette.roughness}
                    />
                  </mesh>
                  <mesh position={[0, isWall ? 0.003 : -0.003, -0.006]}>
                    <boxGeometry args={[lipW - 0.006, 0.005, 0.006]} />
                    <meshStandardMaterial color={palette.groove} metalness={0.6} roughness={0.3} />
                  </mesh>
                </group>
              );
            })}
          </group>
        )
      ) : (
        /* Slim Architectural Bar Handles */
        <group>
          {handleXs.map((hx, idx) => (
            <SlimBarHandle
              key={`slim-${idx}`}
              position={[hx, pullY, doorZ + 0.002]}
              length={slimLen}
              vertical={true}
              color={barColor}
            />
          ))}
        </group>
      )}
    </group>
  );
};

/**
 * Drawer Handles supporting G-Profile, Top-Edge Lip, and Slim Handle
 */
export const DrawerHandles3D = ({
  handleType = 'SLIM_HANDLE',
  drawerCount = 1,
  drawerRatios = null,
  width,
  height,
  doorZ,
  centerY = 0,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  renderDividers = true,
  metalColor
}) => {
  const palette = HANDLE_COLORS[handleType] || HANDLE_COLORS.SLIM_HANDLE;
  const barColor = metalColor || palette.primary;
  const count = Math.max(1, drawerCount);

  const normalizedRatios =
    Array.isArray(drawerRatios) && drawerRatios.length === count
      ? (() => {
          const sum = drawerRatios.reduce((s, r) => s + (Number(r) || 0), 0);
          return sum > 0
            ? drawerRatios.map((r) => (Number(r) || 0) / sum)
            : Array.from({ length: count }, () => 1 / count);
        })()
      : Array.from({ length: count }, () => 1 / count);

  const slots = [];
  let cursorTop = centerY + height / 2;
  for (let i = 0; i < count; i++) {
    const slotH = height * normalizedRatios[i];
    const slotTopY = cursorTop;
    const slotCenterY = slotTopY - slotH / 2;
    slots.push({ slotH, slotTopY, slotCenterY });
    cursorTop -= slotH;
  }

  const dividerYs = slots.slice(0, -1).map((s) => s.slotTopY - s.slotH);

  const handleBandXs = Math.min(width * 0.58, width - 0.08);
  const topLipW = Math.min(0.28, width * 0.48);

  return (
    <group position={position} rotation={rotation}>
      {/* Horizontal Drawer Gap Dividers */}
      {renderDividers &&
        dividerYs.map((dy, idx) => (
          <mesh key={`div-${idx}`} position={[0, dy, doorZ + 0.002]}>
            <boxGeometry args={[width - 0.008, 0.006, 0.004]} />
            <meshStandardMaterial color="#09090b" />
          </mesh>
        ))}

      {slots.map(({ slotH, slotTopY, slotCenterY }, idx) => {

        if (handleType === 'G_PROFILE') {
          return (
            <group key={`dg-${idx}`} position={[0, slotTopY - 0.013, doorZ + 0.005]}>
              <mesh>
                <boxGeometry args={[width - 0.006, 0.02, 0.012]} />
                <meshStandardMaterial color="#09090b" roughness={0.7} />
              </mesh>
              <mesh position={[0, 0.006, 0.007]} castShadow>
                <boxGeometry args={[width - 0.006, 0.006, 0.014]} />
                <meshStandardMaterial
                  color={barColor}
                  metalness={palette.metalness}
                  roughness={palette.roughness}
                />
              </mesh>
            </group>
          );
        }

        if (handleType === 'TOP_EDGE') {
          return (
            <group key={`dte-${idx}`} position={[0, slotTopY - 0.005, doorZ + 0.01]}>
              <mesh castShadow>
                <boxGeometry args={[topLipW, 0.007, 0.02]} />
                <meshStandardMaterial
                  color={barColor}
                  metalness={palette.metalness}
                  roughness={palette.roughness}
                />
              </mesh>
              <mesh position={[0, -0.003, -0.006]}>
                <boxGeometry args={[topLipW - 0.006, 0.005, 0.006]} />
                <meshStandardMaterial color={palette.groove} metalness={0.6} roughness={0.3} />
              </mesh>
            </group>
          );
        }

        return (
          <SlimBarHandle
            key={`dslim-${idx}`}
            position={[0, slotCenterY + Math.min(0.05, slotH * 0.22), doorZ + 0.002]}
            length={handleBandXs}
            vertical={false}
            color={barColor}
          />
        );
      })}
    </group>
  );
};

/**
 * Half-Blocked L-Corner Cabinet with Recessed Blind Panel on one half and Drawers on the other
 */
export const CornerHalfBlockedDrawers3D = ({
  cornerMode = 'BLOCK_LEFT_DRAWERS',
  handleType = 'SLIM_HANDLE',
  drawerCount = 3,
  drawerRatios = null,
  width,
  height,
  depth,
  wing,
  armExtWidth,
  armExtDepth,
  centerY = 0,
  metalColor
}) => {
  const arm1X = width / 2 - armExtWidth / 2;
  const arm1Z = -depth / 2 + wing;
  const arm2X = -width / 2 + wing;
  const arm2Z = depth / 2 - armExtDepth / 2;
  const blockLeft = cornerMode !== 'BLOCK_RIGHT_DRAWERS';

  const renderBlindPanel = (pos, rotY, panelW) => (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* Flush dark matte blind-corner filler panel (no doors/handles) */}
      <mesh position={[0, 0, 0.002]} castShadow receiveShadow>
        <boxGeometry args={[Math.max(0.05, panelW - 0.012), Math.max(0.1, height - 0.014), 0.006]} />
        <meshStandardMaterial color="#0f172a" roughness={0.78} metalness={0.12} />
      </mesh>
      {/* Subtle architectural blind reveal frame */}
      <mesh position={[0, 0, 0.006]}>
        <boxGeometry args={[Math.max(0.04, panelW - 0.045), Math.max(0.08, height - 0.048), 0.003]} />
        <meshStandardMaterial color="#1e293b" roughness={0.65} metalness={0.18} />
      </mesh>
    </group>
  );

  return (
    <group>
      {blockLeft ? (
        <>
          {renderBlindPanel([arm2X, centerY, arm2Z], Math.PI / 2, armExtDepth)}
          <DrawerHandles3D
            handleType={handleType}
            drawerCount={drawerCount}
            drawerRatios={drawerRatios}
            width={armExtWidth}
            height={height}
            doorZ={0}
            position={[arm1X, centerY, arm1Z]}
            rotation={[0, 0, 0]}
            metalColor={metalColor}
          />
        </>
      ) : (
        <>
          {renderBlindPanel([arm1X, centerY, arm1Z], 0, armExtWidth)}
          <DrawerHandles3D
            handleType={handleType}
            drawerCount={drawerCount}
            drawerRatios={drawerRatios}
            width={armExtDepth}
            height={height}
            doorZ={0}
            position={[arm2X, centerY, arm2Z]}
            rotation={[0, Math.PI / 2, 0]}
            metalColor={metalColor}
          />
        </>
      )}
    </group>
  );
};

/**
 * Inner L-Corner Cabinet Handles supporting G-Profile, Top-Edge, and Slim Handle
 */
export const CornerHandles3D = ({
  handleType = 'SLIM_HANDLE',
  width,
  height,
  depth,
  wing,
  armExtWidth,
  armExtDepth,
  centerY = 0,
  isWall = false,
  metalColor
}) => {
  const palette = HANDLE_COLORS[handleType] || HANDLE_COLORS.SLIM_HANDLE;
  const barColor = metalColor || palette.primary;

  const arm1X = width / 2 - armExtWidth / 2;
  const arm1Z = -depth / 2 + wing;
  const arm2X = -width / 2 + wing;
  const arm2Z = depth / 2 - armExtDepth / 2;

  if (handleType === 'G_PROFILE') {
    const gy = isWall ? centerY - height / 2 + 0.013 : centerY + height / 2 - 0.014;
    return (
      <group>
        <group position={[arm1X, gy, arm1Z + 0.005]}>
          <mesh>
            <boxGeometry args={[armExtWidth - 0.01, 0.022, 0.012]} />
            <meshStandardMaterial color="#09090b" roughness={0.7} />
          </mesh>
          <mesh position={[0, isWall ? -0.006 : 0.006, 0.007]}>
            <boxGeometry args={[armExtWidth - 0.01, 0.006, 0.014]} />
            <meshStandardMaterial color={barColor} metalness={palette.metalness} roughness={palette.roughness} />
          </mesh>
        </group>
        <group position={[arm2X + 0.005, gy, arm2Z]}>
          <mesh>
            <boxGeometry args={[0.012, 0.022, armExtDepth - 0.01]} />
            <meshStandardMaterial color="#09090b" roughness={0.7} />
          </mesh>
          <mesh position={[0.007, isWall ? -0.006 : 0.006, 0]}>
            <boxGeometry args={[0.014, 0.006, armExtDepth - 0.01]} />
            <meshStandardMaterial color={barColor} metalness={palette.metalness} roughness={palette.roughness} />
          </mesh>
        </group>
      </group>
    );
  }

  if (handleType === 'TOP_EDGE') {
    const ly = isWall ? centerY - height / 2 + 0.005 : centerY + height / 2 - 0.005;
    return (
      <group>
        <mesh position={[arm1X, ly, arm1Z + 0.01]}>
          <boxGeometry args={[Math.min(0.18, armExtWidth * 0.55), 0.007, 0.02]} />
          <meshStandardMaterial color={barColor} metalness={palette.metalness} roughness={palette.roughness} />
        </mesh>
        <mesh position={[arm2X + 0.01, ly, arm2Z]}>
          <boxGeometry args={[0.02, 0.007, Math.min(0.18, armExtDepth * 0.55)]} />
          <meshStandardMaterial color={barColor} metalness={palette.metalness} roughness={palette.roughness} />
        </mesh>
      </group>
    );
  }

  const sy = isWall ? centerY - height * 0.24 : centerY + height * 0.15;
  return (
    <group>
      <SlimBarHandle position={[arm1X, sy, arm1Z + 0.002]} length={0.14} vertical={true} color={barColor} />
      <group position={[arm2X + 0.012, sy, arm2Z]}>
        <mesh>
          <boxGeometry args={[0.007, 0.14, 0.007]} />
          <meshStandardMaterial color={barColor} metalness={0.92} roughness={0.16} />
        </mesh>
      </group>
    </group>
  );
};
