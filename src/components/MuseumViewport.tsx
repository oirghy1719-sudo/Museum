import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { museumAudio } from '../audio/museumAudio';
import { getTranslations } from '../i18n/translations';
import {
  ArticulatedAvatar,
  AvatarStage,
  createCoupleAvatar,
  updateCoupleAnimation,
} from '../three/avatars';
import { buildVideoMuseumScene, MuseumSceneHandles } from '../three/museumBuilder';
import { createContactShadowTexture } from '../three/proceduralTextures';
import type { PetalRainMode } from '../three/romanticUpgrades';
import { MemoryRecord, MuseumCustomization } from '../types/museum';

export interface TourTargetRequest {
  type: 'exhibit' | 'proposal' | 'reset' | 'secret_room';
  index?: number;
  nonce: number;
}

interface MuseumViewportProps {
  customization: MuseumCustomization;
  memories: MemoryRecord[];
  stage: AvatarStage;
  introNonce: number;
  selectedDecorId: string | null;
  noCount: number;
  accepted: boolean;
  secretUnlocked: boolean;
  neonActive: boolean;
  proposalCurtainOpen: boolean;
  autoTourPaused: boolean;
  joystickVecRef: React.MutableRefObject<{ x: number; y: number }>;
  tourRequest: TourTargetRequest | null;
  onSelectMemoryIndex: (index: number) => void;
  onVisitFrame: (memoryId: string) => void;
  onClickSecretDoor: () => void;
  onReachProposalZone: () => void;
  onOpenProposalModal: () => void;
  onIntroDoorOpen: () => void;
  onFinishIntro: () => void;
  onPauseAutoTourByUser: () => void;
  onActiveFrameCaption: (caption: { index: number; memory: MemoryRecord } | null) => void;
  onFinishDance: () => void;
  onStopDance: () => void;
  onTriggerHeartFlash: () => void;
  onCaptureHeartPhoto: (dataUrl: string) => void;
  onFinishHeartPose: () => void;
  onSelectDecor: (id: string | null) => void;
  onMoveDecor: (id: string, x: number, z: number) => void;
  onWebglError?: (msg: string) => void;
}

const _vecA = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _groundHit = new THREE.Vector3();

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function resolveObstaclesXZ(
  x: number,
  z: number,
  obstacles: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
  radius: number,
  wallsOnly = false
): { x: number; z: number } {
  let rx = x;
  let rz = z;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (wallsOnly && o.minX > -6.0 && o.maxX < 6.0) continue;
      const minX = o.minX - radius;
      const maxX = o.maxX + radius;
      const minZ = o.minZ - radius;
      const maxZ = o.maxZ + radius;
      if (rx > minX && rx < maxX && rz > minZ && rz < maxZ) {
        const dLeft = rx - minX;
        const dRight = maxX - rx;
        const dMinZ = rz - minZ;
        const dMaxZ = maxZ - rz;
        const m = Math.min(dLeft, dRight, dMinZ, dMaxZ);
        if (m === dLeft) rx = minX;
        else if (m === dRight) rx = maxX;
        else if (m === dMinZ) rz = minZ;
        else rz = maxZ;
      }
    }
  }
  return { x: rx, z: rz };
}

function clampInsideMuseumXZ(
  prevX: number,
  nextX: number,
  nextZ: number,
  b: { minX: number; maxX: number; minZ: number; maxZ: number },
  sb: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    doorZ: number;
    doorHalfWidth: number;
  },
  secretUnlocked: boolean
): { x: number; z: number } {
  if (!secretUnlocked) {
    return {
      x: THREE.MathUtils.clamp(nextX, b.minX, b.maxX),
      z: THREE.MathUtils.clamp(nextZ, b.minZ, b.maxZ),
    };
  }

  const inDoorwayCorridor = Math.abs(nextZ - sb.doorZ) <= sb.doorHalfWidth;
  if (prevX > b.maxX + 0.25) {
    // Currently in doorway or secret room
    if (nextX < b.maxX + 0.35 && !inDoorwayCorridor) {
      return {
        x: THREE.MathUtils.clamp(nextX, sb.minX + 0.35, sb.maxX),
        z: THREE.MathUtils.clamp(nextZ, sb.minZ, sb.maxZ),
      };
    }
    if (nextX >= b.maxX + 0.35 && nextX <= sb.minX + 0.35) {
      return {
        x: nextX,
        z: THREE.MathUtils.clamp(nextZ, sb.doorZ - sb.doorHalfWidth, sb.doorZ + sb.doorHalfWidth),
      };
    }
    return {
      x: THREE.MathUtils.clamp(nextX, b.minX, b.maxX),
      z:
        nextX > sb.minX + 0.35
          ? THREE.MathUtils.clamp(nextZ, sb.minZ, sb.maxZ)
          : THREE.MathUtils.clamp(nextZ, b.minZ, b.maxZ),
    };
  }

  // Currently in main hall
  if (nextX > b.maxX && inDoorwayCorridor) {
    return {
      x: THREE.MathUtils.clamp(nextX, b.minX, sb.maxX),
      z: THREE.MathUtils.clamp(nextZ, sb.doorZ - sb.doorHalfWidth, sb.doorZ + sb.doorHalfWidth),
    };
  }
  return {
    x: THREE.MathUtils.clamp(nextX, b.minX, b.maxX),
    z: THREE.MathUtils.clamp(nextZ, b.minZ, b.maxZ),
  };
}

function computeExhibitViewingPose(
  stop: {
    galleryIndex: number;
    walkPos: THREE.Vector3;
    framePos: THREE.Vector3;
  },
  couplePos: THREE.Vector3,
  galleryZones: Array<{ zMin: number; zMax: number }>,
  outCamPos: THREE.Vector3,
  outCamTarget: THREE.Vector3
) {
  const fx = stop.framePos.x;
  const fy = stop.framePos.y;
  const fz = stop.framePos.z;
  let nx = couplePos.x - fx;
  let nz = couplePos.z - fz;
  const nLen = Math.hypot(nx, nz) || 1;
  nx /= nLen;
  nz /= nLen;

  const px = -nz;
  const pz = nx;
  const gz = galleryZones[stop.galleryIndex];
  const zMid = gz ? (gz.zMin + gz.zMax) * 0.5 : couplePos.z;
  const toMidZ = zMid - couplePos.z;
  const sideSign =
    Math.abs(toMidZ) > 0.15 ? (pz * toMidZ >= 0 ? 1 : -1) : pz >= 0 ? 1 : -1;

  outCamPos.set(
    couplePos.x + nx * 2.45 + px * 0.92 * sideSign,
    1.72,
    couplePos.z + nz * 2.45 + pz * 0.92 * sideSign
  );
  outCamTarget.set(
    THREE.MathUtils.lerp(couplePos.x, fx, 0.72),
    THREE.MathUtils.lerp(1.32, fy, 0.75),
    THREE.MathUtils.lerp(couplePos.z, fz, 0.72)
  );
}

function pullCameraClearOfWalls(
  coupleX: number,
  coupleZ: number,
  goalPos: THREE.Vector3,
  obstacles: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>
) {
  let safeT = 1.0;
  for (let step = 1; step <= 5; step++) {
    const t = step * 0.2;
    const sx = THREE.MathUtils.lerp(coupleX, goalPos.x, t);
    const sz = THREE.MathUtils.lerp(coupleZ, goalPos.z, t);
    let blocked = false;
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (o.minX > -6.0 && o.maxX < 6.0) continue;
      if (
        sx > o.minX - 0.3 &&
        sx < o.maxX + 0.3 &&
        sz > o.minZ - 0.3 &&
        sz < o.maxZ + 0.3
      ) {
        blocked = true;
        break;
      }
    }
    if (blocked) {
      safeT = Math.max(0.28, (step - 1) * 0.2);
      break;
    }
  }
  if (safeT < 1.0) {
    goalPos.x = THREE.MathUtils.lerp(coupleX, goalPos.x, safeT);
    goalPos.z = THREE.MathUtils.lerp(coupleZ, goalPos.z, safeT);
  }
}

interface TourWaypoint {
  x: number;
  z: number;
}

function buildGuidedWaypoints(
  fromPos: THREE.Vector3,
  toPos: THREE.Vector3,
  galleryZones: Array<{ zMin: number; zMax: number }>
): TourWaypoint[] {
  const pts: TourWaypoint[] = [];
  const archZs: number[] = [];
  for (let i = 0; i < galleryZones.length; i++) {
    archZs.push(galleryZones[i].zMax);
  }
  if (galleryZones.length > 0) {
    archZs.push(galleryZones[galleryZones.length - 1].zMin);
  }

  const goingNorth = toPos.z < fromPos.z;
  const crossedArchs = archZs
    .filter((az) =>
      goingNorth ? fromPos.z > az + 0.15 && toPos.z < az - 0.15 : fromPos.z < az - 0.15 && toPos.z > az + 0.15
    )
    .sort((a, b) => (goingNorth ? b - a : a - b));

  const sideSign = toPos.x >= 0 ? 1 : -1;
  const archLaneX = sideSign * 1.45;

  if (crossedArchs.length > 0) {
    crossedArchs.forEach((az) => {
      if (goingNorth) {
        pts.push({ x: archLaneX, z: az + 0.8 });
        pts.push({ x: archLaneX, z: az - 0.8 });
      } else {
        pts.push({ x: archLaneX, z: az - 0.8 });
        pts.push({ x: archLaneX, z: az + 0.8 });
      }
    });
  } else {
    // Check if crossing from left aisle to right aisle inside a gallery that has a center bench
    for (const gz of galleryZones) {
      if (
        fromPos.z <= gz.zMax &&
        fromPos.z >= gz.zMin &&
        toPos.z <= gz.zMax &&
        toPos.z >= gz.zMin &&
        Math.abs(fromPos.x) > 0.65 &&
        Math.abs(toPos.x) > 0.65 &&
        Math.sign(fromPos.x) !== Math.sign(toPos.x)
      ) {
        const zMid = (gz.zMin + gz.zMax) / 2;
        const detourZ = toPos.z >= zMid ? gz.zMax - 0.9 : gz.zMin + 0.9;
        pts.push({ x: 0, z: detourZ });
        break;
      }
    }
  }

  pts.push({ x: toPos.x, z: toPos.z });
  return pts;
}

