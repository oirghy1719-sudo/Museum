import * as THREE from 'three';
import { getMemoryPhotoUrl } from '../lib/supabase';
import {
  MemoryRecord,
  PlacedDecorItem,
  RoomId,
  RoomStarCeilingsMap,
  RoomThemesMap,
} from '../types/museum';
import type { BengaliAssetKit } from './bengaliProps';
import type { StarCeilingSystem } from './starCeiling';
import {
  createFacadeSignTexture,
  createFallbackMemoryTexture,
  createFrameWallShadowTexture,
  createMuseumFloorTexture,
  createPlacardTexture,
  drawProposalScreenCanvas,
  drawSecretBannerCanvas,
  ProposalScreenOptions,
} from './proceduralTextures';
import {
  buildFlowerTunnel,
  buildHangingOrnaments,
  buildNameNeonSign,
  createInstancedPetalAndConfettiSystem,
  createSculptedRoseGeometry,
  PetalRainMode,
  TunnelBounds,
} from './romanticUpgrades';

export interface ExhibitStop {
  index: number;
  memory: MemoryRecord;
  walkPos: THREE.Vector3;
  walkYaw: number;
}

export interface FrameTargetInfo {
  memoryId: string;
  index: number;
  pos: THREE.Vector3;
}

export interface MuseumSceneHandles {
  leftDoorPivot: THREE.Group;
  rightDoorPivot: THREE.Group;
  introSpillLight: THREE.PointLight;
  danceSpotLight: THREE.SpotLight | null;
  danceCenter: THREE.Vector3;
  proposalScreenMesh: THREE.Mesh;
  proposalPosition: THREE.Vector3;
  exhibitStops: ExhibitStop[];
  frameTargets: FrameTargetInfo[];
  walkableBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  secretDoorPos: THREE.Vector3;
  secretRoomCenter: THREE.Vector3;
  secretRoomBounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    doorZ: number;
    doorHalfWidth: number;
  };
  decorGroup: THREE.Group;
  tunnelBounds: TunnelBounds;
  updateMuseumTitle: (title: string) => void;
  updateCoupleNames: (yourName: string, partnerName: string) => void;
  updateProposalScreen: (opts: ProposalScreenOptions) => void;
  applyRoomThemes: (themes: RoomThemesMap) => Promise<void>;
  applyStarCeilings: (starCeilings: RoomStarCeilingsMap) => Promise<void>;
  syncDecorItems: (items: PlacedDecorItem[], selectedId: string | null) => Promise<void>;
  setActiveProximityFrame: (index: number | null, pulseIntensity: number) => void;
  setSecretUnlocked: (unlocked: boolean) => void;
  updateSecretBanner: (message: string) => void;
  burstHearts: (origin: THREE.Vector3, count?: number) => void;
  burstConfetti: (origin: THREE.Vector3, count?: number) => void;
  updateParticles: (
    dt: number,
    elapsed: number,
    heartOrigin: THREE.Vector3 | null,
    petalMode: PetalRainMode,
    couplePos: THREE.Vector3,
    neonActive: boolean
  ) => void;
  dispose: () => void;
}

interface FloatingParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotSpeed: THREE.Vector3;
  life: number;
  maxLife: number;
  active: boolean;
}

function createHeartGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.09);
  s.bezierCurveTo(-0.14, 0.03, -0.13, 0.16, -0.04, 0.14);
  s.bezierCurveTo(-0.01, 0.13, 0, 0.1, 0, 0.08);
  s.bezierCurveTo(0, 0.1, 0.01, 0.13, 0.04, 0.14);
  s.bezierCurveTo(0.13, 0.16, 0.14, 0.03, 0, -0.09);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function buildPottedPlant(
  withBlushFlowers: boolean,
  track: <T extends { dispose: () => void }>(item: T) => T
): THREE.Group {
  const grp = new THREE.Group();

  const potMat = track(
    new THREE.MeshStandardMaterial({ color: '#f5efe6', roughness: 0.55 })
  );
  const rimMat = track(
    new THREE.MeshStandardMaterial({ color: '#cfb074', roughness: 0.35, metalness: 0.72 })
  );
  const soilMat = track(
    new THREE.MeshStandardMaterial({ color: '#4d3e34', roughness: 0.92 })
  );
  const leafMat = track(
    new THREE.MeshStandardMaterial({ color: '#6b9470', roughness: 0.65 })
  );
  const petalMat = track(
    new THREE.MeshStandardMaterial({ color: '#f2b8c6', roughness: 0.55 })
  );

  const pot = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 16)),
    potMat
  );
  pot.position.y = 0.21;
  grp.add(pot);

  const rim = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.24, 0.02, 8, 20)),
    rimMat
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.42;
  grp.add(rim);

  const soil = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.22, 14)),
    soilMat
  );
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.415;
  grp.add(soil);

  const leafGeo = track(new THREE.ConeGeometry(0.08, 0.48, 7));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(Math.cos(a) * 0.09, 0.58, Math.sin(a) * 0.09);
    leaf.rotation.z = -Math.cos(a) * 0.38;
    leaf.rotation.x = Math.sin(a) * 0.38;
    grp.add(leaf);
  }

  if (withBlushFlowers) {
    const budGeo = track(new THREE.SphereGeometry(0.065, 10, 8));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const bud = new THREE.Mesh(budGeo, petalMat);
      bud.position.set(Math.cos(a) * 0.12, 0.72 + (i % 2) * 0.06, Math.sin(a) * 0.12);
      grp.add(bud);
    }
  }

  return grp;
}

