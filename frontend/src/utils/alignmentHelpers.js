import {
  clampWithinRoom,
  snapToGridMm,
  isCabinetColliding,
  isBaseCabinetType,
  isWallElevatedType,
  getCabinetFloorRects
} from './coordinates.js';
import { getApplianceSpec } from './applianceHelpers.js';

const DEFAULT_EDGE_SNAP_MM = 250;
const DEFAULT_WALL_SNAP_MM = 120;

const getEffectiveBox = (item, posX = item.posX, posY = item.posY, rotation = item.rotation) => {
  const rot = rotation || 0;
  const isRot = rot === 90 || rot === 270;
  const widthMm = item.widthMm || 600;
  const depthMm = item.depthMm || 500;
  const effW = isRot ? depthMm : widthMm;
  const effD = isRot ? widthMm : depthMm;
  return {
    left: posX,
    top: posY,
    right: posX + effW,
    bottom: posY + effD,
    effW,
    effD
  };
};

const toCollisionBox = (item, posX, posY, posZ, rotation, isAppliance) => ({
  id: item.id,
  cabinetType: isAppliance
    ? item.kind === 'chimney'
      ? 'WALL'
      : 'BASE'
    : item.cabinetType || 'BASE',
  widthMm: item.widthMm || 600,
  depthMm: item.depthMm || 500,
  heightMm: item.heightMm || 860,
  posX,
  posY,
  posZ: posZ ?? item.posZ ?? 0,
  rotation: rotation ?? item.rotation ?? 0
});

const overlap1D = (a1, a2, b1, b2, tol = 250) => a1 <= b2 + tol && a2 + tol >= b1;

/**
 * Align a dropped or dragged component (cabinet or appliance) cleanly with nearby
 * components and room walls without creating overlaps.
 */