function createFramedKeepsakeDataUrl(
  webglCanvas: HTMLCanvasElement,
  museumTitle: string,
  coupleNames: string,
  frameLabel: string
): string | null {
  const sw = webglCanvas.width;
  const sh = webglCanvas.height;
  if (sw < 10 || sh < 10) return null;

  const outW = 960;
  const outH = 1140;
  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext('2d');
  if (!ctx) return null;

  // Outer museum frame: rich dark walnut + warm brushed gold trim
  ctx.fillStyle = '#241b16';
  ctx.fillRect(0, 0, outW, outH);

  const goldGrad = ctx.createLinearGradient(0, 0, outW, outH);
  goldGrad.addColorStop(0, '#d8b25c');
  goldGrad.addColorStop(0.5, '#f2d994');
  goldGrad.addColorStop(1, '#b98d37');
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 10;
  ctx.strokeRect(22, 22, outW - 44, outH - 44);

  // Archival warm ivory museum mat
  ctx.fillStyle = '#f8f2e7';
  ctx.fillRect(36, 36, outW - 72, outH - 72);

  // Subtle inner mat shadow
  const winX = 76;
  const winY = 76;
  const winW = outW - 152;
  const winH = 836;
  ctx.fillStyle = '#e5dccb';
  ctx.fillRect(winX - 5, winY - 5, winW + 10, winH + 10);

  // Center-crop WebGL canvas cleanly without stretching
  const targetAspect = winW / winH;
  const srcAspect = sw / sh;
  let cropW = sw;
  let cropH = sh;
  if (srcAspect > targetAspect) {
    cropW = sh * targetAspect;
  } else {
    cropH = sw / targetAspect;
  }
  const cropX = (sw - cropW) * 0.5;
  const cropY = (sh - cropH) * 0.48;
  ctx.drawImage(webglCanvas, cropX, cropY, cropW, cropH, winX, winY, winW, winH);

  // Inner gold fillet around artwork
  ctx.strokeStyle = '#c8a04c';
  ctx.lineWidth = 3;
  ctx.strokeRect(winX, winY, winW, winH);

  // Museum plaque typography on lower mat
  const cx = outW * 0.5;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9a7733';
  ctx.font = '600 18px Georgia, "Times New Roman", serif';
  ctx.fillText(`${frameLabel}  ·  ${museumTitle}`.toUpperCase(), cx, 972);

  ctx.fillStyle = '#231b17';
  ctx.font = 'italic 600 44px Georgia, "Times New Roman", serif';
  ctx.fillText(coupleNames, cx, 1028);

  const dateText = new Date().toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  ctx.fillStyle = '#736559';
  ctx.font = '400 20px Georgia, "Times New Roman", serif';
  ctx.fillText(dateText, cx, 1068);

  return out.toDataURL('image/png');
}

