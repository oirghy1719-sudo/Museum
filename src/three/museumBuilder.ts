import * as THREE from 'three';
import { getMemoryPhotoUrl } from '../lib/supabase';
import { MemoryRecord } from '../types/museum';
import {
  createFacadeSignTexture,
  createFallbackMemoryTexture,
  createMuseumFloorTexture,
  createPlacardTexture,
  drawProposalScreenCanvas,
  ProposalScreenOptions,
} from './proceduralTextures';

export interface ExhibitStop {
  index: number;
  memory: MemoryRecord;
  walkPos: THREE.Vector3;
  walkYaw: number;
}

export interface MuseumSceneHandles {
  leftDoorPivot: THREE.Group;
  rightDoorPivot: THREE.Group;
  proposalScreenMesh: THREE.Mesh;
  proposalPosition: THREE.Vector3;
  exhibitStops: ExhibitStop[];
  walkableBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  updateProposalScreen: (opts: ProposalScreenOptions) => void;
  burstHearts: (origin: THREE.Vector3, count?: number) => void;
  updateParticles: (dt: number, emitOrigin: THREE.Vector3 | null) => void;
  dispose: () => void;
}

interface HeartParticle {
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

  scene.background = new THREE.Color('#eae5dc');
  scene.fog = new THREE.Fog('#eae5dc', 22, 62);

  // Calibrated soft gallery lighting (warm key + cool/neutral hemi, zero washout)
  const hemi = new THREE.HemisphereLight('#fffdf8', '#cfc8bc', 0.9);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#fff6e8', 1.15);
  keyLight.position.set(5, 11, 8);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 45;
    keyLight.shadow.camera.left = -12;
    keyLight.shadow.camera.right = 12;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  // Compute dynamic hall length based on Supabase memories count
  const bayCount = Math.max(1, Math.ceil(memories.length / 2));
  const baySpacing = 6.2;
  const doorZ = 11.4;
  const startGalleryZ = 5.4;
  const proposalZ = startGalleryZ - bayCount * baySpacing - 4.4;
  const backWallZ = proposalZ - 3.6;
  const hallWidth = 11.6;
  const wallHeight = 4.6;
  const totalDepth = doorZ - backWallZ + 12;
  const centerZ = (doorZ + 7 + backWallZ) / 2;

