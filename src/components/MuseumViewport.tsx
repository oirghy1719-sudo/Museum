import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  applyAvatarAppearance,
  ArticulatedAvatar,
  createAvatar,
  updateCoupleAnimation,
} from '../three/avatars';
import {
  buildMuseumScene,
  MuseumSceneHandles,
  RoomRegionInfo,
} from '../three/museumBuilder';
import { createContactShadowTexture } from '../three/proceduralTextures';
import { ExperienceStage, MemoryExhibit, MuseumConfig } from '../types/museum';

export interface TourTargetRequest {
  type: 'teleport' | 'proposal' | 'reset';
  roomId?: string;
  nonce: number;
}

interface MuseumViewportProps {
  config: MuseumConfig;
  stage: ExperienceStage;
  noCount: number;
  accepted: boolean;
  decorateMode: boolean;
  joystickVecRef: React.MutableRefObject<{ x: number; y: number }>;
  tourRequest: TourTargetRequest | null;
  onLoadProgress: (pct: number) => void;
  onRoomsReady: (rooms: RoomRegionInfo[]) => void;
  onRoomChange: (roomId: string) => void;
  onSelectMemory: (memory: MemoryExhibit, flatList: MemoryExhibit[]) => void;
  onOpenLoveLetter: () => void;
  onOpenMemoryJar: () => void;
  onReachProposalZone: () => void;
  onOpenProposalModal: () => void;
  onMoveDecorItem: (id: string, x: number, z: number) => void;
  onWebglError?: (msg: string) => void;
}

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _planeHit = new THREE.Vector3();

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

