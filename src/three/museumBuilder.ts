import * as THREE from 'three';
import {
  AlbumRoom,
  computeAnniversaryStats,
  DecorItemType,
  FrameStyle,
  getAllTimelineMemories,
  MemoryExhibit,
  MuseumConfig,
  RoomTheme,
  WeatherEffect,
} from '../types/museum';
import {
  createDecorMesh,
  createLoveLetterDesk,
  createMemoryJar,
  createPottedPlant,
} from './decorItems';
import {
  createAnniversaryTexture,
  createFacadeTitleTexture,
  createFrameCaptionTexture,
  createLightWoodFloorTexture,
  createPaleMarbleFloorTexture,
  createRoomSignTexture,
  drawProposalScreenCanvas,
  ProposalTextureOptions,
} from './proceduralTextures';

export interface RoomRegionInfo {
  id: string; // 'hallway' | 'timeline' | album.id
  title: string;
  songId: string;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  teleportPos: THREE.Vector3;
  teleportYaw: number;
  side: 'center' | 'left' | 'right';
}

export interface FrameExhibitHandle {
  roomId: string;
  albumIndex: number;
  photoIndex: number;
  memory: MemoryExhibit;
  photoMesh: THREE.Mesh;
  loaded: boolean;
  loading: boolean;
}

export interface MuseumSceneHandles {
  floorMeshes: THREE.Mesh[];
  leftDoorPivot: THREE.Group;
  rightDoorPivot: THREE.Group;
  proposalScreenMesh: THREE.Mesh;
  proposalPosition: THREE.Vector3;
  rooms: RoomRegionInfo[];
  exhibitHandles: FrameExhibitHandle[];
  decorGroups: Map<string, THREE.Group>;
  ensureRoomPhotosLoaded: (roomId: string) => void;
  updateProposalScreen: (opts: ProposalTextureOptions) => void;
  setDayNightMode: (mode: 'day' | 'night') => void;
  setWeatherEffect: (effect: WeatherEffect) => void;
  syncDecorItemTransform: (id: string, x: number, z: number, rotY: number) => void;
  burstHearts: (origin: THREE.Vector3, count?: number) => void;
  updateParticles: (dt: number, elapsed: number, continuousHeartOrigin: THREE.Vector3 | null) => void;
  walkableBoxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  dispose: () => void;
}

const THEME_PALETTE: Record<
  RoomTheme,
  { wall: number; ceiling: number; accent: number; floorWood: boolean }
> = {
  classic: { wall: 0xf7f3eb, ceiling: 0xf3eee4, accent: 0xd8b878, floorWood: false },
  garden: { wall: 0xf1f5ec, ceiling: 0xeef3e8, accent: 0x89a985, floorWood: false },
  starry: { wall: 0xe8ebf4, ceiling: 0x1d233a, accent: 0x9aa8d6, floorWood: false },
  beach: { wall: 0xf8efe5, ceiling: 0xfaf3eb, accent: 0xe4b284, floorWood: true },
  candlelight: { wall: 0xf1e7dc, ceiling: 0xeadccf, accent: 0xd49b6a, floorWood: true },
};

function createHeartGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.13);
  shape.bezierCurveTo(-0.17, -0.02, -0.2, 0.13, -0.09, 0.17);
  shape.bezierCurveTo(-0.02, 0.19, 0, 0.13, 0, 0.09);
  shape.bezierCurveTo(0, 0.13, 0.02, 0.19, 0.09, 0.17);
  shape.bezierCurveTo(0.2, 0.13, 0.17, -0.02, 0, -0.13);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createHeartMaskTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#ffffff';
  ctx.save();
  ctx.translate(size / 2, size / 2 + 12);
  ctx.beginPath();
  ctx.moveTo(0, 88);
  ctx.bezierCurveTo(-118, 18, -124, -84, -54, -90);
  ctx.bezierCurveTo(-16, -93, 0, -56, 0, -45);
  ctx.bezierCurveTo(0, -56, 16, -93, 54, -90);
  ctx.bezierCurveTo(124, -84, 118, 18, 0, 88);
  ctx.fill();
  ctx.restore();
  return new THREE.CanvasTexture(c);
}

