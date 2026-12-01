import * as THREE from 'three';
import { DecorItemType, RoomId } from '../types/museum';
import {
  createAlponaRugTexture,
  createBengaliFloorTexture,
  createKulaArtTexture,
  createRickshawArtTexture,
} from './proceduralTextures';

export interface BengaliAssetKit {
  disposables: Array<{ dispose: () => void }>;
  marigoldOrangeMat: THREE.MeshStandardMaterial;
  marigoldYellowMat: THREE.MeshStandardMaterial;
  jasmineMat: THREE.MeshStandardMaterial;
  crimsonMat: THREE.MeshStandardMaterial;
  ivoryMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  terracottaMat: THREE.MeshStandardMaterial;
  darkWoodMat: THREE.MeshStandardMaterial;
  leafMat: THREE.MeshStandardMaterial;
  flameMat: THREE.MeshBasicMaterial;
  bengaliFloorMat: THREE.MeshStandardMaterial;
  alponaRugMat: THREE.MeshStandardMaterial;
  kulaMat: THREE.MeshStandardMaterial;
  rickshawArtMat: THREE.MeshStandardMaterial;
  puffGeo: THREE.IcosahedronGeometry;
  flameGeo: THREE.ConeGeometry;
  dispose: () => void;
}

export function createBengaliAssetKit(maxAnisotropy: number): BengaliAssetKit {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const floorTex = track(createBengaliFloorTexture());
  floorTex.anisotropy = Math.min(maxAnisotropy, 8);
  const rugTex = track(createAlponaRugTexture());
  rugTex.anisotropy = Math.min(maxAnisotropy, 8);
  const kulaTex = track(createKulaArtTexture());
  kulaTex.anisotropy = Math.min(maxAnisotropy, 4);
  const rickshawTex = track(createRickshawArtTexture());
  rickshawTex.anisotropy = Math.min(maxAnisotropy, 4);

  const marigoldOrangeMat = track(
    new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.72 })
  );
  const marigoldYellowMat = track(
    new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.68 })
  );
  const jasmineMat = track(
    new THREE.MeshStandardMaterial({ color: '#fffcf5', roughness: 0.65 })
  );
  const crimsonMat = track(
    new THREE.MeshStandardMaterial({ color: '#a81c26', roughness: 0.65 })
  );
  const ivoryMat = track(
    new THREE.MeshStandardMaterial({ color: '#fbf5ea', roughness: 0.6 })
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({ color: '#d4a64a', roughness: 0.28, metalness: 0.85 })
  );
  const terracottaMat = track(
    new THREE.MeshStandardMaterial({ color: '#b45333', roughness: 0.82 })
  );
  const darkWoodMat = track(
    new THREE.MeshStandardMaterial({ color: '#5c331c', roughness: 0.66 })
  );
  const leafMat = track(
    new THREE.MeshStandardMaterial({ color: '#2f7a3c', roughness: 0.65 })
  );
  const flameMat = track(
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.55, 1.05, 0.35) })
  );
  const bengaliFloorMat = track(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.66,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const alponaRugMat = track(
    new THREE.MeshStandardMaterial({
      map: rugTex,
      roughness: 0.86,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const kulaMat = track(
    new THREE.MeshStandardMaterial({ map: kulaTex, roughness: 0.75 })
  );
  const rickshawArtMat = track(
    new THREE.MeshStandardMaterial({ map: rickshawTex, roughness: 0.55 })
  );

  const puffGeo = track(new THREE.IcosahedronGeometry(0.065, 1));
  const flameGeo = track(new THREE.ConeGeometry(0.022, 0.068, 7));

  return {
    disposables,
    marigoldOrangeMat,
    marigoldYellowMat,
    jasmineMat,
    crimsonMat,
    ivoryMat,
    brassMat,
    terracottaMat,
    darkWoodMat,
    leafMat,
    flameMat,
    bengaliFloorMat,
    alponaRugMat,
    kulaMat,
    rickshawArtMat,
    puffGeo,
    flameGeo,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}

function addInstancedGarlandFromCurve(
  parent: THREE.Group,
  curve: THREE.CatmullRomCurve3,
  count: number,
  kit: BengaliAssetKit
): void {
  const mat = kit.marigoldOrangeMat;
  const inst = new THREE.InstancedMesh(kit.puffGeo, mat, count);
  const dummy = new THREE.Object3D();
  const cOrange = new THREE.Color('#f97316');
  const cGold = new THREE.Color('#facc15');
  const cRed = new THREE.Color('#dc2626');

  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count - 1);
    const pt = curve.getPoint(t);
    dummy.position.copy(pt);
    const s = 0.85 + (i % 3) * 0.12;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    inst.setColorAt(
      i,
      i % 5 === 0 ? cRed : i % 2 === 0 ? cOrange : cGold
    );
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  parent.add(inst);
}

export function buildBrassLampGroup(
  kit: BengaliAssetKit,
  flamesOut: THREE.Object3D[],
  withLight = false
): THREE.Group {
  const grp = new THREE.Group();

  const profile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.2, 0.06),
    new THREE.Vector2(0.07, 0.14),
    new THREE.Vector2(0.045, 0.55),
    new THREE.Vector2(0.09, 0.65),
    new THREE.Vector2(0.04, 0.74),
    new THREE.Vector2(0.035, 1.05),
    new THREE.Vector2(0.18, 1.12),
    new THREE.Vector2(0.16, 1.18),
    new THREE.Vector2(0.05, 1.15),
    new THREE.Vector2(0.03, 1.32),
    new THREE.Vector2(0.0, 1.38),
  ];
  const standGeo = new THREE.LatheGeometry(profile, 16);
  kit.disposables.push(standGeo);
  const stand = new THREE.Mesh(standGeo, kit.brassMat);
  grp.add(stand);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const flame = new THREE.Mesh(kit.flameGeo, kit.flameMat);
    flame.position.set(Math.cos(a) * 0.14, 1.21, Math.sin(a) * 0.14);
    grp.add(flame);
    flamesOut.push(flame);
  }

  if (withLight) {
    const light = new THREE.PointLight('#ffb75c', 0.65, 5.5, 1.8);
    light.position.set(0, 1.32, 0);
    grp.add(light);
  }

  return grp;
}

