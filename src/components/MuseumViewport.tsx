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
  joystickVecRef: React.MutableRefObject<{ x: number; y: number }>;
  tourRequest: TourTargetRequest | null;
  onSelectMemoryIndex: (index: number) => void;
  onVisitFrame: (memoryId: string) => void;
  onClickSecretDoor: () => void;
  onReachProposalZone: () => void;
  onOpenProposalModal: () => void;
  onIntroDoorOpen: () => void;
  onFinishIntro: () => void;
  onStopDance: () => void;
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
  joystickVecRef,
  tourRequest,
  onSelectMemoryIndex,
  onVisitFrame,
  onClickSecretDoor,
  onReachProposalZone,
  onOpenProposalModal,
  onIntroDoorOpen,
  onFinishIntro,
  onStopDance,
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
  const visitedFrameSentRef = useRef<Set<string>>(new Set());
  const callbacksRef = useRef({
    onSelectMemoryIndex,
    onVisitFrame,
    onClickSecretDoor,
    onReachProposalZone,
    onOpenProposalModal,
    onIntroDoorOpen,
    onFinishIntro,
    onStopDance,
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
  callbacksRef.current = {
    onSelectMemoryIndex,
    onVisitFrame,
    onClickSecretDoor,
    onReachProposalZone,
    onOpenProposalModal,
    onIntroDoorOpen,
    onFinishIntro,
    onStopDance,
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
    danceState: {
      reachedCenter: boolean;
      orbitAngle: number;
      waltzTime: number;
    };
    yesSlowMo: {
      elapsed: number;
      orbitAngle: number;
    };
    autoCameraActive: boolean;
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

  // Replay Intro trigger
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    if (stage === 'intro') {
      const startPos = rt.museum.entranceStartPos;
      const dZ = rt.museum.doorZ;
      rt.introState = { elapsed: 0, doorFired: false, finished: false };
      rt.coupleRig.position.copy(startPos);
      rt.coupleRig.rotation.y = 0;
      savedCouplePos.current.copy(startPos);
      savedCoupleYaw.current = 0;
      rt.camera.position.set(0, 2.05, dZ + 8.2);
      rt.controls.target.set(0, 1.9, dZ);
      rt.museum.leftDoorPivot.rotation.y = 0;
      rt.museum.rightDoorPivot.rotation.y = 0;
      rt.museum.introSpillLight.intensity = 0;
      rt.flight.active = false;
      rt.autoCameraActive = true;
    }
  }, [introNonce, stage]);

  // Smooth eased camera flights & heart/confetti burst on stage changes
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    if (stage === 'memory_flash') {
      rt.museum.loadAllGalleryPhotos();
    }
    if (stage === 'yes_celebration' || stage === 'accepted' || stage === 'kissing') {
      const pPos = rt.museum.proposalPosition;
      rt.museum.burstHearts(new THREE.Vector3(pPos.x, 0.85, pPos.z), 50);
      if (stage === 'yes_celebration') {
        rt.museum.burstConfetti(new THREE.Vector3(pPos.x, 0.25, pPos.z), 70);
      }
    }
    if (stage !== rt.prevStage) {
      rt.autoCameraActive = true;
      if (stage === 'yes_celebration') {
        rt.yesSlowMo = { elapsed: 0, orbitAngle: 0.28 };
        rt.flight.active = false;
      } else if (stage === 'dance') {
        rt.danceState = {
          reachedCenter: false,
          orbitAngle: 0,
          waltzTime: 0,
        };
        rt.flight.active = false;
      } else if (stage === 'memory_flash' || stage === 'countdown') {
        const pPos = rt.museum.proposalPosition;
        rt.flight = {
          active: true,
          elapsed: 0,
          duration: 1.4,
          fromPos: rt.camera.position.clone(),
          toPos: new THREE.Vector3(-0.22, 1.78, pPos.z + 3.9),
          fromTarget: rt.controls.target.clone(),
          toTarget: new THREE.Vector3(0, 1.55, pPos.z - 2.2),
        };
      } else if (stage === 'ring_closeup') {
        const pPos = rt.museum.proposalPosition;
        rt.flight = {
          active: true,
          elapsed: 0,
          duration: 1.1,
          fromPos: rt.camera.position.clone(),
          toPos: new THREE.Vector3(-0.08, 1.12, pPos.z + 1.15),
          fromTarget: rt.controls.target.clone(),
          toTarget: new THREE.Vector3(-0.32, 0.78, pPos.z + 0.08),
        };
      } else if (stage === 'proposing') {
        const pPos = rt.museum.proposalPosition;
        rt.flight = {
          active: true,
          elapsed: 0,
          duration: 1.1,
          fromPos: rt.camera.position.clone(),
          toPos: new THREE.Vector3(-0.22, 1.78, pPos.z + 3.9),
          fromTarget: rt.controls.target.clone(),
          toTarget: new THREE.Vector3(0, 1.55, pPos.z - 2.2),
        };
      } else if (stage === 'tour' && rt.prevStage === 'intro') {
        rt.proposalTriggered = false;
        rt.flight = {
          active: true,
          elapsed: 0,
          duration: 0.9,
          fromPos: rt.camera.position.clone(),
          toPos: new THREE.Vector3(
            rt.coupleRig.position.x + 0.45,
            2.18,
            rt.coupleRig.position.z + 3.7
          ),
          fromTarget: rt.controls.target.clone(),
          toTarget: new THREE.Vector3(
            rt.coupleRig.position.x,
            1.42,
            rt.coupleRig.position.z - 1.5
          ),
        };
      } else if (stage === 'tour' && rt.prevStage === 'entrance') {
        rt.proposalTriggered = false;
        const startPos = rt.museum.entranceStartPos;
        rt.flight = {
          active: true,
          elapsed: 0,
          duration: 1.35,
          fromPos: rt.camera.position.clone(),
          toPos: new THREE.Vector3(0.45, 2.22, startPos.z + 3.7),
          fromTarget: rt.controls.target.clone(),
          toTarget: new THREE.Vector3(0, 1.45, startPos.z - 1.5),
        };
      } else if (stage === 'kissing') {
        rt.kissOrbitAngle = 0;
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

        const sinY = Math.sin(stop.walkYaw);
        const cosY = Math.cos(stop.walkYaw);
        const rawToPos = new THREE.Vector3(
          stop.walkPos.x + sinY * 3.55 + cosY * 0.3,
          1.98,
          stop.walkPos.z + cosY * 3.55 - sinY * 0.3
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

        rt.flight = {
          active: true,
          elapsed: 0,
          duration: 1.15,
          fromPos: rt.camera.position.clone(),
          toPos: rawToPos,
          fromTarget: rt.controls.target.clone(),
          toTarget: stop.framePos.clone(),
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
      rt.flight = {
        active: true,
        elapsed: 0,
        duration: 1.45,
        fromPos: rt.camera.position.clone(),
        toPos: new THREE.Vector3(-0.22, 1.78, pPos.z + 3.9),
        fromTarget: rt.controls.target.clone(),
        toTarget: new THREE.Vector3(0, 1.55, pPos.z - 2.2),
      };
    } else if (tourRequest.type === 'reset') {
      const startPos = rt.museum.entranceStartPos;
      rt.coupleRig.position.copy(startPos);
      rt.coupleRig.rotation.y = 0;
      savedCouplePos.current.copy(startPos);
      savedCoupleYaw.current = 0;
      rt.proposalTriggered = false;
      rt.flight.active = false;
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
      danceState: {
        reachedCenter: false,
        orbitAngle: 0,
        waltzTime: 0,
      },
      yesSlowMo: {
        elapsed: 0,
        orbitAngle: 0.28,
      },
      autoCameraActive: true,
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
      rt.autoCameraActive = false;
      rt.flight.active = false;
    };
    controls.addEventListener('start', onControlStart);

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
      const rawDt = Math.min(clock.getDelta(), 0.05);
      const currStage = stageRef.current;

      // 6. SLOW MOTION ON YES: 30% speed for ~2.6s, then smoothly returns to 100% by 3.45s
      let timeScale = 1.0;
      if (currStage === 'yes_celebration') {
        rt.yesSlowMo.elapsed += rawDt;
        const eYes = rt.yesSlowMo.elapsed;
        if (eYes < 2.6) {
          timeScale = 0.3;
        } else {
          const ramp = THREE.MathUtils.clamp((eYes - 2.6) / 0.85, 0, 1);
          timeScale = THREE.MathUtils.lerp(0.3, 1.0, easeInOutCubic(ramp));
        }
      }

      const dt = rawDt * timeScale;
      simElapsed += dt;
      const elapsed = simElapsed;
      const b = museum.walkableBounds;

      // 1. CINEMATIC INTRO (~4.7s door swing + smooth glide inside)
      if (currStage === 'intro') {
        rt.introState.elapsed += dt;
        const tIntro = rt.introState.elapsed;

        if (!rt.introState.doorFired) {
          rt.introState.doorFired = true;
          callbacksRef.current.onIntroDoorOpen();
        }

        // Doors slowly swing open immediately (0s -> 2.6s)
        const doorT = THREE.MathUtils.clamp(tIntro / 2.6, 0, 1);
        const doorEase = easeInOutCubic(doorT);
        const openAngle = doorEase * 1.56;
        museum.leftDoorPivot.rotation.y = -openAngle;
        museum.rightDoorPivot.rotation.y = openAngle;

        // Warm light spills out as doors open
        museum.introSpillLight.intensity = doorEase * 1.65;

        // Camera smoothly glides through open doorway inside to couple's starting spot (0.65s -> 4.65s)
        const glideT = THREE.MathUtils.clamp((tIntro - 0.65) / 4.0, 0, 1);
        const glideEase = easeInOutCubic(glideT);
        const dZ = museum.doorZ;
        const sZ = museum.entranceStartPos.z;
        _camGoalPos.set(
          THREE.MathUtils.lerp(0, 0.45, glideEase),
          THREE.MathUtils.lerp(2.05, 2.18, glideEase),
          THREE.MathUtils.lerp(dZ + 8.2, sZ + 3.7, glideEase)
        );
        _camGoalTarget.set(
          0,
          THREE.MathUtils.lerp(1.9, 1.42, glideEase),
          THREE.MathUtils.lerp(dZ, sZ - 1.5, glideEase)
        );
        camera.position.copy(_camGoalPos);
        controls.target.copy(_camGoalTarget);

        if (!rt.introState.finished && tIntro >= 4.7) {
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
        const targetSpot = currStage === 'dance' ? 1.45 : 0;
        museum.danceSpotLight.intensity = THREE.MathUtils.damp(
          museum.danceSpotLight.intensity,
          targetSpot,
          3.5,
          dt
        );
      }

      // 2. MOVEMENT & DANCE CHOREOGRAPHY
      let walkSpeed = 0;
      if (currStage === 'tour') {
        let inX = joystickVecRef.current.x;
        let inZ = joystickVecRef.current.y;
        if (keys['KeyW'] || keys['ArrowUp']) inZ -= 1;
        if (keys['KeyS'] || keys['ArrowDown']) inZ += 1;
        if (keys['KeyA'] || keys['ArrowLeft']) inX -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) inX += 1;

        const len = Math.hypot(inX, inZ);
        if (len > 1) {
          inX /= len;
          inZ /= len;
        }
        if (len > 0.05) {
          rt.autoCameraActive = true;
          rt.flight.active = false;
        }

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

        // Frame Proximity Heartbeat, Pulse Glow, Vibration & Love Meter Tracking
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

        if (nearestIdx !== null && nearestId && nearestDist < 2.35) {
          const prox = THREE.MathUtils.clamp(1 - (nearestDist - 0.9) / 1.45, 0.25, 1);
          const pulse =
            0.52 + 0.48 * Math.pow(Math.max(0, Math.sin(elapsed * Math.PI * 1.15)), 2);
          museum.setActiveProximityFrame(nearestIdx, pulse * prox);

          if (!visitedFrameSentRef.current.has(nearestId)) {
            visitedFrameSentRef.current.add(nearestId);
            callbacksRef.current.onVisitFrame(nearestId);
          }

          heartbeatTimer += dt;
          if (heartbeatTimer >= 0.95) {
            heartbeatTimer = 0;
            if (!customRef.current.effectsMuted) {
              museumAudio.playHeartbeat(0.28 + prox * 0.52, false);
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
        }
      } else if (currStage === 'dance') {
        const dc = museum.danceCenter;
        if (!rt.danceState.reachedCenter) {
          const dx = dc.x - coupleRig.position.x;
          const dz = dc.z - coupleRig.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.16) {
            const step = Math.min(dist, 2.75 * dt);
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
          // Graceful waltz box circle & slow turn
          rt.danceState.waltzTime += dt;
          const wt = rt.danceState.waltzTime;
          const goalX = dc.x + Math.sin(wt * 0.72) * 0.42;
          const goalZ = dc.z + Math.cos(wt * 0.72) * 0.42;
          coupleRig.position.x = THREE.MathUtils.damp(coupleRig.position.x, goalX, 4, dt);
          coupleRig.position.z = THREE.MathUtils.damp(coupleRig.position.z, goalZ, 4, dt);
          coupleRig.rotation.y += dt * 0.42;
        }
        savedCouplePos.current.copy(coupleRig.position);
        savedCoupleYaw.current = coupleRig.rotation.y;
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
        rt.danceState.reachedCenter
      );

      // 3. FLOATING HEARTS + 150-CAP ROSE PETAL RAIN + YES CONFETTI + HANGING SWAY + NEON SIGN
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
        (currStage === 'dance' && rt.danceState.reachedCenter)
      ) {
        petalMode = 'light';
      } else if (currStage === 'tour' && inTunnel) {
        petalMode = 'tunnel';
      }

      const heartOrigin =
        currStage === 'yes_celebration' ||
        currStage === 'kissing' ||
        (currStage === 'dance' && rt.danceState.reachedCenter)
          ? _vecA.set(coupleRig.position.x, 0.35, coupleRig.position.z)
          : null;

      museum.updateParticles(
        dt,
        elapsed,
        heartOrigin,
        petalMode,
        coupleRig.position,
        neonActiveRef.current
      );

      // 4. CAMERA DAMPING & WALL-CLAMPED FOLLOW
      if (currStage !== 'intro') {
        if (rt.flight.active) {
          rt.flight.elapsed += dt;
          const t = Math.min(1, rt.flight.elapsed / rt.flight.duration);
          const eased = easeInOutCubic(t);
          camera.position.lerpVectors(rt.flight.fromPos, rt.flight.toPos, eased);
          controls.target.lerpVectors(rt.flight.fromTarget, rt.flight.toTarget, eased);
          if (t >= 1) rt.flight.active = false;
        } else if (rt.autoCameraActive) {
          const pZ = museum.proposalPosition.z;
          if (currStage === 'entrance') {
            _camGoalPos.set(0, 2.05, museum.doorZ + 8.2);
            _camGoalTarget.set(0, 1.85, museum.doorZ);
          } else if (currStage === 'tour') {
            const sinY = Math.sin(coupleRig.rotation.y);
            const cosY = Math.cos(coupleRig.rotation.y);
            _camGoalPos.set(
              coupleRig.position.x + sinY * 3.65 + cosY * 0.35,
              2.15,
              coupleRig.position.z + cosY * 3.65 - sinY * 0.35
            );
            _camGoalTarget.set(
              coupleRig.position.x - sinY * (1.55 + walkSpeed * 0.75),
              1.44,
              coupleRig.position.z - cosY * (1.55 + walkSpeed * 0.75)
            );
          } else if (currStage === 'dance') {
            rt.danceState.orbitAngle += dt * 0.26;
            const radius = 3.2;
            _camGoalPos.set(
              coupleRig.position.x + Math.sin(rt.danceState.orbitAngle) * radius,
              1.68,
              coupleRig.position.z + Math.cos(rt.danceState.orbitAngle) * radius
            );
            _camGoalTarget.set(coupleRig.position.x, 1.25, coupleRig.position.z);
          } else if (currStage === 'ring_closeup') {
            if (theo.ringTarget) {
              theo.ringTarget.getWorldPosition(_vecA);
              _camGoalPos.set(_vecA.x + 0.36, _vecA.y + 0.24, _vecA.z + 0.88);
              _camGoalTarget.copy(_vecA);
            } else {
              _camGoalPos.set(-0.08, 1.12, pZ + 1.15);
              _camGoalTarget.set(-0.32, 0.78, pZ + 0.08);
            }
          } else if (
            currStage === 'memory_flash' ||
            currStage === 'countdown' ||
            currStage === 'proposing' ||
            currStage === 'proposal_modal'
          ) {
            _camGoalPos.set(-0.22, 1.78, pZ + 3.9);
            _camGoalTarget.set(0, 1.55, pZ - 2.2);
          } else if (currStage === 'yes_celebration') {
            // Low-angle slow-motion orbit + cinematic push-in on Yes
            rt.yesSlowMo.orbitAngle += dt * 0.64;
            const pushT = THREE.MathUtils.clamp(rt.yesSlowMo.elapsed / 3.25, 0, 1);
            const pushEase = easeInOutCubic(pushT);
            const radius = THREE.MathUtils.lerp(3.55, 2.3, pushEase);
            const lowY = THREE.MathUtils.lerp(1.18, 0.92, pushEase);
            _camGoalPos.set(
              coupleRig.position.x + Math.sin(rt.yesSlowMo.orbitAngle) * radius,
              lowY,
              coupleRig.position.z + Math.cos(rt.yesSlowMo.orbitAngle) * radius
            );
            _camGoalTarget.set(coupleRig.position.x, 1.32, coupleRig.position.z);
          } else if (currStage === 'accepted' || currStage === 'kiss_prompt') {
            _camGoalPos.set(0, 1.7, pZ + 3.4);
            _camGoalTarget.set(0, 1.48, pZ - 1.4);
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

          const rate = currStage === 'tour' ? 5.2 : 3.2;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, rate, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, rate, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, rate, dt);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, rate + 1, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, rate + 1, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, rate + 1, dt);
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

      // 5. PROJECT FLOATING COUPLE NAME TAGS
      const hideTags =
        currStage === 'intro' ||
        currStage === 'entrance' ||
        currStage === 'memory_flash' ||
        currStage === 'countdown' ||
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
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      controls.dispose();
      if (composer) composer.dispose();
      museum.dispose();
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