  // Materials matching the video (bone limestone, matte obsidian partitions, warm wood)
  const floorTex = track(createMuseumFloorTexture());
  floorTex.anisotropy = Math.min(maxAnisotropy, 8);

  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.42,
      metalness: 0.05,
    })
  );
  const outerWallMat = track(
    new THREE.MeshStandardMaterial({ color: '#ece7de', roughness: 0.88 })
  );
  const obsidianMat = track(
    new THREE.MeshStandardMaterial({ color: '#181718', roughness: 0.72, metalness: 0.04 })
  );
  const ceilingMat = track(
    new THREE.MeshStandardMaterial({ color: '#1c1b1d', roughness: 0.85 })
  );
  const plinthMat = track(
    new THREE.MeshStandardMaterial({ color: '#f5f1e9', roughness: 0.65 })
  );
  const goldTrimMat = track(
    new THREE.MeshStandardMaterial({ color: '#c7aa70', roughness: 0.35, metalness: 0.75 })
  );
  const doorWoodMat = track(
    new THREE.MeshStandardMaterial({ color: '#6e3f24', roughness: 0.58 })
  );
  const alabasterMat = track(
    new THREE.MeshStandardMaterial({ color: '#f3eee4', roughness: 0.75 })
  );

  // Floor
  const floor = new THREE.Mesh(
    track(new THREE.PlaneGeometry(hallWidth + 8, totalDepth)),
    floorMat
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, centerZ);
  floor.receiveShadow = !isSoftwareGl;
  scene.add(floor);

  // Perimeter gallery walls (side walls + back proposal wall)
  const insideLen = doorZ - backWallZ;
  const insideCenterZ = (doorZ + backWallZ) / 2;

  const leftWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.35, wallHeight, insideLen)),
    outerWallMat
  );
  leftWall.position.set(-hallWidth / 2, wallHeight / 2, insideCenterZ);
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.35, wallHeight, insideLen)),
    outerWallMat
  );
  rightWall.position.set(hallWidth / 2, wallHeight / 2, insideCenterZ);
  scene.add(rightWall);

  const backWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(hallWidth + 0.4, wallHeight, 0.4)),
    outerWallMat
  );
  backWall.position.set(0, wallHeight / 2, backWallZ);
  scene.add(backWall);

  // Dark architectural grid ceiling (matching 00:02-00:04)
  const ceiling = new THREE.Mesh(
    track(new THREE.PlaneGeometry(hallWidth, insideLen)),
    ceilingMat
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, wallHeight, insideCenterZ);
  scene.add(ceiling);

  // Subtle recessed light panels & warm point lights along ceiling
  const lightPanelGeo = track(new THREE.PlaneGeometry(0.85, 0.85));
  const lightPanelMat = track(
    new THREE.MeshBasicMaterial({ color: '#fff4df' })
  );
  for (let z = doorZ - 3.0; z > backWallZ + 1.5; z -= 5.2) {
    const panel = new THREE.Mesh(lightPanelGeo, lightPanelMat);
    panel.rotation.x = Math.PI / 2;
    panel.position.set(0, wallHeight - 0.02, z);
    scene.add(panel);

    const pLight = new THREE.PointLight('#fff3dc', 2.4, 14, 1.8);
    pLight.position.set(0, wallHeight - 0.45, z);
    scene.add(pLight);
  }

  // Classical Alabaster Museum Entrance Facade (matching 00:00)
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

  // Columns flanking the mahogany double doors
  [-1.85, 1.85].forEach((cx) => {
    const col = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.18, 0.21, 3.4, 16)),
      alabasterMat
    );
    col.position.set(cx, 1.7, 0.38);
    facadeGroup.add(col);
  });

  // "Our Museum" frieze plaque above doors
  const signTex = track(createFacadeSignTexture(museumTitle));
  const signMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2.4, 0.6)),
    track(new THREE.MeshBasicMaterial({ map: signTex }))
  );
  signMesh.position.set(0, 3.65, 0.3);
  facadeGroup.add(signMesh);

  // Animated Double Mahogany Doors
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

  const frameOuterGeo = track(new THREE.BoxGeometry(2.05, 1.55, 0.09));
  const frameMatteGeo = track(new THREE.PlaneGeometry(1.88, 1.38));
  const photoPlaneGeo = track(new THREE.PlaneGeometry(1.7, 1.2));
  const fixtureBarGeo = track(new THREE.BoxGeometry(0.55, 0.04, 0.06));
  const fixtureArmGeo = track(new THREE.BoxGeometry(0.04, 0.04, 0.18));

  memories.forEach((mem, idx) => {
    const isLeft = idx % 2 === 0;
    const bayIdx = Math.floor(idx / 2);
    const zPos = startGalleryZ - bayIdx * baySpacing;
    const xPos = isLeft ? -2.45 : 2.45;
    const faceFront = true;

    // Freestanding matte obsidian museum partition wall (00:02-00:04)
    const partition = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.2, 3.3, 0.36)),
      obsidianMat
    );
    partition.position.set(xPos, 1.65, zPos);
    partition.castShadow = !isSoftwareGl;
    partition.receiveShadow = !isSoftwareGl;
    scene.add(partition);

    const mountZ = zPos + (faceFront ? 0.21 : -0.21);

    // Frame group
    const frameGroup = new THREE.Group();
    frameGroup.position.set(xPos, 1.92, mountZ);
    scene.add(frameGroup);

    const outerFrame = new THREE.Mesh(frameOuterGeo, obsidianMat);
    outerFrame.userData.memoryIndex = idx;
    outerFrame.layers.enable(1);
    frameGroup.add(outerFrame);

    const matte = new THREE.Mesh(frameMatteGeo, plinthMat);
    matte.position.z = 0.048;
    matte.userData.memoryIndex = idx;
    matte.layers.enable(1);
    frameGroup.add(matte);

    const fallbackTex = track(createFallbackMemoryTexture(mem.title, mem.date));
    const photoMat = track(
      new THREE.MeshBasicMaterial({ map: fallbackTex })
    );
    const photoMesh = new THREE.Mesh(photoPlaneGeo, photoMat);
    photoMesh.position.z = 0.052;
    photoMesh.userData.memoryIndex = idx;
    photoMesh.layers.enable(1);
    frameGroup.add(photoMesh);

    const url = getMemoryPhotoUrl(mem.image_path);
    if (url) {
      texLoader.load(
        url,
        (loadedTex) => {
          loadedTex.colorSpace = THREE.SRGBColorSpace;
          loadedTex.anisotropy = Math.min(maxAnisotropy, 8);
          loadedTex.generateMipmaps = true;
          loadedTex.needsUpdate = true;
          photoMat.map = loadedTex;
          photoMat.needsUpdate = true;
          disposables.push(loadedTex);
        },
        undefined,
        () => {
          // Keep graceful archival fallback texture on load failure
        }
      );
    }

    // Small warm picture light fixture above frame
    const arm = new THREE.Mesh(fixtureArmGeo, obsidianMat);
    arm.position.set(0, 0.92, 0.1);
    frameGroup.add(arm);

    const bar = new THREE.Mesh(fixtureBarGeo, goldTrimMat);
    bar.position.set(0, 0.92, 0.2);
    frameGroup.add(bar);

    if (!isSoftwareGl) {
      const spot = new THREE.SpotLight('#fff0d6', 3.2, 6, Math.PI * 0.24, 0.55, 1.4);
      spot.position.set(xPos, 3.05, mountZ + 0.85);
      spot.target.position.set(xPos, 1.85, mountZ);
      scene.add(spot);
      scene.add(spot.target);
    }

    // White museum display pedestal beside/below frame (00:02-00:04)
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
  });

  // Proposal Sanctuary at the far end (00:05-00:18)
  const proposalPosition = new THREE.Vector3(0, 0, proposalZ + 2.2);

  // Wooden museum bench in front of Proposal Screen (00:05-00:07)
  const benchGroup = new THREE.Group();
  benchGroup.position.set(0, 0, proposalZ + 1.15);
  const benchTop = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.3, 0.08, 0.62)),
    track(new THREE.MeshStandardMaterial({ color: '#c49d70', roughness: 0.6 }))
  );
  benchTop.position.y = 0.46;
  benchTop.castShadow = !isSoftwareGl;
  benchGroup.add(benchTop);

  [-0.95, 0.95].forEach((lx) => {
    const leg = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.09, 0.44, 0.52)),
      obsidianMat
    );
    leg.position.set(lx, 0.22, 0);
    benchGroup.add(leg);
  });
  scene.add(benchGroup);

  // Large Framed Proposal Wall Screen (00:05-00:18)
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 1024;
  screenCanvas.height = 540;
  const screenTex = track(new THREE.CanvasTexture(screenCanvas));
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = Math.min(maxAnisotropy, 8);

  const screenBorder = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.55, 3.05, 0.14)),
    obsidianMat
  );
  screenBorder.position.set(0, 2.05, backWallZ + 0.26);
  scene.add(screenBorder);

  const proposalScreenMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(5.2, 2.75)),
    track(new THREE.MeshBasicMaterial({ map: screenTex }))
  );
  proposalScreenMesh.position.set(0, 2.05, backWallZ + 0.35);
  proposalScreenMesh.userData.isProposalScreen = true;
  proposalScreenMesh.layers.enable(1);
  scene.add(proposalScreenMesh);

  // 3D Celebratory Heart Particles Pool
  const heartGeo = track(createHeartGeometry());
  const heartMatRed = track(
    new THREE.MeshStandardMaterial({
      color: '#d9385a',
      emissive: '#78162c',
      emissiveIntensity: 0.35,
      roughness: 0.35,
    })
  );
  const heartMatPink = track(
    new THREE.MeshStandardMaterial({
      color: '#f29eb3',
      emissive: '#943c54',
      emissiveIntensity: 0.25,
      roughness: 0.4,
    })
  );

  const hearts: HeartParticle[] = [];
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
    proposalScreenMesh,
    proposalPosition,
    exhibitStops,
    walkableBounds: {
      minX: -hallWidth / 2 + 0.85,
      maxX: hallWidth / 2 - 0.85,
      minZ: backWallZ + 1.4,
      maxZ: doorZ + 3.0,
    },
    updateProposalScreen: (opts) => {
      drawProposalScreenCanvas(screenCanvas, opts);
      screenTex.needsUpdate = true;
    },
    burstHearts: (origin, count = 42) => {
      for (let i = 0; i < count; i++) {
        spawnHeart(origin);
      }
    },
    updateParticles: (dt, emitOrigin) => {
      if (emitOrigin) {
        emitTimer += dt;
        if (emitTimer > 0.09) {
          emitTimer = 0;
          spawnHeart(emitOrigin);
        }
      }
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
    },
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