export const MuseumViewport: React.FC<MuseumViewportProps> = ({
  customization,
  memories,
  stage,
  introNonce,
  selectedDecorId,
  noCount,
  accepted,
  secretUnlocked,
  neonActive,
  proposalCurtainOpen,
  autoTourPaused,
  joystickVecRef,
  tourRequest,
  onSelectMemoryIndex,
  onVisitFrame,
  onClickSecretDoor,
  onReachProposalZone,
  onOpenProposalModal,
  onIntroDoorOpen,
  onFinishIntro,
  onPauseAutoTourByUser,
  onActiveFrameCaption,
  onFinishDance,
  onStopDance,
  onTriggerHeartFlash,
  onCaptureHeartPhoto,
  onFinishHeartPose,
  onSelectDecor,
  onMoveDecor,
  onWebglError,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const tag1Ref = useRef<HTMLDivElement | null>(null);
  const tag2Ref = useRef<HTMLDivElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);

  const stageRef = useRef<AvatarStage>(stage);
  const memoriesRef = useRef<MemoryRecord[]>(memories);
  const customRef = useRef<MuseumCustomization>(customization);
  const selectedDecorRef = useRef<string | null>(selectedDecorId);
  const secretUnlockedRef = useRef<boolean>(secretUnlocked);
  const neonActiveRef = useRef<boolean>(neonActive);
  const proposalCurtainOpenRef = useRef<boolean>(proposalCurtainOpen);
  const autoTourPausedRef = useRef<boolean>(autoTourPaused);
  const prevAutoTourPausedRef = useRef<boolean>(autoTourPaused);
  const visitedFrameSentRef = useRef<Set<string>>(new Set());
  const lastCaptionIdxRef = useRef<number | null>(null);
  const callbacksRef = useRef({
    onSelectMemoryIndex,
    onVisitFrame,
    onClickSecretDoor,
    onReachProposalZone,
    onOpenProposalModal,
    onIntroDoorOpen,
    onFinishIntro,
    onPauseAutoTourByUser,
    onActiveFrameCaption,
    onFinishDance,
    onStopDance,
    onTriggerHeartFlash,
    onCaptureHeartPhoto,
    onFinishHeartPose,
    onSelectDecor,
    onMoveDecor,
    onWebglError,
  });

  stageRef.current = stage;
  memoriesRef.current = memories;
  customRef.current = customization;
  selectedDecorRef.current = selectedDecorId;
  secretUnlockedRef.current = secretUnlocked;
  neonActiveRef.current = neonActive;
  proposalCurtainOpenRef.current = proposalCurtainOpen;
  autoTourPausedRef.current = autoTourPaused;
  callbacksRef.current = {
    onSelectMemoryIndex,
    onVisitFrame,
    onClickSecretDoor,
    onReachProposalZone,
    onOpenProposalModal,
    onIntroDoorOpen,
    onFinishIntro,
    onPauseAutoTourByUser,
    onActiveFrameCaption,
    onFinishDance,
    onStopDance,
    onTriggerHeartFlash,
    onCaptureHeartPhoto,
    onFinishHeartPose,
    onSelectDecor,
    onMoveDecor,
    onWebglError,
  };

  const savedCouplePos = useRef(new THREE.Vector3(0, 0, 11.5));
  const savedCoupleYaw = useRef(0);

  const runtimeRef = useRef<{
    museum: MuseumSceneHandles;
    theo: ArticulatedAvatar;
    luna: ArticulatedAvatar;
    coupleRig: THREE.Group;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    flight: {
      active: boolean;
      elapsed: number;
      duration: number;
      fromPos: THREE.Vector3;
      toPos: THREE.Vector3;
      fromTarget: THREE.Vector3;
      toTarget: THREE.Vector3;
    };
    introState: {
      elapsed: number;
      doorFired: boolean;
      finished: boolean;
    };
    autoTour: {
      phase: 'walking' | 'viewing' | 'to_proposal' | 'done';
      stopIndex: number;
      viewTimer: number;
      waypoints: TourWaypoint[];
    };
    danceState: {
      reachedCenter: boolean;
      orbitAngle: number;
      waltzTime: number;
      finished: boolean;
    };
    heartPoseState: {
      elapsed: number;
      photoTaken: boolean;
      finished: boolean;
    };
    yesSlowMo: {
      elapsed: number;
      orbitAngle: number;
      ringTriggered: boolean;
    };
    autoCameraActive: boolean;
    userOrbiting: boolean;
    userOrbitCooldown: number;
    camFollowYaw: number;
    prevStage: AvatarStage;
    proposalTriggered: boolean;
    kissOrbitAngle: number;
  } | null>(null);

  const yourName = customization.yourName.trim() || 'Partner 1';
  const partnerName = customization.partnerName.trim() || 'Partner 2';
  const t = getTranslations(customization.language);

  // Sync Proposal Wall Screen canvas (EN/BN + custom name)
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    rt.museum.updateProposalScreen({
      question: t.proposalQuestion,
      subtitle:
        noCount > 0 ? t.proposalNoPrompts[(noCount - 1) % t.proposalNoPrompts.length] : '',
      yesLabel: t.yes,
      noLabel: t.no,
      accepted,
      acceptedMessage: t.proposalAccepted,
      senderName: yourName,
      noCount,
    });
  }, [yourName, t, noCount, accepted, memories]);

  // Sync Name Neon Sign ("{YourName} + {PartnerName}")
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    rt.museum.updateCoupleNames(yourName, partnerName);
  }, [yourName, partnerName]);

  // Sync Museum Title Sign
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    rt.museum.updateMuseumTitle(customization.museumTitle || 'Our Museum');
  }, [customization.museumTitle]);

  // Sync Avatar Outfits without recreating scene
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    rt.theo.applyOutfit(customization.leftOutfit);
    rt.luna.applyOutfit(customization.rightOutfit);
  }, [customization.leftOutfit, customization.rightOutfit]);

  // Lazy-load & apply Room Themes + Star Ceilings + Secret Room sync
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    void rt.museum.applyRoomThemes(customization.roomThemes);
  }, [customization.roomThemes]);

  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    void rt.museum.applyStarCeilings(customization.starCeilings);
  }, [customization.starCeilings]);

  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    rt.museum.setSecretUnlocked(secretUnlocked);
  }, [secretUnlocked]);

  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    rt.museum.updateSecretBanner(t.secretRoomBanner(partnerName));
  }, [t, partnerName]);

  // Lazy-load & sync Placed Decor Items
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    void rt.museum.syncDecorItems(customization.decorItems, selectedDecorId);
  }, [customization.decorItems, selectedDecorId]);

  // Replay Intro trigger (couple starts outside doors and walks in hand-in-hand)
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    if (stage === 'intro') {
      const dZ = rt.museum.doorZ;
      const outsidePos = new THREE.Vector3(0, 0, dZ + 2.05);
      rt.introState = { elapsed: 0, doorFired: false, finished: false };
      rt.coupleRig.position.copy(outsidePos);
      rt.coupleRig.rotation.y = 0;
      savedCouplePos.current.copy(outsidePos);
      savedCoupleYaw.current = 0;
      rt.camera.position.set(0, 2.05, dZ + 8.6);
      rt.controls.target.set(0, 1.9, dZ);
      rt.museum.leftDoorPivot.rotation.y = 0;
      rt.museum.rightDoorPivot.rotation.y = 0;
      rt.museum.introSpillLight.intensity = 0;
      rt.flight.active = false;
      rt.autoCameraActive = true;
    }
  }, [introNonce, stage]);

  // Resume guided auto-tour cleanly from couple's current position when "Continue tour" is tapped
  useEffect(() => {
    const wasPaused = prevAutoTourPausedRef.current;
    prevAutoTourPausedRef.current = autoTourPaused;
    const rt = runtimeRef.current;
    if (!rt) return;
    if (wasPaused && !autoTourPaused && stage === 'tour') {
      rt.userOrbiting = false;
      rt.autoCameraActive = true;
      rt.flight.active = false;
      rt.camFollowYaw = rt.coupleRig.rotation.y;
      const stops = rt.museum.exhibitStops;
      const idx = rt.autoTour.stopIndex;
      if (idx < stops.length) {
        rt.autoTour.phase = 'walking';
        rt.autoTour.viewTimer = 0;
        rt.autoTour.waypoints = buildGuidedWaypoints(
          rt.coupleRig.position,
          stops[idx].walkPos,
          rt.museum.galleryZones
        );
      } else {
        rt.autoTour.phase = 'to_proposal';
        const tb = rt.museum.tunnelBounds;
        const pPos = rt.museum.proposalPosition;
        rt.autoTour.waypoints = [
          ...buildGuidedWaypoints(
            rt.coupleRig.position,
            new THREE.Vector3(0, 0, tb.maxZ + 0.65),
            rt.museum.galleryZones
          ),
          { x: 0, z: pPos.z + 1.1 },
          { x: pPos.x, z: pPos.z },
        ];
      }
    }
  }, [autoTourPaused, stage]);

  // Smooth eased camera flights & heart/confetti burst on stage changes
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    if (stage === 'memory_flash') {
      rt.museum.loadAllGalleryPhotos();
    }
    if (stage !== 'tour' && lastCaptionIdxRef.current !== null) {
      lastCaptionIdxRef.current = null;
      callbacksRef.current.onActiveFrameCaption(null);
    }
    if (stage === 'yes_celebration' || stage === 'accepted' || stage === 'kissing') {
      const pPos = rt.museum.proposalPosition;
      rt.museum.burstHearts(new THREE.Vector3(pPos.x, 0.85, pPos.z), 50);
      if (stage === 'yes_celebration' || stage === 'kissing') {
        rt.museum.burstConfetti(new THREE.Vector3(pPos.x, 0.25, pPos.z), 70);
      }
    }
    if (stage !== rt.prevStage) {
      rt.autoCameraActive = true;
      if (stage === 'yes_celebration') {
        rt.yesSlowMo = { elapsed: 0, orbitAngle: 0.28, ringTriggered: false };
        rt.flight.active = false;
      } else if (stage === 'dance') {
        rt.danceState = {
          reachedCenter: false,
          orbitAngle: 0,
          waltzTime: 0,
          finished: false,
        };
        rt.flight.active = false;
      } else if (stage === 'heart_pose') {
        rt.heartPoseState = {
          elapsed: 0,
          photoTaken: false,
          finished: false,
        };
        rt.flight.active = false;
      } else if (stage === 'memory_flash' || stage === 'countdown') {
        const pPos = rt.museum.proposalPosition;
        const goalPos = new THREE.Vector3(-0.18, 1.56, pPos.z + 2.85);
        const goalTarget = new THREE.Vector3(0, 1.48, pPos.z - 2.0);
        if (rt.camera.position.z > pPos.z + 5.0) {
          rt.camera.position.copy(goalPos);
          rt.controls.target.copy(goalTarget);
          rt.flight.active = false;
        } else {
          rt.flight = {
            active: true,
            elapsed: 0,
            duration: 1.0,
            fromPos: rt.camera.position.clone(),
            toPos: goalPos,
            fromTarget: rt.controls.target.clone(),
            toTarget: goalTarget,
          };
        }
      } else if (stage === 'ring_closeup') {
        const pPos = rt.museum.proposalPosition;
        rt.flight = {
          active: true,
          elapsed: 0,
          duration: 0.95,
          fromPos: rt.camera.position.clone(),
          toPos: new THREE.Vector3(-0.06, 1.04, pPos.z + 1.25),
          fromTarget: rt.controls.target.clone(),
          toTarget: new THREE.Vector3(-0.22, 0.78, pPos.z + 0.1),
        };
      } else if (stage === 'proposing') {
        const pPos = rt.museum.proposalPosition;
        rt.flight = {
          active: true,
          elapsed: 0,
          duration: 0.95,
          fromPos: rt.camera.position.clone(),
          toPos: new THREE.Vector3(-0.18, 1.56, pPos.z + 2.85),
          fromTarget: rt.controls.target.clone(),
          toTarget: new THREE.Vector3(0, 1.48, pPos.z - 2.0),
        };
      } else if (stage === 'tour' && (rt.prevStage === 'intro' || rt.prevStage === 'entrance')) {
        rt.proposalTriggered = false;
        const stops = rt.museum.exhibitStops;
        if (rt.prevStage === 'entrance') {
          rt.coupleRig.position.copy(rt.museum.entranceStartPos);
          rt.coupleRig.rotation.y = 0;
        }
        if (stops.length > 0) {
          rt.autoTour = {
            phase: 'walking',
            stopIndex: 0,
            viewTimer: 0,
            waypoints: buildGuidedWaypoints(
              rt.coupleRig.position,
              stops[0].walkPos,
              rt.museum.galleryZones
            ),
          };
        } else {
          const pPos = rt.museum.proposalPosition;
          rt.autoTour = {
            phase: 'to_proposal',
            stopIndex: 0,
            viewTimer: 0,
            waypoints: [{ x: pPos.x, z: pPos.z }],
          };
        }
        rt.userOrbiting = false;
        rt.autoCameraActive = true;
        rt.camFollowYaw = rt.coupleRig.rotation.y;
        rt.flight = {
          active: true,
          elapsed: 0,
          duration: 0.9,
          fromPos: rt.camera.position.clone(),
          toPos: new THREE.Vector3(
            rt.coupleRig.position.x + 0.45,
            2.08,
            rt.coupleRig.position.z + 3.1
          ),
          fromTarget: rt.controls.target.clone(),
          toTarget: new THREE.Vector3(
            rt.coupleRig.position.x,
            1.42,
            rt.coupleRig.position.z - 1.5
          ),
        };
      } else if (stage === 'kissing') {
        rt.kissOrbitAngle = 0;
      } else if (stage === 'final') {
        const pPos = rt.museum.proposalPosition;
        rt.flight = {
          active: true,
          elapsed: 0,
          duration: 1.15,
          fromPos: rt.camera.position.clone(),
          toPos: new THREE.Vector3(0, 1.54, pPos.z + 2.75),
          fromTarget: rt.controls.target.clone(),
          toTarget: new THREE.Vector3(0, 1.32, pPos.z - 0.8),
        };
      }
      rt.prevStage = stage;
    }
  }, [stage]);

  // Smooth auto-tour, Secret Room & Propose flights
  useEffect(() => {
    if (!tourRequest) return;
    const rt = runtimeRef.current;
    if (!rt) return;
    rt.autoCameraActive = true;

    if (tourRequest.type === 'exhibit' && typeof tourRequest.index === 'number') {
      const stop = rt.museum.exhibitStops[tourRequest.index];
      if (stop) {
        rt.museum.loadGalleryPhotos(stop.galleryIndex);
        rt.museum.loadGalleryPhotos(stop.galleryIndex + 1);
        rt.coupleRig.position.copy(stop.walkPos);
        rt.coupleRig.rotation.y = stop.walkYaw;
        savedCouplePos.current.copy(stop.walkPos);
        savedCoupleYaw.current = stop.walkYaw;
        rt.autoTour = {
          phase: 'viewing',
          stopIndex: tourRequest.index,
          viewTimer: 0,
          waypoints: [],
        };
        lastCaptionIdxRef.current = stop.index;
        callbacksRef.current.onActiveFrameCaption({ index: stop.index, memory: stop.memory });

        rt.camFollowYaw = stop.walkYaw;
        const rawToPos = new THREE.Vector3();
        const rawToTarget = new THREE.Vector3();
        computeExhibitViewingPose(
          stop,
          stop.walkPos,
          rt.museum.galleryZones,
          rawToPos,
          rawToTarget
        );
        const clamped = clampInsideMuseumXZ(
          stop.walkPos.x,
          rawToPos.x,
          rawToPos.z,
          rt.museum.walkableBounds,
          rt.museum.secretRoomBounds,
          secretUnlockedRef.current
        );
        rawToPos.x = clamped.x;
        rawToPos.z = clamped.z;
        pullCameraClearOfWalls(stop.walkPos.x, stop.walkPos.z, rawToPos, rt.museum.obstacles);

        rt.flight = {
          active: true,
          elapsed: 0,
          duration: 1.15,
          fromPos: rt.camera.position.clone(),
          toPos: rawToPos,
          fromTarget: rt.controls.target.clone(),
          toTarget: rawToTarget,
        };
      }
    } else if (tourRequest.type === 'secret_room') {
      const sc = rt.museum.secretRoomCenter;
      rt.coupleRig.position.copy(sc);
      rt.coupleRig.rotation.y = -Math.PI * 0.5;
      savedCouplePos.current.copy(sc);
      savedCoupleYaw.current = -Math.PI * 0.5;
      rt.flight = {
        active: true,
        elapsed: 0,
        duration: 1.35,
        fromPos: rt.camera.position.clone(),
        toPos: new THREE.Vector3(sc.x - 1.65, 1.9, sc.z + 0.65),
        fromTarget: rt.controls.target.clone(),
        toTarget: new THREE.Vector3(sc.x + 2.4, 1.68, sc.z),
      };
    } else if (tourRequest.type === 'proposal') {
      rt.museum.loadAllGalleryPhotos();
      const pPos = rt.museum.proposalPosition;
      rt.coupleRig.position.copy(pPos);
      rt.coupleRig.rotation.y = 0;
      rt.proposalTriggered = true;
      rt.autoTour.phase = 'done';
      rt.camera.position.set(-0.18, 1.56, pPos.z + 2.85);
      rt.controls.target.set(0, 1.48, pPos.z - 2.0);
      rt.flight.active = false;
    } else if (tourRequest.type === 'reset') {
      const startPos = rt.museum.entranceStartPos;
      rt.coupleRig.position.copy(startPos);
      rt.coupleRig.rotation.y = 0;
      savedCouplePos.current.copy(startPos);
      savedCoupleYaw.current = 0;
      rt.proposalTriggered = false;
      rt.flight.active = false;
      const stops = rt.museum.exhibitStops;
      rt.autoTour = {
        phase: stops.length > 0 ? 'walking' : 'to_proposal',
        stopIndex: 0,
        viewTimer: 0,
        waypoints:
          stops.length > 0
            ? buildGuidedWaypoints(startPos, stops[0].walkPos, rt.museum.galleryZones)
            : [{ x: rt.museum.proposalPosition.x, z: rt.museum.proposalPosition.z }],
      };
    }
  }, [tourRequest]);

  const memoriesKey = JSON.stringify(
    memories.map((m) => ({ id: m.id, title: m.title, date: m.date, image_path: m.image_path }))
  );

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const isLowEndPhone =
      typeof navigator !== 'undefined' &&
      typeof navigator.hardwareConcurrency === 'number' &&
      navigator.hardwareConcurrency <= 2;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      callbacksRef.current.onWebglError?.(
        'WebGL 3D context could not be initialized in this browser.'
      );
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.24;
    pmrem.dispose();

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const museum = buildVideoMuseumScene(
      scene,
      memoriesRef.current,
      customRef.current.museumTitle || 'Our Museum',
      maxAnisotropy,
      isSoftwareGl
    );

    const camera = new THREE.PerspectiveCamera(
      48,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      95
    );
    if (stageRef.current === 'intro') {
      camera.position.set(0, 2.05, museum.doorZ + 8.6);
    } else if (stageRef.current === 'entrance') {
      camera.position.set(0, 2.05, museum.doorZ + 8.2);
    } else {
      camera.position.set(
        savedCouplePos.current.x + 0.45,
        2.15,
        savedCouplePos.current.z + 3.7
      );
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.68;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minPolarAngle = 0.2;
    controls.minDistance = 2.0;
    controls.maxDistance = 14.0;
    if (stageRef.current === 'intro' || stageRef.current === 'entrance') {
      controls.target.set(0, 1.9, museum.doorZ);
    } else {
      controls.target.copy(savedCouplePos.current).add(new THREE.Vector3(0, 1.4, -1.2));
    }

    const useBloom = !isSoftwareGl && !isLowEndPhone;
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (useBloom) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(container.clientWidth, container.clientHeight),
        0.08,
        0.25,
        0.94
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    const currT = getTranslations(customRef.current.language);
    const currSender = customRef.current.yourName.trim() || 'Partner 1';
    const currPartner = customRef.current.partnerName.trim() || 'Partner 2';
    museum.updateCoupleNames(currSender, currPartner);
    museum.updateProposalScreen({
      question: currT.proposalQuestion,
      subtitle: '',
      yesLabel: currT.yes,
      noLabel: currT.no,
      accepted: false,
      acceptedMessage: currT.proposalAccepted,
      senderName: currSender,
      noCount: 0,
    });

    // Apply initial room themes, star ceilings, secret room state & decor
    void museum.applyRoomThemes(customRef.current.roomThemes);
    void museum.applyStarCeilings(customRef.current.starCeilings);
    museum.setSecretUnlocked(secretUnlockedRef.current);
    museum.updateSecretBanner(
      currT.secretRoomBanner(customRef.current.partnerName.trim() || 'Partner 2')
    );
    void museum.syncDecorItems(customRef.current.decorItems, selectedDecorRef.current);

    const shadowTex = createContactShadowTexture();
    const theo = createCoupleAvatar(false, shadowTex);
    const luna = createCoupleAvatar(true, shadowTex);
    theo.applyOutfit(customRef.current.leftOutfit);
    luna.applyOutfit(customRef.current.rightOutfit);

    const coupleRig = new THREE.Group();
    coupleRig.position.copy(savedCouplePos.current);
    coupleRig.rotation.y = savedCoupleYaw.current;
    coupleRig.add(theo.root);
    coupleRig.add(luna.root);
    scene.add(coupleRig);

    const rt = {
      museum,
      theo,
      luna,
      coupleRig,
      camera,
      controls,
      flight: {
        active: false,
        elapsed: 0,
        duration: 1.2,
        fromPos: new THREE.Vector3(),
        toPos: new THREE.Vector3(),
        fromTarget: new THREE.Vector3(),
        toTarget: new THREE.Vector3(),
      },
      introState: {
        elapsed: 0,
        doorFired: false,
        finished: false,
      },
      autoTour: {
        phase: (museum.exhibitStops.length > 0 ? 'walking' : 'to_proposal') as
          | 'walking'
          | 'viewing'
          | 'to_proposal'
          | 'done',
        stopIndex: 0,
        viewTimer: 0,
        waypoints:
          museum.exhibitStops.length > 0
            ? buildGuidedWaypoints(
                museum.entranceStartPos,
                museum.exhibitStops[0].walkPos,
                museum.galleryZones
              )
            : [{ x: museum.proposalPosition.x, z: museum.proposalPosition.z }],
      },
      danceState: {
        reachedCenter: false,
        orbitAngle: 0,
        waltzTime: 0,
        finished: false,
      },
      heartPoseState: {
        elapsed: 0,
        photoTaken: false,
        finished: false,
      },
      yesSlowMo: {
        elapsed: 0,
        orbitAngle: 0.28,
        ringTriggered: false,
      },
      autoCameraActive: true,
      userOrbiting: false,
      userOrbitCooldown: 0,
      camFollowYaw: savedCoupleYaw.current,
      prevStage: stageRef.current,
      proposalTriggered: false,
      kissOrbitAngle: 0,
    };
    runtimeRef.current = rt;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onControlStart = () => {
      if (stageRef.current === 'intro') return;
      rt.userOrbiting = true;
      rt.userOrbitCooldown = 1.6;
      rt.autoCameraActive = false;
      rt.flight.active = false;
    };
    const onControlEnd = () => {
      rt.userOrbiting = false;
      rt.userOrbitCooldown = 1.4;
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)
      ) {
        return;
      }
      keys[e.code] = true;
      if (
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
          e.code
        )
      ) {
        rt.autoCameraActive = true;
        rt.flight.active = false;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };
    let draggingDecorId: string | null = null;
    let dragOffset = new THREE.Vector2(0, 0);

    const updateNdc = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
      if (stageRef.current === 'tour') {
        updateNdc(e);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObject(museum.decorGroup, true);
        if (hits.length > 0) {
          const decorId = hits[0].object.userData.decorId as string | undefined;
          if (decorId) {
            draggingDecorId = decorId;
            controls.enabled = false;
            callbacksRef.current.onSelectDecor(decorId);
            if (raycaster.ray.intersectPlane(_groundPlane, _groundHit)) {
              const item = customRef.current.decorItems.find((d) => d.id === decorId);
              if (item) {
                dragOffset.set(item.x - _groundHit.x, item.z - _groundHit.z);
              }
            }
          }
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      updateNdc(e);
      raycaster.setFromCamera(pointerNdc, camera);

      if (draggingDecorId) {
        if (raycaster.ray.intersectPlane(_groundPlane, _groundHit)) {
          const b = museum.walkableBounds;
          const nx = THREE.MathUtils.clamp(_groundHit.x + dragOffset.x, b.minX, b.maxX);
          const nz = THREE.MathUtils.clamp(_groundHit.z + dragOffset.y, b.minZ, b.maxZ);
          for (const child of museum.decorGroup.children) {
            let match = false;
            child.traverse((sub) => {
              if (sub.userData.decorId === draggingDecorId) match = true;
            });
            if (match) {
              child.position.set(nx, 0, nz);
              break;
            }
          }
        }
        renderer.domElement.style.cursor = 'grabbing';
        return;
      }

      const hits = raycaster.intersectObjects(scene.children, true);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (draggingDecorId) {
        const finishedId = draggingDecorId;
        draggingDecorId = null;
        controls.enabled = true;
        updateNdc(e);
        raycaster.setFromCamera(pointerNdc, camera);
        if (raycaster.ray.intersectPlane(_groundPlane, _groundHit)) {
          const b = museum.walkableBounds;
          const nx = THREE.MathUtils.clamp(_groundHit.x + dragOffset.x, b.minX, b.maxX);
          const nz = THREE.MathUtils.clamp(_groundHit.z + dragOffset.y, b.minZ, b.maxZ);
          callbacksRef.current.onMoveDecor(finishedId, nx, nz);
        }
        return;
      }

      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 6) return;

      // Tapping the screen during Dance Moment ends the dance smoothly
      if (stageRef.current === 'dance') {
        callbacksRef.current.onStopDance();
        return;
      }

      updateNdc(e);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      if (hits.length > 0) {
        const obj = hits[0].object;
        if (obj.userData.isSecretDoor) {
          callbacksRef.current.onClickSecretDoor();
          return;
        }
        if (obj.userData.isProposalScreen) {
          callbacksRef.current.onOpenProposalModal();
          return;
        }
        if (typeof obj.userData.memoryIndex === 'number') {
          callbacksRef.current.onSelectMemoryIndex(obj.userData.memoryIndex);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) composer.setSize(w, h);
      if (bloomPass) bloomPass.resolution.set(w, h);
    };
    window.addEventListener('resize', handleResize);

    const vel = new THREE.Vector2(0, 0);
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let heartbeatTimer = 0.95;
    let simElapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) return;
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const wallDt = Math.min(clock.getDelta(), 0.25);
      const rawDt = Math.min(wallDt, 0.08);
      const currStage = stageRef.current;

      // 6. RING-GIVING ON KNEE (0..2.15s) + JOYFUL CELEBRATION (2.15..4.25s)
      let timeScale = 1.0;
      if (currStage === 'yes_celebration') {
        rt.yesSlowMo.elapsed += wallDt;
        const eYes = rt.yesSlowMo.elapsed;
        if (!rt.yesSlowMo.ringTriggered && eYes >= 1.2) {
          rt.yesSlowMo.ringTriggered = true;
          museumAudio.playKissSparkle();
          const pPos = museum.proposalPosition;
          museum.burstHearts(new THREE.Vector3(pPos.x, 0.92, pPos.z), 38);
          museum.burstConfetti(new THREE.Vector3(pPos.x, 0.32, pPos.z), 55);
        }
        if (eYes < 2.15) {
          timeScale = 0.52;
        } else if (eYes < 3.2) {
          timeScale = 0.36;
        } else {
          const ramp = THREE.MathUtils.clamp((eYes - 3.2) / 0.9, 0, 1);
          timeScale = THREE.MathUtils.lerp(0.36, 1.0, easeInOutCubic(ramp));
        }
      }

      const dt = rawDt * timeScale;
      const timerDt = wallDt * timeScale;
      simElapsed += timerDt;
      const elapsed = simElapsed;
      const b = museum.walkableBounds;

      // 1. CINEMATIC INTRO (~5.1s door swing + warm light + couple walks inside hand-in-hand)
      let introWalkSpeed = 0;
      if (currStage === 'intro') {
        rt.introState.elapsed += timerDt;
        const tIntro = rt.introState.elapsed;

        if (!rt.introState.doorFired) {
          rt.introState.doorFired = true;
          callbacksRef.current.onIntroDoorOpen();
        }

        // Doors slowly swing open immediately (0s -> 2.35s)
        const doorT = THREE.MathUtils.clamp(tIntro / 2.35, 0, 1);
        const doorEase = easeInOutCubic(doorT);
        const openAngle = doorEase * 1.56;
        museum.leftDoorPivot.rotation.y = -openAngle;
        museum.rightDoorPivot.rotation.y = openAngle;

        // Warm light spills out as doors open
        museum.introSpillLight.intensity = doorEase * 1.75;

        // Couple walks inside together through open doorway (1.0s -> 5.0s)
        const walkT = THREE.MathUtils.clamp((tIntro - 1.0) / 4.0, 0, 1);
        const walkEase = easeInOutCubic(walkT);
        const dZ = museum.doorZ;
        const sZ = museum.entranceStartPos.z;
        const outsideZ = dZ + 2.05;
        coupleRig.position.x = 0;
        coupleRig.position.z = THREE.MathUtils.lerp(outsideZ, sZ, walkEase);
        coupleRig.rotation.y = 0;
        if (walkT > 0.02 && walkT < 0.98) {
          introWalkSpeed = 0.78;
        }
        savedCouplePos.current.copy(coupleRig.position);
        savedCoupleYaw.current = 0;

        // Camera glides behind and above them as they enter the museum
        const glideT = THREE.MathUtils.clamp((tIntro - 0.85) / 4.15, 0, 1);
        const glideEase = easeInOutCubic(glideT);
        _camGoalPos.set(
          THREE.MathUtils.lerp(0, 0.45, glideEase),
          THREE.MathUtils.lerp(2.05, 2.18, glideEase),
          THREE.MathUtils.lerp(dZ + 8.6, sZ + 3.7, glideEase)
        );
        _camGoalTarget.set(
          0,
          THREE.MathUtils.lerp(1.9, 1.42, glideEase),
          THREE.MathUtils.lerp(dZ, sZ - 1.5, glideEase)
        );
        camera.position.copy(_camGoalPos);
        controls.target.copy(_camGoalTarget);

        if (!rt.introState.finished && tIntro >= 5.1) {
          rt.introState.finished = true;
          callbacksRef.current.onFinishIntro();
        }
      } else {
        // Normal door angle & spill light fade-out
        const doorAngle = currStage === 'entrance' ? 0 : 1.55;
        museum.leftDoorPivot.rotation.y = THREE.MathUtils.damp(
          museum.leftDoorPivot.rotation.y,
          -doorAngle,
          4.5,
          dt
        );
        museum.rightDoorPivot.rotation.y = THREE.MathUtils.damp(
          museum.rightDoorPivot.rotation.y,
          doorAngle,
          4.5,
          dt
        );
        museum.introSpillLight.intensity = THREE.MathUtils.damp(
          museum.introSpillLight.intensity,
          0,
          2.8,
          dt
        );
      }

      // Dance Spotlight intensity fade
      if (museum.danceSpotLight) {
        const targetSpot = currStage === 'dance' ? 2.15 : 0;
        museum.danceSpotLight.intensity = THREE.MathUtils.damp(
          museum.danceSpotLight.intensity,
          targetSpot,
          3.2,
          dt
        );
      }

      // 2. MOVEMENT, GUIDED AUTO-TOUR & BALLROOM DANCE CHOREOGRAPHY
      let walkSpeed = introWalkSpeed;
      let activeViewingStop: (typeof museum.exhibitStops)[number] | null = null;
      let tourInputActive = false;
      if (currStage === 'tour') {
        let inX = joystickVecRef.current.x;
        let inZ = joystickVecRef.current.y;
        if (keys['KeyW'] || keys['ArrowUp']) inZ -= 1;
        if (keys['KeyS'] || keys['ArrowDown']) inZ += 1;
        if (keys['KeyA'] || keys['ArrowLeft']) inX -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) inX += 1;

        const len = Math.hypot(inX, inZ);
        tourInputActive = len > 0.05;
        if (len > 1) {
          inX /= len;
          inZ /= len;
        }
        if (tourInputActive) {
          rt.autoCameraActive = true;
          rt.flight.active = false;
          if (!autoTourPausedRef.current) {
            callbacksRef.current.onPauseAutoTourByUser();
          }
        }

        if (!autoTourPausedRef.current && len <= 0.05) {
          // GUIDED AUTO-TOUR: couple holds hands and walks room-by-room in album order
          const stops = museum.exhibitStops;
          const at = rt.autoTour;

          if (at.phase === 'walking' && at.stopIndex < stops.length) {
            if (lastCaptionIdxRef.current !== null) {
              lastCaptionIdxRef.current = null;
              callbacksRef.current.onActiveFrameCaption(null);
            }
            const targetStop = stops[at.stopIndex];
            museum.loadGalleryPhotos(targetStop.galleryIndex);
            museum.loadGalleryPhotos(targetStop.galleryIndex + 1);

            if (at.waypoints.length === 0) {
              at.waypoints = buildGuidedWaypoints(
                coupleRig.position,
                targetStop.walkPos,
                museum.galleryZones
              );
            }
            const wp = at.waypoints[0];
            const dx = wp.x - coupleRig.position.x;
            const dz = wp.z - coupleRig.position.z;
            const dist = Math.hypot(dx, dz);

            if (dist > 0.16) {
              const autoSpeed = 2.45;
              const step = Math.min(dist, autoSpeed * Math.min(timerDt, 0.18));
              const nextX = coupleRig.position.x + (dx / dist) * step;
              const nextZ = coupleRig.position.z + (dz / dist) * step;
              const clamped = clampInsideMuseumXZ(
                coupleRig.position.x,
                nextX,
                nextZ,
                b,
                museum.secretRoomBounds,
                secretUnlockedRef.current
              );
              const resolved = resolveObstaclesXZ(
                clamped.x,
                clamped.z,
                museum.obstacles,
                0.42,
                false
              );
              coupleRig.position.x = resolved.x;
              coupleRig.position.z = resolved.z;

              const targetYaw = Math.atan2(-dx, -dz);
              let diff = targetYaw - coupleRig.rotation.y;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              coupleRig.rotation.y += diff * (1 - Math.exp(-7.5 * dt));

              walkSpeed = 0.76;
              savedCouplePos.current.copy(coupleRig.position);
              savedCoupleYaw.current = coupleRig.rotation.y;
            } else {
              at.waypoints.shift();
              if (at.waypoints.length === 0) {
                at.phase = 'viewing';
                at.viewTimer = 0;
                if (!visitedFrameSentRef.current.has(targetStop.memory.id)) {
                  visitedFrameSentRef.current.add(targetStop.memory.id);
                  callbacksRef.current.onVisitFrame(targetStop.memory.id);
                }
                lastCaptionIdxRef.current = targetStop.index;
                callbacksRef.current.onActiveFrameCaption({
                  index: targetStop.index,
                  memory: targetStop.memory,
                });
              }
            }
          } else if (at.phase === 'viewing' && at.stopIndex < stops.length) {
            const currentStop = stops[at.stopIndex];
            let diff = currentStop.walkYaw - coupleRig.rotation.y;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            coupleRig.rotation.y += diff * (1 - Math.exp(-6.5 * dt));
            savedCoupleYaw.current = coupleRig.rotation.y;

            at.viewTimer += timerDt;
            if (at.viewTimer >= 3.85) {
              if (lastCaptionIdxRef.current !== null) {
                lastCaptionIdxRef.current = null;
                callbacksRef.current.onActiveFrameCaption(null);
              }
              at.stopIndex += 1;
              if (at.stopIndex < stops.length) {
                const nextStop = stops[at.stopIndex];
                at.phase = 'walking';
                at.waypoints = buildGuidedWaypoints(
                  coupleRig.position,
                  nextStop.walkPos,
                  museum.galleryZones
                );
                museum.loadGalleryPhotos(nextStop.galleryIndex);
              } else {
                at.phase = 'to_proposal';
                const tb = museum.tunnelBounds;
                const pPos = museum.proposalPosition;
                at.waypoints = [
                  ...buildGuidedWaypoints(
                    coupleRig.position,
                    new THREE.Vector3(0, 0, tb.maxZ + 0.65),
                    museum.galleryZones
                  ),
                  { x: 0, z: pPos.z + 1.2 },
                  { x: pPos.x, z: pPos.z },
                ];
              }
            }
          } else if (at.phase === 'to_proposal') {
            if (lastCaptionIdxRef.current !== null) {
              lastCaptionIdxRef.current = null;
              callbacksRef.current.onActiveFrameCaption(null);
            }
            if (at.waypoints.length === 0) {
              const pPos = museum.proposalPosition;
              at.waypoints = [{ x: pPos.x, z: pPos.z }];
            }
            const wp = at.waypoints[0];
            const dx = wp.x - coupleRig.position.x;
            const dz = wp.z - coupleRig.position.z;
            const dist = Math.hypot(dx, dz);
            if (dist > 0.2) {
              const step = Math.min(dist, 2.55 * Math.min(timerDt, 0.18));
              const nextX = coupleRig.position.x + (dx / dist) * step;
              const nextZ = coupleRig.position.z + (dz / dist) * step;
              const clamped = clampInsideMuseumXZ(
                coupleRig.position.x,
                nextX,
                nextZ,
                b,
                museum.secretRoomBounds,
                secretUnlockedRef.current
              );
              const resolved = resolveObstaclesXZ(
                clamped.x,
                clamped.z,
                museum.obstacles,
                0.42,
                false
              );
              coupleRig.position.x = resolved.x;
              coupleRig.position.z = resolved.z;

              const targetYaw = Math.atan2(-dx, -dz);
              let diff = targetYaw - coupleRig.rotation.y;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              coupleRig.rotation.y += diff * (1 - Math.exp(-7.5 * dt));

              walkSpeed = 0.78;
              savedCouplePos.current.copy(coupleRig.position);
              savedCoupleYaw.current = coupleRig.rotation.y;
            } else {
              at.waypoints.shift();
              if (at.waypoints.length === 0 && !rt.proposalTriggered) {
                at.phase = 'done';
                rt.proposalTriggered = true;
                callbacksRef.current.onReachProposalZone();
              }
            }
          }
        } else {
          // MANUAL JOYSTICK / KEYBOARD WALKING
          const speed = 3.5;
          const accelLambda = len > 0.05 ? 7.5 : 10.5;
          vel.x = THREE.MathUtils.damp(vel.x, inX * speed, accelLambda, dt);
          vel.y = THREE.MathUtils.damp(vel.y, inZ * speed, accelLambda, dt);

          const mag = vel.length();
          if (mag > 0.03) {
            const clamped = clampInsideMuseumXZ(
              coupleRig.position.x,
              coupleRig.position.x + vel.x * dt,
              coupleRig.position.z + vel.y * dt,
              b,
              museum.secretRoomBounds,
              secretUnlockedRef.current
            );
            const resolved = resolveObstaclesXZ(
              clamped.x,
              clamped.z,
              museum.obstacles,
              0.46,
              false
            );
            coupleRig.position.x = resolved.x;
            coupleRig.position.z = resolved.z;

            const targetYaw = Math.atan2(-vel.x, -vel.y);
            let diff = targetYaw - coupleRig.rotation.y;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            coupleRig.rotation.y += diff * (1 - Math.exp(-9.5 * dt));

            walkSpeed = THREE.MathUtils.clamp(mag / speed, 0, 1);
            savedCouplePos.current.copy(coupleRig.position);
            savedCoupleYaw.current = coupleRig.rotation.y;
          }
        }

        // Lazy-load gallery photos when couple approaches or enters each themed gallery
        for (const gz of museum.galleryZones) {
          if (coupleRig.position.z <= gz.zMax + 4.8 && coupleRig.position.z >= gz.zMin - 4.8) {
            museum.loadGalleryPhotos(gz.index);
            museum.loadGalleryPhotos(gz.index + 1);
          }
        }

        const pZ = museum.proposalPosition.z;
        if (
          !rt.proposalTriggered &&
          coupleRig.position.z < pZ + 0.8 &&
          Math.abs(coupleRig.position.x) < 3.0
        ) {
          rt.proposalTriggered = true;
          callbacksRef.current.onReachProposalZone();
        }

        // Frame Proximity Heartbeat, Pulse Glow, Soft Caption & Love Meter Tracking
        let nearestIdx: number | null = null;
        let nearestId: string | null = null;
        let nearestDist = Infinity;
        for (const ft of museum.frameTargets) {
          const dFrame = Math.hypot(
            coupleRig.position.x - ft.pos.x,
            coupleRig.position.z - ft.pos.z
          );
          if (dFrame < nearestDist) {
            nearestDist = dFrame;
            nearestIdx = ft.index;
            nearestId = ft.memoryId;
          }
        }

        if (nearestIdx !== null && nearestId && nearestDist < 2.85) {
          const prox = THREE.MathUtils.clamp(1 - (nearestDist - 1.0) / 1.85, 0.25, 1);
          const pulse =
            0.52 + 0.48 * Math.pow(Math.max(0, Math.sin(elapsed * Math.PI * 1.15)), 2);
          museum.setActiveProximityFrame(nearestIdx, pulse * prox);

          if (!visitedFrameSentRef.current.has(nearestId)) {
            visitedFrameSentRef.current.add(nearestId);
            callbacksRef.current.onVisitFrame(nearestId);
          }

          if (autoTourPausedRef.current && lastCaptionIdxRef.current !== nearestIdx) {
            const mem = memoriesRef.current[nearestIdx];
            if (mem) {
              lastCaptionIdxRef.current = nearestIdx;
              callbacksRef.current.onActiveFrameCaption({ index: nearestIdx, memory: mem });
            }
          }

          heartbeatTimer += dt;
          if (heartbeatTimer >= 0.95) {
            heartbeatTimer = 0;
            if (!customRef.current.effectsMuted) {
              museumAudio.playHeartbeat(0.26 + prox * 0.48, false);
              try {
                if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                  navigator.vibrate([22, 85, 30]);
                }
              } catch {
                // Ignore vibration rejection on unsupported browsers
              }
            }
          }
        } else {
          heartbeatTimer = 0.95;
          museum.setActiveProximityFrame(null, 0);
          if (autoTourPausedRef.current && lastCaptionIdxRef.current !== null) {
            lastCaptionIdxRef.current = null;
            callbacksRef.current.onActiveFrameCaption(null);
          }
        }
      } else if (currStage === 'dance') {
        const dc = museum.danceCenter;
        if (!rt.danceState.reachedCenter) {
          const dx = dc.x - coupleRig.position.x;
          const dz = dc.z - coupleRig.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.16) {
            const step = Math.min(dist, 2.75 * Math.min(timerDt, 0.18));
            coupleRig.position.x += (dx / dist) * step;
            coupleRig.position.z += (dz / dist) * step;
            const targetYaw = Math.atan2(-dx, -dz);
            let diff = targetYaw - coupleRig.rotation.y;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            coupleRig.rotation.y += diff * (1 - Math.exp(-8 * dt));
            walkSpeed = 0.85;
          } else {
            rt.danceState.reachedCenter = true;
          }
        } else {
          // Graceful waltz box step travel & turn across the marble dais (~27s)
          rt.danceState.waltzTime += timerDt;
          const wt = rt.danceState.waltzTime;
          const boxRadius = wt >= 21.8 ? Math.max(0.08, 0.46 * (1 - (wt - 21.8) / 4.5)) : 0.46;
          const goalX = dc.x + Math.sin(wt * 0.68) * boxRadius;
          const goalZ = dc.z + Math.cos(wt * 0.68) * boxRadius;
          coupleRig.position.x = THREE.MathUtils.damp(coupleRig.position.x, goalX, 4, dt);
          coupleRig.position.z = THREE.MathUtils.damp(coupleRig.position.z, goalZ, 4, dt);
          // Slow turn except during the dip moment
          const turnRate = wt >= 22.0 && wt <= 26.2 ? 0.08 : 0.36;
          coupleRig.rotation.y += timerDt * turnRate;

          if (!rt.danceState.finished && wt >= 27.0) {
            rt.danceState.finished = true;
            callbacksRef.current.onFinishDance();
          }
        }
        savedCouplePos.current.copy(coupleRig.position);
        savedCoupleYaw.current = coupleRig.rotation.y;
      } else if (currStage === 'heart_pose') {
        rt.heartPoseState.elapsed += wallDt;
        const pPos = museum.proposalPosition;
        coupleRig.position.x = THREE.MathUtils.damp(coupleRig.position.x, pPos.x, 7.5, dt);
        coupleRig.position.z = THREE.MathUtils.damp(coupleRig.position.z, pPos.z, 7.5, dt);
        let diff = 0 - coupleRig.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        coupleRig.rotation.y += diff * (1 - Math.exp(-9 * dt));
      } else if (currStage !== 'entrance' && currStage !== 'intro') {
        const pPos = museum.proposalPosition;
        coupleRig.position.x = THREE.MathUtils.damp(coupleRig.position.x, pPos.x, 5, dt);
        coupleRig.position.z = THREE.MathUtils.damp(coupleRig.position.z, pPos.z, 5, dt);
        let diff = 0 - coupleRig.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        coupleRig.rotation.y += diff * (1 - Math.exp(-7 * dt));
      }

      if (currStage !== 'entrance' && currStage !== 'intro') {
        const targetFloorY = museum.getFloorHeightAt(coupleRig.position.x, coupleRig.position.z);
        coupleRig.position.y = THREE.MathUtils.damp(coupleRig.position.y, targetFloorY, 12, dt);
      }

      updateCoupleAnimation(
        theo,
        luna,
        dt,
        elapsed,
        walkSpeed,
        currStage,
        rt.danceState.reachedCenter,
        rt.danceState.waltzTime,
        rt.yesSlowMo.elapsed
      );

      // 3. FLOATING HEARTS + 150-CAP ROSE PETAL RAIN + YES CONFETTI + HANGING SWAY + NEON SIGN + DANCE FAIRY LIGHTS
      const tb = museum.tunnelBounds;
      const inTunnel =
        coupleRig.position.z >= tb.minZ - 0.6 &&
        coupleRig.position.z <= tb.maxZ + 0.6 &&
        Math.abs(coupleRig.position.x) <= tb.halfWidth;

      let petalMode: PetalRainMode = 'none';
      if (currStage === 'countdown') {
        petalMode = 'countdown';
      } else if (
        currStage === 'ring_closeup' ||
        currStage === 'proposing' ||
        currStage === 'proposal_modal'
      ) {
        petalMode = 'proposal';
      } else if (
        currStage === 'yes_celebration' ||
        currStage === 'accepted' ||
        currStage === 'kiss_prompt' ||
        currStage === 'kissing' ||
        currStage === 'heart_pose' ||
        currStage === 'final' ||
        (currStage === 'dance' && rt.danceState.reachedCenter)
      ) {
        petalMode = 'light';
      } else if (currStage === 'tour' && inTunnel) {
        petalMode = 'tunnel';
      }

      const heartOrigin =
        currStage === 'yes_celebration' ||
        currStage === 'kissing' ||
        currStage === 'heart_pose' ||
        currStage === 'final' ||
        (currStage === 'dance' && rt.danceState.reachedCenter)
          ? _vecA.set(coupleRig.position.x, 0.35, coupleRig.position.z)
          : null;

      museum.updateParticles(
        dt,
        elapsed,
        heartOrigin,
        petalMode,
        coupleRig.position,
        neonActiveRef.current,
        currStage === 'dance',
        proposalCurtainOpenRef.current
      );

      // 4. CAMERA DAMPING & WALL-CLAMPED FOLLOW
      if (currStage === 'tour') {
        if (
          !autoTourPausedRef.current &&
          rt.autoTour.phase === 'viewing' &&
          rt.autoTour.stopIndex < museum.exhibitStops.length
        ) {
          activeViewingStop = museum.exhibitStops[rt.autoTour.stopIndex];
        } else if (
          autoTourPausedRef.current &&
          walkSpeed < 0.08 &&
          !tourInputActive &&
          museum.exhibitStops.length > 0
        ) {
          let nearStop: (typeof museum.exhibitStops)[number] | null = null;
          let nearDist = Infinity;
          for (const st of museum.exhibitStops) {
            const d = Math.hypot(
              coupleRig.position.x - st.framePos.x,
              coupleRig.position.z - st.framePos.z
            );
            if (d < nearDist) {
              nearDist = d;
              nearStop = st;
            }
          }
          if (nearStop && nearDist < 2.85) {
            activeViewingStop = nearStop;
          }
        }

        // Keep camera moving with the couple whenever they walk or visit a frame (unless actively dragging)
        if (!rt.userOrbiting && !rt.autoCameraActive) {
          if (walkSpeed > 0.08 || (!autoTourPausedRef.current && activeViewingStop)) {
            rt.autoCameraActive = true;
          } else if (!autoTourPausedRef.current) {
            rt.userOrbitCooldown -= timerDt;
            if (rt.userOrbitCooldown <= 0) {
              rt.autoCameraActive = true;
            }
          }
        }
      }

      if (currStage !== 'intro') {
        if (rt.flight.active) {
          rt.flight.elapsed += wallDt;
          const t = Math.min(1, rt.flight.elapsed / rt.flight.duration);
          const eased = easeInOutCubic(t);
          camera.position.lerpVectors(rt.flight.fromPos, rt.flight.toPos, eased);
          controls.target.lerpVectors(rt.flight.fromTarget, rt.flight.toTarget, eased);
          if (t >= 1) rt.flight.active = false;
        } else if (rt.autoCameraActive) {
          const pZ = museum.proposalPosition.z;
          if (currStage === 'entrance') {
            _camGoalPos.set(0, 2.05, museum.doorZ + 8.6);
            _camGoalTarget.set(0, 1.85, museum.doorZ);
          } else if (currStage === 'tour') {
            if (activeViewingStop) {
              computeExhibitViewingPose(
                activeViewingStop,
                coupleRig.position,
                museum.galleryZones,
                _camGoalPos,
                _camGoalTarget
              );
              let yDiff = coupleRig.rotation.y - rt.camFollowYaw;
              while (yDiff > Math.PI) yDiff -= Math.PI * 2;
              while (yDiff < -Math.PI) yDiff += Math.PI * 2;
              rt.camFollowYaw += yDiff * (1 - Math.exp(-4.0 * dt));
            } else {
              let yDiff = coupleRig.rotation.y - rt.camFollowYaw;
              while (yDiff > Math.PI) yDiff -= Math.PI * 2;
              while (yDiff < -Math.PI) yDiff += Math.PI * 2;
              rt.camFollowYaw += yDiff * (1 - Math.exp(-3.8 * dt));

              const sinY = Math.sin(rt.camFollowYaw);
              const cosY = Math.cos(rt.camFollowYaw);
              _camGoalPos.set(
                coupleRig.position.x + sinY * 2.95 + cosY * 0.42,
                2.02,
                coupleRig.position.z + cosY * 2.95 - sinY * 0.42
              );
              _camGoalTarget.set(
                coupleRig.position.x - sinY * (1.55 + walkSpeed * 0.75),
                1.42,
                coupleRig.position.z - cosY * (1.55 + walkSpeed * 0.75)
              );
            }
          } else if (currStage === 'dance') {
            // Smoothly orbit between wide (4.05m) and intimate close (2.32m) shots
            rt.danceState.orbitAngle += dt * 0.24;
            const shotMix = 0.5 - 0.5 * Math.cos(rt.danceState.waltzTime * 0.45);
            const shotEase = easeInOutCubic(shotMix);
            const radius = THREE.MathUtils.lerp(4.05, 2.32, shotEase);
            const camY = THREE.MathUtils.lerp(1.94, 1.48, shotEase);
            _camGoalPos.set(
              coupleRig.position.x + Math.sin(rt.danceState.orbitAngle) * radius,
              camY,
              coupleRig.position.z + Math.cos(rt.danceState.orbitAngle) * radius
            );
            _camGoalTarget.set(coupleRig.position.x, 1.24, coupleRig.position.z);
          } else if (currStage === 'ring_closeup') {
            if (theo.ringTarget) {
              theo.ringTarget.getWorldPosition(_vecA);
              _camGoalPos.set(_vecA.x + 0.36, _vecA.y + 0.24, _vecA.z + 0.88);
              _camGoalTarget.copy(_vecA);
            } else {
              _camGoalPos.set(-0.06, 1.04, pZ + 1.25);
              _camGoalTarget.set(-0.22, 0.78, pZ + 0.1);
            }
          } else if (
            currStage === 'memory_flash' ||
            currStage === 'countdown' ||
            currStage === 'proposing' ||
            currStage === 'proposal_modal'
          ) {
            _camGoalPos.set(-0.18, 1.56, pZ + 2.85);
            _camGoalTarget.set(0, 1.48, pZ - 2.0);
          } else if (currStage === 'yes_celebration') {
            if (rt.yesSlowMo.elapsed < 2.15) {
              _camGoalPos.set(-0.06, 1.05, pZ + 1.62);
              _camGoalTarget.set(0.0, 0.86, pZ + 0.08);
            } else {
              rt.yesSlowMo.orbitAngle += dt * 0.64;
              const pushT = THREE.MathUtils.clamp((rt.yesSlowMo.elapsed - 2.15) / 1.9, 0, 1);
              const pushEase = easeInOutCubic(pushT);
              const radius = THREE.MathUtils.lerp(2.3, 3.15, pushEase);
              const lowY = THREE.MathUtils.lerp(1.05, 1.24, pushEase);
              _camGoalPos.set(
                coupleRig.position.x + Math.sin(rt.yesSlowMo.orbitAngle) * radius,
                lowY,
                coupleRig.position.z + Math.cos(rt.yesSlowMo.orbitAngle) * radius
              );
              _camGoalTarget.set(coupleRig.position.x, 1.28, coupleRig.position.z);
            }
          } else if (currStage === 'heart_pose') {
            _camGoalPos.set(0, 1.32, pZ + 2.38);
            _camGoalTarget.set(0, 1.24, pZ - 0.15);
          } else if (currStage === 'accepted' || currStage === 'kiss_prompt' || currStage === 'final') {
            _camGoalPos.set(0, 1.54, pZ + 2.75);
            _camGoalTarget.set(0, 1.32, pZ - 0.8);
          } else if (currStage === 'kissing') {
            rt.kissOrbitAngle += dt * 0.22;
            const radius = 2.65;
            _camGoalPos.set(
              coupleRig.position.x + Math.sin(rt.kissOrbitAngle) * radius,
              1.56,
              coupleRig.position.z + Math.cos(rt.kissOrbitAngle) * radius
            );
            _camGoalTarget.set(coupleRig.position.x, 1.3, coupleRig.position.z);
          }

          // Keep camera comfortably inside rooms, archway partitions, Flower Tunnel & secret room
          if (currStage !== 'entrance') {
            const camClamped = clampInsideMuseumXZ(
              coupleRig.position.x,
              _camGoalPos.x,
              _camGoalPos.z,
              b,
              museum.secretRoomBounds,
              secretUnlockedRef.current
            );
            const camWallSafe = resolveObstaclesXZ(
              camClamped.x,
              camClamped.z,
              museum.obstacles,
              0.38,
              true
            );
            _camGoalPos.x = camWallSafe.x;
            _camGoalPos.z = camWallSafe.z;
            pullCameraClearOfWalls(
              coupleRig.position.x,
              coupleRig.position.z,
              _camGoalPos,
              museum.obstacles
            );

            if (
              _camGoalPos.z >= tb.minZ - 0.15 &&
              _camGoalPos.z <= tb.maxZ + 0.15 &&
              Math.abs(coupleRig.position.x) <= tb.halfWidth
            ) {
              _camGoalPos.x = THREE.MathUtils.clamp(
                _camGoalPos.x,
                -(tb.halfWidth - 0.36),
                tb.halfWidth - 0.36
              );
              _camGoalPos.y = THREE.MathUtils.clamp(_camGoalPos.y, 0.45, tb.peakY - 0.48);
            }
          }

          const camDt =
            currStage === 'yes_celebration' || currStage === 'heart_pose' ? wallDt : dt;
          const rate =
            currStage === 'heart_pose'
              ? 7.5
              : currStage === 'yes_celebration'
                ? 7.5
                : currStage === 'tour'
                  ? 5.2
                  : 3.6;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, rate, camDt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, rate, camDt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, rate, camDt);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, rate + 1, camDt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, rate + 1, camDt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, rate + 1, camDt);
        }
      }

      if (currStage !== 'tour') {
        museum.setActiveProximityFrame(null, 0);
      }

      controls.update();

      // Ensure user orbit dragging keeps camera strictly inside rooms, archways & Flower Tunnel
      if (currStage !== 'intro' && currStage !== 'entrance') {
        const orbitClamped = clampInsideMuseumXZ(
          coupleRig.position.x,
          camera.position.x,
          camera.position.z,
          b,
          museum.secretRoomBounds,
          secretUnlockedRef.current
        );
        const orbitWallSafe = resolveObstaclesXZ(
          orbitClamped.x,
          orbitClamped.z,
          museum.obstacles,
          0.35,
          true
        );
        camera.position.x = orbitWallSafe.x;
        camera.position.z = orbitWallSafe.z;

        if (
          camera.position.z >= tb.minZ - 0.1 &&
          camera.position.z <= tb.maxZ + 0.1 &&
          Math.abs(coupleRig.position.x) <= tb.halfWidth
        ) {
          camera.position.x = THREE.MathUtils.clamp(
            camera.position.x,
            -(tb.halfWidth - 0.34),
            tb.halfWidth - 0.34
          );
          camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.42, tb.peakY - 0.44);
        }
      }

      if (composer && useBloom) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (currStage === 'heart_pose') {
        if (!rt.heartPoseState.photoTaken && rt.heartPoseState.elapsed >= 2.15) {
          rt.heartPoseState.photoTaken = true;
          try {
            const currTitle = customRef.current.museumTitle.trim() || 'Our Museum';
            const currNames = `${customRef.current.yourName.trim() || 'Partner 1'} & ${customRef.current.partnerName.trim() || 'Partner 2'}`;
            const frameLabel = getTranslations(customRef.current.language).photoFrameLabel;
            const framedUrl = createFramedKeepsakeDataUrl(
              renderer.domElement,
              currTitle,
              currNames,
              frameLabel
            );
            if (framedUrl) {
              callbacksRef.current.onCaptureHeartPhoto(framedUrl);
            }
          } catch {
            // Ignore canvas capture failures
          }
          museumAudio.playShutterClick();
          callbacksRef.current.onTriggerHeartFlash();
        }
        if (!rt.heartPoseState.finished && rt.heartPoseState.elapsed >= 3.25) {
          rt.heartPoseState.finished = true;
          callbacksRef.current.onFinishHeartPose();
        }
      }

      // 5. PROJECT FLOATING COUPLE NAME TAGS
      const hideTags =
        currStage === 'intro' ||
        currStage === 'entrance' ||
        currStage === 'memory_flash' ||
        currStage === 'countdown' ||
        currStage === 'heart_pose' ||
        currStage === 'proposal_modal';

      const projectTag = (anchor: THREE.Object3D, el: HTMLDivElement | null, yOff: number) => {
        if (!el) return;
        if (hideTags) {
          el.style.opacity = '0';
          return;
        }
        anchor.getWorldPosition(_projVec);
        _projVec.project(camera);
        if (_projVec.z < 1 && _projVec.z > -1) {
          const sx = ((_projVec.x + 1) / 2) * container.clientWidth;
          const sy = ((-_projVec.y + 1) / 2) * container.clientHeight;
          el.style.opacity = '1';
          el.style.transform = `translate3d(${sx}px, ${sy - yOff}px, 0) translate(-50%, -100%)`;
        } else {
          el.style.opacity = '0';
        }
      };

      projectTag(theo.headAnchor, tag1Ref.current, 14);
      projectTag(luna.headAnchor, tag2Ref.current, 14);

      if (bubbleRef.current) {
        if (currStage === 'proposing') {
          theo.headAnchor.getWorldPosition(_projVec);
          _projVec.project(camera);
          if (_projVec.z < 1 && _projVec.z > -1) {
            const sx = ((_projVec.x + 1) / 2) * container.clientWidth;
            const sy = ((-_projVec.y + 1) / 2) * container.clientHeight;
            bubbleRef.current.style.opacity = '1';
            bubbleRef.current.style.transform = `translate3d(${sx}px, ${sy - 46}px, 0) translate(-50%, -100%)`;
          } else {
            bubbleRef.current.style.opacity = '0';
          }
        } else {
          bubbleRef.current.style.opacity = '0';
        }
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      controls.dispose();
      if (composer) composer.dispose();
      museum.dispose();
      theo.dispose();
      luna.dispose();
      shadowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      runtimeRef.current = null;
    };
  }, [memoriesKey, joystickVecRef]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div ref={mountRef} className="w-full h-full touch-none" />

      <div
        ref={bubbleRef}
        className="pointer-events-none absolute top-0 left-0 z-10 px-3.5 py-1.5 rounded-xl bg-white text-stone-900 text-xs sm:text-sm font-medium shadow-md border border-stone-200 transition-opacity duration-200 whitespace-nowrap opacity-0"
      >
        {t.pleaseSayYes}
      </div>

      <div
        ref={tag1Ref}
        className="pointer-events-none absolute top-0 left-0 z-10 px-2.5 py-0.5 rounded-md bg-[#181718]/88 text-white text-xs font-medium shadow-sm transition-opacity duration-150 whitespace-nowrap opacity-0"
      >
        {yourName}
      </div>

      <div
        ref={tag2Ref}
        className="pointer-events-none absolute top-0 left-0 z-10 px-2.5 py-0.5 rounded-md bg-[#181718]/88 text-white text-xs font-medium shadow-sm transition-opacity duration-150 whitespace-nowrap opacity-0"
      >
        {partnerName}
      </div>
    </div>
  );
};