export function buildDiyaSetGroup(
  kit: BengaliAssetKit,
  flamesOut: THREE.Object3D[],
  withLight = false
): THREE.Group {
  const grp = new THREE.Group();

  const thaliGeo = new THREE.CylinderGeometry(0.42, 0.34, 0.03, 20);
  const diyaGeo = new THREE.CylinderGeometry(0.07, 0.04, 0.055, 10);
  kit.disposables.push(thaliGeo, diyaGeo);

  const thali = new THREE.Mesh(thaliGeo, kit.brassMat);
  thali.position.y = 0.015;
  grp.add(thali);

  const count = 6;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const dx = Math.cos(a) * 0.25;
    const dz = Math.sin(a) * 0.25;

    const diya = new THREE.Mesh(diyaGeo, kit.terracottaMat);
    diya.position.set(dx, 0.055, dz);
    grp.add(diya);

    const flame = new THREE.Mesh(kit.flameGeo, kit.flameMat);
    flame.position.set(dx, 0.11, dz);
    grp.add(flame);
    flamesOut.push(flame);
  }

  // Center rangoli flower puff
  const centerDiya = new THREE.Mesh(diyaGeo, kit.terracottaMat);
  centerDiya.position.set(0, 0.055, 0);
  grp.add(centerDiya);
  const cFlame = new THREE.Mesh(kit.flameGeo, kit.flameMat);
  cFlame.position.set(0, 0.11, 0);
  grp.add(cFlame);
  flamesOut.push(cFlame);

  if (withLight) {
    const glow = new THREE.PointLight('#ffb04f', 0.45, 4.2, 1.8);
    glow.position.set(0, 0.28, 0);
    grp.add(glow);
  }

  return grp;
}