export const MuseumViewport: React.FC<MuseumViewportProps> = ({
  config,
  stage,
  noCount,
  accepted,
  decorateMode,
  joystickVecRef,
  tourRequest,
  onLoadProgress,
  onRoomsReady,
  onRoomChange,
  onSelectMemory,
  onOpenLoveLetter,
  onOpenMemoryJar,
  onReachProposalZone,
  onOpenProposalModal,
  onMoveDecorItem,
  onWebglError,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const tagRef = useRef<HTMLDivElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);

  const stageRef = useRef<ExperienceStage>(stage);
  const configRef = useRef<MuseumConfig>(config);
  const decorateRef = useRef<boolean>(decorateMode);
  const callbacksRef = useRef({
    onLoadProgress,
    onRoomsReady,
    onRoomChange,
    onSelectMemory,
    onOpenLoveLetter,
    onOpenMemoryJar,
    onReachProposalZone,
    onOpenProposalModal,
    onMoveDecorItem,
    onWebglError,
  });

  stageRef.current = stage;
  configRef.current = config;
  decorateRef.current = decorateMode;
  callbacksRef.current = {
    onLoadProgress,
    onRoomsReady,
    onRoomChange,
    onSelectMemory,
    onOpenLoveLetter,
    onOpenMemoryJar,
    onReachProposalZone,
    onOpenProposalModal,
    onMoveDecorItem,
    onWebglError,
  };

  // Preserve couple transform across architectural rebuilds
  const savedCouplePos = useRef(new THREE.Vector3(0, 0, 8.6));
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
    autoCameraActive: boolean;
    prevStage: ExperienceStage;
    proposalTriggered: boolean;
    currentRoomId: string;
    kissOrbitAngle: number;
  } | null>(null);

  // Sync live Day/Night and Weather without rebuilding geometry
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    rt.museum.setDayNightMode(config.timeOfDay);
    rt.museum.setWeatherEffect(config.weatherEffect);
    applyAvatarAppearance(rt.theo, config.senderStyle);
    applyAvatarAppearance(rt.luna, config.recipientStyle);
  }, [config.timeOfDay, config.weatherEffect, config.senderStyle, config.recipientStyle]);

  // Sync Proposal Wall Canvas
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    const subtitle =
      noCount > 0 ? config.noPrompts[(noCount - 1) % config.noPrompts.length] : '';
    rt.museum.updateProposalScreen({
      question: config.proposalQuestion,
      subtitle,
      yesLabel: config.yesLabel,
      noLabel: config.noLabel,
      accepted,
      acceptedMessage: config.acceptedMessage,
      senderName: config.senderName,
      noCount,
    });
  }, [config, noCount, accepted]);

  // Trigger eased camera flight & heart burst on stage transitions
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    if (stage === 'accepted' || stage === 'kissing') {
      const pPos = rt.museum.proposalPosition;
      rt.museum.burstHearts(new THREE.Vector3(pPos.x, 0.8, pPos.z), 52);
    }
    if (stage !== rt.prevStage) {
      rt.autoCameraActive = true;
      if (stage === 'proposing') {
        const pPos = rt.museum.proposalPosition;
        rt.flight = {
          active: true,
          elapsed: 0,
          duration: 1.45,
          fromPos: rt.camera.position.clone(),
          toPos: new THREE.Vector3(-0.22, 1.72, pPos.z + 3.9),
          fromTarget: rt.controls.target.clone(),
          toTarget: new THREE.Vector3(0, 1.45, pPos.z - 1.6),
        };
      } else if (stage === 'tour' && rt.prevStage === 'entrance') {
        rt.proposalTriggered = false;
        rt.flight = {
          active: true,
          elapsed: 0,
          duration: 1.35,
          fromPos: rt.camera.position.clone(),
          toPos: new THREE.Vector3(0.45, 2.25, 12.2),
          fromTarget: rt.controls.target.clone(),
          toTarget: new THREE.Vector3(0, 1.45, 6.8),
        };
      } else if (stage === 'kissing') {
        rt.kissOrbitAngle = 0;
      }
      rt.prevStage = stage;
    }
  }, [stage]);

  // Handle Room Teleport / Proposal / Reset requests
  useEffect(() => {
    if (!tourRequest) return;
    const rt = runtimeRef.current;
    if (!rt) return;
    rt.autoCameraActive = true;

    if (tourRequest.type === 'teleport' && tourRequest.roomId) {
      const room = rt.museum.rooms.find((r) => r.id === tourRequest.roomId);
      if (room) {
        rt.museum.ensureRoomPhotosLoaded(room.id);
        rt.coupleRig.position.copy(room.teleportPos);
        rt.coupleRig.rotation.y = room.teleportYaw;
        savedCouplePos.current.copy(room.teleportPos);
        savedCoupleYaw.current = room.teleportYaw;
        const sinY = Math.sin(room.teleportYaw);
        const cosY = Math.cos(room.teleportYaw);
        rt.flight = {
          active: true,
          elapsed: 0,
          duration: 1.15,
          fromPos: rt.camera.position.clone(),
          toPos: new THREE.Vector3(
            room.teleportPos.x + sinY * 3.8,
            2.15,
            room.teleportPos.z + cosY * 3.8
          ),
          fromTarget: rt.controls.target.clone(),
          toTarget: new THREE.Vector3(
            room.teleportPos.x - sinY * 1.4,
            1.45,
            room.teleportPos.z - cosY * 1.4
          ),
        };
      }
    } else if (tourRequest.type === 'proposal') {
      const pPos = rt.museum.proposalPosition;
      rt.coupleRig.position.copy(pPos);
      rt.coupleRig.rotation.y = 0;
      rt.proposalTriggered = true;
      rt.flight = {
        active: true,
        elapsed: 0,
        duration: 1.45,
        fromPos: rt.camera.position.clone(),
        toPos: new THREE.Vector3(-0.22, 1.72, pPos.z + 3.9),
        fromTarget: rt.controls.target.clone(),
        toTarget: new THREE.Vector3(0, 1.45, pPos.z - 1.6),
      };
    } else if (tourRequest.type === 'reset') {
      rt.coupleRig.position.set(0, 0, 8.6);
      rt.coupleRig.rotation.y = 0;
      rt.proposalTriggered = false;
      rt.flight.active = false;
    }
  }, [tourRequest]);

  // Structural dependency key so WebGL rebuilds cleanly only when albums/decor/language change
  const structureKey = JSON.stringify({
    lang: config.language,
    title: config.museumTitle,
    anniv: config.anniversaryDate,
    albums: config.albums.map((a) => ({
      id: a.id,
      title: a.title,
      theme: a.theme,
      songId: a.songId,
      photos: a.photos,
    })),
    decor: config.decorItems,
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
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
    renderer.toneMappingExposure = 0.85;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.75));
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
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      48,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      95
    );
    if (stageRef.current === 'entrance') {
      camera.position.set(0, 2.05, 19.6);
    } else {
      camera.position.set(
        savedCouplePos.current.x + 0.5,
        2.2,
        savedCouplePos.current.z + 3.8
      );
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.rotateSpeed = 0.72;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minPolarAngle = 0.2;
    controls.minDistance = 2.0;
    controls.maxDistance = 15.0;
    if (stageRef.current === 'entrance') {
      controls.target.set(0, 1.85, 12.2);
    } else {
      controls.target.copy(savedCouplePos.current).add(new THREE.Vector3(0, 1.4, -1.2));
    }

    // Subtle lightweight single-pass Bloom on GPU only (strength 0.15, threshold 0.90)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(container.clientWidth, container.clientHeight),
        0.15,
        0.35,
        0.9
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const museum = buildMuseumScene(
      scene,
      configRef.current,
      maxAnisotropy,
      isSoftwareGl,
      (pct) => callbacksRef.current.onLoadProgress(pct)
    );
    callbacksRef.current.onRoomsReady(museum.rooms);

    const shadowTex = createContactShadowTexture();
    const theo = createAvatar(configRef.current.senderStyle, false, shadowTex);
    const luna = createAvatar(configRef.current.recipientStyle, true, shadowTex);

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
      autoCameraActive: true,
      prevStage: stageRef.current,
      proposalTriggered: false,
      currentRoomId: 'hallway',
      kissOrbitAngle: 0,
    };
    runtimeRef.current = rt;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onControlStart = () => {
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

    // Raycasting & Decor Floor Dragging
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let draggingDecorId: string | null = null;

    const updateNdc = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      if (decorateRef.current) {
        updateNdc(e);
        raycaster.layers.set(1);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(scene.children, true);
        const decorHit = hits.find((h) => h.object.userData.decorId);
        if (decorHit) {
          draggingDecorId = String(decorHit.object.userData.decorId);
          controls.enabled = false;
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      updateNdc(e);
      if (draggingDecorId && decorateRef.current) {
        raycaster.layers.set(0);
        raycaster.setFromCamera(pointerNdc, camera);
        if (raycaster.ray.intersectPlane(_floorPlane, _planeHit)) {
          museum.syncDecorItemTransform(draggingDecorId, _planeHit.x, _planeHit.z, 0);
        }
        renderer.domElement.style.cursor = 'grabbing';
        return;
      }

      raycaster.layers.set(1);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (draggingDecorId) {
        const grp = museum.decorGroups.get(draggingDecorId);
        if (grp) {
          callbacksRef.current.onMoveDecorItem(
            draggingDecorId,
            Number(grp.position.x.toFixed(2)),
            Number(grp.position.z.toFixed(2))
          );
        }
        draggingDecorId = null;
        controls.enabled = true;
        return;
      }

      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;

      updateNdc(e);
      raycaster.layers.set(1);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      if (hits.length > 0) {
        const obj = hits[0].object;
        if (obj.userData.isProposalScreen) {
          callbacksRef.current.onOpenProposalModal();
          return;
        }
        if (obj.userData.isLoveLetterDesk) {
          callbacksRef.current.onOpenLoveLetter();
          return;
        }
        if (obj.userData.isMemoryJar) {
          callbacksRef.current.onOpenMemoryJar();
          return;
        }
        if (obj.userData.memory) {
          const allMemories = museum.exhibitHandles.map((eh) => eh.memory);
          callbacksRef.current.onSelectMemory(obj.userData.memory as MemoryExhibit, allMemories);
          return;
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

    // Clamp couple position inside union of walkable floor boxes
    const clampToWalkable = (nextPos: THREE.Vector3, prevPos: THREE.Vector3) => {
      const insideAny = (x: number, z: number) =>
        museum.walkableBoxes.some(
          (b) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ
        );
      if (insideAny(nextPos.x, nextPos.z)) return;
      if (insideAny(nextPos.x, prevPos.z)) {
        nextPos.z = prevPos.z;
        return;
      }
      if (insideAny(prevPos.x, nextPos.z)) {
        nextPos.x = prevPos.x;
        return;
      }
      nextPos.copy(prevPos);
    };

    // Smooth velocity state for delta-time locomotion
    const vel = new THREE.Vector2(0, 0);
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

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
      const dt = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();
      const currStage = stageRef.current;

      // Doors swing smoothly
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

      // Locomotion with delta-time acceleration/deceleration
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
        }

        const speed = 3.5;
        vel.x = THREE.MathUtils.damp(vel.x, inX * speed, 9, dt);
        vel.y = THREE.MathUtils.damp(vel.y, inZ * speed, 9, dt);

        const mag = vel.length();
        if (mag > 0.04) {
          _vecA.copy(coupleRig.position);
          _vecB.set(coupleRig.position.x + vel.x * dt, 0, coupleRig.position.z + vel.y * dt);
          clampToWalkable(_vecB, _vecA);
          coupleRig.position.copy(_vecB);

          const targetYaw = Math.atan2(-vel.x, -vel.y);
          let diff = targetYaw - coupleRig.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          coupleRig.rotation.y += diff * Math.min(dt * 10, 1);

          walkSpeed = THREE.MathUtils.clamp(mag / speed, 0, 1);
          savedCouplePos.current.copy(coupleRig.position);
          savedCoupleYaw.current = coupleRig.rotation.y;
        }

        // Detect active room & lazy-load photos + trigger room crossfade music
        let detectedRoom = 'hallway';
        for (const r of museum.rooms) {
          if (r.id === 'hallway') continue;
          if (
            coupleRig.position.x >= r.bounds.minX &&
            coupleRig.position.x <= r.bounds.maxX &&
            coupleRig.position.z >= r.bounds.minZ &&
            coupleRig.position.z <= r.bounds.maxZ
          ) {
            detectedRoom = r.id;
            break;
          }
        }
        if (detectedRoom !== rt.currentRoomId) {
          rt.currentRoomId = detectedRoom;
          museum.ensureRoomPhotosLoaded(detectedRoom);
          callbacksRef.current.onRoomChange(detectedRoom);
        }

        // Trigger Proposal Sanctuary arrival
        const pZ = museum.proposalPosition.z;
        if (
          !rt.proposalTriggered &&
          coupleRig.position.z < pZ + 0.8 &&
          Math.abs(coupleRig.position.x) < 3.0
        ) {
          rt.proposalTriggered = true;
          callbacksRef.current.onReachProposalZone();
        }
      } else if (currStage !== 'entrance') {
        const pPos = museum.proposalPosition;
        coupleRig.position.x = THREE.MathUtils.damp(coupleRig.position.x, pPos.x, 5, dt);
        coupleRig.position.z = THREE.MathUtils.damp(coupleRig.position.z, pPos.z, 5, dt);
        let diff = 0 - coupleRig.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        coupleRig.rotation.y += diff * Math.min(dt * 7, 1);
      }

      updateCoupleAnimation(theo, luna, dt, elapsed, walkSpeed, currStage);

      const continuousHearts =
        currStage === 'kissing'
          ? _vecA.set(coupleRig.position.x, 0.2, coupleRig.position.z)
          : null;
      museum.updateParticles(dt, elapsed, continuousHearts);

      // Camera Flights (easeInOutCubic) & Smooth Damping
      if (rt.flight.active) {
        rt.flight.elapsed += dt;
        const t = Math.min(1, rt.flight.elapsed / rt.flight.duration);
        const eased = easeInOutCubic(t);
        camera.position.lerpVectors(rt.flight.fromPos, rt.flight.toPos, eased);
        controls.target.lerpVectors(rt.flight.fromTarget, rt.flight.toTarget, eased);
        if (t >= 1) {
          rt.flight.active = false;
        }
      } else if (rt.autoCameraActive) {
        const pZ = museum.proposalPosition.z;
        if (currStage === 'entrance') {
          _camGoalPos.set(0, 2.05, 19.6);
          _camGoalTarget.set(0, 1.85, 12.2);
        } else if (currStage === 'tour') {
          const sinY = Math.sin(coupleRig.rotation.y);
          const cosY = Math.cos(coupleRig.rotation.y);
          _camGoalPos.set(
            coupleRig.position.x + sinY * 3.85 + 0.45,
            2.18,
            coupleRig.position.z + cosY * 3.85
          );
          // Slight look-ahead while walking
          _camGoalTarget.set(
            coupleRig.position.x - sinY * (1.35 + walkSpeed * 0.6),
            1.42,
            coupleRig.position.z - cosY * (1.35 + walkSpeed * 0.6)
          );
        } else if (currStage === 'proposing' || currStage === 'proposal_modal') {
          _camGoalPos.set(-0.22, 1.72, pZ + 3.9);
          _camGoalTarget.set(0, 1.45, pZ - 1.6);
        } else if (currStage === 'accepted' || currStage === 'kiss_prompt') {
          _camGoalPos.set(0, 1.65, pZ + 3.4);
          _camGoalTarget.set(0, 1.42, pZ - 1.2);
        } else if (currStage === 'kissing') {
          // Slow-motion romantic orbit around the hugging couple!
          rt.kissOrbitAngle += dt * 0.22;
          const radius = 2.65;
          _camGoalPos.set(
            coupleRig.position.x + Math.sin(rt.kissOrbitAngle) * radius,
            1.52,
            coupleRig.position.z + Math.cos(rt.kissOrbitAngle) * radius
          );
          _camGoalTarget.set(coupleRig.position.x, 1.25, coupleRig.position.z);
        }

        const rate = currStage === 'tour' ? 5.2 : 3.2;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, rate, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, rate, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, rate, dt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, rate + 1, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, rate + 1, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, rate + 1, dt);
      }

      controls.update();
      if (composer && !isSoftwareGl) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      // Projected Nametag & Speech Bubble
      if (tagRef.current) {
        if (currStage === 'entrance' || currStage === 'proposal_modal') {
          tagRef.current.style.opacity = '0';
          if (bubbleRef.current) bubbleRef.current.style.opacity = '0';
        } else {
          theo.headAnchor.getWorldPosition(_projVec);
          _projVec.project(camera);
          const visible = _projVec.z < 1 && _projVec.z > -1;
          if (visible) {
            const sx = ((_projVec.x + 1) / 2) * container.clientWidth;
            const sy = ((-_projVec.y + 1) / 2) * container.clientHeight;
            tagRef.current.style.opacity = '1';
            tagRef.current.style.transform = `translate3d(${sx}px, ${sy - 14}px, 0) translate(-50%, -100%)`;
            if (bubbleRef.current) {
              bubbleRef.current.style.opacity = currStage === 'proposing' ? '1' : '0';
              bubbleRef.current.style.transform = `translate3d(${sx}px, ${sy - 46}px, 0) translate(-50%, -100%)`;
            }
          } else {
            tagRef.current.style.opacity = '0';
            if (bubbleRef.current) bubbleRef.current.style.opacity = '0';
          }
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
  }, [structureKey, joystickVecRef]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div ref={mountRef} className="w-full h-full touch-none" />

      <div
        ref={bubbleRef}
        className="pointer-events-none absolute top-0 left-0 z-10 px-3.5 py-1.5 rounded-xl bg-white text-stone-900 text-xs sm:text-sm font-medium shadow-md border border-stone-200 transition-opacity duration-200 whitespace-nowrap opacity-0"
      >
        {config.speechBubble}
      </div>

      <div
        ref={tagRef}
        className="pointer-events-none absolute top-0 left-0 z-10 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#181718]/85 text-white text-xs font-medium shadow-sm transition-opacity duration-150 whitespace-nowrap opacity-0"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-teal-400" aria-hidden="true" />
        <span>{config.senderName}</span>
      </div>
    </div>
  );
};