export function buildMuseumScene(
  scene: THREE.Scene,
  config: MuseumConfig,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  onProgress?: (pct: number) => void
): MuseumSceneHandles {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const textureLoader = new THREE.TextureLoader();
  textureLoader.setCrossOrigin('anonymous');

  const marbleTex = track(createPaleMarbleFloorTexture(maxAnisotropy));
  const woodFloorTex = track(createLightWoodFloorTexture(maxAnisotropy));
  const heartMaskTex = track(createHeartMaskTexture());

  const marbleFloorMat = track(
    new THREE.MeshStandardMaterial({
      map: marbleTex,
      roughness: 0.48,
      metalness: 0.04,
    })
  );

  const woodFloorMat = track(
    new THREE.MeshStandardMaterial({
      map: woodFloorTex,
      roughness: 0.56,
      metalness: 0.03,
    })
  );

  const goldMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd7b778,
      roughness: 0.28,
      metalness: 0.85,
    })
  );

  const walnutMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x744c33,
      roughness: 0.52,
      metalness: 0.05,
    })
  );

  const whiteFrameMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfbf9f5,
      roughness: 0.5,
      metalness: 0.02,
    })
  );

  const ivoryWallMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf7f3eb,
      roughness: 0.86,
      metalness: 0.01,
    })
  );

  const ceilingIvoryMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf3efe7,
      roughness: 0.9,
    })
  );

  // Day/Night controllable lights
  const hemiLight = new THREE.HemisphereLight(0xfffcf6, 0xe8dfd3, 0.92);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff4e2, 0.95);
  keyLight.position.set(10, 18, 12);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 55;
  const sd = 24;
  keyLight.shadow.camera.left = -sd;
  keyLight.shadow.camera.right = sd;
  keyLight.shadow.camera.top = sd;
  keyLight.shadow.camera.bottom = -sd;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xf3f6ff, 0.35);
  fillLight.position.set(-10, 10, -14);
  scene.add(fillLight);

  // Compute layout rows based on albums + Timeline Wall
  const wingCount = config.albums.length + 1; // albums + timeline wall
  const rows = Math.max(2, Math.ceil(wingCount / 2));
  const rowSpacing = 9.8;
  const firstRowZ = 5.0;
  const lastRowZ = firstRowZ - (rows - 1) * rowSpacing;
  const sanctuaryZ = lastRowZ - 8.2;
  const hallBackZ = sanctuaryZ - 3.6;
  const hallFrontZ = 12.2;
  const hallLen = hallFrontZ - hallBackZ;
  const hallCenterZ = (hallFrontZ + hallBackZ) / 2;
  const hallHalfW = 5.2;

  const floorMeshes: THREE.Mesh[] = [];
  const walkableBoxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];
  const rooms: RoomRegionInfo[] = [];
  const sunBeamMeshes: THREE.Mesh[] = [];
  const fairyBulbMat = track(
    new THREE.MeshBasicMaterial({ color: 0xfff0c8 })
  );

  // Central Hallway Floor & Ceiling
  const hallFloor = new THREE.Mesh(
    track(new THREE.PlaneGeometry(hallHalfW * 2, hallLen + 14)),
    marbleFloorMat
  );
  hallFloor.rotation.x = -Math.PI / 2;
  hallFloor.position.set(0, 0, hallCenterZ + 5);
  hallFloor.receiveShadow = true;
  scene.add(hallFloor);
  floorMeshes.push(hallFloor);

  walkableBoxes.push({
    minX: -hallHalfW + 0.6,
    maxX: hallHalfW - 0.6,
    minZ: hallBackZ + 1.2,
    maxZ: hallFrontZ - 0.6,
  });

  const hallCeiling = new THREE.Mesh(
    track(new THREE.PlaneGeometry(hallHalfW * 2, hallLen)),
    ceilingIvoryMat
  );
  hallCeiling.rotation.x = Math.PI / 2;
  hallCeiling.position.set(0, 5.4, hallCenterZ);
  scene.add(hallCeiling);

  // Pastel blush-gold runner down central hallway
  const runnerMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf6e6ea, roughness: 0.9 })
  );
  const runner = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.3, 0.012, hallLen - 3.5)),
    runnerMat
  );
  runner.position.set(0, 0.006, hallCenterZ);
  runner.receiveShadow = true;
  scene.add(runner);

  // Hallway Ceiling Fairy Lights
  const strandCount = Math.max(4, Math.floor(hallLen / 4.2));
  for (let s = 0; s < strandCount; s++) {
    const sz = hallFrontZ - 2.2 - s * 4.2;
    for (let b = 0; b < 7; b++) {
      const t = b / 6;
      const bx = THREE.MathUtils.lerp(-hallHalfW + 0.8, hallHalfW - 0.8, t);
      const sag = Math.sin(t * Math.PI) * 0.32;
      const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.042, 8, 8)), fairyBulbMat);
      bulb.position.set(bx, 5.25 - sag, sz);
      scene.add(bulb);
    }
  }

  // Soft Hallway Warm Point Lights (balanced low-glare)
  const roomPointLights: THREE.PointLight[] = [];
  for (let i = 0; i <= rows; i++) {
    const pz = hallFrontZ - 3.5 - i * 8.0;
    const pl = new THREE.PointLight(0xffe9c8, 0.75, 16, 1.6);
    pl.position.set(0, 4.6, pz);
    scene.add(pl);
    roomPointLights.push(pl);
  }

  // Classical Exterior Entrance at Z = 12.2
  const frontLeft = new THREE.Mesh(track(new THREE.BoxGeometry(4.0, 5.4, 0.45)), ivoryWallMat);
  frontLeft.position.set(-3.45, 2.7, hallFrontZ);
  frontLeft.receiveShadow = true;
  scene.add(frontLeft);

  const frontRight = new THREE.Mesh(track(new THREE.BoxGeometry(4.0, 5.4, 0.45)), ivoryWallMat);
  frontRight.position.set(3.45, 2.7, hallFrontZ);
  frontRight.receiveShadow = true;
  scene.add(frontRight);

  const frontTop = new THREE.Mesh(track(new THREE.BoxGeometry(3.0, 2.3, 0.45)), ivoryWallMat);
  frontTop.position.set(0, 4.25, hallFrontZ);
  scene.add(frontTop);

  [-1.72, 1.72].forEach((px) => {
    const pil = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 4.1, 0.34)), whiteFrameMat);
    pil.position.set(px, 2.05, hallFrontZ + 0.3);
    pil.castShadow = true;
    scene.add(pil);
  });
  const lintel = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.55, 0.4)), whiteFrameMat);
  lintel.position.set(0, 3.45, hallFrontZ + 0.32);
  scene.add(lintel);

  const facadeTex = track(createFacadeTitleTexture(config.museumTitle, maxAnisotropy));
  const facadeMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.75, 0.44)),
    track(new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.4 }))
  );
  facadeMesh.position.set(0, 3.46, hallFrontZ + 0.53);
  scene.add(facadeMesh);

  const step = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 0.12, 1.0)), whiteFrameMat);
  step.position.set(0, 0.06, hallFrontZ + 0.55);
  step.receiveShadow = true;
  scene.add(step);

  const buildDoor = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 1.42, 0, hallFrontZ + 0.02);
    scene.add(pivot);
    const leaf = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 3.08, 0.1)), walnutMat);
    leaf.position.set(-side * 0.7, 1.54, 0);
    leaf.castShadow = true;
    pivot.add(leaf);
    const handle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 10)), goldMat);
    handle.position.set(-side * 1.22, 1.15, 0.08);
    pivot.add(handle);
    return pivot;
  };
  const leftDoorPivot = buildDoor(-1);
  const rightDoorPivot = buildDoor(1);

  // Helper to build wall with skirting board & gold picture rail
  const addWallSegment = (
    x: number,
    z: number,
    length: number,
    rotY: number,
    mat: THREE.Material,
    accentColor = 0xd7b778
  ) => {
    const wall = new THREE.Mesh(track(new THREE.BoxGeometry(length, 5.4, 0.32)), mat);
    wall.position.set(x, 2.7, z);
    wall.rotation.y = rotY;
    wall.receiveShadow = true;
    scene.add(wall);

    const skirtMat = track(
      new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.35, metalness: 0.65 })
    );
    const skirt = new THREE.Mesh(track(new THREE.BoxGeometry(length, 0.14, 0.36)), skirtMat);
    skirt.position.set(x, 0.07, z);
    skirt.rotation.y = rotY;
    scene.add(skirt);

    const crown = new THREE.Mesh(track(new THREE.BoxGeometry(length, 0.1, 0.36)), skirtMat);
    crown.position.set(x, 5.35, z);
    crown.rotation.y = rotY;
    scene.add(crown);
  };

  // Back Sanctuary Wall
  addWallSegment(0, hallBackZ, hallHalfW * 2, 0, ivoryWallMat);

  // Proposal Bench + Interactive Proposal Wall Screen at Sanctuary
  const bench = new THREE.Group();
  bench.position.set(0, 0, sanctuaryZ + 1.8);
  const bSeat = new THREE.Mesh(track(new THREE.BoxGeometry(2.5, 0.08, 0.58)), walnutMat);
  bSeat.position.y = 0.46;
  bSeat.castShadow = true;
  bench.add(bSeat);
  [-1.0, 1.0].forEach((lx) => {
    const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.44, 0.5)), goldMat);
    leg.position.set(lx, 0.22, 0);
    bench.add(leg);
  });
  scene.add(bench);

  // Love Letter Desk & Memory Jar Pedestal near Sanctuary Entrance
  const letterDesk = createLoveLetterDesk();
  letterDesk.position.set(-3.4, 0, sanctuaryZ + 2.5);
  letterDesk.rotation.y = 0.45;
  scene.add(letterDesk);

  const memoryJar = createMemoryJar();
  memoryJar.position.set(3.4, 0, sanctuaryZ + 2.5);
  scene.add(memoryJar);

  // Potted plants near hallway entrance & sanctuary
  [
    [-4.3, 10.8],
    [4.3, 10.8],
    [-4.3, sanctuaryZ - 2.2],
    [4.3, sanctuaryZ - 2.2],
  ].forEach(([px, pz]) => {
    const plant = createPottedPlant();
    plant.position.set(px, 0, pz);
    scene.add(plant);
  });

  // Anniversary Counter Wall Plaque near entrance (Left Hallway Wall)
  const annivStats = computeAnniversaryStats(config.anniversaryDate);
  const tDaysTogether = config.language === 'bn' ? 'একসাথে কাটানো দিন' : 'Days Together';
  const tNextAnniv = config.language === 'bn' ? 'পরবর্তী বার্ষিকী বাকি' : 'Next Anniversary In';
  const tDays = config.language === 'bn' ? 'দিন' : 'days';
  const annivTex = track(
    createAnniversaryTexture(
      annivStats.daysTogether,
      annivStats.daysUntilNext,
      tDaysTogether,
      tNextAnniv,
      tDays,
      maxAnisotropy
    )
  );
  const annivFrame = new THREE.Mesh(track(new THREE.BoxGeometry(2.35, 1.38, 0.08)), goldMat);
  annivFrame.position.set(-hallHalfW + 0.2, 2.35, 10.0);
  annivFrame.rotation.y = Math.PI / 2;
  scene.add(annivFrame);

  const annivFace = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2.15, 1.2)),
    track(new THREE.MeshStandardMaterial({ map: annivTex, roughness: 0.45 }))
  );
  annivFace.position.set(-hallHalfW + 0.25, 2.35, 10.0);
  annivFace.rotation.y = Math.PI / 2;
  scene.add(annivFace);

  // Proposal Wall Screen
  const proposalScreenFrame = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.55, 3.2, 0.14)),
    goldMat
  );
  proposalScreenFrame.position.set(0, 2.65, hallBackZ + 0.2);
  scene.add(proposalScreenFrame);

  const proposalCanvas = document.createElement('canvas');
  proposalCanvas.width = 1024;
  proposalCanvas.height = 576;
  drawProposalScreenCanvas(proposalCanvas, {
    question: config.proposalQuestion,
    subtitle: '',
    yesLabel: config.yesLabel,
    noLabel: config.noLabel,
    accepted: false,
    acceptedMessage: config.acceptedMessage,
    senderName: config.senderName,
    noCount: 0,
  });

  const proposalTexture = track(new THREE.CanvasTexture(proposalCanvas));
  proposalTexture.colorSpace = THREE.SRGBColorSpace;
  proposalTexture.anisotropy = maxAnisotropy;

  const proposalScreenMat = track(
    new THREE.MeshStandardMaterial({
      map: proposalTexture,
      roughness: 0.48,
      emissive: 0xfff8f3,
      emissiveMap: proposalTexture,
      emissiveIntensity: 0.14,
    })
  );

  const proposalScreenMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(5.25, 2.95)),
    proposalScreenMat
  );
  proposalScreenMesh.position.set(0, 2.65, hallBackZ + 0.28);
  proposalScreenMesh.userData.isProposalScreen = true;
  proposalScreenMesh.layers.enable(1);
  scene.add(proposalScreenMesh);

  // Hallway region registration
  rooms.push({
    id: 'hallway',
    title: config.language === 'bn' ? 'মূল করিডোর' : 'Main Hallway',
    songId: config.tracks[0]?.id || 'track-doowop',
    bounds: { minX: -hallHalfW, maxX: hallHalfW, minZ: hallBackZ, maxZ: hallFrontZ },
    teleportPos: new THREE.Vector3(0, 0, 8.6),
    teleportYaw: 0,
    side: 'center',
  });

  // Exhibit handles & lazy loading
  const exhibitHandles: FrameExhibitHandle[] = [];

  const loadHandleTexture = (h: FrameExhibitHandle) => {
    if (h.loaded || h.loading) return;
    h.loading = true;
    textureLoader.load(
      h.memory.imageUrl,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.generateMipmaps = true;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = maxAnisotropy;
        const mat = h.photoMesh.material as THREE.MeshStandardMaterial;
        if (mat.map) mat.map.dispose();
        mat.map = tex;
        mat.color.setHex(0xffffff);
        mat.needsUpdate = true;
        h.loaded = true;
        h.loading = false;
      },
      undefined,
      () => {
        h.loading = false;
      }
    );
  };

  // Helper to place a crisp framed photo + picture light bar + caption plaque under frame
  const placeFramedMemory = (
    pos: THREE.Vector3,
    rotY: number,
    memory: MemoryExhibit,
    roomId: string,
    albumIndex: number,
    photoIndex: number
  ) => {
    const group = new THREE.Group();
    group.position.copy(pos);
    group.rotation.y = rotY;
    scene.add(group);

    const dims =
      memory.aspect === '3:4'
        ? { w: 1.38, h: 1.82 }
        : memory.aspect === '4:3'
        ? { w: 1.92, h: 1.44 }
        : { w: 1.62, h: 1.62 };

    const style: FrameStyle = memory.frameStyle || 'gold';
    const borderMat =
      style === 'wood' ? walnutMat : style === 'white' || style === 'polaroid' ? whiteFrameMat : goldMat;

    const frameH = style === 'polaroid' ? dims.h + 0.44 : dims.h + 0.16;
    const frameW = dims.w + 0.16;

    const outer = new THREE.Mesh(
      track(new THREE.BoxGeometry(frameW, frameH, 0.06)),
      borderMat
    );
    outer.position.y = style === 'polaroid' ? -0.1 : 0;
    outer.castShadow = true;
    group.add(outer);

    // Subtle soft shadow backing behind frame
    const matBoard = new THREE.Mesh(
      track(new THREE.BoxGeometry(dims.w + 0.06, dims.h + 0.06, 0.07)),
      whiteFrameMat
    );
    group.add(matBoard);

    const photoMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf6f0e8,
        roughness: 0.55,
        metalness: 0.01,
        ...(style === 'heart' ? { alphaMap: heartMaskTex, transparent: true, alphaTest: 0.35 } : {}),
      })
    );

    const photoMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(dims.w, dims.h)),
      photoMat
    );
    photoMesh.position.z = 0.038;
    photoMesh.userData.albumIndex = albumIndex;
    photoMesh.userData.photoIndex = photoIndex;
    photoMesh.userData.memory = memory;
    photoMesh.layers.enable(1);
    group.add(photoMesh);

    // Sleek brass picture light bar above frame (gentle warm glow, zero blow-out!)
    const lightBar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.022, 0.022, dims.w * 0.58, 10)),
      goldMat
    );
    lightBar.rotation.z = Math.PI / 2;
    lightBar.position.set(0, dims.h / 2 + 0.24, 0.22);
    group.add(lightBar);

    const bulbStrip = new THREE.Mesh(
      track(new THREE.BoxGeometry(dims.w * 0.5, 0.014, 0.02)),
      fairyBulbMat
    );
    bulbStrip.position.set(0, dims.h / 2 + 0.22, 0.21);
    group.add(bulbStrip);

    // Crisp caption plaque directly underneath the frame
    const capTex = track(
      createFrameCaptionTexture(memory.title, memory.caption, memory.date, maxAnisotropy)
    );
    const capMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.42, 0.4)),
      track(new THREE.MeshStandardMaterial({ map: capTex, roughness: 0.55 }))
    );
    capMesh.position.set(0, -dims.h / 2 - (style === 'polaroid' ? 0.52 : 0.36), 0.02);
    group.add(capMesh);

    exhibitHandles.push({
      roomId,
      albumIndex,
      photoIndex,
      memory,
      photoMesh,
      loaded: false,
      loading: false,
    });
  };

  // Build Hallway Left/Right Wall Segments with Archways into Album Wings + Timeline Wing
  const wingSpecs: Array<{
    id: string;
    title: string;
    theme: RoomTheme;
    songId: string;
    photos: MemoryExhibit[];
    isTimeline?: boolean;
    albumIndex: number;
  }> = config.albums.map((a, idx) => ({
    id: a.id,
    title: a.title,
    theme: a.theme,
    songId: a.songId,
    photos: a.photos,
    albumIndex: idx,
  }));

  // Add Timeline Wall wing!
  const timelineMemories = getAllTimelineMemories(config.albums);
  wingSpecs.push({
    id: 'timeline',
    title: config.language === 'bn' ? 'টাইমলাইন দেয়াল' : 'Timeline Wall',
    theme: 'classic',
    songId: config.tracks[1]?.id || config.tracks[0]?.id || 'track-musicbox',
    photos: timelineMemories,
    isTimeline: true,
    albumIndex: -1,
  });

  // Track doorway gaps along Left & Right hallway walls
  const leftDoorZ: number[] = [];
  const rightDoorZ: number[] = [];

  wingSpecs.forEach((wing, wIdx) => {
    const side: -1 | 1 = wIdx % 2 === 0 ? -1 : 1;
    const row = Math.floor(wIdx / 2);
    const zCenter = firstRowZ - row * rowSpacing;
    if (side === -1) leftDoorZ.push(zCenter);
    else rightDoorZ.push(zCenter);

    const palette = THEME_PALETTE[wing.theme] || THEME_PALETTE.classic;
    const roomWallMat = track(
      new THREE.MeshStandardMaterial({ color: palette.wall, roughness: 0.86 })
    );
    const roomCeilMat = track(
      new THREE.MeshStandardMaterial({ color: palette.ceiling, roughness: 0.9 })
    );

    const extraWidth = Math.max(0, Math.ceil((wing.photos.length - 4) / 2) * 2.5);
    const roomDepthX = 9.8 + extraWidth; // along X away from hallway
    const roomSpanZ = 8.4; // along Z

    const innerX = side * hallHalfW;
    const outerX = side * (hallHalfW + roomDepthX);
    const roomCenterX = (innerX + outerX) / 2;

    // Wing Floor & Ceiling
    const rFloor = new THREE.Mesh(
      track(new THREE.PlaneGeometry(roomDepthX, roomSpanZ)),
      palette.floorWood ? woodFloorMat : marbleFloorMat
    );
    rFloor.rotation.x = -Math.PI / 2;
    rFloor.position.set(roomCenterX, 0.002, zCenter);
    rFloor.receiveShadow = true;
    scene.add(rFloor);
    floorMeshes.push(rFloor);

    const rCeil = new THREE.Mesh(
      track(new THREE.PlaneGeometry(roomDepthX, roomSpanZ)),
      roomCeilMat
    );
    rCeil.rotation.x = Math.PI / 2;
    rCeil.position.set(roomCenterX, 5.4, zCenter);
    scene.add(rCeil);

    // Wing Outer Wall + North/South Side Walls
    addWallSegment(outerX, zCenter, roomSpanZ, side === -1 ? Math.PI / 2 : -Math.PI / 2, roomWallMat, palette.accent);
    addWallSegment(roomCenterX, zCenter + roomSpanZ / 2, roomDepthX, 0, roomWallMat, palette.accent);
    addWallSegment(roomCenterX, zCenter - roomSpanZ / 2, roomDepthX, 0, roomWallMat, palette.accent);

    // Doorway Framing & Hanging Door Sign above Wing Entrance
    const signTex = track(
      createRoomSignTexture(
        wing.title,
        wing.isTimeline
          ? `${wing.photos.length} Chronological Memories`
          : `${wing.photos.length} Memories`,
        maxAnisotropy
      )
    );
    const signBoard = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.35, 0.65, 0.08)),
      goldMat
    );
    signBoard.position.set(innerX + side * -0.15, 3.85, zCenter);
    signBoard.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(signBoard);

    const signFace = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.2, 0.54)),
      track(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 }))
    );
    signFace.position.set(innerX + side * -0.2, 3.85, zCenter);
    signFace.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(signFace);

    // Gentle warm light inside wing
    const wingLight = new THREE.PointLight(
      wing.theme === 'starry' ? 0xdbe6ff : 0xffe8c6,
      0.85,
      15,
      1.6
    );
    wingLight.position.set(roomCenterX, 4.4, zCenter);
    scene.add(wingLight);
    roomPointLights.push(wingLight);

    // Theme-specific architectural touches
    if (wing.theme === 'starry') {
      for (let st = 0; st < 28; st++) {
        const star = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.035, 6, 6)),
          fairyBulbMat
        );
        star.position.set(
          roomCenterX + (Math.random() - 0.5) * (roomDepthX - 1.5),
          5.32,
          zCenter + (Math.random() - 0.5) * (roomSpanZ - 1.5)
        );
        scene.add(star);
      }
    } else if (wing.theme === 'garden') {
      const p1 = createPottedPlant();
      p1.position.set(outerX - side * 1.1, 0, zCenter - 3.2);
      scene.add(p1);
      const p2 = createPottedPlant();
      p2.position.set(outerX - side * 1.1, 0, zCenter + 3.2);
      scene.add(p2);
    } else if (wing.theme === 'classic' || wing.theme === 'beach') {
      // Arched daylight window with soft sun ray plane
      const winFrame = new THREE.Mesh(track(new THREE.PlaneGeometry(2.2, 2.8)), fairyBulbMat);
      winFrame.position.set(outerX - side * 0.2, 3.1, zCenter);
      winFrame.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
      scene.add(winFrame);

      const rayMat = track(
        new THREE.MeshBasicMaterial({
          color: wing.theme === 'beach' ? 0xffe0bd : 0xfff7e4,
          transparent: true,
          opacity: 0.08,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      const sunRay = new THREE.Mesh(track(new THREE.PlaneGeometry(2.4, 4.2)), rayMat);
      sunRay.position.set(outerX - side * 1.4, 2.2, zCenter);
      sunRay.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
      sunRay.rotation.x = side * 0.35;
      scene.add(sunRay);
      sunBeamMeshes.push(sunRay);
    }

    // Place framed photos inside the wing!
    if (wing.isTimeline) {
      // Arrange chronologically along the North & South walls + glowing timeline ribbon
      const ribbonPoints: THREE.Vector3[] = [];
      wing.photos.forEach((mem, idx) => {
        const wallZ = idx % 2 === 0 ? zCenter - roomSpanZ / 2 + 0.24 : zCenter + roomSpanZ / 2 - 0.24;
        const rotY = idx % 2 === 0 ? 0 : Math.PI;
        const t = wing.photos.length <= 1 ? 0.5 : idx / (wing.photos.length - 1);
        const px = THREE.MathUtils.lerp(
          innerX + side * 2.2,
          outerX - side * 1.8,
          t
        );
        const fPos = new THREE.Vector3(px, 2.45, wallZ);
        placeFramedMemory(fPos, rotY, mem, wing.id, -1, idx);
        ribbonPoints.push(new THREE.Vector3(px, 2.45, zCenter + (idx % 2 === 0 ? -1.4 : 1.4)));
      });

      if (ribbonPoints.length >= 2) {
        const curve = new THREE.CatmullRomCurve3(ribbonPoints);
        const tubeGeo = track(new THREE.TubeGeometry(curve, 36, 0.03, 8, false));
        const glowRibbonMat = track(
          new THREE.MeshBasicMaterial({ color: 0xffd78a })
        );
        const ribbon = new THREE.Mesh(tubeGeo, glowRibbonMat);
        scene.add(ribbon);
      }
    } else {
      wing.photos.forEach((mem, idx) => {
        const onNorth = idx % 2 === 0;
        const pairIdx = Math.floor(idx / 2);
        const stepX = 2.65;
        const offsetFromDoor = 2.4 + pairIdx * stepX;
        const px = innerX + side * Math.min(offsetFromDoor, roomDepthX - 1.5);
        const pz = onNorth ? zCenter - roomSpanZ / 2 + 0.24 : zCenter + roomSpanZ / 2 - 0.24;
        const rotY = onNorth ? 0 : Math.PI;
        placeFramedMemory(new THREE.Vector3(px, 2.45, pz), rotY, mem, wing.id, wing.albumIndex, idx);
      });
    }

    const minX = Math.min(innerX, outerX) + 0.5;
    const maxX = Math.max(innerX, outerX) - 0.5;
    const minZ = zCenter - roomSpanZ / 2 + 0.5;
    const maxZ = zCenter + roomSpanZ / 2 - 0.5;

    walkableBoxes.push({ minX, maxX, minZ, maxZ });
    // Doorway threshold bridge so walking between hallway and room is seamless
    walkableBoxes.push({
      minX: Math.min(innerX - 0.9, innerX + 0.9),
      maxX: Math.max(innerX - 0.9, innerX + 0.9),
      minZ: zCenter - 1.5,
      maxZ: zCenter + 1.5,
    });

    rooms.push({
      id: wing.id,
      title: wing.title,
      songId: wing.songId,
      bounds: { minX, maxX, minZ, maxZ },
      teleportPos: new THREE.Vector3(roomCenterX - side * 1.4, 0, zCenter),
      teleportYaw: side === -1 ? Math.PI / 2 : -Math.PI / 2,
      side: side === -1 ? 'left' : 'right',
    });
  });

  // Build Hallway Left & Right Walls leaving 3.4m doorways open at leftDoorZ / rightDoorZ
  const buildSegmentedHallWall = (x: number, doorCenters: number[], rotY: number) => {
    const sorted = [...doorCenters].sort((a, b) => b - a); // front (+Z) to back (-Z)
    let cursor = hallFrontZ;
    sorted.forEach((dc) => {
      const gapStart = dc + 1.7;
      const gapEnd = dc - 1.7;
      if (cursor - gapStart > 0.2) {
        const len = cursor - gapStart;
        addWallSegment(x, (cursor + gapStart) / 2, len, rotY, ivoryWallMat);
      }
      // Header lintel above doorway
      const lintelSeg = new THREE.Mesh(
        track(new THREE.BoxGeometry(3.4, 1.9, 0.32)),
        ivoryWallMat
      );
      lintelSeg.position.set(x, 4.45, dc);
      lintelSeg.rotation.y = rotY;
      scene.add(lintelSeg);
      cursor = gapEnd;
    });
    if (cursor - hallBackZ > 0.2) {
      const len = cursor - hallBackZ;
      addWallSegment(x, (cursor + hallBackZ) / 2, len, rotY, ivoryWallMat);
    }
  };

  buildSegmentedHallWall(-hallHalfW, leftDoorZ, Math.PI / 2);
  buildSegmentedHallWall(hallHalfW, rightDoorZ, Math.PI / 2);

  // Place User's Custom Decor Items
  const decorGroups = new Map<string, THREE.Group>();
  config.decorItems.forEach((item) => {
    const mesh = createDecorMesh(
      item.type as DecorItemType,
      item.customText,
      maxAnisotropy,
      item.id
    );
    mesh.position.set(item.x, 0, item.z);
    mesh.rotation.y = item.rotationY;
    scene.add(mesh);
    decorGroups.set(item.id, mesh);
  });

  // Weather Particles (Petals / Snow / Fireflies) + Celebratory 3D Hearts
  const MAX_WEATHER = 80;
  const weatherGeo = track(new THREE.PlaneGeometry(0.11, 0.11));
  const weatherMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    })
  );
  const weatherInst = new THREE.InstancedMesh(weatherGeo, weatherMat, MAX_WEATHER);
  weatherInst.frustumCulled = false;
  scene.add(weatherInst);

  let currentWeather: WeatherEffect = config.weatherEffect;
  const weatherState = Array.from({ length: MAX_WEATHER }, () => ({
    x: (Math.random() - 0.5) * 32,
    y: Math.random() * 5.2,
    z: hallBackZ + Math.random() * hallLen,
    speed: 0.35 + Math.random() * 0.45,
    phase: Math.random() * Math.PI * 2,
  }));

  const MAX_HEARTS = 80;
  const heartGeo = track(createHeartGeometry());
  const heartMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.32,
      emissive: 0x551224,
      emissiveIntensity: 0.2,
    })
  );
  const heartsInst = new THREE.InstancedMesh(heartGeo, heartMat, MAX_HEARTS);
  heartsInst.frustumCulled = false;
  scene.add(heartsInst);

  const heartPalette = [
    new THREE.Color('#e11d48'),
    new THREE.Color('#f43f5e'),
    new THREE.Color('#fb7185'),
    new THREE.Color('#fda4af'),
  ];
  const dummy = new THREE.Object3D();
  const heartParticles = Array.from({ length: MAX_HEARTS }, (_, i) => {
    heartsInst.setColorAt(i, heartPalette[i % heartPalette.length]);
    dummy.position.set(0, -30, 0);
    dummy.scale.setScalar(0.001);
    dummy.updateMatrix();
    heartsInst.setMatrixAt(i, dummy.matrix);
    return {
      active: false,
      pos: new THREE.Vector3(0, -30, 0),
      vel: new THREE.Vector3(),
      rot: new THREE.Euler(),
      rotSpeed: new THREE.Vector3(),
      scale: 0.6,
      life: 0,
      maxLife: 3.5,
    };
  });
  heartsInst.instanceMatrix.needsUpdate = true;
  if (heartsInst.instanceColor) heartsInst.instanceColor.needsUpdate = true;

  const spawnHeart = (origin: THREE.Vector3, burst: boolean) => {
    const slot = heartParticles.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.life = 0;
    slot.maxLife = burst ? 2.8 + Math.random() * 1.4 : 3.2 + Math.random() * 1.4;
    const ang = Math.random() * Math.PI * 2;
    const rad = burst ? Math.random() * 0.6 : 0.25 + Math.random() * 1.4;
    slot.pos.set(
      origin.x + Math.cos(ang) * rad,
      origin.y + (burst ? 0.9 + Math.random() * 0.6 : 0.25 + Math.random() * 0.7),
      origin.z + Math.sin(ang) * rad
    );
    const spd = burst ? 0.8 + Math.random() * 1.8 : 0.12 + Math.random() * 0.3;
    slot.vel.set(
      Math.cos(ang) * spd,
      burst ? 1.7 + Math.random() * 2.0 : 0.65 + Math.random() * 0.85,
      Math.sin(ang) * spd
    );
    slot.rot.set(Math.random() * 0.4, Math.random() * Math.PI * 2, 0);
    slot.rotSpeed.set((Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 2.2, 0);
    slot.scale = 0.55 + Math.random() * 0.75;
  };

  // Pre-load Hallway & First Wing photos immediately while reporting progress
  const initialHandles = exhibitHandles.filter(
    (h) => h.roomId === config.albums[0]?.id || h.roomId === 'timeline'
  );
  let loadedCount = 0;
  const totalInitial = Math.max(1, initialHandles.length);
  if (initialHandles.length === 0) {
    onProgress?.(1);
  } else {
    initialHandles.forEach((h) => {
      h.loading = true;
      textureLoader.load(
        h.memory.imageUrl,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.generateMipmaps = true;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.anisotropy = maxAnisotropy;
          const mat = h.photoMesh.material as THREE.MeshStandardMaterial;
          if (mat.map) mat.map.dispose();
          mat.map = tex;
          mat.color.setHex(0xffffff);
          mat.needsUpdate = true;
          h.loaded = true;
          h.loading = false;
          loadedCount += 1;
          onProgress?.(loadedCount / totalInitial);
        },
        undefined,
        () => {
          h.loading = false;
          loadedCount += 1;
          onProgress?.(loadedCount / totalInitial);
        }
      );
    });
  }

  let heartSpawnAcc = 0;

  const setDayNightMode = (mode: 'day' | 'night') => {
    const isNight = mode === 'night';
    scene.background = new THREE.Color(isNight ? 0x1b1e2e : 0xf2ede4);
    scene.fog = new THREE.Fog(isNight ? 0x1b1e2e : 0xf2ede4, 24, 60);
    hemiLight.intensity = isNight ? 0.42 : 0.92;
    keyLight.intensity = isNight ? 0.35 : 0.95;
    fillLight.intensity = isNight ? 0.25 : 0.35;
    roomPointLights.forEach((pl) => {
      pl.intensity = isNight ? 1.05 : 0.72;
    });
    sunBeamMeshes.forEach((beam) => {
      beam.visible = !isNight;
    });
  };
  setDayNightMode(config.timeOfDay);

  const setWeatherEffect = (effect: WeatherEffect) => {
    currentWeather = effect;
    weatherInst.visible = effect !== 'none';
    if (effect === 'petals') {
      weatherMat.color.setHex(0xf9bccb);
    } else if (effect === 'snow') {
      weatherMat.color.setHex(0xffffff);
    } else if (effect === 'fireflies') {
      weatherMat.color.setHex(0xffe799);
    }
  };
  setWeatherEffect(config.weatherEffect);

  return {
    floorMeshes,
    leftDoorPivot,
    rightDoorPivot,
    proposalScreenMesh,
    proposalPosition: new THREE.Vector3(0, 0, sanctuaryZ),
    rooms,
    exhibitHandles,
    decorGroups,
    ensureRoomPhotosLoaded(roomId: string) {
      exhibitHandles.forEach((h) => {
        if (h.roomId === roomId && !h.loaded && !h.loading) {
          loadHandleTexture(h);
        }
      });
    },
    updateProposalScreen(opts: ProposalTextureOptions) {
      drawProposalScreenCanvas(proposalCanvas, opts);
      proposalTexture.needsUpdate = true;
    },
    setDayNightMode,
    setWeatherEffect,
    syncDecorItemTransform(id: string, x: number, z: number, rotY: number) {
      const grp = decorGroups.get(id);
      if (grp) {
        grp.position.set(x, 0, z);
        grp.rotation.y = rotY;
      }
    },
    burstHearts(origin: THREE.Vector3, count = 48) {
      for (let i = 0; i < count; i++) {
        spawnHeart(origin, true);
      }
    },
    updateParticles(dt: number, elapsed: number, continuousHeartOrigin: THREE.Vector3 | null) {
      // Weather update
      if (currentWeather !== 'none') {
        for (let i = 0; i < MAX_WEATHER; i++) {
          const w = weatherState[i];
          if (currentWeather === 'fireflies') {
            w.y += Math.sin(elapsed * 1.4 + w.phase) * dt * 0.25;
            w.x += Math.cos(elapsed * 0.9 + w.phase) * dt * 0.2;
          } else {
            w.y -= w.speed * dt;
            w.x += Math.sin(elapsed + w.phase) * dt * 0.25;
            if (w.y < 0.05) {
              w.y = 5.1;
            }
          }
          dummy.position.set(w.x, w.y, w.z);
          dummy.rotation.set(
            currentWeather === 'petals' ? elapsed * 0.9 + w.phase : 0,
            elapsed * 0.7 + w.phase,
            0
          );
          const sc = currentWeather === 'fireflies' ? 0.55 + Math.sin(elapsed * 4 + w.phase) * 0.25 : 0.9;
          dummy.scale.setScalar(sc);
          dummy.updateMatrix();
          weatherInst.setMatrixAt(i, dummy.matrix);
        }
        weatherInst.instanceMatrix.needsUpdate = true;
      }

      // Celebratory hearts update
      if (continuousHeartOrigin) {
        heartSpawnAcc += dt;
        if (heartSpawnAcc > 0.09) {
          heartSpawnAcc = 0;
          spawnHeart(continuousHeartOrigin, false);
        }
      }
      let anyHeart = false;
      for (let i = 0; i < MAX_HEARTS; i++) {
        const p = heartParticles[i];
        if (!p.active) continue;
        anyHeart = true;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          dummy.position.set(0, -30, 0);
          dummy.scale.setScalar(0.001);
          dummy.updateMatrix();
          heartsInst.setMatrixAt(i, dummy.matrix);
          continue;
        }
        p.vel.y -= dt * 0.3;
        p.pos.addScaledVector(p.vel, dt);
        p.rot.x += p.rotSpeed.x * dt;
        p.rot.y += p.rotSpeed.y * dt;
        const prog = p.life / p.maxLife;
        const fade = prog < 0.15 ? prog / 0.15 : prog > 0.72 ? Math.max(0, (1 - prog) / 0.28) : 1;
        dummy.position.copy(p.pos);
        dummy.rotation.copy(p.rot);
        dummy.scale.setScalar(p.scale * fade);
        dummy.updateMatrix();
        heartsInst.setMatrixAt(i, dummy.matrix);
      }
      if (anyHeart) heartsInst.instanceMatrix.needsUpdate = true;
    },
    walkableBoxes,
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