function buildMangalGhot(kit: BengaliAssetKit): THREE.Group {
  const grp = new THREE.Group();

  const pedGeo = new THREE.BoxGeometry(0.42, 0.56, 0.42);
  const potProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.11, 0),
    new THREE.Vector2(0.16, 0.12),
    new THREE.Vector2(0.15, 0.22),
    new THREE.Vector2(0.08, 0.3),
    new THREE.Vector2(0.12, 0.35),
    new THREE.Vector2(0.08, 0.35),
  ];
  const potGeo = new THREE.LatheGeometry(potProfile, 14);
  const cocoGeo = new THREE.SphereGeometry(0.085, 10, 8);
  const leafGeo = new THREE.ConeGeometry(0.04, 0.22, 5);
  kit.disposables.push(pedGeo, potGeo, cocoGeo, leafGeo);

  const ped = new THREE.Mesh(pedGeo, kit.ivoryMat);
  ped.position.y = 0.28;
  grp.add(ped);

  const pot = new THREE.Mesh(potGeo, kit.brassMat);
  pot.position.y = 0.56;
  grp.add(pot);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leaf = new THREE.Mesh(leafGeo, kit.leafMat);
    leaf.position.set(Math.cos(a) * 0.08, 0.94, Math.sin(a) * 0.08);
    leaf.rotation.z = -Math.cos(a) * 0.85;
    leaf.rotation.x = Math.sin(a) * 0.85;
    grp.add(leaf);
  }

  const coco = new THREE.Mesh(cocoGeo, kit.terracottaMat);
  coco.position.y = 0.96;
  grp.add(coco);

  return grp;
}

function buildShankhaStand(kit: BengaliAssetKit): THREE.Group {
  const grp = new THREE.Group();
  const pedGeo = new THREE.CylinderGeometry(0.22, 0.26, 0.72, 16);
  const shellGeo = new THREE.ConeGeometry(0.11, 0.34, 12);
  const bandGeo = new THREE.TorusGeometry(0.075, 0.012, 6, 16);
  kit.disposables.push(pedGeo, shellGeo, bandGeo);

  const ped = new THREE.Mesh(pedGeo, kit.crimsonMat);
  ped.position.y = 0.36;
  grp.add(ped);

  const collar = new THREE.Mesh(bandGeo, kit.brassMat);
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(2.8, 2.8, 1);
  collar.position.y = 0.72;
  grp.add(collar);

  const shell = new THREE.Mesh(shellGeo, kit.ivoryMat);
  shell.position.y = 0.84;
  shell.rotation.z = Math.PI * 0.42;
  grp.add(shell);

  const redBand = new THREE.Mesh(bandGeo, kit.crimsonMat);
  redBand.position.set(0.02, 0.85, 0);
  redBand.rotation.y = Math.PI / 2;
  grp.add(redBand);

  return grp;
}

function buildPalkiShowcase(kit: BengaliAssetKit): THREE.Group {
  const grp = new THREE.Group();

  const baseGeo = new THREE.BoxGeometry(1.15, 0.14, 0.78);
  const postGeo = new THREE.CylinderGeometry(0.032, 0.036, 1.05, 8);
  const roofGeo = new THREE.ConeGeometry(0.75, 0.42, 4);
  const poleGeo = new THREE.CylinderGeometry(0.028, 0.028, 2.2, 8);
  const curtainGeo = new THREE.BoxGeometry(1.06, 0.24, 0.04);
  kit.disposables.push(baseGeo, postGeo, roofGeo, poleGeo, curtainGeo);

  const base = new THREE.Mesh(baseGeo, kit.darkWoodMat);
  base.position.y = 0.28;
  grp.add(base);

  const cushion = new THREE.Mesh(
    kit.disposables.push(new THREE.BoxGeometry(0.98, 0.08, 0.64))
      ? (kit.disposables[kit.disposables.length - 1] as THREE.BoxGeometry)
      : baseGeo,
    kit.crimsonMat
  );
  cushion.position.y = 0.39;
  grp.add(cushion);

  [
    [-0.5, -0.32],
    [0.5, -0.32],
    [-0.5, 0.32],
    [0.5, 0.32],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(postGeo, kit.brassMat);
    post.position.set(px, 0.86, pz);
    grp.add(post);
  });

  const roof = new THREE.Mesh(roofGeo, kit.crimsonMat);
  roof.position.y = 1.56;
  roof.rotation.y = Math.PI / 4;
  grp.add(roof);

  const finialGeo = new THREE.SphereGeometry(0.06, 8, 8);
  kit.disposables.push(finialGeo);
  const finial = new THREE.Mesh(finialGeo, kit.brassMat);
  finial.position.y = 1.79;
  grp.add(finial);

  const pole1 = new THREE.Mesh(poleGeo, kit.darkWoodMat);
  pole1.rotation.z = Math.PI / 2;
  pole1.position.set(0, 0.24, 0.34);
  grp.add(pole1);

  const pole2 = pole1.clone();
  pole2.position.z = -0.34;
  grp.add(pole2);

  const curtain = new THREE.Mesh(curtainGeo, kit.brassMat);
  curtain.position.set(0, 1.24, 0.35);
  grp.add(curtain);

  return grp;
}

