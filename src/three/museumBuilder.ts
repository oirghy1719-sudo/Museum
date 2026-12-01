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
import {
  buildCircularMarbleDais,
  buildCushionedBench,
  buildGlassDisplayCase,
  buildMarblePlinthWithSculpture,
  buildProposalRevealCurtains,
  buildReceptionDesk,
  buildStatementChandelier,
  buildVelvetDrapes,
  buildVelvetStanchions,
  MuseumMaterialPalette,
} from './museumFurniture';
import {
  createBrassNameplateTexture,
  createCarpetRunnerTexture,
  createContactShadowTexture,
  createFacadeSignTexture,
  createFallbackMemoryTexture,
  createFrameWallShadowTexture,
  createGalleryTitleTexture,
  createHerringboneOakTexture,
  createMuseumFloorTexture,
  createPlacardTexture,
  createPlasterWallTexture,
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
import type { StarCeilingSystem } from './starCeiling';

export interface ExhibitStop {
  index: number;
  galleryIndex: number;
  memory: MemoryRecord;
  walkPos: THREE.Vector3;
  walkYaw: number;
  framePos: THREE.Vector3;
}

export interface FrameTargetInfo {
  memoryId: string;
  index: number;
  galleryIndex: number;
  pos: THREE.Vector3;
}

export interface ObstacleBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface GalleryZoneInfo {
  index: number;
  title: string;
  zMin: number;
  zMax: number;
}

export interface MuseumSceneHandles {
  leftDoorPivot: THREE.Group;
  rightDoorPivot: THREE.Group;
  introSpillLight: THREE.PointLight;
  danceSpotLight: THREE.SpotLight | null;
  danceCenter: THREE.Vector3;
  proposalScreenMesh: THREE.Mesh;
  proposalPosition: THREE.Vector3;
  entranceStartPos: THREE.Vector3;
  doorZ: number;
  daisCenterZ: number;
  daisOuterRadius: number;
  daisInnerRadius: number;
  exhibitStops: ExhibitStop[];
  frameTargets: FrameTargetInfo[];
  galleryZones: GalleryZoneInfo[];
  obstacles: ObstacleBox[];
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
  getFloorHeightAt: (x: number, z: number) => number;
  loadGalleryPhotos: (galleryIndex: number) => void;
  loadAllGalleryPhotos: () => void;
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
    neonActive: boolean,
    danceActive?: boolean,
    proposalCurtainOpen?: boolean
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

interface LazyFrameTask {
  galleryIndex: number;
  url: string | null;
  photoMat: THREE.MeshBasicMaterial;
  photoMesh: THREE.Mesh;
  matte: THREE.Mesh;
  outerFrame: THREE.Mesh;
  wallShadow: THREE.Mesh;
  haloMesh: THREE.Mesh;
  bar: THREE.Mesh;
  placard: THREE.Mesh;
  maxW: number;
  maxH: number;
  matPad: number;
  framePad: number;
  wallSide: -1 | 1;
  frameZ: number;
  frameY: number;
  loaded: boolean;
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

function createSpotBeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 86, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(255, 240, 210, 0.34)');
  grad.addColorStop(0.5, 'rgba(255, 232, 192, 0.14)');
  grad.addColorStop(1, 'rgba(255, 232, 192, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildTallPottedPlant(
  withBlushFlowers: boolean,
  mats: MuseumMaterialPalette,
  track: <T extends { dispose: () => void }>(item: T) => T,
  castShadow: boolean
): THREE.Group {
  const grp = new THREE.Group();

  const shadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.95, 0.95)),
    mats.contactShadow
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  grp.add(shadow);

  const pot = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.28, 0.2, 0.52, 16)),
    mats.marble
  );
  pot.position.y = 0.26;
  pot.castShadow = castShadow;
  pot.receiveShadow = castShadow;
  grp.add(pot);

  const rim = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.28, 0.022, 8, 22)),
    mats.gold
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.52;
  grp.add(rim);

  const trunk = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.032, 0.045, 0.72, 8)),
    mats.darkOak
  );
  trunk.position.y = 0.8;
  grp.add(trunk);

  const leafGeo = track(new THREE.ConeGeometry(0.11, 0.62, 7));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tier = i % 2 === 0 ? 1.05 : 1.24;
    const leaf = new THREE.Mesh(leafGeo, mats.leaf);
    leaf.position.set(Math.cos(a) * 0.14, tier, Math.sin(a) * 0.14);
    leaf.rotation.z = -Math.cos(a) * (0.42 + (i % 2) * 0.14);
    leaf.rotation.x = Math.sin(a) * (0.42 + (i % 2) * 0.14);
    grp.add(leaf);
  }

  if (withBlushFlowers) {
    const budGeo = track(new THREE.SphereGeometry(0.055, 8, 8));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const bud = new THREE.Mesh(budGeo, mats.rosePetal);
      bud.position.set(Math.cos(a) * 0.16, 1.15 + (i % 2) * 0.09, Math.sin(a) * 0.16);
      grp.add(bud);
    }
  }

  return grp;
}