export function buildVideoMuseumScene(
  scene: THREE.Scene,
  memories: MemoryRecord[],
  museumTitle: string,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): MuseumSceneHandles {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  scene.background = new THREE.Color('#f4efe7');
  scene.fog = new THREE.Fog('#f4efe7', 24, 64);

  // Balanced airy studio lighting (no white washout)
  const ambient = new THREE.AmbientLight('#fffaf2', 0.34);
  scene.add(ambient);

  const hemi = new THREE.HemisphereLight('#fffdf9', '#dfd6c8', 0.48);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#fff5e4', 0.62);
  keyLight.position.set(5, 11, 8);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 48;
    keyLight.shadow.camera.left = -12;
    keyLight.shadow.camera.right = 12;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  // Dynamic hall sizing for all Supabase memories (room for 7-arch Flower Tunnel before sanctuary)
  const bayCount = Math.max(1, Math.ceil(memories.length / 2));
  const baySpacing = 6.2;
  const doorZ = 11.4;
  const startGalleryZ = 5.4;
  const proposalZ = startGalleryZ - bayCount * baySpacing - 5.2;
  const backWallZ = proposalZ - 3.6;
  const hallWidth = 11.6;
  const wallHeight = 4.6;
  const totalDepth = doorZ - backWallZ + 12;
  const centerZ = (doorZ + 7 + backWallZ) / 2;

  // Center of the gallery aisle for Dance Moment (always clear of the Flower Tunnel)
  const tunnelMaxPreviewZ = proposalZ + 9.4;
  const danceCenterZ =
    bayCount === 1
      ? Math.max(tunnelMaxPreviewZ + 2.5, 8.0)
      : Math.max(
          tunnelMaxPreviewZ + 2.6,
          Math.min(startGalleryZ + 1.8, (startGalleryZ + proposalZ) / 2 + 1.4)
        );
  const danceCenter = new THREE.Vector3(0, 0, danceCenterZ);

  // Warm intro spill light inside threshold (ramps during intro door opening)
  const introSpillLight = new THREE.PointLight('#ffdfaa', 0.0, 12, 1.5);
  introSpillLight.position.set(0, 2.35, doorZ - 1.1);
  scene.add(introSpillLight);

  // Overhead Dance SpotLight (fades in during Dance Moment)
  let danceSpotLight: THREE.SpotLight | null = null;
  if (!isSoftwareGl) {
    danceSpotLight = new THREE.SpotLight('#ffebd2', 0.0, 9.5, Math.PI * 0.24, 0.88, 1.4);
    danceSpotLight.position.set(danceCenter.x, wallHeight - 0.25, danceCenter.z);
    danceSpotLight.target.position.set(danceCenter.x, 0.85, danceCenter.z);
    scene.add(danceSpotLight);
    scene.add(danceSpotLight.target);
  }

  // Polished White-and-Pink Marble Floor + Subtle Low-Cost Mirrored Reflection Layer
  const floorTex = track(createMuseumFloorTexture());
  floorTex.anisotropy = Math.min(maxAnisotropy, 8);

  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.24,
      metalness: 0.06,
      envMapIntensity: 0.34,
      transparent: true,
      opacity: 0.87,
      depthWrite: true,
    })
  );
  const warmWallMat = track(
    new THREE.MeshStandardMaterial({ color: '#faf6ef', roughness: 0.88 })
  );
  const partitionMat = track(
    new THREE.MeshStandardMaterial({ color: '#f7f2ea', roughness: 0.85 })
  );
  const blushAccentMat = track(
    new THREE.MeshStandardMaterial({ color: '#f5e4e8', roughness: 0.84 })
  );
  const ceilingMat = track(
    new THREE.MeshStandardMaterial({ color: '#f7f3eb', roughness: 0.9 })
  );
  const plinthMat = track(
    new THREE.MeshStandardMaterial({ color: '#fcfaf5', roughness: 0.72 })
  );
  const goldTrimMat = track(
    new THREE.MeshStandardMaterial({ color: '#c9aa6e', roughness: 0.34, metalness: 0.76 })
  );
  const woodFrameMat = track(
    new THREE.MeshStandardMaterial({ color: '#9c714c', roughness: 0.6 })
  );
  const doorWoodMat = track(
    new THREE.MeshStandardMaterial({ color: '#7a492b', roughness: 0.58 })
  );
  const alabasterMat = track(
    new THREE.MeshStandardMaterial({ color: '#f5f0e7', roughness: 0.78 })
  );

  const floor = new THREE.Mesh(
    track(new THREE.PlaneGeometry(hallWidth + 8, totalDepth)),
    floorMat
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, centerZ);
  floor.receiveShadow = !isSoftwareGl;
  floor.renderOrder = 0;
  scene.add(floor);

  // Faint planar reflection proxies placed under y=0 (blended softly at ~13% through marble)
  const reflectionGroup = new THREE.Group();
  scene.add(reflectionGroup);
  const mirrorGoldMat = track(
    new THREE.MeshBasicMaterial({ color: '#b5945c', side: THREE.DoubleSide })
  );
  const mirrorWoodMat = track(
    new THREE.MeshBasicMaterial({ color: '#876040', side: THREE.DoubleSide })
  );
  const mirrorCeilingLights: THREE.Vector3[] = [];

  const insideLen = doorZ - backWallZ;
  const insideCenterZ = (doorZ + backWallZ) / 2;

  // Bright, airy warm-white perimeter walls + gold skirting & crown trims
  const secretDoorZ = Math.min(doorZ - 2.8, startGalleryZ + 2.8);
  const doorHalfGap = 1.05;
  const secretGapMin = secretDoorZ - doorHalfGap;
  const secretGapMax = secretDoorZ + doorHalfGap;

  const leftWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.35, wallHeight, insideLen)),
    warmWallMat
  );
  leftWall.position.set(-hallWidth / 2, wallHeight / 2, insideCenterZ);
  scene.add(leftWall);

  // Split right wall around the Golden Secret Door opening
  const rightSegBackLen = Math.max(0.5, secretGapMin - backWallZ);
  const rightWallBack = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.35, wallHeight, rightSegBackLen)),
    warmWallMat
  );
  rightWallBack.position.set(hallWidth / 2, wallHeight / 2, (backWallZ + secretGapMin) / 2);
  scene.add(rightWallBack);

  const rightSegFrontLen = Math.max(0.5, doorZ - secretGapMax);
  const rightWallFront = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.35, wallHeight, rightSegFrontLen)),
    warmWallMat
  );
  rightWallFront.position.set(hallWidth / 2, wallHeight / 2, (secretGapMax + doorZ) / 2);
  scene.add(rightWallFront);

  const secretDoorLintel = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.35, wallHeight - 3.05, doorHalfGap * 2)),
    warmWallMat
  );
  secretDoorLintel.position.set(hallWidth / 2, 3.05 + (wallHeight - 3.05) / 2, secretDoorZ);
  scene.add(secretDoorLintel);

  const backWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(hallWidth + 0.4, wallHeight, 0.4)),
    warmWallMat
  );
  backWall.position.set(0, wallHeight / 2, backWallZ);
  scene.add(backWall);

  // Soft gold skirting boards & upper wall trims
  const leftSkirt = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.05, 0.16, insideLen)),
    goldTrimMat
  );
  leftSkirt.position.set(-hallWidth / 2 + 0.19, 0.08, insideCenterZ);
  scene.add(leftSkirt);

  const leftRail = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.05, 0.06, insideLen)),
    goldTrimMat
  );
  leftRail.position.set(-hallWidth / 2 + 0.19, 3.65, insideCenterZ);
  scene.add(leftRail);

  const rightRail = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.05, 0.06, insideLen)),
    goldTrimMat
  );
  rightRail.position.set(hallWidth / 2 - 0.19, 3.65, insideCenterZ);
  scene.add(rightRail);

  const rightSkirtBack = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.05, 0.16, rightSegBackLen)),
    goldTrimMat
  );
  rightSkirtBack.position.set(hallWidth / 2 - 0.19, 0.08, (backWallZ + secretGapMin) / 2);
  scene.add(rightSkirtBack);

  const rightSkirtFront = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.05, 0.16, rightSegFrontLen)),
    goldTrimMat
  );
  rightSkirtFront.position.set(hallWidth / 2 - 0.19, 0.08, (secretGapMax + doorZ) / 2);
  scene.add(rightSkirtFront);

  // Back wall blush accent panel
  const backBlush = new THREE.Mesh(
    track(new THREE.PlaneGeometry(7.2, 3.6)),
    blushAccentMat
  );
  backBlush.position.set(0, 2.05, backWallZ + 0.22);
  scene.add(backBlush);

  // Per-room ceiling panels so each room can independently switch to Star Ceiling
  const roomRanges: Record<RoomId, { zMin: number; zMax: number }> = {
    foyer: { zMin: startGalleryZ + 2.4, zMax: doorZ },
    gallery: { zMin: proposalZ + 3.4, zMax: startGalleryZ + 2.4 },
    sanctuary: { zMin: backWallZ, zMax: proposalZ + 3.4 },
  };
  const roomCeilingMeshes = new Map<RoomId, THREE.Mesh>();
  (['foyer', 'gallery', 'sanctuary'] as RoomId[]).forEach((rid) => {
    const r = roomRanges[rid];
    const len = Math.max(1, r.zMax - r.zMin);
    const mid = (r.zMin + r.zMax) / 2;
    const cMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(hallWidth, len)),
      ceilingMat
    );
    cMesh.rotation.x = Math.PI / 2;
    cMesh.position.set(0, wallHeight, mid);
    scene.add(cMesh);
    roomCeilingMeshes.set(rid, cMesh);
  });

  // Subtle warm ceiling point lights & arched side windows with soft light rays
  const windowGlassMat = track(
    new THREE.MeshBasicMaterial({ color: '#fff9ed' })
  );
  const rayMat = track(
    new THREE.MeshBasicMaterial({
      color: '#fff4da',
      transparent: true,
      opacity: 0.065,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  for (let z = doorZ - 3.6; z > backWallZ + 2.2; z -= 5.8) {
    const pLight = new THREE.PointLight('#ffe8cb', 0.72, 13, 1.8);
    pLight.position.set(0, wallHeight - 0.5, z);
    scene.add(pLight);
    mirrorCeilingLights.push(new THREE.Vector3(0, wallHeight - 0.5, z));

    [-1, 1].forEach((side) => {
      if (side === 1 && Math.abs(z - secretDoorZ) < 2.2) return;
      const wx = side * (hallWidth / 2 - 0.19);
      const winFrame = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.06, 2.0, 1.15)),
        goldTrimMat
      );
      winFrame.position.set(wx, 2.35, z);
      scene.add(winFrame);

      const pane = new THREE.Mesh(
        track(new THREE.PlaneGeometry(1.02, 1.86)),
        windowGlassMat
      );
      pane.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
      pane.position.set(wx - side * 0.04, 2.35, z);
      scene.add(pane);

      const ray = new THREE.Mesh(track(new THREE.PlaneGeometry(1.1, 3.4)), rayMat);
      ray.position.set(wx - side * 1.1, 1.45, z);
      ray.rotation.z = side * 0.58;
      ray.rotation.y = Math.PI / 2;
      scene.add(ray);
    });
  }

  // Fairy lights draped softly along the ceiling
  const fairyBulbPositions: THREE.Vector3[] = [];
  const wireMat = track(
    new THREE.MeshStandardMaterial({ color: '#cbb999', roughness: 0.7 })
  );
  for (let z = doorZ - 2.0; z > backWallZ + 2.0; z -= 4.0) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.5, wallHeight - 0.12, z),
      new THREE.Vector3(-2.2, wallHeight - 0.42, z - 0.2),
      new THREE.Vector3(0, wallHeight - 0.52, z),
      new THREE.Vector3(2.2, wallHeight - 0.42, z + 0.2),
      new THREE.Vector3(4.5, wallHeight - 0.12, z),
    ]);
    const wire = new THREE.Mesh(
      track(new THREE.TubeGeometry(curve, 16, 0.008, 6, false)),
      wireMat
    );
    scene.add(wire);

    for (let b = 0; b <= 8; b++) {
      fairyBulbPositions.push(curve.getPoint(b / 8));
    }
  }

  if (fairyBulbPositions.length > 0) {
    const bulbGeo = track(new THREE.SphereGeometry(0.032, 8, 8));
    const bulbMat = track(
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 1.25, 0.85) })
    );
    const bulbInst = new THREE.InstancedMesh(bulbGeo, bulbMat, fairyBulbPositions.length);
    const dummy = new THREE.Object3D();
    fairyBulbPositions.forEach((pt, idx) => {
      dummy.position.copy(pt);
      dummy.updateMatrix();
      bulbInst.setMatrixAt(idx, dummy.matrix);
    });
    bulbInst.instanceMatrix.needsUpdate = true;
    bulbInst.computeBoundingSphere();
    scene.add(bulbInst);
  }

  // Potted plants & blush flower vases in foyer corners
  const foyerPlantPositions: Array<[number, number, boolean]> = [
    [-4.7, doorZ - 1.4, true],
    [4.7, doorZ - 1.4, true],
    [-4.7, proposalZ + 1.4, false],
    [4.7, proposalZ + 1.4, false],
  ];
  foyerPlantPositions.forEach(([px, pz, flowers]) => {
    const p = buildPottedPlant(flowers, track);
    p.position.set(px, 0, pz);
    scene.add(p);
  });

  // Classical Alabaster Museum Entrance Facade
  const facadeGroup = new THREE.Group();
  facadeGroup.position.set(0, 0, doorZ);
  scene.add(facadeGroup);

  const leftWingWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(4.4, wallHeight + 0.4, 0.5)),
    alabasterMat
  );
  leftWingWall.position.set(-3.65, (wallHeight + 0.4) / 2, 0);
  facadeGroup.add(leftWingWall);

  const rightWingWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(4.4, wallHeight + 0.4, 0.5)),
    alabasterMat
  );
  rightWingWall.position.set(3.65, (wallHeight + 0.4) / 2, 0);
  facadeGroup.add(rightWingWall);

  const lintel = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.2, 1.55, 0.55)),
    alabasterMat
  );
  lintel.position.set(0, 3.85, 0);
  facadeGroup.add(lintel);

  const pediment = new THREE.Mesh(
    track(new THREE.BoxGeometry(12.2, 0.45, 0.85)),
    alabasterMat
  );
  pediment.position.set(0, wallHeight + 0.45, 0.08);
  facadeGroup.add(pediment);

  [-1.85, 1.85].forEach((cx) => {
    const col = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.18, 0.21, 3.4, 16)),
      alabasterMat
    );
    col.position.set(cx, 1.7, 0.38);
    facadeGroup.add(col);
  });

  let signTex = track(createFacadeSignTexture(museumTitle));
  const signMat = track(new THREE.MeshBasicMaterial({ map: signTex }));
  const signMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2.4, 0.6)),
    signMat
  );
  signMesh.position.set(0, 3.65, 0.3);
  facadeGroup.add(signMesh);

  const makeDoor = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 1.42, 0, 0);
    const panel = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.4, 3.05, 0.12)),
      doorWoodMat
    );
    panel.position.set(-side * 0.7, 1.525, 0);
    pivot.add(panel);

    const handle = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.055, 10, 10)),
      goldTrimMat
    );
    handle.position.set(-side * 1.24, 1.4, 0.09);
    pivot.add(handle);

    const backHandle = handle.clone();
    backHandle.position.z = -0.09;
    pivot.add(backHandle);

    facadeGroup.add(pivot);
    return pivot;
  };
  const leftDoorPivot = makeDoor(-1);
  const rightDoorPivot = makeDoor(1);

  // Dynamic Exhibits from Supabase `memories` table
  const texLoader = new THREE.TextureLoader();
  texLoader.setCrossOrigin('anonymous');
  const exhibitStops: ExhibitStop[] = [];
  const frameTargets: FrameTargetInfo[] = [];
  const frameGlowMats: THREE.MeshBasicMaterial[] = [];

  // Shared roving PointLight for heartbeat frame pulse (mobile-friendly single light)
  const proximityGlowLight = new THREE.PointLight('#ffdfaa', 0, 4.4, 1.5);
  scene.add(proximityGlowLight);

  const frameOuterGeo = track(new THREE.BoxGeometry(2.05, 1.55, 0.08));
  const frameHaloGeo = track(new THREE.PlaneGeometry(2.42, 1.92));
  const frameMatteGeo = track(new THREE.PlaneGeometry(1.9, 1.4));
  const photoPlaneGeo = track(new THREE.PlaneGeometry(1.72, 1.22));
  const fixtureBarGeo = track(new THREE.BoxGeometry(0.55, 0.036, 0.06));
  const fixtureArmGeo = track(new THREE.BoxGeometry(0.035, 0.035, 0.18));
  const frameShadowTex = track(createFrameWallShadowTexture());
  const frameShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: frameShadowTex,
      transparent: true,
      depthWrite: false,
    })
  );

  memories.forEach((mem, idx) => {
    const isLeft = idx % 2 === 0;
    const bayIdx = Math.floor(idx / 2);
    const zPos = startGalleryZ - bayIdx * baySpacing;
    const xPos = isLeft ? -2.45 : 2.45;

    const partition = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.2, 3.3, 0.36)),
      partitionMat
    );
    partition.position.set(xPos, 1.65, zPos);
    partition.castShadow = !isSoftwareGl;
    partition.receiveShadow = !isSoftwareGl;
    scene.add(partition);

    const partSkirt = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.24, 0.14, 0.38)),
      goldTrimMat
    );
    partSkirt.position.set(xPos, 0.07, zPos);
    scene.add(partSkirt);

    const blushPanel = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.7, 2.55)),
      blushAccentMat
    );
    blushPanel.position.set(xPos, 1.85, zPos + 0.19);
    scene.add(blushPanel);

    const mountZ = zPos + 0.21;

    const wallShadow = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.35, 1.85)),
      frameShadowMat
    );
    wallShadow.position.set(xPos, 1.88, mountZ - 0.005);
    scene.add(wallShadow);

    const frameGroup = new THREE.Group();
    frameGroup.position.set(xPos, 1.92, mountZ);
    scene.add(frameGroup);

    const haloMat = track(
      new THREE.MeshBasicMaterial({
        color: '#ffdf9e',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const haloMesh = new THREE.Mesh(frameHaloGeo, haloMat);
    haloMesh.position.z = -0.008;
    frameGroup.add(haloMesh);
    frameGlowMats.push(haloMat);

    const borderMat = idx % 2 === 0 ? goldTrimMat : woodFrameMat;
    const outerFrame = new THREE.Mesh(frameOuterGeo, borderMat);
    outerFrame.castShadow = !isSoftwareGl;
    outerFrame.userData.memoryIndex = idx;
    outerFrame.layers.enable(1);
    frameGroup.add(outerFrame);

    const matte = new THREE.Mesh(frameMatteGeo, plinthMat);
    matte.position.z = 0.044;
    matte.userData.memoryIndex = idx;
    matte.layers.enable(1);
    frameGroup.add(matte);

    const fallbackTex = track(createFallbackMemoryTexture(mem.title, mem.date));
    const photoMat = track(
      new THREE.MeshBasicMaterial({ map: fallbackTex })
    );
    const photoMesh = new THREE.Mesh(photoPlaneGeo, photoMat);
    photoMesh.position.z = 0.048;
    photoMesh.userData.memoryIndex = idx;
    photoMesh.layers.enable(1);
    frameGroup.add(photoMesh);

    // Subtle mirrored copy of the frame + photo + overhead light under y=0
    const mirrorPhotoMat = track(
      new THREE.MeshBasicMaterial({
        map: fallbackTex,
        color: '#dfd5d8',
        side: THREE.DoubleSide,
      })
    );
    const mirrorOuter = new THREE.Mesh(
      frameOuterGeo,
      idx % 2 === 0 ? mirrorGoldMat : mirrorWoodMat
    );
    mirrorOuter.position.set(xPos, -1.92, mountZ);
    reflectionGroup.add(mirrorOuter);

    const mirrorPhoto = new THREE.Mesh(photoPlaneGeo, mirrorPhotoMat);
    mirrorPhoto.position.set(xPos, -1.92, mountZ + 0.048);
    mirrorPhoto.scale.y = -1;
    reflectionGroup.add(mirrorPhoto);

    mirrorCeilingLights.push(new THREE.Vector3(xPos, 2.86, mountZ + 0.25));

    const url = getMemoryPhotoUrl(mem.image_path);
    if (url) {
      texLoader.load(
        url,
        (loadedTex) => {
          loadedTex.colorSpace = THREE.SRGBColorSpace;
          loadedTex.anisotropy = Math.min(maxAnisotropy, 8);
          loadedTex.generateMipmaps = true;
          loadedTex.minFilter = THREE.LinearMipmapLinearFilter;
          loadedTex.magFilter = THREE.LinearFilter;
          loadedTex.needsUpdate = true;
          photoMat.map = loadedTex;
          photoMat.needsUpdate = true;
          mirrorPhotoMat.map = loadedTex;
          mirrorPhotoMat.needsUpdate = true;
          disposables.push(loadedTex);
        },
        undefined,
        () => {
          // Keep clean fallback texture
        }
      );
    }

    const arm = new THREE.Mesh(fixtureArmGeo, goldTrimMat);
    arm.position.set(0, 0.92, 0.09);
    frameGroup.add(arm);

    const bar = new THREE.Mesh(fixtureBarGeo, goldTrimMat);
    bar.position.set(0, 0.92, 0.19);
    frameGroup.add(bar);

    if (!isSoftwareGl) {
      const spot = new THREE.SpotLight('#ffebd0', 0.85, 4.8, Math.PI * 0.22, 0.8, 1.6);
      spot.position.set(xPos, 2.95, mountZ + 0.72);
      spot.target.position.set(xPos, 1.88, mountZ);
      scene.add(spot);
      scene.add(spot.target);
    }

    const plinth = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.15, 0.72, 0.45)),
      plinthMat
    );
    plinth.position.set(xPos, 0.36, mountZ + 0.52);
    plinth.castShadow = !isSoftwareGl;
    plinth.receiveShadow = !isSoftwareGl;
    plinth.userData.memoryIndex = idx;
    plinth.layers.enable(1);
    scene.add(plinth);

    const placardTex = track(createPlacardTexture(mem.title, mem.date, idx + 1));
    const placard = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.95, 0.36)),
      track(new THREE.MeshBasicMaterial({ map: placardTex }))
    );
    placard.position.set(xPos, 0.74, mountZ + 0.52);
    placard.rotation.x = -Math.PI * 0.32;
    placard.userData.memoryIndex = idx;
    placard.layers.enable(1);
    scene.add(placard);

    exhibitStops.push({
      index: idx,
      memory: mem,
      walkPos: new THREE.Vector3(xPos, 0, mountZ + 2.35),
      walkYaw: 0,
    });
    frameTargets.push({
      memoryId: mem.id,
      index: idx,
      pos: new THREE.Vector3(xPos, 1.92, mountZ + 0.65),
    });
  });

  // Proposal Sanctuary at the far end
  const proposalPosition = new THREE.Vector3(0, 0, proposalZ + 2.2);

  const benchGroup = new THREE.Group();
  benchGroup.position.set(0, 0, proposalZ + 1.15);
  const benchTop = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.3, 0.08, 0.62)),
    woodFrameMat
  );
  benchTop.position.y = 0.46;
  benchTop.castShadow = !isSoftwareGl;
  benchGroup.add(benchTop);

  [-0.95, 0.95].forEach((lx) => {
    const leg = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.09, 0.44, 0.52)),
      goldTrimMat
    );
    leg.position.set(lx, 0.22, 0);
    benchGroup.add(leg);
  });
  scene.add(benchGroup);

  // Large Framed Proposal Wall Screen (positioned cleanly below the Name Neon Sign)
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 1024;
  screenCanvas.height = 540;
  const screenTex = track(new THREE.CanvasTexture(screenCanvas));
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = Math.min(maxAnisotropy, 8);

  const screenBorder = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.3, 2.82, 0.12)),
    goldTrimMat
  );
  screenBorder.position.set(0, 1.88, backWallZ + 0.26);
  scene.add(screenBorder);

  const proposalScreenMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(4.96, 2.54)),
    track(new THREE.MeshBasicMaterial({ map: screenTex }))
  );
  proposalScreenMesh.position.set(0, 1.88, backWallZ + 0.34);
  proposalScreenMesh.userData.isProposalScreen = true;
  proposalScreenMesh.layers.enable(1);
  scene.add(proposalScreenMesh);

  // Subtle mirrored Proposal Screen reflection under y=0
  const mirrorProposalScreen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(4.96, 2.54)),
    track(
      new THREE.MeshBasicMaterial({
        map: screenTex,
        color: '#dfd5d8',
        side: THREE.DoubleSide,
      })
    )
  );
  mirrorProposalScreen.position.set(0, -1.88, backWallZ + 0.34);
  mirrorProposalScreen.scale.y = -1;
  reflectionGroup.add(mirrorProposalScreen);

  // 1, 2, 5. Romantic Scene Upgrades (Flower Tunnel, Hanging Ornaments, Name Neon Sign)
  const sharedRoseGeo = createSculptedRoseGeometry(track);
  const heartGeo = track(createHeartGeometry());

  const flowerTunnel = buildFlowerTunnel(scene, proposalZ, sharedRoseGeo, track);
  const hangingOrnaments = buildHangingOrnaments(
    scene,
    startGalleryZ,
    bayCount,
    baySpacing,
    proposalZ,
    backWallZ,
    wallHeight,
    sharedRoseGeo,
    heartGeo,
    track
  );
  const nameNeonSign = buildNameNeonSign(scene, backWallZ, maxAnisotropy, goldTrimMat, track);
  reflectionGroup.add(nameNeonSign.mirrorMesh);

  // Instanced mirrored warm light reflections under y=0 (tunnel bulbs, frame spots & ceiling lights)
  const allMirrorLightPts = [
    ...mirrorCeilingLights,
    ...flowerTunnel.fairyMirrorPositions,
  ];
  if (allMirrorLightPts.length > 0) {
    const mirrorOrbGeo = track(new THREE.SphereGeometry(0.14, 7, 7));
    const mirrorOrbMat = track(
      new THREE.MeshBasicMaterial({ color: '#ffd9b8' })
    );
    const mirrorLightInst = new THREE.InstancedMesh(
      mirrorOrbGeo,
      mirrorOrbMat,
      allMirrorLightPts.length
    );
    const md = new THREE.Object3D();
    allMirrorLightPts.forEach((pt, idx) => {
      md.position.set(pt.x, -pt.y, pt.z);
      const isSmallFairy = idx >= mirrorCeilingLights.length;
      md.scale.setScalar(isSmallFairy ? 0.35 : 1.0);
      md.updateMatrix();
      mirrorLightInst.setMatrixAt(idx, md.matrix);
    });
    mirrorLightInst.instanceMatrix.needsUpdate = true;
    mirrorLightInst.computeBoundingSphere();
    reflectionGroup.add(mirrorLightInst);
  }

  // Golden Secret Door & Hidden Secret Room (East Wall, unlocked at 100% Love Meter)
  const secretRoomDepth = 6.6;
  const secretRoomWidth = 5.4;
  const secretRoomXMin = hallWidth / 2;
  const secretRoomXMax = hallWidth / 2 + secretRoomDepth;
  const secretRoomZMin = secretDoorZ - secretRoomWidth / 2;
  const secretRoomZMax = secretDoorZ + secretRoomWidth / 2;
  const secretRoomCenter = new THREE.Vector3(
    hallWidth / 2 + 2.45,
    0,
    secretDoorZ
  );
  const secretDoorPos = new THREE.Vector3(hallWidth / 2 - 1.15, 0, secretDoorZ);

  const secretDoorFrameMat = track(
    new THREE.MeshStandardMaterial({
      color: '#e5bc5b',
      emissive: '#6e4d12',
      emissiveIntensity: 0.25,
      roughness: 0.28,
      metalness: 0.85,
    })
  );
  const secretDoorPanelMat = track(
    new THREE.MeshStandardMaterial({
      color: '#d9ae4e',
      emissive: '#4f350a',
      emissiveIntensity: 0.2,
      roughness: 0.3,
      metalness: 0.8,
    })
  );

  // Ornate doorway arch frame on east wall
  [-doorHalfGap, doorHalfGap].forEach((dz) => {
    const jamb = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.44, 3.12, 0.14)),
      secretDoorFrameMat
    );
    jamb.position.set(hallWidth / 2, 1.56, secretDoorZ + dz);
    scene.add(jamb);
  });
  const doorArchTop = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.46, 0.16, doorHalfGap * 2 + 0.22)),
    secretDoorFrameMat
  );
  doorArchTop.position.set(hallWidth / 2, 3.08, secretDoorZ);
  scene.add(doorArchTop);

  // Hinged Golden Door (swings open into Secret Room when unlocked)
  const goldenDoorPivot = new THREE.Group();
  goldenDoorPivot.position.set(hallWidth / 2, 0, secretDoorZ - 0.98);
  scene.add(goldenDoorPivot);

  const goldenDoorPanel = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.1, 2.98, 1.94)),
    secretDoorPanelMat
  );
  goldenDoorPanel.position.set(0, 1.49, 0.97);
  goldenDoorPanel.userData.isSecretDoor = true;
  goldenDoorPanel.layers.enable(1);
  goldenDoorPivot.add(goldenDoorPanel);

  const doorHeartBadge = new THREE.Mesh(
    track(new THREE.OctahedronGeometry(0.18, 0)),
    track(
      new THREE.MeshStandardMaterial({
        color: '#ff6b91',
        emissive: '#a81f47',
        emissiveIntensity: 0.55,
        roughness: 0.25,
        metalness: 0.5,
      })
    )
  );
  doorHeartBadge.position.set(-0.08, 1.55, 0.97);
  doorHeartBadge.userData.isSecretDoor = true;
  doorHeartBadge.layers.enable(1);
  goldenDoorPivot.add(doorHeartBadge);

  const secretDoorLight = new THREE.PointLight('#ffd87a', 0.12, 6.5, 1.6);
  secretDoorLight.position.set(hallWidth / 2 - 0.85, 2.5, secretDoorZ);
  scene.add(secretDoorLight);

  // Secret Room Interior (plum-rose velvet chamber + banner + 3D heart light show)
  const secretWallMat = track(
    new THREE.MeshStandardMaterial({ color: '#261420', roughness: 0.84 })
  );
  const secretFloorMat = track(
    new THREE.MeshStandardMaterial({ color: '#1b0f17', roughness: 0.45, metalness: 0.12 })
  );

  const secretFloor = new THREE.Mesh(
    track(new THREE.PlaneGeometry(secretRoomDepth, secretRoomWidth)),
    secretFloorMat
  );
  secretFloor.rotation.x = -Math.PI / 2;
  secretFloor.position.set((secretRoomXMin + secretRoomXMax) / 2, 0.005, secretDoorZ);
  scene.add(secretFloor);

  const secretCeiling = new THREE.Mesh(
    track(new THREE.PlaneGeometry(secretRoomDepth, secretRoomWidth)),
    secretWallMat
  );
  secretCeiling.rotation.x = Math.PI / 2;
  secretCeiling.position.set((secretRoomXMin + secretRoomXMax) / 2, wallHeight, secretDoorZ);
  scene.add(secretCeiling);

  const secretEastWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.3, wallHeight, secretRoomWidth + 0.3)),
    secretWallMat
  );
  secretEastWall.position.set(secretRoomXMax, wallHeight / 2, secretDoorZ);
  scene.add(secretEastWall);

  [secretRoomZMin, secretRoomZMax].forEach((sz) => {
    const sSideWall = new THREE.Mesh(
      track(new THREE.BoxGeometry(secretRoomDepth, wallHeight, 0.28)),
      secretWallMat
    );
    sSideWall.position.set((secretRoomXMin + secretRoomXMax) / 2, wallHeight / 2, sz);
    scene.add(sSideWall);
  });

  // Glowing Secret Message Banner on East End Wall
  const secretBannerCanvas = document.createElement('canvas');
  secretBannerCanvas.width = 1024;
  secretBannerCanvas.height = 320;
  drawSecretBannerCanvas(secretBannerCanvas, 'You are my favorite person');
  const secretBannerTex = track(new THREE.CanvasTexture(secretBannerCanvas));
  secretBannerTex.colorSpace = THREE.SRGBColorSpace;
  secretBannerTex.anisotropy = Math.min(maxAnisotropy, 8);

  const secretBannerFrame = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.08, 1.56, 4.4)),
    goldTrimMat
  );
  secretBannerFrame.position.set(secretRoomXMax - 0.18, 2.65, secretDoorZ);
  scene.add(secretBannerFrame);

  const secretBannerMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(4.2, 1.36)),
    track(new THREE.MeshBasicMaterial({ map: secretBannerTex }))
  );
  secretBannerMesh.rotation.y = -Math.PI / 2;
  secretBannerMesh.position.set(secretRoomXMax - 0.23, 2.65, secretDoorZ);
  scene.add(secretBannerMesh);

  // 3D Heart-Shaped Light Show inside the Secret Room
  const heartShowGroup = new THREE.Group();
  heartShowGroup.position.set(hallWidth / 2 + 4.4, 1.35, secretDoorZ);
  heartShowGroup.rotation.y = -Math.PI / 2;
  scene.add(heartShowGroup);

  const lightOrbGeo = track(new THREE.SphereGeometry(0.068, 10, 10));
  const heartShowOrbs: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    phase: number;
    basePos: THREE.Vector3;
  }> = [];

  const orbCount = 28;
  for (let i = 0; i < orbCount; i++) {
    const t = (i / orbCount) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy =
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t);
    const basePos = new THREE.Vector3(hx * 0.055, hy * 0.055 + 0.15, 0);
    const mat = track(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.4, 0.55, 0.78),
      })
    );
    const orb = new THREE.Mesh(lightOrbGeo, mat);
    orb.position.copy(basePos);
    heartShowGroup.add(orb);
    heartShowOrbs.push({ mesh: orb, mat, phase: t, basePos });
  }

  const secretRoomLight = new THREE.PointLight('#ff9ebb', 0.95, 10, 1.5);
  secretRoomLight.position.set(hallWidth / 2 + 3.6, 3.4, secretDoorZ);
  scene.add(secretRoomLight);

  let secretUnlocked = false;

  // Lazy-loaded Star Ceiling & Bengali Room Overlays & Placeable Decor Manager
  let starCeilingSystem: StarCeilingSystem | null = null;
  let starCeilingPromise: Promise<typeof import('./starCeiling')> | null = null;
  let currentStarCeilings: RoomStarCeilingsMap = {
    foyer: false,
    gallery: false,
    sanctuary: false,
  };

  const applyStarCeilings = async (starCeilings: RoomStarCeilingsMap) => {
    currentStarCeilings = starCeilings;
    const anyStar = Boolean(
      starCeilings.foyer || starCeilings.gallery || starCeilings.sanctuary
    );

    (['foyer', 'gallery', 'sanctuary'] as RoomId[]).forEach((rid) => {
      const mesh = roomCeilingMeshes.get(rid);
      if (mesh) {
        mesh.visible = !starCeilings[rid];
      }
    });

    if (anyStar && !starCeilingSystem) {
      if (!starCeilingPromise) {
        starCeilingPromise = import('./starCeiling');
      }
      const mod = await starCeilingPromise;
      if (!starCeilingSystem) {
        starCeilingSystem = mod.createStarCeilingSystem(
          roomRanges,
          hallWidth,
          wallHeight
        );
        scene.add(starCeilingSystem.group);
      }
    }
  };

  const roomOverlayRoot = new THREE.Group();
  scene.add(roomOverlayRoot);
  const roomOverlayMap = new Map<RoomId, THREE.Group>();

  const decorGroup = new THREE.Group();
  scene.add(decorGroup);
  const decorNodeMap = new Map<string, { type: PlacedDecorItem['type']; group: THREE.Group }>();

  const selRingGeo = track(new THREE.RingGeometry(0.55, 0.65, 28));
  const selRingMat = track(
    new THREE.MeshBasicMaterial({
      color: '#e0b861',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
  );
  const selectionRing = new THREE.Mesh(selRingGeo, selRingMat);
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.025;
  selectionRing.visible = false;
  scene.add(selectionRing);

  let bengaliKit: BengaliAssetKit | null = null;
  let bengaliModulePromise: Promise<typeof import('./bengaliProps')> | null = null;
  const roomFlames: THREE.Object3D[] = [];
  const decorFlames: THREE.Object3D[] = [];
  const decorSwings: THREE.Object3D[] = [];
  let currentThemes: RoomThemesMap = { foyer: 'classic', gallery: 'classic', sanctuary: 'classic' };
  let currentDecorItems: PlacedDecorItem[] = [];
  let currentSelectedDecorId: string | null = null;

  const ensureBengaliAssets = async () => {
    if (!bengaliModulePromise) {
      bengaliModulePromise = import('./bengaliProps');
    }
    const mod = await bengaliModulePromise;
    if (!bengaliKit) {
      bengaliKit = mod.createBengaliAssetKit(maxAnisotropy);
    }
    return { mod, kit: bengaliKit };
  };

  const applyRoomThemes = async (themes: RoomThemesMap) => {
    currentThemes = themes;
    const anyBengali =
      themes.foyer === 'bengali' ||
      themes.gallery === 'bengali' ||
      themes.sanctuary === 'bengali';

    if (!anyBengali && roomOverlayMap.size === 0) return;

    const { mod, kit } = anyBengali ? await ensureBengaliAssets() : { mod: null, kit: null };
    if (themes !== currentThemes) return; // Stale async guard

    roomFlames.length = 0;
    (['foyer', 'gallery', 'sanctuary'] as RoomId[]).forEach((rid) => {
      const existing = roomOverlayMap.get(rid);
      if (existing) {
        roomOverlayRoot.remove(existing);
        roomOverlayMap.delete(rid);
      }
      if (themes[rid] === 'bengali' && mod && kit) {
        const range = roomRanges[rid];
        const overlay = mod.buildBengaliRoomOverlay(
          rid,
          range.zMin,
          range.zMax,
          hallWidth,
          wallHeight,
          kit,
          roomFlames
        );
        roomOverlayRoot.add(overlay);
        roomOverlayMap.set(rid, overlay);
      }
    });
  };

  const syncDecorItems = async (items: PlacedDecorItem[], selectedId: string | null) => {
    currentDecorItems = items;
    currentSelectedDecorId = selectedId;

    if (items.length === 0 && decorNodeMap.size === 0) {
      selectionRing.visible = false;
      return;
    }

    const { mod, kit } = items.length > 0 ? await ensureBengaliAssets() : { mod: null, kit: null };
    if (items !== currentDecorItems) return;

    const desiredIds = new Set(items.map((it) => it.id));
    for (const [id, entry] of decorNodeMap.entries()) {
      if (!desiredIds.has(id)) {
        decorGroup.remove(entry.group);
        decorNodeMap.delete(id);
      }
    }

    decorFlames.length = 0;
    decorSwings.length = 0;

    for (const item of items) {
      let entry = decorNodeMap.get(item.id);
      if (!entry && mod && kit) {
        const grp = mod.buildPlaceableDecorMesh(item.type, kit, decorFlames, decorSwings);
        grp.traverse((child) => {
          child.userData.decorId = item.id;
          child.layers.enable(1);
        });
        decorGroup.add(grp);
        entry = { type: item.type, group: grp };
        decorNodeMap.set(item.id, entry);
      }
      if (entry) {
        entry.group.position.set(item.x, 0, item.z);
        entry.group.rotation.y = item.rotationY;
      }
    }

    const sel = items.find((it) => it.id === currentSelectedDecorId);
    if (sel) {
      selectionRing.position.set(sel.x, 0.025, sel.z);
      selectionRing.visible = true;
    } else {
      selectionRing.visible = false;
    }
  };

  // Capped Particle Pools: 65 Hearts + 150 Instanced Rose Petals + 72 Yes Confetti
  const heartMatRed = track(
    new THREE.MeshStandardMaterial({
      color: '#d9385a',
      emissive: '#78162c',
      emissiveIntensity: 0.28,
      roughness: 0.35,
    })
  );
  const heartMatPink = track(
    new THREE.MeshStandardMaterial({
      color: '#f29eb3',
      emissive: '#943c54',
      emissiveIntensity: 0.2,
      roughness: 0.4,
    })
  );

  const hearts: FloatingParticle[] = [];
  for (let i = 0; i < 65; i++) {
    const mesh = new THREE.Mesh(heartGeo, i % 2 === 0 ? heartMatRed : heartMatPink);
    mesh.visible = false;
    scene.add(mesh);
    hearts.push({
      mesh,
      vel: new THREE.Vector3(),
      rotSpeed: new THREE.Vector3(),
      life: 0,
      maxLife: 3.5,
      active: false,
    });
  }

  const petalAndConfetti = createInstancedPetalAndConfettiSystem(
    scene,
    wallHeight,
    track
  );

  let emitTimer = 0;

  const spawnHeart = (origin: THREE.Vector3) => {
    const slot = hearts.find((h) => !h.active);
    if (!slot) return;
    slot.active = true;
    slot.life = 0;
    slot.maxLife = 2.8 + Math.random() * 1.8;
    slot.mesh.position.set(
      origin.x + (Math.random() - 0.5) * 2.2,
      origin.y + Math.random() * 0.5,
      origin.z + (Math.random() - 0.5) * 1.8
    );
    const s = 0.65 + Math.random() * 0.85;
    slot.mesh.scale.set(s, s, s);
    slot.vel.set(
      (Math.random() - 0.5) * 0.45,
      0.55 + Math.random() * 0.65,
      (Math.random() - 0.5) * 0.45
    );
    slot.rotSpeed.set(
      (Math.random() - 0.5) * 1.4,
      (Math.random() - 0.5) * 2.2,
      (Math.random() - 0.5) * 1.1
    );
    slot.mesh.visible = true;
  };

  return {
    leftDoorPivot,
    rightDoorPivot,
    introSpillLight,
    danceSpotLight,
    danceCenter,
    proposalScreenMesh,
    proposalPosition,
    exhibitStops,
    frameTargets,
    walkableBounds: {
      minX: -hallWidth / 2 + 0.85,
      maxX: hallWidth / 2 - 0.85,
      minZ: backWallZ + 1.4,
      maxZ: doorZ + 3.0,
    },
    secretDoorPos,
    secretRoomCenter,
    secretRoomBounds: {
      minX: secretRoomXMin - 0.4,
      maxX: secretRoomXMax - 0.85,
      minZ: secretRoomZMin + 0.75,
      maxZ: secretRoomZMax - 0.75,
      doorZ: secretDoorZ,
      doorHalfWidth: 0.72,
    },
    decorGroup,
    tunnelBounds: flowerTunnel.bounds,
    updateMuseumTitle: (title: string) => {
      const nextTex = track(createFacadeSignTexture(title || 'Our Museum'));
      signMat.map = nextTex;
      signMat.needsUpdate = true;
      signTex = nextTex;
    },
    updateCoupleNames: (yourName: string, partnerName: string) => {
      nameNeonSign.setCoupleNames(yourName, partnerName);
    },
    updateProposalScreen: (opts) => {
      drawProposalScreenCanvas(screenCanvas, opts);
      screenTex.needsUpdate = true;
    },
    applyRoomThemes,
    applyStarCeilings,
    syncDecorItems,
    setActiveProximityFrame: (index: number | null, pulseIntensity: number) => {
      for (let i = 0; i < frameGlowMats.length; i++) {
        frameGlowMats[i].opacity = i === index ? 0.36 * pulseIntensity : 0;
      }
      if (index !== null && frameTargets[index]) {
        const ft = frameTargets[index];
        proximityGlowLight.position.set(ft.pos.x, ft.pos.y, ft.pos.z);
        proximityGlowLight.intensity = 0.95 * pulseIntensity;
      } else {
        proximityGlowLight.intensity = 0;
      }
    },
    setSecretUnlocked: (unlocked: boolean) => {
      secretUnlocked = unlocked;
    },
    updateSecretBanner: (message: string) => {
      drawSecretBannerCanvas(secretBannerCanvas, message);
      secretBannerTex.needsUpdate = true;
    },
    burstHearts: (origin, count = 42) => {
      for (let i = 0; i < count; i++) {
        spawnHeart(origin);
      }
    },
    burstConfetti: (origin, count = 68) => {
      petalAndConfetti.burstConfetti(origin, count);
    },
    updateParticles: (dt, elapsed, heartOrigin, petalMode, couplePos, neonActive) => {
      // Star ceiling update (only active when lazy-loaded)
      if (starCeilingSystem) {
        starCeilingSystem.update(dt, elapsed, currentStarCeilings);
      }

      // Hanging roses, paper hearts & star lanterns gentle sway
      hangingOrnaments.update(elapsed);

      // Warm pink Name Neon Sign flicker & glow
      nameNeonSign.update(dt, elapsed, neonActive);

      // Golden Secret Door smooth swing + warm gold glow when unlocked
      const targetGoldenDoor = secretUnlocked ? -1.52 : 0;
      goldenDoorPivot.rotation.y = THREE.MathUtils.damp(
        goldenDoorPivot.rotation.y,
        targetGoldenDoor,
        3.2,
        dt
      );
      const doorGlowTarget = secretUnlocked
        ? 0.95 + Math.sin(elapsed * 2.6) * 0.25
        : 0.12;
      secretDoorLight.intensity = THREE.MathUtils.damp(
        secretDoorLight.intensity,
        doorGlowTarget,
        4,
        dt
      );
      secretDoorFrameMat.emissiveIntensity = secretUnlocked
        ? 0.55 + Math.sin(elapsed * 2.6) * 0.2
        : 0.18;

      // Heart-Shaped Light Show inside the Secret Room
      const showWave = elapsed * 2.2;
      for (let i = 0; i < heartShowOrbs.length; i++) {
        const orb = heartShowOrbs[i];
        const wave = 0.5 + 0.5 * Math.sin(showWave - orb.phase * 2.0);
        const s = 0.78 + wave * 0.55;
        orb.mesh.scale.setScalar(s);
        orb.mat.color.setRGB(
          1.15 + wave * 0.45,
          0.42 + wave * 0.62,
          0.62 + wave * 0.36
        );
      }
      secretRoomLight.intensity = 0.85 + Math.sin(elapsed * 2.2) * 0.25;

      if (heartOrigin) {
        emitTimer += dt;
        if (emitTimer > 0.1) {
          emitTimer = 0;
          spawnHeart(heartOrigin);
        }
      }

      // 150-cap Instanced Rose Petal Rain & Celebration Confetti
      petalAndConfetti.update(dt, elapsed, petalMode, couplePos, flowerTunnel.bounds);

      for (const h of hearts) {
        if (!h.active) continue;
        h.life += dt;
        if (h.life >= h.maxLife) {
          h.active = false;
          h.mesh.visible = false;
          continue;
        }
        h.mesh.position.addScaledVector(h.vel, dt);
        h.mesh.rotation.x += h.rotSpeed.x * dt;
        h.mesh.rotation.y += h.rotSpeed.y * dt;
        h.mesh.rotation.z += h.rotSpeed.z * dt;
        const fade = Math.max(0, 1 - h.life / h.maxLife);
        const s = 0.75 * Math.min(1, h.life * 4) * fade;
        h.mesh.scale.set(s, s, s);
      }

      // Gentle diya flame flicker & flower swing sway
      for (let i = 0; i < roomFlames.length; i++) {
        const fl = roomFlames[i];
        const flicker = 0.88 + Math.sin(elapsed * 9.5 + i * 1.7) * 0.14;
        fl.scale.set(1, flicker, 1);
      }
      for (let i = 0; i < decorFlames.length; i++) {
        const fl = decorFlames[i];
        const flicker = 0.88 + Math.sin(elapsed * 9.5 + i * 2.1) * 0.14;
        fl.scale.set(1, flicker, 1);
      }
      for (let i = 0; i < decorSwings.length; i++) {
        decorSwings[i].rotation.x = Math.sin(elapsed * 1.35 + i) * 0.11;
      }
    },
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
      if (starCeilingSystem) {
        starCeilingSystem.dispose();
        starCeilingSystem = null;
      }
      if (bengaliKit) {
        bengaliKit.dispose();
        bengaliKit = null;
      }
      void signTex;
    },
  };
}