function buildFlowerSwingGroup(kit: BengaliAssetKit): {
  group: THREE.Group;
  seatPivot: THREE.Group;
} {
  const grp = new THREE.Group();
  const postGeo = new THREE.CylinderGeometry(0.045, 0.055, 2.25, 8);
  const barGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.8, 8);
  const ropeGeo = new THREE.CylinderGeometry(0.015, 0.015, 1.5, 6);
  const seatGeo = new THREE.BoxGeometry(1.18, 0.08, 0.48);
  const cushionGeo = new THREE.BoxGeometry(1.06, 0.07, 0.42);
  kit.disposables.push(postGeo, barGeo, ropeGeo, seatGeo, cushionGeo);

  [-0.84, 0.84].forEach((sx) => {
    const legA = new THREE.Mesh(postGeo, kit.darkWoodMat);
    legA.position.set(sx, 1.08, 0.24);
    legA.rotation.x = 0.16;
    grp.add(legA);

    const legB = new THREE.Mesh(postGeo, kit.darkWoodMat);
    legB.position.set(sx, 1.08, -0.24);
    legB.rotation.x = -0.16;
    grp.add(legB);
  });

  const topBar = new THREE.Mesh(barGeo, kit.darkWoodMat);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.y = 2.16;
  grp.add(topBar);

  // Marigold garland across top bar
  const topCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.84, 2.15, 0.06),
    new THREE.Vector3(-0.4, 2.02, 0.08),
    new THREE.Vector3(0, 1.98, 0.08),
    new THREE.Vector3(0.4, 2.02, 0.08),
    new THREE.Vector3(0.84, 2.15, 0.06),
  ]);
  addInstancedGarlandFromCurve(grp, topCurve, 18, kit);

  const seatPivot = new THREE.Group();
  seatPivot.position.set(0, 2.16, 0);
  grp.add(seatPivot);

  [-0.5, 0.5].forEach((rx) => {
    const rope = new THREE.Mesh(ropeGeo, kit.brassMat);
    rope.position.set(rx, -0.82, 0);
    seatPivot.add(rope);
  });

  const seat = new THREE.Mesh(seatGeo, kit.darkWoodMat);
  seat.position.y = -1.58;
  seatPivot.add(seat);

  const cushion = new THREE.Mesh(cushionGeo, kit.crimsonMat);
  cushion.position.y = -1.52;
  seatPivot.add(cushion);

  return { group: grp, seatPivot };
}

function buildRickshawGroup(kit: BengaliAssetKit): THREE.Group {
  const grp = new THREE.Group();

  const wheelGeo = new THREE.TorusGeometry(0.32, 0.032, 8, 20);
  const rimGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.6, 6);
  const chassisGeo = new THREE.BoxGeometry(0.76, 0.1, 1.12);
  const seatGeo = new THREE.BoxGeometry(0.72, 0.16, 0.48);
  const backGeo = new THREE.BoxGeometry(0.72, 0.45, 0.08);
  const hoodGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.78, 12, 1, false, 0, Math.PI);
  const handleGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.64, 8);
  kit.disposables.push(
    wheelGeo,
    rimGeo,
    chassisGeo,
    seatGeo,
    backGeo,
    hoodGeo,
    handleGeo
  );

  // Rear wheels + front wheel
  [
    [-0.44, 0.34, -0.25],
    [0.44, 0.34, -0.25],
    [0, 0.34, 0.65],
  ].forEach(([wx, wy, wz]) => {
    const wheel = new THREE.Mesh(wheelGeo, kit.darkWoodMat);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(wx, wy, wz);
    grp.add(wheel);

    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(rimGeo, kit.brassMat);
      spoke.rotation.x = (s / 3) * Math.PI;
      spoke.position.set(wx, wy, wz);
      grp.add(spoke);
    }
  });

  const chassis = new THREE.Mesh(chassisGeo, kit.crimsonMat);
  chassis.position.set(0, 0.38, 0.08);
  grp.add(chassis);

  const seat = new THREE.Mesh(seatGeo, kit.crimsonMat);
  seat.position.set(0, 0.5, -0.26);
  grp.add(seat);

  const back = new THREE.Mesh(backGeo, kit.rickshawArtMat);
  back.position.set(0, 0.78, -0.48);
  grp.add(back);

  const hood = new THREE.Mesh(hoodGeo, kit.rickshawArtMat);
  hood.rotation.z = Math.PI / 2;
  hood.rotation.x = -0.35;
  hood.position.set(0, 1.02, -0.24);
  grp.add(hood);

  // Handlebars
  const stem = new THREE.Mesh(handleGeo, kit.brassMat);
  stem.position.set(0, 0.66, 0.56);
  grp.add(stem);

  const bar = new THREE.Mesh(handleGeo, kit.brassMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.96, 0.56);
  grp.add(bar);

  return grp;
}