const GALLERY_THEMES = [
  { title: 'First Meeting', subtitle: 'GALLERY I', accent: '#7a4b57' },
  { title: 'Our Journeys', subtitle: 'GALLERY II', accent: '#445c4f' },
  { title: 'Little Moments', subtitle: 'GALLERY III', accent: '#28384e' },
  { title: 'Our Future', subtitle: 'GALLERY IV', accent: '#4d354d' },
] as const;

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

  scene.background = new THREE.Color('#f2ede4');
  scene.fog = new THREE.Fog('#f2ede4', 28, 72);

  // Cool-neutral ambient fill + warm architectural directional key light (no washout)
  const ambient = new THREE.AmbientLight('#f4f6fb', 0.34);
  scene.add(ambient);

  const hemi = new THREE.HemisphereLight('#f2f6fc', '#dcd1c2', 0.5);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#fff6e8', 0.56);
  keyLight.position.set(6, 14, 10);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 65;
    keyLight.shadow.camera.left = -14;
    keyLight.shadow.camera.right = 14;
    keyLight.shadow.camera.top = 26;
    keyLight.shadow.camera.bottom = -26;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  // Shared PBR Material Palette (reused everywhere for 60fps mobile smoothness)
  const plasterTex = track(createPlasterWallTexture());
  plasterTex.anisotropy = Math.min(maxAnisotropy, 4);

  const marbleFloorTex = track(createMuseumFloorTexture());
  marbleFloorTex.anisotropy = Math.min(maxAnisotropy, 8);

  const oakFloorTex = track(createHerringboneOakTexture());
  oakFloorTex.anisotropy = Math.min(maxAnisotropy, 8);

  const runnerTex = track(createCarpetRunnerTexture());
  runnerTex.anisotropy = Math.min(maxAnisotropy, 8);

  const contactTex = track(createContactShadowTexture());

  const mats: MuseumMaterialPalette = {
    plasterWall: track(
      new THREE.MeshStandardMaterial({
        color: '#f8f4ec',
        map: plasterTex,
        roughness: 0.9,
        metalness: 0.0,
      })
    ),
    oak: track(
      new THREE.MeshStandardMaterial({
        color: '#b7926a',
        roughness: 0.58,
        metalness: 0.04,
      })
    ),
    darkOak: track(
      new THREE.MeshStandardMaterial({
        color: '#69452c',
        roughness: 0.54,
        metalness: 0.06,
      })
    ),
    marble: track(
      new THREE.MeshStandardMaterial({
        color: '#fbf7f4',
        roughness: 0.28,
        metalness: 0.04,
      })
    ),
    gold: track(
      new THREE.MeshStandardMaterial({
        color: '#c7a45e',
        roughness: 0.32,
        metalness: 0.78,
      })
    ),
    linenCushion: track(
      new THREE.MeshPhysicalMaterial({
        color: '#ece3d5',
        roughness: 0.84,
        sheen: 0.4,
        sheenRoughness: 0.7,
        sheenColor: new THREE.Color('#fff9f0'),
      })
    ),
    velvetCrimson: track(
      new THREE.MeshPhysicalMaterial({
        color: '#6c1e2e',
        roughness: 0.85,
        sheen: 0.65,
        sheenRoughness: 0.55,
        sheenColor: new THREE.Color('#c25d72'),
      })
    ),
    glassCase: track(
      new THREE.MeshPhysicalMaterial({
        color: '#eef6fa',
        transparent: true,
        opacity: 0.24,
        roughness: 0.08,
        metalness: 0.05,
        reflectivity: 0.7,
        depthWrite: false,
      })
    ),
    contactShadow: track(
      new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      })
    ),
    bulbWarm: track(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.22, 1.05, 0.78),
      })
    ),
    crystal: track(
      new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        roughness: 0.12,
        metalness: 0.18,
      })
    ),
    rosePetal: track(
      new THREE.MeshStandardMaterial({
        color: '#eaa7b9',
        roughness: 0.58,
      })
    ),
    leaf: track(
      new THREE.MeshStandardMaterial({
        color: '#527c5a',
        roughness: 0.65,
      })
    ),
  };

  const wainscotingMat = track(
    new THREE.MeshStandardMaterial({ color: '#ece4d7', roughness: 0.82 })
  );
  const ceilingMat = track(
    new THREE.MeshStandardMaterial({ color: '#f5f0e7', roughness: 0.9 })
  );
  const cofferBeamMat = track(
    new THREE.MeshStandardMaterial({ color: '#ebe2d3', roughness: 0.86 })
  );
  const skylightMat = track(
    new THREE.MeshBasicMaterial({ color: '#f7faff' })
  );
  const alabasterMat = track(
    new THREE.MeshStandardMaterial({ color: '#f4eee4', roughness: 0.78 })
  );
  const doorWoodMat = track(
    new THREE.MeshStandardMaterial({ color: '#704126', roughness: 0.56 })
  );
  const trackHousingMat = track(
    new THREE.MeshStandardMaterial({ color: '#2b2623', roughness: 0.45, metalness: 0.55 })
  );
  const whiteMatteMat = track(
    new THREE.MeshStandardMaterial({ color: '#fbfaf7', roughness: 0.92 })
  );

  // ============================================================================
  // 1. FLOORPLAN & GALLERY PARTITIONING (Entrance -> 3–4 Galleries -> Proposal)
  // ============================================================================
  const hallWidth = 13.2;
  const wallThick = 0.36;
  const innerWallX = hallWidth / 2 - wallThick / 2; // 6.42
  const galleryWallHeight = 4.6;
  const proposalCeilingHeight = 6.0;
  const doorZ = 14.0;
  const foyerZMin = 8.0;
  const foyerZMax = doorZ; // 14.0
  const foyerMidZ = (foyerZMin + foyerZMax) / 2; // 11.0
  const entranceStartPos = new THREE.Vector3(0, 0, 11.5);

  // 3 galleries for <=6 memories, 4 galleries for >=7 memories
  const numGalleries = memories.length >= 7 ? 4 : 3;
  const memorySlices: Array<{ galleryIndex: number; items: MemoryRecord[]; startGlobalIdx: number }> = [];
  {
    const total = memories.length;
    const base = Math.floor(total / numGalleries);
    const rem = total % numGalleries;
    let cursor = 0;
    for (let g = 0; g < numGalleries; g++) {
      const count = base + (g < rem ? 1 : 0);
      memorySlices.push({
        galleryIndex: g,
        items: memories.slice(cursor, cursor + count),
        startGlobalIdx: cursor,
      });
      cursor += count;
    }
  }

  interface GalleryBuildLayout {
    index: number;
    title: string;
    subtitle: string;
    accentColor: string;
    zMin: number;
    zMax: number;
    zMid: number;
    length: number;
    focalSide: -1 | 1;
    slice: MemoryRecord[];
    startGlobalIdx: number;
  }

  const galleryLayouts: GalleryBuildLayout[] = [];
  const galleryZones: GalleryZoneInfo[] = [];
  let cursorZ = foyerZMin;

  for (let g = 0; g < numGalleries; g++) {
    const slice = memorySlices[g];
    const compCount = Math.max(0, slice.items.length - 1);
    let roomLen = 8.8;
    if (compCount === 3) roomLen = 10.2;
    else if (compCount >= 4) roomLen = Math.max(10.2, Math.ceil(compCount / 2) * 3.1 + 3.4);

    const zMax = cursorZ;
    const zMin = zMax - roomLen;
    const zMid = (zMin + zMax) / 2;
    const theme = GALLERY_THEMES[g % GALLERY_THEMES.length];

    galleryLayouts.push({
      index: g,
      title: theme.title,
      subtitle: theme.subtitle,
      accentColor: theme.accent,
      zMin,
      zMax,
      zMid,
      length: roomLen,
      focalSide: g % 2 === 0 ? -1 : 1,
      slice: slice.items,
      startGlobalIdx: slice.startGlobalIdx,
    });
    galleryZones.push({
      index: g,
      title: theme.title,
      zMin,
      zMax,
    });
    cursorZ = zMin;
  }

  const galleriesZMax = foyerZMin;
  const galleriesZMin = cursorZ;
  const galleriesSpan = galleriesZMax - galleriesZMin;

  // Proposal Hall sits past the final gallery archway, with the 7-arch Flower Tunnel entering it
  const proposalHallZMax = galleriesZMin;
  const proposalZ = proposalHallZMax - 9.8; // Tunnel runs [proposalZ + 4.0 .. proposalZ + 9.4]
  const backWallZ = proposalZ - 4.0;
  const proposalHallLen = proposalHallZMax - backWallZ;
  const proposalHallMidZ = (proposalHallZMax + backWallZ) / 2;
  const daisCenterZ = proposalZ + 0.35;
  const daisOuterRadius = 2.38;
  const daisInnerRadius = 1.77;
  const proposalPosition = new THREE.Vector3(0, 0.065, daisCenterZ);

  const getFloorHeightAt = (x: number, z: number): number => {
    const d = Math.hypot(x, z - daisCenterZ);
    if (d <= daisInnerRadius) return 0.065;
    if (d <= daisOuterRadius) return 0.035;
    return 0;
  };

  // Dance Center: right at the center of Proposal Hall on the circular marble dais
  const danceCenter = new THREE.Vector3(0, 0.065, daisCenterZ);

  const obstacles: ObstacleBox[] = [];
  const addObstacle = (minX: number, maxX: number, minZ: number, maxZ: number) => {
    obstacles.push({ minX, maxX, minZ, maxZ });
  };

  // ============================================================================
  // 2. FLOORS (White-Pink Marble in Entrance & Proposal Halls + Herringbone Oak)
  // ============================================================================
  const marbleFloorMat = track(
    new THREE.MeshStandardMaterial({
      map: marbleFloorTex,
      roughness: 0.22,
      metalness: 0.06,
      envMapIntensity: 0.32,
      transparent: true,
      opacity: 0.88,
      depthWrite: true,
    })
  );

  // Exterior courtyard marble + Entrance Hall floor
  const porticoLen = 10.0;
  const foyerFloorLen = foyerZMax - foyerZMin + porticoLen;
  const foyerFloorMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(hallWidth + 8, foyerFloorLen)),
    marbleFloorMat
  );
  foyerFloorMesh.rotation.x = -Math.PI / 2;
  foyerFloorMesh.position.set(0, 0, (foyerZMin + foyerZMax + porticoLen) / 2);
  foyerFloorMesh.receiveShadow = !isSoftwareGl;
  scene.add(foyerFloorMesh);

  // Proposal Hall polished white-pink marble floor
  const propFloorMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(hallWidth, proposalHallLen)),
    marbleFloorMat
  );
  propFloorMesh.rotation.x = -Math.PI / 2;
  propFloorMesh.position.set(0, 0, proposalHallMidZ);
  propFloorMesh.receiveShadow = !isSoftwareGl;
  scene.add(propFloorMesh);

  // Galleries herringbone light oak floor (opaque so zero z-fighting with reflections)
  oakFloorTex.repeat.set(5, Math.max(4, Math.round(galleriesSpan / 2.2)));
  const oakFloorMat = track(
    new THREE.MeshStandardMaterial({
      map: oakFloorTex,
      roughness: 0.44,
      metalness: 0.04,
      envMapIntensity: 0.22,
    })
  );
  const galleryFloorMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(hallWidth, galleriesSpan)),
    oakFloorMat
  );
  galleryFloorMesh.rotation.x = -Math.PI / 2;
  galleryFloorMesh.position.set(0, 0.004, (galleriesZMin + galleriesZMax) / 2);
  galleryFloorMesh.receiveShadow = !isSoftwareGl;
  scene.add(galleryFloorMesh);

  // Claret & gold museum runner carpet along the central walking path
  const runnerStartZ = doorZ - 0.35;
  const runnerEndZ = proposalZ + 4.1;
  const runnerLen = runnerStartZ - runnerEndZ;
  runnerTex.repeat.set(1, Math.max(4, Math.round(runnerLen / 1.8)));
  const runnerMat = track(
    new THREE.MeshStandardMaterial({
      map: runnerTex,
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const runnerMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2.15, runnerLen)),
    runnerMat
  );
  runnerMesh.rotation.x = -Math.PI / 2;
  runnerMesh.position.set(0, 0.011, (runnerStartZ + runnerEndZ) / 2);
  runnerMesh.receiveShadow = !isSoftwareGl;
  scene.add(runnerMesh);

  // Subtle planar floor reflection proxies under Entrance & Proposal Halls (y < 0)
  const reflectionGroup = new THREE.Group();
  scene.add(reflectionGroup);
  const mirrorGoldMat = track(
    new THREE.MeshBasicMaterial({ color: '#b5945c', side: THREE.DoubleSide })
  );
  const mirrorCeilingLights: THREE.Vector3[] = [];

  // ============================================================================
  // 3. PERIMETER WALLS, CROWN MOLDING, WAINSCOTING & SECRET GOLDEN DOOR
  // ============================================================================
  const secretDoorZ = 10.35;
  const doorHalfGap = 1.05;
  const secretGapMin = secretDoorZ - doorHalfGap;
  const secretGapMax = secretDoorZ + doorHalfGap;

  // Left (West) perimeter wall: foyer + galleries (galleryWallHeight) + sanctuary (proposalCeilingHeight)
  const nonPropLen = doorZ - proposalHallZMax;
  const nonPropMidZ = (doorZ + proposalHallZMax) / 2;

  const leftWallMain = new THREE.Mesh(
    track(new THREE.BoxGeometry(wallThick, galleryWallHeight, nonPropLen)),
    mats.plasterWall
  );
  leftWallMain.position.set(-hallWidth / 2, galleryWallHeight / 2, nonPropMidZ);
  leftWallMain.receiveShadow = !isSoftwareGl;
  scene.add(leftWallMain);

  // Split right (East) perimeter wall around Secret Golden Door at z = 10.35
  const rightBackLen = Math.max(0.5, secretGapMin - proposalHallZMax);
  const rightWallBack = new THREE.Mesh(
    track(new THREE.BoxGeometry(wallThick, galleryWallHeight, rightBackLen)),
    mats.plasterWall
  );
  rightWallBack.position.set(
    hallWidth / 2,
    galleryWallHeight / 2,
    (proposalHallZMax + secretGapMin) / 2
  );
  rightWallBack.receiveShadow = !isSoftwareGl;
  scene.add(rightWallBack);

  const rightFrontLen = Math.max(0.5, doorZ - secretGapMax);
  const rightWallFront = new THREE.Mesh(
    track(new THREE.BoxGeometry(wallThick, galleryWallHeight, rightFrontLen)),
    mats.plasterWall
  );
  rightWallFront.position.set(
    hallWidth / 2,
    galleryWallHeight / 2,
    (secretGapMax + doorZ) / 2
  );
  rightWallFront.receiveShadow = !isSoftwareGl;
  scene.add(rightWallFront);

  const secretDoorLintel = new THREE.Mesh(
    track(new THREE.BoxGeometry(wallThick, galleryWallHeight - 3.08, doorHalfGap * 2)),
    mats.plasterWall
  );
  secretDoorLintel.position.set(
    hallWidth / 2,
    3.08 + (galleryWallHeight - 3.08) / 2,
    secretDoorZ
  );
  scene.add(secretDoorLintel);

  // Proposal Hall taller perimeter walls (6.0m high!)
  [-1, 1].forEach((side) => {
    const pSideWall = new THREE.Mesh(
      track(new THREE.BoxGeometry(wallThick, proposalCeilingHeight, proposalHallLen)),
      mats.plasterWall
    );
    pSideWall.position.set(
      (side * hallWidth) / 2,
      proposalCeilingHeight / 2,
      proposalHallMidZ
    );
    pSideWall.receiveShadow = !isSoftwareGl;
    scene.add(pSideWall);
  });

  const backWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(hallWidth + 0.4, proposalCeilingHeight, 0.42)),
    mats.plasterWall
  );
  backWall.position.set(0, proposalCeilingHeight / 2, backWallZ);
  backWall.receiveShadow = !isSoftwareGl;
  scene.add(backWall);

  // Architectural trim helper (offsets >= 0.025 from innerWallX to prevent z-fighting)
  const addWallTrimSpan = (
    xSign: -1 | 1,
    zStart: number,
    zEnd: number,
    ceilingH: number,
    skipWainscot = false
  ) => {
    const span = Math.max(0.2, Math.abs(zEnd - zStart));
    const mid = (zStart + zEnd) / 2;
    const faceX = xSign * innerWallX;
    const dirIn = -xSign;

    // Slim gold skirting board
    const skirt = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.05, 0.14, span)),
      mats.gold
    );
    skirt.position.set(faceX + dirIn * 0.026, 0.07, mid);
    scene.add(skirt);

    // Wainscoting lower dado band + chair rail
    if (!skipWainscot) {
      const dado = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.036, 0.72, span)),
        wainscotingMat
      );
      dado.position.set(faceX + dirIn * 0.018, 0.5, mid);
      scene.add(dado);

      const chairRail = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.055, 0.055, span)),
        mats.gold
      );
      chairRail.position.set(faceX + dirIn * 0.028, 0.87, mid);
      scene.add(chairRail);
    }

    // Crown molding cornice at ceiling junction
    const crown = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.16, 0.18, span)),
      mats.plasterWall
    );
    crown.position.set(faceX + dirIn * 0.08, ceilingH - 0.09, mid);
    scene.add(crown);

    const crownGold = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.05, 0.045, span)),
      mats.gold
    );
    crownGold.position.set(faceX + dirIn * 0.032, ceilingH - 0.2, mid);
    scene.add(crownGold);
  };

  addWallTrimSpan(-1, proposalHallZMax, doorZ, galleryWallHeight);
  addWallTrimSpan(1, proposalHallZMax, secretGapMin, galleryWallHeight);
  addWallTrimSpan(1, secretGapMax, doorZ, galleryWallHeight);
  addWallTrimSpan(-1, backWallZ + 0.2, proposalHallZMax, proposalCeilingHeight);
  addWallTrimSpan(1, backWallZ + 0.2, proposalHallZMax, proposalCeilingHeight);

  // Proposal Hall back wall crown + dado + deep plum-navy accent niche behind velvet drapes
  const backCrown = new THREE.Mesh(
    track(new THREE.BoxGeometry(hallWidth, 0.22, 0.18)),
    mats.plasterWall
  );
  backCrown.position.set(0, proposalCeilingHeight - 0.11, backWallZ + 0.28);
  scene.add(backCrown);

  const backSkirt = new THREE.Mesh(
    track(new THREE.BoxGeometry(hallWidth, 0.16, 0.06)),
    mats.gold
  );
  backSkirt.position.set(0, 0.08, backWallZ + 0.24);
  scene.add(backSkirt);

  const propAccentMat = track(
    new THREE.MeshStandardMaterial({ color: '#3b2434', roughness: 0.84 })
  );
  const propBackAccent = new THREE.Mesh(
    track(new THREE.BoxGeometry(8.2, proposalCeilingHeight - 0.5, 0.05)),
    propAccentMat
  );
  propBackAccent.position.set(0, (proposalCeilingHeight - 0.5) / 2 + 0.16, backWallZ + 0.24);
  scene.add(propBackAccent);

  // Instanced recessed wainscoting frame moldings along walls for classical texture without draw-call bloat
  const wainscotBoxes: Array<{ x: number; z: number }> = [];
  for (let z = doorZ - 1.2; z >= backWallZ + 1.4; z -= 2.2) {
    if (z <= foyerZMax && z >= foyerZMin) {
      wainscotBoxes.push({ x: -(innerWallX - 0.044), z });
      if (Math.abs(z - secretDoorZ) > 1.55) {
        wainscotBoxes.push({ x: innerWallX - 0.044, z });
      }
    } else {
      wainscotBoxes.push({ x: -(innerWallX - 0.044), z });
      wainscotBoxes.push({ x: innerWallX - 0.044, z });
    }
  }
  if (wainscotBoxes.length > 0) {
    const panelFrameGeo = track(new THREE.BoxGeometry(0.025, 0.46, 1.38));
    const panelInst = new THREE.InstancedMesh(
      panelFrameGeo,
      mats.gold,
      wainscotBoxes.length
    );
    const dummy = new THREE.Object3D();
    wainscotBoxes.forEach((p, idx) => {
      dummy.position.set(p.x, 0.5, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      panelInst.setMatrixAt(idx, dummy.matrix);
    });
    panelInst.instanceMatrix.needsUpdate = true;
    panelInst.computeBoundingSphere();
    scene.add(panelInst);
  }

  // ============================================================================
  // 4. ARCHWAY PARTITION WALLS + GALLERY TITLE SIGNAGE
  // ============================================================================
  const archHalfWidth = 2.5; // 5.0-unit wide archway (>= 2 units requirement)
  const archHeight = 3.62;
  const wingWidth = innerWallX - archHalfWidth; // 3.92
  const wingCenterX = archHalfWidth + wingWidth / 2; // 4.46

  const buildArchwayPartition = (
    zPos: number,
    ceilingH: number,
    galleryTitle?: { title: string; subtitle: string }
  ) => {
    const partDepth = 0.44;
    const partGroup = new THREE.Group();
    partGroup.position.set(0, 0, zPos);

    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(
        track(new THREE.BoxGeometry(wingWidth, ceilingH, partDepth)),
        mats.plasterWall
      );
      wing.position.set(side * wingCenterX, ceilingH / 2, 0);
      wing.castShadow = !isSoftwareGl;
      wing.receiveShadow = !isSoftwareGl;
      partGroup.add(wing);

      // Gold skirting & chair rail on both faces of wing wall
      const wSkirt = new THREE.Mesh(
        track(new THREE.BoxGeometry(wingWidth, 0.14, partDepth + 0.05)),
        mats.gold
      );
      wSkirt.position.set(side * wingCenterX, 0.07, 0);
      partGroup.add(wSkirt);

      const wDado = new THREE.Mesh(
        track(new THREE.BoxGeometry(wingWidth - 0.1, 0.72, partDepth + 0.035)),
        wainscotingMat
      );
      wDado.position.set(side * wingCenterX, 0.5, 0);
      partGroup.add(wDado);

      // Fluted doorway pilaster & brass base/capital
      const pilaster = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.28, archHeight, partDepth + 0.14)),
        alabasterMat
      );
      pilaster.position.set(side * (archHalfWidth + 0.14), archHeight / 2, 0);
      pilaster.castShadow = !isSoftwareGl;
      partGroup.add(pilaster);

      const cap = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.38, 0.14, partDepth + 0.22)),
        mats.gold
      );
      cap.position.set(side * (archHalfWidth + 0.14), archHeight - 0.07, 0);
      partGroup.add(cap);

      const plinth = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.36, 0.18, partDepth + 0.2)),
        mats.gold
      );
      plinth.position.set(side * (archHalfWidth + 0.14), 0.09, 0);
      partGroup.add(plinth);
    });

    // Archway lintel spandrel
    const lintelH = ceilingH - archHeight;
    if (lintelH > 0.05) {
      const lintel = new THREE.Mesh(
        track(new THREE.BoxGeometry(archHalfWidth * 2 + 0.56, lintelH, partDepth)),
        mats.plasterWall
      );
      lintel.position.set(0, archHeight + lintelH / 2, 0);
      partGroup.add(lintel);
    }

    // Gold architrave beam above opening
    const archBeam = new THREE.Mesh(
      track(new THREE.BoxGeometry(archHalfWidth * 2 + 0.64, 0.12, partDepth + 0.16)),
      mats.gold
    );
    archBeam.position.set(0, archHeight + 0.04, 0);
    partGroup.add(archBeam);

    // Elegant serif Gallery Title plaque mounted right over the entrance archway
    if (galleryTitle) {
      const titleTex = track(
        createGalleryTitleTexture(galleryTitle.title, galleryTitle.subtitle)
      );
      titleTex.anisotropy = Math.min(maxAnisotropy, 8);
      const titlePlaque = new THREE.Mesh(
        track(new THREE.PlaneGeometry(2.85, 0.7)),
        track(new THREE.MeshBasicMaterial({ map: titleTex, transparent: true }))
      );
      titlePlaque.position.set(0, archHeight + 0.54, partDepth / 2 + 0.035);
      partGroup.add(titlePlaque);
    }

    scene.add(partGroup);

    // Register partition wing walls as smooth collision obstacles (leaving wide 5m arch open)
    addObstacle(-(hallWidth / 2), -(archHalfWidth - 0.35), zPos - 0.45, zPos + 0.45);
    addObstacle(archHalfWidth - 0.35, hallWidth / 2, zPos - 0.45, zPos + 0.45);
  };

  // Entrance -> Gallery 0 archway, Gallery i -> Gallery i+1 archways, Final Gallery -> Proposal Hall archway
  galleryLayouts.forEach((gl) => {
    buildArchwayPartition(gl.zMax, galleryWallHeight, {
      title: gl.title,
      subtitle: gl.subtitle,
    });
  });

  // Grand archway into Proposal Hall (steps up from 4.6m to 6.0m inside!)
  buildArchwayPartition(proposalHallZMax, proposalCeilingHeight, {
    title: 'Proposal Hall',
    subtitle: 'SANCTUARY',
  });

  // ============================================================================
  // 5. CEILINGS (Coffered Panels + Gallery Skylight Strips + Star Ceiling Support)
  // ============================================================================
  const roomRanges: Record<RoomId, { zMin: number; zMax: number }> = {
    foyer: { zMin: foyerZMin, zMax: foyerZMax },
    gallery: { zMin: galleriesZMin, zMax: galleriesZMax },
    sanctuary: { zMin: backWallZ, zMax: proposalHallZMax },
  };
  const roomCeilingGroups = new Map<RoomId, THREE.Group>();

  // Foyer Ceiling + Entrance Statement Chandelier #1
  const foyerCeilGrp = new THREE.Group();
  const foyerCeilingPlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(hallWidth, foyerZMax - foyerZMin)),
    ceilingMat
  );
  foyerCeilingPlane.rotation.x = Math.PI / 2;
  foyerCeilingPlane.position.set(0, galleryWallHeight, foyerMidZ);
  foyerCeilGrp.add(foyerCeilingPlane);

  const foyerCofferTrim = new THREE.Mesh(
    track(new THREE.BoxGeometry(6.8, 0.1, 4.2)),
    cofferBeamMat
  );
  foyerCofferTrim.position.set(0, galleryWallHeight - 0.05, foyerMidZ);
  foyerCeilGrp.add(foyerCofferTrim);

  const entranceChandelier = buildStatementChandelier(0.95, mats, track);
  entranceChandelier.position.set(0, galleryWallHeight, foyerMidZ);
  foyerCeilGrp.add(entranceChandelier);
  scene.add(foyerCeilGrp);
  roomCeilingGroups.set('foyer', foyerCeilGrp);

  // Galleries Ceiling (Coffered Beams + Skylight Daylight Strips)
  const galleryCeilGrp = new THREE.Group();
  const galleryCeilingBase = new THREE.Mesh(
    track(new THREE.PlaneGeometry(hallWidth, galleriesSpan)),
    ceilingMat
  );
  galleryCeilingBase.rotation.x = Math.PI / 2;
  galleryCeilingBase.position.set(0, galleryWallHeight, (galleriesZMin + galleriesZMax) / 2);
  galleryCeilGrp.add(galleryCeilingBase);

  const sunbeamDustAnchors: Array<{ x: number; z: number; spanZ: number }> = [];
  const trackRailGeo = track(new THREE.BoxGeometry(0.06, 0.04, 1));
  galleryLayouts.forEach((gl) => {
    const skyLen = gl.length * 0.58;
    const skyW = 2.6;

    // Gold recessed skylight coffer frame
    const skyFrame = new THREE.Mesh(
      track(new THREE.BoxGeometry(skyW + 0.24, 0.09, skyLen + 0.24)),
      mats.gold
    );
    skyFrame.position.set(0, galleryWallHeight - 0.045, gl.zMid);
    galleryCeilGrp.add(skyFrame);

    // Crisp daylight skylight diffuser strip
    const skyStrip = new THREE.Mesh(
      track(new THREE.PlaneGeometry(skyW, skyLen)),
      skylightMat
    );
    skyStrip.rotation.x = Math.PI / 2;
    skyStrip.position.set(0, galleryWallHeight - 0.095, gl.zMid);
    galleryCeilGrp.add(skyStrip);

    // Cross coffer beams bracketing each skylight
    [-skyLen / 2 - 0.55, skyLen / 2 + 0.55].forEach((dz) => {
      const beam = new THREE.Mesh(
        track(new THREE.BoxGeometry(hallWidth - 0.4, 0.16, 0.28)),
        cofferBeamMat
      );
      beam.position.set(0, galleryWallHeight - 0.08, gl.zMid + dz);
      galleryCeilGrp.add(beam);
    });

    // Twin parallel track lighting rails along each gallery wall
    [-4.35, 4.35].forEach((tx) => {
      const rail = new THREE.Mesh(trackRailGeo, trackHousingMat);
      rail.scale.set(1, 1, gl.length - 1.2);
      rail.position.set(tx, galleryWallHeight - 0.34, gl.zMid);
      galleryCeilGrp.add(rail);
    });

    // Warm gallery fill light (1 lightweight PointLight per gallery)
    const gLight = new THREE.PointLight('#fff1dc', 0.62, 14, 1.7);
    gLight.position.set(0, galleryWallHeight - 0.55, gl.zMid);
    scene.add(gLight);
    mirrorCeilingLights.push(new THREE.Vector3(0, galleryWallHeight - 0.55, gl.zMid));

    sunbeamDustAnchors.push({ x: 0, z: gl.zMid, spanZ: skyLen });
  });
  scene.add(galleryCeilGrp);
  roomCeilingGroups.set('gallery', galleryCeilGrp);

  // Proposal Hall Grand Ceiling (6.0m high) + Skylight Medallion + Statement Chandelier #2
  const sanctCeilGrp = new THREE.Group();
  const sanctCeilingPlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(hallWidth, proposalHallLen)),
    ceilingMat
  );
  sanctCeilingPlane.rotation.x = Math.PI / 2;
  sanctCeilingPlane.position.set(0, proposalCeilingHeight, proposalHallMidZ);
  sanctCeilGrp.add(sanctCeilingPlane);

  const cofferRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(2.65, 0.09, 10, 40)),
    mats.gold
  );
  cofferRing.rotation.x = Math.PI / 2;
  cofferRing.position.set(0, proposalCeilingHeight - 0.06, daisCenterZ);
  sanctCeilGrp.add(cofferRing);

  const proposalChandelier = buildStatementChandelier(1.18, mats, track);
  proposalChandelier.position.set(0, proposalCeilingHeight, daisCenterZ);
  sanctCeilGrp.add(proposalChandelier);
  scene.add(sanctCeilGrp);
  roomCeilingGroups.set('sanctuary', sanctCeilGrp);

  // Entrance & Proposal warm point lights
  const foyerLight = new THREE.PointLight('#ffebd2', 0.72, 13, 1.7);
  foyerLight.position.set(0, galleryWallHeight - 0.75, foyerMidZ);
  scene.add(foyerLight);
  mirrorCeilingLights.push(new THREE.Vector3(0, galleryWallHeight - 0.75, foyerMidZ));

  const proposalMainLight = new THREE.PointLight('#ffead2', 0.78, 15, 1.6);
  proposalMainLight.position.set(0, proposalCeilingHeight - 1.25, daisCenterZ);
  scene.add(proposalMainLight);
  mirrorCeilingLights.push(new THREE.Vector3(0, proposalCeilingHeight - 1.25, daisCenterZ));

  // ============================================================================
  // 6. MUSEUM FURNITURE, PROPS & ARCHITECTURAL DETAILS
  // ============================================================================
  // Entrance Hall: Reception Desk + Guest Book + "{YourName} & {PartnerName}" Brass Nameplate
  const receptionDesk = buildReceptionDesk(mats, maxAnisotropy, track, !isSoftwareGl);
  receptionDesk.position.set(-4.05, 0, foyerMidZ + 0.55);
  receptionDesk.rotation.y = 0.24;
  scene.add(receptionDesk);
  addObstacle(-5.45, -2.55, foyerMidZ - 0.35, foyerMidZ + 1.45);

  // Brass Couple Nameplate mounted cleanly on the left entrance pier facing incoming visitors
  let nameplateCanvas = document.createElement('canvas');
  void nameplateCanvas;
  let nameplateTex = track(createBrassNameplateTexture('Partner 1', 'Partner 2'));
  nameplateTex.anisotropy = Math.min(maxAnisotropy, 8);
  const nameplateMat = track(new THREE.MeshBasicMaterial({ map: nameplateTex }));
  const nameplateBack = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.15, 0.68, 0.06)),
    mats.gold
  );
  nameplateBack.position.set(-4.46, 1.72, foyerZMin + 0.27);
  scene.add(nameplateBack);

  const nameplateFace = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2.02, 0.58)),
    nameplateMat
  );
  nameplateFace.position.set(-4.46, 1.72, foyerZMin + 0.31);
  scene.add(nameplateFace);

  // Entrance Hall Marble Plinth with Flower Vase (balancing right side away from Secret Door at z=10.35)
  const foyerPlinth = buildMarblePlinthWithSculpture('vase', mats, track, !isSoftwareGl);
  foyerPlinth.position.set(4.35, 0, foyerZMax - 1.25);
  scene.add(foyerPlinth);
  addObstacle(3.85, 4.85, foyerZMax - 1.75, foyerZMax - 0.75);

  // Tall potted plants in Entrance Hall corners
  [
    [-5.55, foyerZMax - 0.95, true],
    [5.55, foyerZMax - 0.95, true],
    [-5.55, foyerZMin + 0.95, false],
  ].forEach(([px, pz, flowers]) => {
    const p = buildTallPottedPlant(Boolean(flowers), mats, track, !isSoftwareGl);
    p.position.set(Number(px), 0, Number(pz));
    scene.add(p);
  });

  // Galleries: Cushioned Center Bench + Marble Plinths + Glass Display Cases + Velvet Stanchions + Plants
  const ropeSpans: Array<[THREE.Vector3, THREE.Vector3]> = [];
  const sculptureCycle: Array<'vase' | 'heart' | 'rings'> = ['heart', 'vase', 'rings', 'vase'];

  galleryLayouts.forEach((gl, gIdx) => {
    // Long cushioned bench in center of each gallery (oriented along Z for generous side aisles)
    const bench = buildCushionedBench(2.15, mats, track, !isSoftwareGl);
    bench.position.set(0, 0, gl.zMid);
    bench.rotation.y = Math.PI / 2;
    scene.add(bench);
    addObstacle(-0.55, 0.55, gl.zMid - 1.25, gl.zMid + 1.25);

    // Marble plinth near entrance corner of gallery
    const plinth = buildMarblePlinthWithSculpture(
      sculptureCycle[gIdx % sculptureCycle.length],
      mats,
      track,
      !isSoftwareGl
    );
    const plinthX = gl.focalSide * 3.85;
    const plinthZ = gl.zMax - 1.15;
    plinth.position.set(plinthX, 0, plinthZ);
    scene.add(plinth);
    addObstacle(plinthX - 0.48, plinthX + 0.48, plinthZ - 0.48, plinthZ + 0.48);

    // Glass display case (vitrine) for love letter / keepsakes in galleries
    if (gIdx === 0 || gIdx === 2 || gIdx === 3) {
      const vitrine = buildGlassDisplayCase(
        gIdx === 0 ? 'letter' : 'keepsake',
        mats,
        track,
        !isSoftwareGl
      );
      const vitX = -gl.focalSide * 3.85;
      const vitZ = gl.zMin + 1.25;
      vitrine.position.set(vitX, 0, vitZ);
      scene.add(vitrine);
      addObstacle(vitX - 0.52, vitX + 0.52, vitZ - 0.48, vitZ + 0.48);
    }

    // Velvet rope stanchions framing the Hero focal wall cleanly
    const stX = gl.focalSide * (innerWallX - 1.18);
    const p1 = new THREE.Vector3(stX, 0, gl.zMid + 1.58);
    const p2 = new THREE.Vector3(stX, 0, gl.zMid);
    const p3 = new THREE.Vector3(stX, 0, gl.zMid - 1.58);
    ropeSpans.push([p1, p2], [p2, p3]);
    addObstacle(stX - 0.25, stX + 0.25, gl.zMid - 1.72, gl.zMid + 1.72);

    // Tall corner potted plants
    const plantA = buildTallPottedPlant(gIdx % 2 === 0, mats, track, !isSoftwareGl);
    plantA.position.set(-5.55, 0, gl.zMax - 0.95);
    scene.add(plantA);

    const plantB = buildTallPottedPlant(gIdx % 2 === 1, mats, track, !isSoftwareGl);
    plantB.position.set(5.55, 0, gl.zMin + 0.95);
    scene.add(plantB);
  });

  if (ropeSpans.length > 0) {
    const stanchionGroup = buildVelvetStanchions(ropeSpans, mats, track);
    scene.add(stanchionGroup);
  }

  // Proposal Hall: Circular Marble Dais, Curved Velvet Drapes, Front Cushioned Bench, Sculptures & Plants
  const marbleDais = buildCircularMarbleDais(daisCenterZ, mats, track, !isSoftwareGl);
  scene.add(marbleDais);

  const velvetDrapes = buildVelvetDrapes(
    2.25,
    backWallZ,
    proposalCeilingHeight,
    mats,
    track
  );
  scene.add(velvetDrapes);

  const proposalBench = buildCushionedBench(2.4, mats, track, !isSoftwareGl);
  proposalBench.position.set(0, 0, proposalZ - 2.25);
  scene.add(proposalBench);
  addObstacle(-1.35, 1.35, proposalZ - 2.75, proposalZ - 1.75);

  const sanctPlinthL = buildMarblePlinthWithSculpture('rings', mats, track, !isSoftwareGl);
  sanctPlinthL.position.set(-4.75, 0, proposalZ - 0.7);
  scene.add(sanctPlinthL);
  addObstacle(-5.25, -4.25, proposalZ - 1.2, proposalZ - 0.2);

  const sanctPlinthR = buildMarblePlinthWithSculpture('vase', mats, track, !isSoftwareGl);
  sanctPlinthR.position.set(4.75, 0, proposalZ - 0.7);
  scene.add(sanctPlinthR);
  addObstacle(4.25, 5.25, proposalZ - 1.2, proposalZ - 0.2);

  [
    [-5.45, backWallZ + 1.25, true],
    [5.45, backWallZ + 1.25, true],
    [-5.45, proposalZ + 3.05, false],
    [5.45, proposalZ + 3.05, false],
  ].forEach(([px, pz, flowers]) => {
    const p = buildTallPottedPlant(Boolean(flowers), mats, track, !isSoftwareGl);
    p.position.set(Number(px), 0, Number(pz));
    scene.add(p);
  });

  // ============================================================================
  // 7. CLASSICAL ALABASTER MUSEUM ENTRANCE FACADE ({MuseumTitle} + Double Doors)
  // ============================================================================
  const facadeGroup = new THREE.Group();
  facadeGroup.position.set(0, 0, doorZ);
  scene.add(facadeGroup);

  const leftWingWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.2, galleryWallHeight + 0.4, 0.5)),
    alabasterMat
  );
  leftWingWall.position.set(-4.05, (galleryWallHeight + 0.4) / 2, 0);
  facadeGroup.add(leftWingWall);

  const rightWingWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.2, galleryWallHeight + 0.4, 0.5)),
    alabasterMat
  );
  rightWingWall.position.set(4.05, (galleryWallHeight + 0.4) / 2, 0);
  facadeGroup.add(rightWingWall);

  const facadeLintel = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.2, 1.55, 0.55)),
    alabasterMat
  );
  facadeLintel.position.set(0, 3.85, 0);
  facadeGroup.add(facadeLintel);

  const pediment = new THREE.Mesh(
    track(new THREE.BoxGeometry(13.8, 0.45, 0.85)),
    alabasterMat
  );
  pediment.position.set(0, galleryWallHeight + 0.45, 0.08);
  facadeGroup.add(pediment);

  [-1.9, 1.9].forEach((cx) => {
    const col = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.18, 0.21, 3.4, 16)),
      alabasterMat
    );
    col.position.set(cx, 1.7, 0.38);
    facadeGroup.add(col);
  });

  let signTex = track(createFacadeSignTexture(museumTitle));
  signTex.anisotropy = Math.min(maxAnisotropy, 8);
  const signMat = track(new THREE.MeshBasicMaterial({ map: signTex }));
  const signMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2.9, 0.68)),
    signMat
  );
  signMesh.position.set(0, 3.72, 0.31);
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
      mats.gold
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

  const introSpillLight = new THREE.PointLight('#ffdfaa', 0.0, 12, 1.5);
  introSpillLight.position.set(0, 2.35, doorZ - 1.1);
  scene.add(introSpillLight);

  let danceSpotLight: THREE.SpotLight | null = null;
  if (!isSoftwareGl) {
    danceSpotLight = new THREE.SpotLight('#ffe4c4', 0.0, 12.5, Math.PI * 0.24, 0.85, 1.35);
    danceSpotLight.position.set(danceCenter.x, proposalCeilingHeight - 0.45, danceCenter.z);
    danceSpotLight.target.position.set(danceCenter.x, 0.85, danceCenter.z);
    scene.add(danceSpotLight);
    scene.add(danceSpotLight.target);
  }

  // ============================================================================
  // 8. CURATED GALLERY HANG + HERO ACCENT WALLS + LAZY PHOTO LOADER + PLAQUES
  // ============================================================================
  const texLoader = new THREE.TextureLoader();
  texLoader.setCrossOrigin('anonymous');

  const exhibitStops: ExhibitStop[] = [];
  const frameTargets: FrameTargetInfo[] = [];
  const frameGlowMats: THREE.MeshBasicMaterial[] = [];
  const lazyTasks: LazyFrameTask[] = [];
  const loadedGalleries = new Set<number>();

  // Shared unit 1x1 geometries so dynamic aspect-ratio sizing does zero buffer allocation
  const unitBoxGeo = track(new THREE.BoxGeometry(1, 1, 1));
  const unitPlaneGeo = track(new THREE.PlaneGeometry(1, 1));
  const spotCanGeo = track(new THREE.CylinderGeometry(0.042, 0.058, 0.14, 10));

  const frameShadowTex = track(createFrameWallShadowTexture());
  const frameShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: frameShadowTex,
      transparent: true,
      depthWrite: false,
    })
  );
  const spotBeamTex = track(createSpotBeamTexture());
  const spotBeamMat = track(
    new THREE.MeshBasicMaterial({
      map: spotBeamTex,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  const proximityGlowLight = new THREE.PointLight('#ffdfaa', 0, 4.8, 1.5);
  scene.add(proximityGlowLight);

  const trackCanPositions: Array<{ x: number; y: number; z: number; aimX: number; aimY: number }> = [];

  galleryLayouts.forEach((gl) => {
    const accentMat = track(
      new THREE.MeshStandardMaterial({
        color: gl.accentColor,
        roughness: 0.86,
        metalness: 0.02,
      })
    );

    // Deep accent wall behind the Hero painting + subtle gold molding perimeter
    const accentW = gl.length - 1.2;
    const accentH = galleryWallHeight - 1.28; // sits cleanly between wainscoting (0.89) and crown (4.35)
    const accentWallX = gl.focalSide * (innerWallX - 0.022);
    const accentPanel = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.035, accentH, accentW)),
      accentMat
    );
    accentPanel.position.set(accentWallX, 0.92 + accentH / 2, gl.zMid);
    accentPanel.receiveShadow = !isSoftwareGl;
    scene.add(accentPanel);

    // Elegant serif Gallery Title frieze on the accent wall above the hero painting
    const wallTitleTex = track(createGalleryTitleTexture(gl.title, gl.subtitle));
    wallTitleTex.anisotropy = Math.min(maxAnisotropy, 8);
    const wallTitle = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.5, 0.6)),
      track(new THREE.MeshBasicMaterial({ map: wallTitleTex, transparent: true }))
    );
    wallTitle.rotation.y = gl.focalSide === -1 ? Math.PI / 2 : -Math.PI / 2;
    wallTitle.position.set(
      gl.focalSide * (innerWallX - 0.055),
      3.18,
      gl.zMid
    );
    scene.add(wallTitle);

    // Compute curated placement specs for every photo in this gallery (exact album order!)
    interface SlotSpec {
      mem: MemoryRecord;
      globalIdx: number;
      wallSide: -1 | 1;
      z: number;
      y: number;
      maxW: number;
      maxH: number;
      isHero: boolean;
    }

    const specs: SlotSpec[] = [];
    if (gl.slice.length > 0) {
      // First memory in gallery -> Hero frame on focal accent wall
      specs.push({
        mem: gl.slice[0],
        globalIdx: gl.startGlobalIdx,
        wallSide: gl.focalSide,
        z: gl.zMid,
        y: 1.54,
        maxW: 2.38,
        maxH: 1.58,
        isHero: true,
      });

      const comp = gl.slice.slice(1);
      const compSide = (-gl.focalSide) as -1 | 1;
      const r = comp.length;

      if (r === 1) {
        specs.push({
          mem: comp[0],
          globalIdx: gl.startGlobalIdx + 1,
          wallSide: compSide,
          z: gl.zMid,
          y: 1.52,
          maxW: 1.85,
          maxH: 1.28,
          isHero: false,
        });
      } else if (r === 2) {
        // Balanced Pair
        const offsets = [1.85, -1.85];
        comp.forEach((m, i) => {
          specs.push({
            mem: m,
            globalIdx: gl.startGlobalIdx + 1 + i,
            wallSide: compSide,
            z: gl.zMid + offsets[i],
            y: 1.52,
            maxW: 1.56,
            maxH: 1.14,
            isHero: false,
          });
        });
      } else if (r === 3) {
        // Symmetrical Triptych
        const offsets = [2.8, 0, -2.8];
        comp.forEach((m, i) => {
          specs.push({
            mem: m,
            globalIdx: gl.startGlobalIdx + 1 + i,
            wallSide: compSide,
            z: gl.zMid + offsets[i],
            y: 1.52,
            maxW: 1.46,
            maxH: 1.08,
            isHero: false,
          });
        });
      } else if (r >= 4) {
        // Salon-style Cluster (2-tier balanced grid)
        const cols = Math.ceil(r / 2);
        const colSpacing = 2.95;
        const zStart = gl.zMid + ((cols - 1) * colSpacing) / 2;
        comp.forEach((m, i) => {
          const col = Math.floor(i / 2);
          const isLastSolo = i === r - 1 && r % 2 === 1;
          const row = i % 2; // 0 = upper, 1 = lower
          specs.push({
            mem: m,
            globalIdx: gl.startGlobalIdx + 1 + i,
            wallSide: compSide,
            z: zStart - col * colSpacing,
            y: isLastSolo ? 1.52 : row === 0 ? 2.02 : 1.08,
            maxW: 1.32,
            maxH: isLastSolo ? 1.04 : 0.76,
            isHero: false,
          });
        });
      }
    }

    specs.forEach((sp) => {
      const inward = -sp.wallSide; // +1 for West wall, -1 for East wall
      const frameYaw = sp.wallSide === -1 ? Math.PI / 2 : -Math.PI / 2;
      const wallFaceX = sp.wallSide * (innerWallX - (sp.isHero ? 0.05 : 0.02));
      const mountX = wallFaceX + inward * 0.055;

      // Soft track-spot warm beam wash behind the frame
      const beamDecal = new THREE.Mesh(unitPlaneGeo, spotBeamMat);
      beamDecal.scale.set(sp.maxW + 1.25, sp.maxH + 1.65, 1);
      beamDecal.position.set(wallFaceX + inward * 0.015, sp.y + 0.16, sp.z);
      beamDecal.rotation.y = frameYaw;
      scene.add(beamDecal);

      // Soft contact shadow directly behind the frame
      const wallShadow = new THREE.Mesh(unitPlaneGeo, frameShadowMat);
      wallShadow.scale.set(sp.maxW + 0.45, sp.maxH + 0.45, 1);
      wallShadow.position.set(wallFaceX + inward * 0.022, sp.y - 0.03, sp.z);
      wallShadow.rotation.y = frameYaw;
      scene.add(wallShadow);

      const frameGroup = new THREE.Group();
      frameGroup.position.set(mountX, sp.y, sp.z);
      frameGroup.rotation.y = frameYaw;
      scene.add(frameGroup);

      const matPad = sp.isHero ? 0.095 : 0.075;
      const framePad = sp.isHero ? 0.068 : 0.054;
      const initPhotoW = sp.maxW * 0.92;
      const initPhotoH = sp.maxH * 0.92;

      const haloMat = track(
        new THREE.MeshBasicMaterial({
          color: '#ffdf9e',
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const haloMesh = new THREE.Mesh(unitPlaneGeo, haloMat);
      haloMesh.scale.set(initPhotoW + 0.44, initPhotoH + 0.44, 1);
      haloMesh.position.z = -0.008;
      frameGroup.add(haloMesh);
      frameGlowMats[sp.globalIdx] = haloMat;

      const borderMat = sp.isHero || sp.globalIdx % 2 === 0 ? mats.gold : mats.oak;
      const outerFrame = new THREE.Mesh(unitBoxGeo, borderMat);
      outerFrame.scale.set(
        initPhotoW + (matPad + framePad) * 2,
        initPhotoH + (matPad + framePad) * 2,
        0.075
      );
      outerFrame.castShadow = !isSoftwareGl;
      outerFrame.userData.memoryIndex = sp.globalIdx;
      outerFrame.layers.enable(1);
      frameGroup.add(outerFrame);

      const matte = new THREE.Mesh(unitPlaneGeo, whiteMatteMat);
      matte.scale.set(initPhotoW + matPad * 2, initPhotoH + matPad * 2, 1);
      matte.position.z = 0.042;
      matte.userData.memoryIndex = sp.globalIdx;
      matte.layers.enable(1);
      frameGroup.add(matte);

      const fallbackTex = track(createFallbackMemoryTexture(sp.mem.title, sp.mem.date));
      const photoMat = track(new THREE.MeshBasicMaterial({ map: fallbackTex }));
      const photoMesh = new THREE.Mesh(unitPlaneGeo, photoMat);
      photoMesh.scale.set(initPhotoW, initPhotoH, 1);
      photoMesh.position.z = 0.048;
      photoMesh.userData.memoryIndex = sp.globalIdx;
      photoMesh.layers.enable(1);
      frameGroup.add(photoMesh);

      // Picture-rail light bar mounted cleanly above frame
      const bar = new THREE.Mesh(unitBoxGeo, mats.gold);
      bar.scale.set(Math.min(0.85, initPhotoW * 0.42), 0.032, 0.055);
      bar.position.set(0, initPhotoH / 2 + matPad + framePad + 0.14, 0.14);
      frameGroup.add(bar);

      // Museum label plaque mounted beside the painting (never overlapping!)
      const placardStyle = sp.isHero ? 'gold' : 'white';
      const placardTex = track(
        createPlacardTexture(
          sp.mem.title,
          sp.mem.date,
          sp.mem.caption || '',
          sp.globalIdx + 1,
          placardStyle
        )
      );
      placardTex.anisotropy = Math.min(maxAnisotropy, 8);
      const placard = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.46, 0.29)),
        track(new THREE.MeshBasicMaterial({ map: placardTex }))
      );
      const placardZ =
        sp.z + sp.wallSide * (initPhotoW / 2 + matPad + framePad + 0.36);
      const placardY = Math.max(1.06, sp.y - 0.12);
      placard.position.set(wallFaceX + inward * 0.03, placardY, placardZ);
      placard.rotation.y = frameYaw;
      placard.userData.memoryIndex = sp.globalIdx;
      placard.layers.enable(1);
      scene.add(placard);

      // Track spotlight can aimed from ceiling track rail toward this frame
      trackCanPositions.push({
        x: sp.wallSide * 4.35,
        y: galleryWallHeight - 0.42,
        z: sp.z,
        aimX: mountX,
        aimY: sp.y,
      });

      const walkDistFromWall = sp.isHero ? 2.75 : 2.35;
      const walkPos = new THREE.Vector3(
        sp.wallSide * (innerWallX - walkDistFromWall),
        0,
        sp.z
      );
      const framePos = new THREE.Vector3(mountX, sp.y, sp.z);

      exhibitStops[sp.globalIdx] = {
        index: sp.globalIdx,
        galleryIndex: gl.index,
        memory: sp.mem,
        walkPos,
        walkYaw: frameYaw,
        framePos,
      };
      frameTargets[sp.globalIdx] = {
        memoryId: sp.mem.id,
        index: sp.globalIdx,
        galleryIndex: gl.index,
        pos: framePos,
      };

      lazyTasks.push({
        galleryIndex: gl.index,
        url: getMemoryPhotoUrl(sp.mem.image_path),
        photoMat,
        photoMesh,
        matte,
        outerFrame,
        wallShadow,
        haloMesh,
        bar,
        placard,
        maxW: sp.maxW,
        maxH: sp.maxH,
        matPad,
        framePad,
        wallSide: sp.wallSide,
        frameZ: sp.z,
        frameY: sp.y,
        loaded: false,
      });
    });
  });

  // Instanced track spotlight cans along ceiling rails
  if (trackCanPositions.length > 0) {
    const canInst = new THREE.InstancedMesh(
      spotCanGeo,
      trackHousingMat,
      trackCanPositions.length
    );
    const dummy = new THREE.Object3D();
    const targetVec = new THREE.Vector3();
    trackCanPositions.forEach((tc, idx) => {
      dummy.position.set(tc.x, tc.y, tc.z);
      targetVec.set(tc.aimX, tc.aimY, tc.z);
      dummy.lookAt(targetVec);
      dummy.rotateX(Math.PI / 2);
      dummy.updateMatrix();
      canInst.setMatrixAt(idx, dummy.matrix);
    });
    canInst.instanceMatrix.needsUpdate = true;
    canInst.computeBoundingSphere();
    scene.add(canInst);
  }

  // Per-gallery lazy texture loader with aspect-ratio fitting
  const loadGalleryPhotos = (galleryIndex: number) => {
    if (loadedGalleries.has(galleryIndex)) return;
    loadedGalleries.add(galleryIndex);

    for (const task of lazyTasks) {
      if (task.galleryIndex !== galleryIndex || task.loaded || !task.url) continue;
      task.loaded = true;
      texLoader.load(
        task.url,
        (loadedTex) => {
          loadedTex.colorSpace = THREE.SRGBColorSpace;
          loadedTex.anisotropy = Math.min(maxAnisotropy, 8);
          loadedTex.generateMipmaps = true;
          loadedTex.minFilter = THREE.LinearMipmapLinearFilter;
          loadedTex.magFilter = THREE.LinearFilter;
          loadedTex.needsUpdate = true;

          // Fit exact aspect ratio inside frame slot without stretching or cropping
          const img = loadedTex.image as { width?: number; height?: number } | undefined;
          const imgW = img?.width || 4;
          const imgH = img?.height || 3;
          const aspect = THREE.MathUtils.clamp(imgW / Math.max(1, imgH), 0.55, 1.85);

          let photoW = task.maxW;
          let photoH = photoW / aspect;
          if (photoH > task.maxH) {
            photoH = task.maxH;
            photoW = photoH * aspect;
          }

          const matW = photoW + task.matPad * 2;
          const matH = photoH + task.matPad * 2;
          const outW = matW + task.framePad * 2;
          const outH = matH + task.framePad * 2;

          task.photoMesh.scale.set(photoW, photoH, 1);
          task.matte.scale.set(matW, matH, 1);
          task.outerFrame.scale.set(outW, outH, 0.075);
          task.wallShadow.scale.set(outW + 0.36, outH + 0.36, 1);
          task.haloMesh.scale.set(outW + 0.32, outH + 0.32, 1);
          task.bar.scale.set(Math.min(0.85, photoW * 0.42), 0.032, 0.055);
          task.bar.position.set(0, outH / 2 + 0.09, 0.14);

          task.placard.position.z =
            task.frameZ + task.wallSide * (outW / 2 + 0.32);

          task.photoMat.map = loadedTex;
          task.photoMat.needsUpdate = true;
          disposables.push(loadedTex);
        },
        undefined,
        () => {
          // Keep archival fallback texture cleanly if remote photo fails
        }
      );
    }
  };

  const loadAllGalleryPhotos = () => {
    for (let g = 0; g < numGalleries; g++) {
      loadGalleryPhotos(g);
    }
  };

  // Preload Gallery 0 immediately so the first gallery is sharp upon entry
  loadGalleryPhotos(0);

  // ============================================================================
  // 9. PROPOSAL SCREEN + ROMANTIC UPGRADES + SUNBEAM DUST PARTICLES
  // ============================================================================
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 1024;
  screenCanvas.height = 540;
  const screenTex = track(new THREE.CanvasTexture(screenCanvas));
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = Math.min(maxAnisotropy, 8);

  const screenBorder = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.32, 2.84, 0.12)),
    mats.gold
  );
  screenBorder.position.set(0, 2.26, backWallZ + 0.28);
  scene.add(screenBorder);

  const proposalScreenMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(4.98, 2.56)),
    track(new THREE.MeshBasicMaterial({ map: screenTex }))
  );
  proposalScreenMesh.position.set(0, 2.26, backWallZ + 0.36);
  proposalScreenMesh.userData.isProposalScreen = true;
  proposalScreenMesh.layers.enable(1);
  scene.add(proposalScreenMesh);

  const proposalRevealCurtains = buildProposalRevealCurtains(2.26, backWallZ, mats, track);
  scene.add(proposalRevealCurtains.group);
  let proposalCurtainProgress = 0;

  const mirrorProposalScreen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(4.98, 2.56)),
    track(
      new THREE.MeshBasicMaterial({
        map: screenTex,
        color: '#dfd5d8',
        side: THREE.DoubleSide,
      })
    )
  );
  mirrorProposalScreen.position.set(0, -2.26, backWallZ + 0.36);
  mirrorProposalScreen.scale.y = -1;
  reflectionGroup.add(mirrorProposalScreen);

  const sharedRoseGeo = createSculptedRoseGeometry(track);
  const heartGeo = track(createHeartGeometry());

  const flowerTunnel = buildFlowerTunnel(scene, proposalZ, sharedRoseGeo, track);
  const hangingOrnaments = buildHangingOrnaments(
    scene,
    galleryLayouts.map((gl) => gl.zMid),
    proposalZ,
    backWallZ,
    galleryWallHeight,
    proposalCeilingHeight,
    sharedRoseGeo,
    heartGeo,
    track
  );
  const nameNeonSign = buildNameNeonSign(
    scene,
    backWallZ,
    maxAnisotropy,
    mats.gold,
    track,
    4.32
  );
  reflectionGroup.add(nameNeonSign.mirrorMesh);

  // Instanced mirrored warm light reflections under y=0 (marble halls)
  const allMirrorLightPts = [
    ...mirrorCeilingLights,
    ...flowerTunnel.fairyMirrorPositions,
  ];
  if (allMirrorLightPts.length > 0) {
    const mirrorOrbGeo = track(new THREE.SphereGeometry(0.14, 7, 7));
    const mirrorOrbMat = track(new THREE.MeshBasicMaterial({ color: '#ffd9b8' }));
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
  void mirrorGoldMat;

  // Sunbeam Dust Particles in Gallery Skylights (1 lightweight Points draw call)
  const dustCount = 180;
  const dustPos = new Float32Array(dustCount * 3);
  const dustBase = new Float32Array(dustCount * 3);
  const dustPhase = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    const anchor = sunbeamDustAnchors[i % Math.max(1, sunbeamDustAnchors.length)] || {
      x: 0,
      z: 0,
      spanZ: 5,
    };
    const bx = anchor.x + (Math.random() - 0.5) * 3.4;
    const by = 0.65 + Math.random() * 3.4;
    const bz = anchor.z + (Math.random() - 0.5) * anchor.spanZ;
    dustBase[i * 3] = bx;
    dustBase[i * 3 + 1] = by;
    dustBase[i * 3 + 2] = bz;
    dustPos[i * 3] = bx;
    dustPos[i * 3 + 1] = by;
    dustPos[i * 3 + 2] = bz;
    dustPhase[i] = Math.random() * Math.PI * 2;
  }
  const dustGeo = track(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = track(
    new THREE.PointsMaterial({
      color: '#fff3d6',
      size: 0.042,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  // Round warm floor glow & twinkling fairy lights around the ballroom dance dais
  const danceGlowCanvas = document.createElement('canvas');
  danceGlowCanvas.width = 256;
  danceGlowCanvas.height = 256;
  const dCtx = danceGlowCanvas.getContext('2d');
  if (dCtx) {
    const grad = dCtx.createRadialGradient(128, 128, 10, 128, 128, 126);
    grad.addColorStop(0, 'rgba(255, 224, 178, 0.72)');
    grad.addColorStop(0.45, 'rgba(246, 182, 200, 0.36)');
    grad.addColorStop(0.78, 'rgba(220, 168, 92, 0.14)');
    grad.addColorStop(1, 'rgba(220, 168, 92, 0)');
    dCtx.fillStyle = grad;
    dCtx.fillRect(0, 0, 256, 256);
  }
  const danceGlowTex = track(new THREE.CanvasTexture(danceGlowCanvas));
  danceGlowTex.colorSpace = THREE.SRGBColorSpace;
  const danceFloorGlowMat = track(
    new THREE.MeshBasicMaterial({
      map: danceGlowTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const danceFloorGlow = new THREE.Mesh(
    track(new THREE.CircleGeometry(2.15, 36)),
    danceFloorGlowMat
  );
  danceFloorGlow.rotation.x = -Math.PI / 2;
  danceFloorGlow.position.set(danceCenter.x, 0.072, danceCenter.z);
  danceFloorGlow.visible = false;
  scene.add(danceFloorGlow);

  // 42 twinkling fairy lights drifting softly around the ballroom dance
  const danceFairyCount = 42;
  const fairyPos = new Float32Array(danceFairyCount * 3);
  const fairyColors = new Float32Array(danceFairyCount * 3);
  const fairyBaseAngle = new Float32Array(danceFairyCount);
  const fairyRadius = new Float32Array(danceFairyCount);
  const fairyBaseY = new Float32Array(danceFairyCount);
  const fairyPhase = new Float32Array(danceFairyCount);
  const fairyPalette = [
    new THREE.Color('#ffe5b4'),
    new THREE.Color('#ffb8cf'),
    new THREE.Color('#fff5dd'),
  ];
  for (let i = 0; i < danceFairyCount; i++) {
    const ang = (i / danceFairyCount) * Math.PI * 2 + (i % 3) * 0.21;
    const rad = 1.65 + (i % 5) * 0.48;
    const by = 0.65 + ((i * 0.618) % 1) * 3.1;
    fairyBaseAngle[i] = ang;
    fairyRadius[i] = rad;
    fairyBaseY[i] = by;
    fairyPhase[i] = i * 0.87;
    fairyPos[i * 3] = danceCenter.x + Math.cos(ang) * rad;
    fairyPos[i * 3 + 1] = by;
    fairyPos[i * 3 + 2] = danceCenter.z + Math.sin(ang) * rad;
    const c = fairyPalette[i % fairyPalette.length];
    fairyColors[i * 3] = c.r;
    fairyColors[i * 3 + 1] = c.g;
    fairyColors[i * 3 + 2] = c.b;
  }
  const danceFairyGeo = track(new THREE.BufferGeometry());
  danceFairyGeo.setAttribute('position', new THREE.BufferAttribute(fairyPos, 3));
  danceFairyGeo.setAttribute('color', new THREE.BufferAttribute(fairyColors, 3));
  const danceFairyMat = track(
    new THREE.PointsMaterial({
      size: 0.14,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const danceFairyPoints = new THREE.Points(danceFairyGeo, danceFairyMat);
  danceFairyPoints.visible = false;
  scene.add(danceFairyPoints);

  // ============================================================================
  // 10. GOLDEN SECRET DOOR & HIDDEN SECRET ROOM (East Wall of Entrance Hall)
  // ============================================================================
  const secretRoomDepth = 6.6;
  const secretRoomWidth = 5.4;
  const secretRoomXMin = hallWidth / 2;
  const secretRoomXMax = hallWidth / 2 + secretRoomDepth;
  const secretRoomZMin = secretDoorZ - secretRoomWidth / 2;
  const secretRoomZMax = secretDoorZ + secretRoomWidth / 2;
  const secretRoomCenter = new THREE.Vector3(hallWidth / 2 + 2.45, 0, secretDoorZ);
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
  secretCeiling.position.set(
    (secretRoomXMin + secretRoomXMax) / 2,
    galleryWallHeight,
    secretDoorZ
  );
  scene.add(secretCeiling);

  const secretEastWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.3, galleryWallHeight, secretRoomWidth + 0.3)),
    secretWallMat
  );
  secretEastWall.position.set(secretRoomXMax, galleryWallHeight / 2, secretDoorZ);
  scene.add(secretEastWall);

  [secretRoomZMin, secretRoomZMax].forEach((sz) => {
    const sSideWall = new THREE.Mesh(
      track(new THREE.BoxGeometry(secretRoomDepth, galleryWallHeight, 0.28)),
      secretWallMat
    );
    sSideWall.position.set(
      (secretRoomXMin + secretRoomXMax) / 2,
      galleryWallHeight / 2,
      sz
    );
    scene.add(sSideWall);
  });

  const secretBannerCanvas = document.createElement('canvas');
  secretBannerCanvas.width = 1024;
  secretBannerCanvas.height = 320;
  drawSecretBannerCanvas(secretBannerCanvas, 'You are my favorite person');
  const secretBannerTex = track(new THREE.CanvasTexture(secretBannerCanvas));
  secretBannerTex.colorSpace = THREE.SRGBColorSpace;
  secretBannerTex.anisotropy = Math.min(maxAnisotropy, 8);

  const secretBannerFrame = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.08, 1.56, 4.4)),
    mats.gold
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
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 0.55, 0.78) })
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

  // ============================================================================
  // 11. STAR CEILING, BENGALI ROOM OVERLAYS & PLACEABLE DECOR MANAGER
  // ============================================================================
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
      const grp = roomCeilingGroups.get(rid);
      if (grp) grp.visible = !starCeilings[rid];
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
          galleryWallHeight,
          proposalCeilingHeight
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
  let currentThemes: RoomThemesMap = {
    foyer: 'classic',
    gallery: 'classic',
    sanctuary: 'classic',
  };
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
    if (themes !== currentThemes) return;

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
          rid === 'sanctuary' ? proposalCeilingHeight : galleryWallHeight,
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

    const { mod, kit } =
      items.length > 0 ? await ensureBengaliAssets() : { mod: null, kit: null };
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

  // ============================================================================
  // 12. CAPPED PARTICLE POOLS (Hearts + Rose Petals + Confetti + Dust Motes)
  // ============================================================================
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
    proposalCeilingHeight,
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
    entranceStartPos,
    doorZ,
    daisCenterZ,
    daisOuterRadius,
    daisInnerRadius,
    exhibitStops,
    frameTargets,
    galleryZones,
    obstacles,
    walkableBounds: {
      minX: -(innerWallX - 0.8),
      maxX: innerWallX - 0.8,
      minZ: backWallZ + 1.45,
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
    getFloorHeightAt,
    loadGalleryPhotos,
    loadAllGalleryPhotos,
    updateMuseumTitle: (title: string) => {
      const nextTex = track(createFacadeSignTexture(title || 'Our Museum'));
      nextTex.anisotropy = Math.min(maxAnisotropy, 8);
      signMat.map = nextTex;
      signMat.needsUpdate = true;
      signTex = nextTex;
    },
    updateCoupleNames: (yourName: string, partnerName: string) => {
      nameNeonSign.setCoupleNames(yourName, partnerName);
      const nextNameplate = track(createBrassNameplateTexture(yourName, partnerName));
      nextNameplate.anisotropy = Math.min(maxAnisotropy, 8);
      nameplateMat.map = nextNameplate;
      nameplateMat.needsUpdate = true;
      nameplateTex = nextNameplate;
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
        if (frameGlowMats[i]) {
          frameGlowMats[i].opacity = i === index ? 0.34 * pulseIntensity : 0;
        }
      }
      if (index !== null && frameTargets[index]) {
        const ft = frameTargets[index];
        proximityGlowLight.position.set(ft.pos.x, ft.pos.y, ft.pos.z);
        proximityGlowLight.intensity = 0.88 * pulseIntensity;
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
    updateParticles: (
      dt,
      elapsed,
      heartOrigin,
      petalMode,
      couplePos,
      neonActive,
      danceActive = false,
      proposalCurtainOpen = false
    ) => {
      if (starCeilingSystem) {
        starCeilingSystem.update(dt, elapsed, currentStarCeilings);
      }

      proposalCurtainProgress = THREE.MathUtils.damp(
        proposalCurtainProgress,
        proposalCurtainOpen ? 1 : 0,
        2.9,
        dt
      );
      proposalRevealCurtains.setOpenProgress(proposalCurtainProgress);

      hangingOrnaments.update(elapsed);
      nameNeonSign.update(dt, elapsed, neonActive);

      // Smooth dance floor glow & twinkling fairy lights
      const glowTarget = danceActive ? 0.78 + Math.sin(elapsed * 2.1) * 0.1 : 0;
      danceFloorGlowMat.opacity = THREE.MathUtils.damp(danceFloorGlowMat.opacity, glowTarget, 3.6, dt);
      danceFloorGlow.visible = danceFloorGlowMat.opacity > 0.015;
      if (danceFloorGlow.visible) {
        const sPulse = 0.96 + Math.sin(elapsed * 1.8) * 0.04;
        danceFloorGlow.scale.set(sPulse, sPulse, 1);
      }

      const fairyTargetOp = danceActive ? 0.88 : 0;
      danceFairyMat.opacity = THREE.MathUtils.damp(danceFairyMat.opacity, fairyTargetOp, 3.2, dt);
      danceFairyPoints.visible = danceFairyMat.opacity > 0.015;
      if (danceFairyPoints.visible) {
        const fPosAttr = danceFairyGeo.attributes.position as THREE.BufferAttribute;
        const fColAttr = danceFairyGeo.attributes.color as THREE.BufferAttribute;
        for (let i = 0; i < danceFairyCount; i++) {
          const ang = fairyBaseAngle[i] + elapsed * (0.14 + (i % 3) * 0.04);
          const rad = fairyRadius[i] + Math.sin(elapsed * 0.9 + fairyPhase[i]) * 0.14;
          const fy = fairyBaseY[i] + Math.sin(elapsed * 1.15 + fairyPhase[i]) * 0.22;
          fPosAttr.setXYZ(
            i,
            danceCenter.x + Math.cos(ang) * rad,
            fy,
            danceCenter.z + Math.sin(ang) * rad
          );
          const twinkle = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * 3.8 + fairyPhase[i] * 2.1), 2);
          const baseC = fairyPalette[i % fairyPalette.length];
          fColAttr.setXYZ(i, baseC.r * twinkle, baseC.g * twinkle, baseC.b * twinkle);
        }
        fPosAttr.needsUpdate = true;
        fColAttr.needsUpdate = true;
      }

      // Gentle sunbeam dust drift
      const dustAttr = dustGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < dustCount; i++) {
        const ph = dustPhase[i];
        const bx = dustBase[i * 3];
        const by = dustBase[i * 3 + 1];
        const bz = dustBase[i * 3 + 2];
        const driftY = ((by + elapsed * 0.06 + ph) % 3.5) + 0.55;
        dustAttr.setXYZ(
          i,
          bx + Math.sin(elapsed * 0.45 + ph) * 0.22,
          driftY,
          bz + Math.cos(elapsed * 0.38 + ph) * 0.22
        );
      }
      dustAttr.needsUpdate = true;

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
      void nameplateTex;
    },
  };
}
