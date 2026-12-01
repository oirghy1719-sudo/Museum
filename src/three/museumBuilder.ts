import * as THREE from 'three';
import { getMemoryPhotoUrl } from '../lib/supabase';
import { MemoryRecord } from '../types/museum';
import {
  createFacadeSignTexture,
  createFallbackMemoryTexture,
  createFrameWallShadowTexture,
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

  // Dynamic hall sizing for all Supabase memories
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

  // Pastel ivory, blush pink, warm-white & soft gold palette
  const floorTex = track(createMuseumFloorTexture());
  floorTex.anisotropy = Math.min(maxAnisotropy, 8);

  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.56,
      metalness: 0.04,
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

  // Pale Marble Floor
  const floor = new THREE.Mesh(
    track(new THREE.PlaneGeometry(hallWidth + 8, totalDepth)),
    floorMat
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, centerZ);
  floor.receiveShadow = !isSoftwareGl;
  scene.add(floor);

  const insideLen = doorZ - backWallZ;
  const insideCenterZ = (doorZ + backWallZ) / 2;

  // Bright, airy warm-white perimeter walls + gold skirting & crown trims
  const leftWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.35, wallHeight, insideLen)),
    warmWallMat
  );
  leftWall.position.set(-hallWidth / 2, wallHeight / 2, insideCenterZ);
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.35, wallHeight, insideLen)),
    warmWallMat
  );
  rightWall.position.set(hallWidth / 2, wallHeight / 2, insideCenterZ);
  scene.add(rightWall);

  const backWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(hallWidth + 0.4, wallHeight, 0.4)),
    warmWallMat
  );
  backWall.position.set(0, wallHeight / 2, backWallZ);
  scene.add(backWall);

  // Soft gold skirting boards & upper wall trims
  [-hallWidth / 2 + 0.19, hallWidth / 2 - 0.19].forEach((wx) => {
    const skirt = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.05, 0.16, insideLen)),
      goldTrimMat
    );
    skirt.position.set(wx, 0.08, insideCenterZ);
    scene.add(skirt);

    const rail = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.05, 0.06, insideLen)),
      goldTrimMat
    );
    rail.position.set(wx, 3.65, insideCenterZ);
    scene.add(rail);
  });

  // Back wall blush accent panel + gold trim
  const backBlush = new THREE.Mesh(
    track(new THREE.PlaneGeometry(7.2, 3.6)),
    blushAccentMat
  );
  backBlush.position.set(0, 2.05, backWallZ + 0.22);
  scene.add(backBlush);

  // Bright ivory ceiling
  const ceiling = new THREE.Mesh(
    track(new THREE.PlaneGeometry(hallWidth, insideLen)),
    ceilingMat
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, wallHeight, insideCenterZ);
  scene.add(ceiling);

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

    // Arched windows with soft light rays on alternating side walls
    [-1, 1].forEach((side) => {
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

      // Soft angled light ray from window
      const ray = new THREE.Mesh(track(new THREE.PlaneGeometry(1.1, 3.4)), rayMat);
      ray.position.set(wx - side * 1.1, 1.45, z);
      ray.rotation.z = side * 0.58;
      ray.rotation.y = Math.PI / 2;
      scene.add(ray);
    });
  }

  // Fairy lights draped softly along the ceiling (InstancedMesh bulbs that gently bloom)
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

  const signTex = track(createFacadeSignTexture(museumTitle));
  const signMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2.4, 0.6)),
    track(new THREE.MeshBasicMaterial({ map: signTex }))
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

  const frameOuterGeo = track(new THREE.BoxGeometry(2.05, 1.55, 0.08));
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

    // Bright warm-white gallery partition wall with blush inset & gold trim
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

    // Soft wall contact shadow right behind/under each frame
    const wallShadow = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.35, 1.85)),
      frameShadowMat
    );
    wallShadow.position.set(xPos, 1.88, mountZ - 0.005);
    scene.add(wallShadow);

    const frameGroup = new THREE.Group();
    frameGroup.position.set(xPos, 1.92, mountZ);
    scene.add(frameGroup);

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
          disposables.push(loadedTex);
        },
        undefined,
        () => {
          // Keep clean archival fallback texture on error
        }
      );
    }

    // Small warm brass picture light bar above frame
    const arm = new THREE.Mesh(fixtureArmGeo, goldTrimMat);
    arm.position.set(0, 0.92, 0.09);
    frameGroup.add(arm);

    const bar = new THREE.Mesh(fixtureBarGeo, goldTrimMat);
    bar.position.set(0, 0.92, 0.19);
    frameGroup.add(bar);

    // Gentle warm cone spotlight (low intensity 0.85 so colors stay vivid & never blown out)
    if (!isSoftwareGl) {
      const spot = new THREE.SpotLight('#ffebd0', 0.85, 4.8, Math.PI * 0.22, 0.8, 1.6);
      spot.position.set(xPos, 2.95, mountZ + 0.72);
      spot.target.position.set(xPos, 1.88, mountZ);
      scene.add(spot);
      scene.add(spot.target);
    }

    // White museum display pedestal & placard below frame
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

  // Proposal Sanctuary at the far end
  const proposalPosition = new THREE.Vector3(0, 0, proposalZ + 2.2);

  // Wooden museum bench in front of Proposal Screen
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

  // Large Framed Proposal Wall Screen
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 1024;
  screenCanvas.height = 540;
  const screenTex = track(new THREE.CanvasTexture(screenCanvas));
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = Math.min(maxAnisotropy, 8);

  const screenBorder = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.55, 3.05, 0.12)),
    goldTrimMat
  );
  screenBorder.position.set(0, 2.05, backWallZ + 0.26);
  scene.add(screenBorder);

  const proposalScreenMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(5.2, 2.75)),
    track(new THREE.MeshBasicMaterial({ map: screenTex }))
  );
  proposalScreenMesh.position.set(0, 2.05, backWallZ + 0.34);
  proposalScreenMesh.userData.isProposalScreen = true;
  proposalScreenMesh.layers.enable(1);
  scene.add(proposalScreenMesh);

  // 3D Celebratory Heart Particles Pool
  const heartGeo = track(createHeartGeometry());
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