export function buildPlaceableDecorMesh(
  type: DecorItemType,
  kit: BengaliAssetKit,
  flamesOut: THREE.Object3D[],
  swingsOut: THREE.Object3D[]
): THREE.Group {
  if (type === 'alpona_rug') {
    const grp = new THREE.Group();
    const rugGeo = new THREE.CircleGeometry(1.35, 32);
    kit.disposables.push(rugGeo);
    const mesh = new THREE.Mesh(rugGeo, kit.alponaRugMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.016;
    grp.add(mesh);
    return grp;
  }

  if (type === 'brass_lamp') {
    return buildBrassLampGroup(kit, flamesOut, false);
  }

  if (type === 'diya_set') {
    return buildDiyaSetGroup(kit, flamesOut, false);
  }

  if (type === 'flower_swing') {
    const { group, seatPivot } = buildFlowerSwingGroup(kit);
    swingsOut.push(seatPivot);
    return group;
  }

  if (type === 'rickshaw_prop') {
    return buildRickshawGroup(kit);
  }

  // marigold_garland: freestanding decorative marigold toran gate arch
  const grp = new THREE.Group();
  const postGeo = new THREE.CylinderGeometry(0.04, 0.05, 2.3, 8);
  const baseGeo = new THREE.CylinderGeometry(0.22, 0.26, 0.12, 12);
  kit.disposables.push(postGeo, baseGeo);

  [-0.95, 0.95].forEach((px) => {
    const b = new THREE.Mesh(baseGeo, kit.brassMat);
    b.position.set(px, 0.06, 0);
    grp.add(b);
    const p = new THREE.Mesh(postGeo, kit.darkWoodMat);
    p.position.set(px, 1.15, 0);
    grp.add(p);
  });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.95, 2.25, 0),
    new THREE.Vector3(-0.45, 1.85, 0.05),
    new THREE.Vector3(0, 1.72, 0.06),
    new THREE.Vector3(0.45, 1.85, 0.05),
    new THREE.Vector3(0.95, 2.25, 0),
  ]);
  addInstancedGarlandFromCurve(grp, curve, 22, kit);
  return grp;
}