export const alignComponentWithNearby = (
  item,
  {
    cabinets = [],
    appliances = [],
    roomWidthMm = 4500,
    roomLengthMm = 3600,
    roomHeightMm = 2800,
    isAppliance = false,
    allowAutoRotate = false
  } = {}
) => {
  if (!item) return item;

  const curRot = item.rotation || 0;
  const curPosZ = item.posZ ?? 0;
  const itemSpec = isAppliance ? getApplianceSpec(item.kind) : null;

  // Build peer collision items excluding self
  const peerBoxes = [
    ...(cabinets || [])
      .filter((c) => c.id !== item.id)
      .map((c) => ({ ...c, __isCabinet: true })),
    ...(appliances || [])
      .filter((a) => a.id !== item.id)
      .map((a) => ({
        ...toCollisionBox(a, a.posX || 0, a.posY || 0, a.posZ || 0, a.rotation || 0, true),
        __isAppliance: true,
        kind: a.kind,
        original: a
      }))
  ];

  // ------------------------------------------------------------------
  // 1. COUNTERTOP APPLIANCES: align onto nearby Base Cabinet & neighbors
  // ------------------------------------------------------------------
  if (isAppliance && itemSpec?.placementSurface === 'COUNTERTOP') {
    const startBox = getEffectiveBox(item, item.posX || 0, item.posY || 0, curRot);
    const startCx = (startBox.left + startBox.right) / 2;
    const startCy = (startBox.top + startBox.bottom) / 2;

    const baseHosts = (cabinets || []).filter(
      (c) =>
        (isBaseCabinetType(c.cabinetType) || c.cabinetType === 'CORNER') &&
        c.cabinetType !== 'SINK_BASE'
    );

    let bestCounterResult = null;
    let bestCounterDist = 260;

    baseHosts.forEach((host) => {
      const hostRot = allowAutoRotate ? host.rotation || 0 : curRot;
      const hostRects = getCabinetFloorRects(host);
      hostRects.forEach((hr) => {
        const clampedX = Math.max(hr.left, Math.min(startCx - (hostRot === 90 || hostRot === 270 ? item.depthMm : item.widthMm) / 2, hr.right));
        const clampedY = Math.max(hr.top, Math.min(startCy - (hostRot === 90 || hostRot === 270 ? item.widthMm : item.depthMm) / 2, hr.bottom));
        const probeBox = getEffectiveBox(item, clampedX, clampedY, hostRot);
        const dist = Math.hypot(
          Math.max(hr.left - startCx, 0, startCx - hr.right),
          Math.max(hr.top - startCy, 0, startCy - hr.bottom)
        );
        if (dist > bestCounterDist) return;

        // Center along host's depth axis and clamp inside host bounds
        const isHostRot = hostRot === 90 || hostRot === 270;
        let alignedX = Math.max(hr.left, Math.min(hr.right - probeBox.effW, Math.round(startCx - probeBox.effW / 2)));
        let alignedY = Math.max(hr.top, Math.min(hr.bottom - probeBox.effD, Math.round(startCy - probeBox.effD / 2)));

        if (isHostRot) {
          alignedX = hr.left + Math.round((hr.right - hr.left - probeBox.effW) / 2);
        } else {
          alignedY = hr.top + Math.round((hr.bottom - hr.top - probeBox.effD) / 2);
        }

        // Also align horizontally along counter with any adjacent countertop appliance on the same run
        const nearbyCounterApps = (appliances || []).filter(
          (a) =>
            a.id !== item.id &&
            getApplianceSpec(a.kind).placementSurface === 'COUNTERTOP'
        );

        const nearbySnapXs = [alignedX];
        const nearbySnapYs = [alignedY];

        if (!isHostRot) {
          nearbySnapXs.push(hr.left + 25, hr.right - probeBox.effW - 25);
        } else {
          nearbySnapYs.push(hr.top + 25, hr.bottom - probeBox.effD - 25);
        }

        nearbyCounterApps.forEach((other) => {
          const ob = getEffectiveBox(other);
          if (Math.abs(alignedX - (ob.right + 50)) <= 350) nearbySnapXs.push(ob.right + 50);
          if (Math.abs(alignedX + probeBox.effW - (ob.left - 50)) <= 350) {
            nearbySnapXs.push(ob.left - 50 - probeBox.effW);
          }
          if (Math.abs(alignedY - (ob.bottom + 50)) <= 350) nearbySnapYs.push(ob.bottom + 50);
          if (Math.abs(alignedY + probeBox.effD - (ob.top - 50)) <= 350) {
            nearbySnapYs.push(ob.top - 50 - probeBox.effD);
          }
          // Align centerline depth with sibling on same counter run
          if (Math.abs(alignedY - ob.top) <= 150 && !isHostRot) nearbySnapYs.push(ob.top);
          if (Math.abs(alignedX - ob.left) <= 150 && isHostRot) nearbySnapXs.push(ob.left);
        });

        let chosenX = null;
        let chosenY = null;
        let bestComboScore = Infinity;

        nearbySnapXs.forEach((cx) => {
          nearbySnapYs.forEach((cy) => {
            const clampedInsideHostX = Math.max(
              hr.left,
              Math.min(hr.right - probeBox.effW, cx)
            );
            const clampedInsideHostY = Math.max(
              hr.top,
              Math.min(hr.bottom - probeBox.effD, cy)
            );
            const c = clampWithinRoom(
              snapToGridMm(clampedInsideHostX, 25),
              snapToGridMm(clampedInsideHostY, 25),
              item.widthMm,
              item.depthMm,
              roomWidthMm,
              roomLengthMm,
              hostRot
            );
            const testApp = toCollisionBox(item, c.posX, c.posY, host.heightMm || 860, hostRot, true);
            const overlapsApp = nearbyCounterApps.some((other) =>
              isCabinetColliding(testApp, toCollisionBox(other, other.posX, other.posY, other.posZ, other.rotation, true))
            );
            if (overlapsApp) return;
            const moveDist = Math.hypot(c.posX - alignedX, c.posY - alignedY);
            if (moveDist < bestComboScore) {
              bestComboScore = moveDist;
              chosenX = c.posX;
              chosenY = c.posY;
            }
          });
        });

        if (chosenX !== null && chosenY !== null && dist < bestCounterDist) {
          bestCounterDist = dist;
          bestCounterResult = {
            ...item,
            posX: chosenX,
            posY: chosenY,
            posZ: host.heightMm || 860,
            rotation: hostRot
          };
        }
      });
    });

    if (bestCounterResult) {
      return bestCounterResult;
    }
  }

  // ------------------------------------------------------------------
  // 2. CHIMNEY ALIGNMENT: snap centered over nearby Stove or HOB_BASE
  // ------------------------------------------------------------------
  if (
    (isAppliance && item.kind === 'chimney') ||
    (!isAppliance && (item.notes || '').toLowerCase().includes('[chimney:'))
  ) {
    const startBox = getEffectiveBox(item, item.posX || 0, item.posY || 0, curRot);
    const startCx = (startBox.left + startBox.right) / 2;
    const startCy = (startBox.top + startBox.bottom) / 2;

    const cookTargets = [
      ...(appliances || []).filter((a) => a.kind === 'stove'),
      ...(cabinets || []).filter((c) => c.cabinetType === 'HOB_BASE')
    ];

    let nearestTarget = null;
    let nearestDist = 400;
    cookTargets.forEach((t) => {
      const tb = getEffectiveBox(t);
      const tcx = (tb.left + tb.right) / 2;
      const tcy = (tb.top + tb.bottom) / 2;
      const d = Math.hypot(startCx - tcx, startCy - tcy);
      if (d < nearestDist) {
        nearestDist = d;
        nearestTarget = t;
      }
    });

    if (nearestTarget) {
      const targetRot = allowAutoRotate ? nearestTarget.rotation || 0 : curRot;
      const tb = getEffectiveBox(nearestTarget);
      const cb = getEffectiveBox(item, 0, 0, targetRot);
      let cx = Math.round((tb.left + tb.right - cb.effW) / 2);
      let cy = tb.top;
      if (targetRot === 90) {
        cx = tb.right - cb.effW;
        cy = Math.round((tb.top + tb.bottom - cb.effD) / 2);
      } else if (targetRot === 180) {
        cy = tb.bottom - cb.effD;
      } else if (targetRot === 270) {
        cx = tb.left;
        cy = Math.round((tb.top + tb.bottom - cb.effD) / 2);
      }
      const clamped = clampWithinRoom(
        snapToGridMm(cx, 25),
        snapToGridMm(cy, 25),
        item.widthMm,
        item.depthMm,
        roomWidthMm,
        roomLengthMm,
        targetRot
      );
      const candidateBox = toCollisionBox(
        item,
        clamped.posX,
        clamped.posY,
        curPosZ,
        targetRot,
        isAppliance
      );
      const hitsPeer = peerBoxes.some((p) => isCabinetColliding(candidateBox, p));
      if (!hitsPeer) {
        return {
          ...item,
          posX: clamped.posX,
          posY: clamped.posY,
          rotation: targetRot
        };
      }
    }
  }

  // ------------------------------------------------------------------
  // 2B. WALL COMPONENT ALIGNMENT: prioritize nearby wall peers, wall
  //     edges, matching rotation along wall runs, and elevation (posZ)
  // ------------------------------------------------------------------
  if (!isAppliance && isWallElevatedType(item.cabinetType)) {
    const wallPeers = peerBoxes.filter(
      (p) => (p.posZ || 0) + (p.heightMm || 720) > 1100
    );
    const lowerBasePeers = peerBoxes.filter(
      (p) => (p.posZ || 0) + (p.heightMm || 720) <= 1100
    );
    const elevatedWallPeers = wallPeers.filter(
      (p) =>
        (p.posZ || 0) >= 1000 &&
        ((p.__isCabinet && isWallElevatedType(p.cabinetType)) || p.kind === 'chimney')
    );

    const rawX = item.posX || 0;
    const rawY = item.posY || 0;
    const WALL_ATTACH_MM = 350;
    const WALL_COPLANAR_MM = 240;
    const WALL_EDGE_MM = 220;

    // Determine candidate rotations (keep current, plus matching nearby wall run or wall edge on fresh drop)
    const rotSet = new Set([curRot]);
    if (allowAutoRotate || wallPeers.length > 0) {
      elevatedWallPeers.forEach((wp) => {
        const wRot = wp.rotation || 0;
        if (wRot === curRot) return;
        const wb = getEffectiveBox(wp);
        const wCx = (wb.left + wb.right) / 2;
        const wCy = (wb.top + wb.bottom) / 2;
        const sb = getEffectiveBox(item, rawX, rawY, curRot);
        const sCx = (sb.left + sb.right) / 2;
        const sCy = (sb.top + sb.bottom) / 2;
        if (Math.hypot(sCx - wCx, sCy - wCy) <= 1200) {
          rotSet.add(wRot);
        }
      });
      if (allowAutoRotate) {
        if (rawX <= WALL_EDGE_MM) rotSet.add(270);
        if (rawX + (item.widthMm || 600) >= roomWidthMm - WALL_EDGE_MM) rotSet.add(90);
        if (rawY <= WALL_EDGE_MM) rotSet.add(0);
        if (rawY + (item.depthMm || 350) >= roomLengthMm - WALL_EDGE_MM) rotSet.add(180);
      }
    }

    let bestWallCandidate = null;
    let bestWallScore = Infinity;

    rotSet.forEach((candRot) => {
      const sb = getEffectiveBox(item, rawX, rawY, candRot);
      const { effW, effD } = sb;

      const snappedXs = new Set();
      const snappedYs = new Set();
      const xRefElev = new Map();
      const yRefElev = new Map();

      // Room perimeter wall snaps
      if (Math.abs(rawX) <= WALL_EDGE_MM) snappedXs.add(0);
      if (Math.abs(rawX + effW - roomWidthMm) <= WALL_EDGE_MM) {
        snappedXs.add(Math.max(0, roomWidthMm - effW));
      }
      if (Math.abs(rawY) <= WALL_EDGE_MM) snappedYs.add(0);
      if (Math.abs(rawY + effD - roomLengthMm) <= WALL_EDGE_MM) {
        snappedYs.add(Math.max(0, roomLengthMm - effD));
      }

      const rawBox = toCollisionBox(item, rawX, rawY, curPosZ, candRot, false);

      wallPeers.forEach((peer) => {
        const rects = peer.__isCabinet
          ? getCabinetFloorRects(peer)
          : [
              {
                left: peer.posX,
                top: peer.posY,
                right:
                  peer.posX +
                  (peer.rotation === 90 || peer.rotation === 270 ? peer.depthMm : peer.widthMm),
                bottom:
                  peer.posY +
                  (peer.rotation === 90 || peer.rotation === 270 ? peer.widthMm : peer.depthMm)
              }
            ];

        const peerIsElevatedWall =
          (peer.posZ || 0) >= 1000 &&
          ((peer.__isCabinet && isWallElevatedType(peer.cabinetType)) || peer.kind === 'chimney');
        const colliding = isCabinetColliding(rawBox, peer);
        const reachX = colliding ? Math.max(WALL_ATTACH_MM, peer.widthMm || 600) : WALL_ATTACH_MM;
        const reachY = colliding ? Math.max(WALL_ATTACH_MM, peer.depthMm || 600) : WALL_ATTACH_MM;

        rects.forEach((pr) => {
          const yNear = overlap1D(sb.top, sb.bottom, pr.top, pr.bottom, reachY);
          const xNear = overlap1D(sb.left, sb.right, pr.left, pr.right, reachX);

          if (yNear) {
            if (Math.abs(sb.left - pr.right) <= reachX) {
              snappedXs.add(pr.right);
              if (peerIsElevatedWall) xRefElev.set(pr.right, peer.posZ);
            }
            if (Math.abs(sb.right - pr.left) <= reachX) {
              const vx = pr.left - effW;
              snappedXs.add(vx);
              if (peerIsElevatedWall) xRefElev.set(vx, peer.posZ);
            }
            if (Math.abs(sb.top - pr.top) <= WALL_COPLANAR_MM) {
              snappedYs.add(pr.top);
              if (peerIsElevatedWall) yRefElev.set(pr.top, peer.posZ);
            }
            if (Math.abs(sb.bottom - pr.bottom) <= WALL_COPLANAR_MM && peerIsElevatedWall) {
              const vy = pr.bottom - effD;
              snappedYs.add(vy);
              yRefElev.set(vy, peer.posZ);
            }
          }

          if (xNear) {
            if (Math.abs(sb.top - pr.bottom) <= reachY) {
              snappedYs.add(pr.bottom);
              if (peerIsElevatedWall) yRefElev.set(pr.bottom, peer.posZ);
            }
            if (Math.abs(sb.bottom - pr.top) <= reachY) {
              const vy = pr.top - effD;
              snappedYs.add(vy);
              if (peerIsElevatedWall) yRefElev.set(vy, peer.posZ);
            }
            if (Math.abs(sb.left - pr.left) <= WALL_COPLANAR_MM) {
              snappedXs.add(pr.left);
              if (peerIsElevatedWall) xRefElev.set(pr.left, peer.posZ);
            }
            if (Math.abs(sb.right - pr.right) <= WALL_COPLANAR_MM && peerIsElevatedWall) {
              const vx = pr.right - effW;
              snappedXs.add(vx);
              xRefElev.set(vx, peer.posZ);
            }
          }
        });
      });

      const baseAlignXs = new Set();
      const baseAlignYs = new Set();
      lowerBasePeers.forEach((bp) => {
        const rects = bp.__isCabinet
          ? getCabinetFloorRects(bp)
          : [
              {
                left: bp.posX,
                top: bp.posY,
                right:
                  bp.posX +
                  (bp.rotation === 90 || bp.rotation === 270 ? bp.depthMm : bp.widthMm),
                bottom:
                  bp.posY +
                  (bp.rotation === 90 || bp.rotation === 270 ? bp.widthMm : bp.depthMm)
              }
            ];
        rects.forEach((br) => {
          const yNear = overlap1D(sb.top, sb.bottom, br.top, br.bottom, WALL_COPLANAR_MM);
          const xNear = overlap1D(sb.left, sb.right, br.left, br.right, WALL_COPLANAR_MM);
          const isVertWall = candRot === 90 || candRot === 270;
          if (!isVertWall && yNear) {
            if (Math.abs(sb.left - br.left) <= 150) baseAlignXs.add(br.left);
            if (Math.abs(sb.right - br.right) <= 150) baseAlignXs.add(br.right - effW);
          }
          if (isVertWall && xNear) {
            if (Math.abs(sb.top - br.top) <= 150) baseAlignYs.add(br.top);
            if (Math.abs(sb.bottom - br.bottom) <= 150) baseAlignYs.add(br.bottom - effD);
          }
        });
      });

      const xCands = new Set([rawX, ...snappedXs, ...baseAlignXs]);
      const yCands = new Set([rawY, ...snappedYs, ...baseAlignYs]);

      xCands.forEach((cx) => {
        yCands.forEach((cy) => {
          const clamped = clampWithinRoom(
            cx,
            cy,
            item.widthMm || 600,
            item.depthMm || 350,
            roomWidthMm,
            roomLengthMm,
            candRot
          );
          const matchedElev = xRefElev.get(cx) ?? yRefElev.get(cy);
          const candPosZ =
            matchedElev !== undefined && Math.abs(curPosZ - matchedElev) <= 250
              ? matchedElev
              : curPosZ;

          const testBox = toCollisionBox(
            item,
            clamped.posX,
            clamped.posY,
            candPosZ,
            candRot,
            false
          );
          const collides = peerBoxes.some((peer) => isCabinetColliding(testBox, peer));
          if (collides) return;

          const dist = Math.hypot(clamped.posX - rawX, clamped.posY - rawY);
          if (dist > WALL_ATTACH_MM + 450) return;

          const didSnapX = snappedXs.has(cx) ? 320 : baseAlignXs.has(cx) ? 180 : 0;
          const didSnapY = snappedYs.has(cy) ? 320 : baseAlignYs.has(cy) ? 180 : 0;
          const elevBonus = xRefElev.has(cx) || yRefElev.has(cy) ? 120 : 0;
          const matchesAlignedWallRun = elevatedWallPeers.some((wp) => {
            if ((wp.rotation || 0) !== candRot) return false;
            const wb = getEffectiveBox(wp);
            const isVerticalRun = candRot === 90 || candRot === 270;
            return isVerticalRun
              ? clamped.posX === wb.left && Math.abs(clamped.posY - wb.bottom) <= 50 ||
                  clamped.posX === wb.left && Math.abs(clamped.posY + effD - wb.top) <= 50
              : clamped.posY === wb.top &&
                  (Math.abs(clamped.posX - wb.right) <= 50 ||
                    Math.abs(clamped.posX + effW - wb.left) <= 50);
          });
          const runMatchBonus = matchesAlignedWallRun ? 180 : 0;
          const rotPenalty = candRot === curRot ? 0 : 60;
          const snapBonus = didSnapX + didSnapY + elevBonus + runMatchBonus;
          const score = dist + rotPenalty - snapBonus;

          if (score < bestWallScore) {
            bestWallScore = score;
            bestWallCandidate = {
              ...item,
              posX: clamped.posX,
              posY: clamped.posY,
              posZ: Math.max(0, Math.min(roomHeightMm - 50, candPosZ)),
              rotation: candRot
            };
          }
        });
      });
    });

    if (bestWallCandidate) {
      return bestWallCandidate;
    }
  }

  // ------------------------------------------------------------------
  // 3. GENERAL MAGNETIC EDGE-TO-EDGE & COPLANAR ALIGNMENT
  // ------------------------------------------------------------------
  let targetRot = curRot;
  const rawX = item.posX || 0;
  const rawY = item.posY || 0;
  const selfBox = getEffectiveBox(item, rawX, rawY, targetRot);
  const { effW, effD } = selfBox;

  const snappedXs = new Set();
  const snappedYs = new Set();

  // Wall boundary snaps
  if (Math.abs(rawX) <= DEFAULT_WALL_SNAP_MM) snappedXs.add(0);
  if (Math.abs(rawX + effW - roomWidthMm) <= DEFAULT_WALL_SNAP_MM) {
    snappedXs.add(Math.max(0, roomWidthMm - effW));
  }
  if (Math.abs(rawY) <= DEFAULT_WALL_SNAP_MM) snappedYs.add(0);
  if (Math.abs(rawY + effD - roomLengthMm) <= DEFAULT_WALL_SNAP_MM) {
    snappedYs.add(Math.max(0, roomLengthMm - effD));
  }

  const rawCollisionBox = toCollisionBox(item, rawX, rawY, curPosZ, targetRot, isAppliance);
  const COPLANAR_ALIGN_MM = 150;

  // Gather alignment edges from nearby cabinets and appliances
  peerBoxes.forEach((peer) => {
    const rects = peer.__isCabinet
      ? getCabinetFloorRects(peer)
      : [
          {
            left: peer.posX,
            top: peer.posY,
            right:
              peer.posX +
              (peer.rotation === 90 || peer.rotation === 270 ? peer.depthMm : peer.widthMm),
            bottom:
              peer.posY +
              (peer.rotation === 90 || peer.rotation === 270 ? peer.widthMm : peer.depthMm)
          }
        ];

    const isCurrentlyCollidingWithPeer = isCabinetColliding(rawCollisionBox, peer);
    const snapReachX = isCurrentlyCollidingWithPeer
      ? Math.max(DEFAULT_EDGE_SNAP_MM, peer.widthMm || 600)
      : DEFAULT_EDGE_SNAP_MM;
    const snapReachY = isCurrentlyCollidingWithPeer
      ? Math.max(DEFAULT_EDGE_SNAP_MM, peer.depthMm || 600)
      : DEFAULT_EDGE_SNAP_MM;

    rects.forEach((pr) => {
      const yNear = overlap1D(selfBox.top, selfBox.bottom, pr.top, pr.bottom, snapReachY);
      const xNear = overlap1D(selfBox.left, selfBox.right, pr.left, pr.right, snapReachX);

      if (yNear) {
        // Attach flush right / left of peer
        if (Math.abs(selfBox.left - pr.right) <= snapReachX) snappedXs.add(pr.right);
        if (Math.abs(selfBox.right - pr.left) <= snapReachX) snappedXs.add(pr.left - effW);
        // Align shared front/back edge on Y
        if (Math.abs(selfBox.top - pr.top) <= COPLANAR_ALIGN_MM) snappedYs.add(pr.top);
        if (Math.abs(selfBox.bottom - pr.bottom) <= COPLANAR_ALIGN_MM) {
          snappedYs.add(pr.bottom - effD);
        }
      }

      if (xNear) {
        // Attach flush bottom / top of peer
        if (Math.abs(selfBox.top - pr.bottom) <= snapReachY) snappedYs.add(pr.bottom);
        if (Math.abs(selfBox.bottom - pr.top) <= snapReachY) snappedYs.add(pr.top - effD);
        // Align shared left/right edge on X
        if (Math.abs(selfBox.left - pr.left) <= COPLANAR_ALIGN_MM) snappedXs.add(pr.left);
        if (Math.abs(selfBox.right - pr.right) <= COPLANAR_ALIGN_MM) {
          snappedXs.add(pr.right - effW);
        }
      }
    });
  });

  const xCandidates = new Set([rawX, ...snappedXs]);
  const yCandidates = new Set([rawY, ...snappedYs]);

  // Evaluate candidate (x, y) pairs preferring:
  // 1) Zero collision with same-level peers
  // 2) Edge-snapped alignment over floating raw position (300mm priority weight per snapped axis)
  // 3) Minimum displacement from user's drop point
  let bestPos = null;
  let bestScore = Infinity;

  xCandidates.forEach((cx) => {
    yCandidates.forEach((cy) => {
      const clamped = clampWithinRoom(
        cx,
        cy,
        item.widthMm || 600,
        item.depthMm || 500,
        roomWidthMm,
        roomLengthMm,
        targetRot
      );
      const testBox = toCollisionBox(
        item,
        clamped.posX,
        clamped.posY,
        curPosZ,
        targetRot,
        isAppliance
      );

      const collides = peerBoxes.some((peer) => isCabinetColliding(testBox, peer));
      if (collides) return;

      const dist = Math.hypot(clamped.posX - rawX, clamped.posY - rawY);
      if (dist > DEFAULT_EDGE_SNAP_MM + 450) return;

      const didSnapX = snappedXs.has(cx) ? 1 : 0;
      const didSnapY = snappedYs.has(cy) ? 1 : 0;
      const snapBonus = didSnapX * 300 + didSnapY * 300;
      const score = dist - snapBonus;

      if (score < bestScore) {
        bestScore = score;
        bestPos = clamped;
      }
    });
  });

  if (!bestPos) {
    bestPos = clampWithinRoom(
      rawX,
      rawY,
      item.widthMm || 600,
      item.depthMm || 500,
      roomWidthMm,
      roomLengthMm,
      targetRot
    );
  }

  return {
    ...item,
    posX: bestPos.posX,
    posY: bestPos.posY,
    posZ: Math.max(0, Math.min(roomHeightMm - 50, curPosZ)),
    rotation: targetRot
  };
};
