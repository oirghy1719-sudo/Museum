import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  ArticulatedAvatar,
  AvatarStage,
  createCoupleAvatar,
  updateCoupleAnimation,
} from '../three/avatars';
import { buildVideoMuseumScene, MuseumSceneHandles } from '../three/museumBuilder';
import { createContactShadowTexture } from '../three/proceduralTextures';
import { MemoryRecord, MuseumSettings } from '../types/museum';

export interface TourTargetRequest {
  type: 'exhibit' | 'proposal' | 'reset';
  index?: number;
  nonce: number;
}

interface MuseumViewportProps {
  settings: MuseumSettings;
  memories: MemoryRecord[];
  senderLabel: string;
  stage: AvatarStage;
  noCount: number;
  accepted: boolean;
  joystickVecRef: React.MutableRefObject<{ x: number; y: number }>;
  tourRequest: TourTargetRequest | null;
  onSelectMemoryIndex: (index: number) => void;
  onReachProposalZone: () => void;
  onOpenProposalModal: () => void;
  onWebglError?: (msg: string) => void;
}

const _vecA = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();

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
  settings,
  memories,
  senderLabel,
  stage,
  noCount,
  accepted,
  joystickVecRef,
  tourRequest,
  onSelectMemoryIndex,
  onReachProposalZone,
  onOpenProposalModal,
  onWebglError,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const tagRef = useRef<HTMLDivElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);

  const stageRef = useRef<AvatarStage>(stage);
  const memoriesRef = useRef<MemoryRecord[]>(memories);
  const callbacksRef = useRef({
    onSelectMemoryIndex,
    onReachProposalZone,
    onOpenProposalModal,
    onWebglError,
  });

  stageRef.current = stage;
  memoriesRef.current = memories;
  callbacksRef.current = {
    onSelectMemoryIndex,
    onReachProposalZone,
    onOpenProposalModal,
    onWebglError,
  };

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
    prevStage: AvatarStage;
    proposalTriggered: boolean;
    kissOrbitAngle: number;
  } | null>(null);

  // Sync Proposal Wall Screen canvas
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    const prompts = [
      'are you sure? 👀',
      'think again ❤️',
      'pretty please 🥺',
      'you know you want to 🥹',
    ];
    rt.museum.updateProposalScreen({
      question: 'Will you marry me? 🥺❤️',
      subtitle: noCount > 0 ? prompts[(noCount - 1) % prompts.length] : '',
      yesLabel: 'Yes',
      noLabel: 'No',
      accepted,
      acceptedMessage: 'forever starts now ❤️',
      senderName: senderLabel,
      noCount,
    });
  }, [senderLabel, noCount, accepted, memories]);

  // Smooth eased camera flights & heart burst on stage changes
  useEffect(() => {
    const rt = runtimeRef.current;
    if (!rt) return;
    if (stage === 'accepted' || stage === 'kissing') {
      const pPos = rt.museum.proposalPosition;
      rt.museum.burstHearts(new THREE.Vector3(pPos.x, 0.8, pPos.z), 48);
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

  // Smooth auto-tour & Propose flights
  useEffect(() => {
    if (!tourRequest) return;
    const rt = runtimeRef.current;
    if (!rt) return;
    rt.autoCameraActive = true;

    if (tourRequest.type === 'exhibit' && typeof tourRequest.index === 'number') {
      const stop = rt.museum.exhibitStops[tourRequest.index];
      if (stop) {
        rt.coupleRig.position.copy(stop.walkPos);
        rt.coupleRig.rotation.y = stop.walkYaw;
        savedCouplePos.current.copy(stop.walkPos);
        savedCoupleYaw.current = stop.walkYaw;
        rt.flight = {
          active: true,
          elapsed: 0,
          duration: 1.15,
          fromPos: rt.camera.position.clone(),
          toPos: new THREE.Vector3(stop.walkPos.x + 0.35, 2.05, stop.walkPos.z + 3.2),
          fromTarget: rt.controls.target.clone(),
          toTarget: new THREE.Vector3(stop.walkPos.x, 1.55, stop.walkPos.z - 1.8),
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
      savedCouplePos.current.set(0, 0, 8.6);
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
    renderer.toneMappingExposure = 0.84;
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
    scene.environmentIntensity = 0.28;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      48,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      85
    );
    if (stageRef.current === 'entrance') {
      camera.position.set(0, 2.05, 19.6);
    } else {
      camera.position.set(
        savedCouplePos.current.x + 0.45,
        2.15,
        savedCouplePos.current.z + 3.8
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
    if (stageRef.current === 'entrance') {
      controls.target.set(0, 1.85, 11.4);
    } else {
      controls.target.copy(savedCouplePos.current).add(new THREE.Vector3(0, 1.4, -1.2));
    }

    // Subtle single-pass Bloom (strength 0.15, threshold 0.90) disabled on software/very low-end devices
    const useBloom = !isSoftwareGl && !isLowEndPhone;
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (useBloom) {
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
    const museum = buildVideoMuseumScene(
      scene,
      memoriesRef.current,
      settings.couple_names || 'Our Museum',
      maxAnisotropy,
      isSoftwareGl
    );

    museum.updateProposalScreen({
      question: 'Will you marry me? 🥺❤️',
      subtitle: '',
      yesLabel: 'Yes',
      noLabel: 'No',
      accepted: false,
      acceptedMessage: 'forever starts now ❤️',
      senderName: senderLabel,
      noCount: 0,
    });

    const shadowTex = createContactShadowTexture();
    const theo = createCoupleAvatar(false, shadowTex);
    const luna = createCoupleAvatar(true, shadowTex);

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

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const updateNdc = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      updateNdc(e);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 6) return;
      updateNdc(e);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      if (hits.length > 0) {
        const obj = hits[0].object;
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
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const currStage = stageRef.current;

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

        // Smooth acceleration vs deceleration damping
        const speed = 3.5;
        const accelLambda = len > 0.05 ? 7.5 : 10.5;
        vel.x = THREE.MathUtils.damp(vel.x, inX * speed, accelLambda, dt);
        vel.y = THREE.MathUtils.damp(vel.y, inZ * speed, accelLambda, dt);

        const mag = vel.length();
        if (mag > 0.03) {
          const b = museum.walkableBounds;
          coupleRig.position.x = THREE.MathUtils.clamp(
            coupleRig.position.x + vel.x * dt,
            b.minX,
            b.maxX
          );
          coupleRig.position.z = THREE.MathUtils.clamp(
            coupleRig.position.z + vel.y * dt,
            b.minZ,
            b.maxZ
          );

          const targetYaw = Math.atan2(-vel.x, -vel.y);
          let diff = targetYaw - coupleRig.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          coupleRig.rotation.y += diff * (1 - Math.exp(-9.5 * dt));

          walkSpeed = THREE.MathUtils.clamp(mag / speed, 0, 1);
          savedCouplePos.current.copy(coupleRig.position);
          savedCoupleYaw.current = coupleRig.rotation.y;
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
      } else if (currStage !== 'entrance') {
        const pPos = museum.proposalPosition;
        coupleRig.position.x = THREE.MathUtils.damp(coupleRig.position.x, pPos.x, 5, dt);
        coupleRig.position.z = THREE.MathUtils.damp(coupleRig.position.z, pPos.z, 5, dt);
        let diff = 0 - coupleRig.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        coupleRig.rotation.y += diff * (1 - Math.exp(-7 * dt));
      }

      updateCoupleAnimation(theo, luna, dt, elapsed, walkSpeed, currStage);

      const continuousHearts =
        currStage === 'kissing'
          ? _vecA.set(coupleRig.position.x, 0.25, coupleRig.position.z)
          : null;
      museum.updateParticles(dt, continuousHearts);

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
          _camGoalPos.set(0, 2.05, 19.6);
          _camGoalTarget.set(0, 1.85, 11.4);
        } else if (currStage === 'tour') {
          const sinY = Math.sin(coupleRig.rotation.y);
          const cosY = Math.cos(coupleRig.rotation.y);
          _camGoalPos.set(
            coupleRig.position.x + sinY * 3.85 + 0.45,
            2.18,
            coupleRig.position.z + cosY * 3.85
          );
          // Slight look-ahead in walking direction
          _camGoalTarget.set(
            coupleRig.position.x - sinY * (1.45 + walkSpeed * 0.75),
            1.42,
            coupleRig.position.z - cosY * (1.45 + walkSpeed * 0.75)
          );
        } else if (currStage === 'proposing' || currStage === 'proposal_modal') {
          _camGoalPos.set(-0.22, 1.72, pZ + 3.9);
          _camGoalTarget.set(0, 1.45, pZ - 1.6);
        } else if (currStage === 'accepted' || currStage === 'kiss_prompt') {
          _camGoalPos.set(0, 1.65, pZ + 3.4);
          _camGoalTarget.set(0, 1.42, pZ - 1.2);
        } else if (currStage === 'kissing') {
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
      if (composer && useBloom) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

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
  }, [memoriesKey, settings.couple_names, senderLabel, joystickVecRef]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div ref={mountRef} className="w-full h-full touch-none" />

      <div
        ref={bubbleRef}
        className="pointer-events-none absolute top-0 left-0 z-10 px-3.5 py-1.5 rounded-xl bg-white text-stone-900 text-xs sm:text-sm font-medium shadow-md border border-stone-200 transition-opacity duration-200 whitespace-nowrap opacity-0"
      >
        please say yes 🥺
      </div>

      <div
        ref={tagRef}
        className="pointer-events-none absolute top-0 left-0 z-10 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#181718]/88 text-white text-xs font-medium shadow-sm transition-opacity duration-150 whitespace-nowrap opacity-0"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-teal-400" aria-hidden="true" />
        <span>{senderLabel}</span>
      </div>
    </div>
  );
};