export function buildBengaliRoomOverlay(
  roomId: RoomId,
  zMin: number,
  zMax: number,
  hallWidth: number,
  wallHeight: number,
  kit: BengaliAssetKit,
  flamesOut: THREE.Object3D[]
): THREE.Group {
  const grp = new THREE.Group();
  const len = Math.max(2, zMax - zMin);
  const centerZ = (zMin + zMax) / 2;

  // 1. Alpona on Red/Terracotta Floor
  const floorGeo = new THREE.PlaneGeometry(hallWidth - 0.35, len);
  kit.disposables.push(floorGeo);
  const floorOverlay = new THREE.Mesh(floorGeo, kit.bengaliFloorMat);
  floorOverlay.rotation.x = -Math.PI / 2;
  floorOverlay.position.set(0, 0.008, centerZ);
  floorOverlay.receiveShadow = true;
  grp.add(floorOverlay);

  // 2. Red-White-Gold Wall Bands & Trim
  const bandGeo = new THREE.BoxGeometry(0.07, 0.24, len);
  const creamBandGeo = new THREE.BoxGeometry(0.06, 0.14, len);
  kit.disposables.push(bandGeo, creamBandGeo);
  [-hallWidth / 2 + 0.21, hallWidth / 2 - 0.21].forEach((wx) => {
    const redBand = new THREE.Mesh(bandGeo, kit.crimsonMat);
    redBand.position.set(wx, 0.28, centerZ);
    grp.add(redBand);

    const upperCream = new THREE.Mesh(creamBandGeo, kit.ivoryMat);
    upperCream.position.set(wx, 3.45, centerZ);
    grp.add(upperCream);
  });

  // 3. Ceiling Marigold Garlands draped every ~4m
  for (let z = zMax - 1.4; z >= zMin + 1.1; z -= 3.8) {
    const swag = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.8, wallHeight - 0.15, z),
      new THREE.Vector3(-2.3, wallHeight - 0.65, z - 0.15),
      new THREE.Vector3(0, wallHeight - 0.8, z),
      new THREE.Vector3(2.3, wallHeight - 0.65, z + 0.15),
      new THREE.Vector3(4.8, wallHeight - 0.15, z),
    ]);
    addInstancedGarlandFromCurve(grp, swag, 26, kit);
  }

  // Room-specific Bengali wedding / Pohela Boishakh props
  if (roomId === 'foyer') {
    // Doorframe marigold garland toran
    const doorCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.45, 3.02, zMax - 0.12),
      new THREE.Vector3(-0.7, 2.75, zMax - 0.14),
      new THREE.Vector3(0, 2.66, zMax - 0.14),
      new THREE.Vector3(0.7, 2.75, zMax - 0.14),
      new THREE.Vector3(1.45, 3.02, zMax - 0.12),
    ]);
    addInstancedGarlandFromCurve(grp, doorCurve, 18, kit);

    // Mangalghot kalash flanking entrance
    const mgLeft = buildMangalGhot(kit);
    mgLeft.position.set(-2.35, 0, zMax - 0.75);
    grp.add(mgLeft);

    const mgRight = buildMangalGhot(kit);
    mgRight.position.set(2.35, 0, zMax - 0.75);
    grp.add(mgRight);

    // Decorated wooden Kula plaques on left & right walls
    const kulaGeo = new THREE.BoxGeometry(0.06, 0.92, 0.72);
    kit.disposables.push(kulaGeo);
    [-hallWidth / 2 + 0.25, hallWidth / 2 - 0.25].forEach((kx) => {
      const kula = new THREE.Mesh(kulaGeo, kit.kulaMat);
      kula.position.set(kx, 2.1, centerZ);
      grp.add(kula);
    });

    // Brass Pradip lamp on right corner
    const pradip = buildBrassLampGroup(kit, flamesOut, true);
    pradip.position.set(4.5, 0, zMax - 1.5);
    grp.add(pradip);
  } else if (roomId === 'gallery') {
    // Earthen Diya sets in corners + Shankha stand (kept clear of multi-gallery partition walls)
    const diyaL = buildDiyaSetGroup(kit, flamesOut, true);
    diyaL.position.set(-4.75, 0, zMax - 2.3);
    grp.add(diyaL);

    const shankha = buildShankhaStand(kit);
    shankha.position.set(4.75, 0, zMax - 2.3);
    grp.add(shankha);
  } else if (roomId === 'sanctuary') {
    // Decorated Palki showcase & Brass Pradip lamps flanking the proposal sanctuary
    const palki = buildPalkiShowcase(kit);
    palki.position.set(-4.35, 0, centerZ + 0.4);
    palki.rotation.y = Math.PI * 0.22;
    grp.add(palki);

    const lampL = buildBrassLampGroup(kit, flamesOut, true);
    lampL.position.set(-3.2, 0, zMin + 0.85);
    grp.add(lampL);

    const lampR = buildBrassLampGroup(kit, flamesOut, false);
    lampR.position.set(3.2, 0, zMin + 0.85);
    grp.add(lampR);

    const diyaCenter = buildDiyaSetGroup(kit, flamesOut, false);
    diyaCenter.position.set(4.35, 0, centerZ + 0.4);
    grp.add(diyaCenter);
  }

  return grp;
}
