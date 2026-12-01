import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { drawNeonSignCanvas } from './proceduralTextures';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export interface TunnelBounds {
  minZ: number;
  maxZ: number;
  halfWidth: number;
  peakY: number;
}

export interface FlowerTunnelHandles {
  bounds: TunnelBounds;
  fairyMirrorPositions: THREE.Vector3[];
}

export interface HangingOrnamentsHandles {
  update: (elapsed: number) => void;
}

export interface NameNeonSignHandles {
  setCoupleNames: (yourName: string, partnerName: string) => void;
  update: (dt: number, elapsed: number, active: boolean) => void;
  mirrorMesh: THREE.Mesh;
}

export type PetalRainMode = 'none' | 'tunnel' | 'countdown' | 'proposal' | 'light';

export interface PetalAndConfettiSystem {
  burstConfetti: (origin: THREE.Vector3, count?: number) => void;
  update: (
    dt: number,
    elapsed: number,
    mode: PetalRainMode,
    couplePos: THREE.Vector3,
    tunnelBounds: TunnelBounds
  ) => void;
}

/**
 * Builds a single sculpted multi-petal rose BufferGeometry (merged once, instanced everywhere).
 */
export function createSculptedRoseGeometry(
  track: <T extends { dispose: () => void }>(item: T) => T
): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Tight inner rosebud center
  const center = new THREE.SphereGeometry(0.036, 8, 6);
  center.scale(1, 1.15, 1);
  center.translate(0, 0.015, 0);
  parts.push(center);

  // 5 outer cupped petals angled around the bud
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const petal = new THREE.SphereGeometry(0.038, 7, 6);
    petal.scale(1.15, 0.9, 0.42);
    petal.rotateX(0.32);
    petal.rotateY(a);
    petal.translate(Math.sin(a) * 0.036, 0.005, Math.cos(a) * 0.036);
    parts.push(petal);
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return track(merged);
}

/**
 * Builds a gentle tapered botanical leaf BufferGeometry.
 */
function createLeafGeometry(
  track: <T extends { dispose: () => void }>(item: T) => T
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.048, 6, 5);
  geo.scale(0.65, 1.75, 0.16);
  return track(geo);
}

/**
 * Builds a gently cupped rose petal BufferGeometry for falling petal rain.
 */
function createCuppedPetalGeometry(
  track: <T extends { dispose: () => void }>(item: T) => T
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(0.088, 0.11, 2, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Taper base and cup the petal slightly in Z
    const taper = y < 0 ? 0.65 : 1.05;
    const cup = (x * x * 4.5 + y * y * 2.2) * 0.42;
    pos.setXYZ(i, x * taper, y, cup);
  }
  geo.computeVertexNormals();
  return track(geo);
}

/**
 * Builds a cute 5-point star lantern geometry (3D faceted puff).
 */
function createStarLanternGeometry(
  track: <T extends { dispose: () => void }>(item: T) => T
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const outer = 0.095;
  const inner = 0.044;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 1,
  });
  geo.center();
  return track(geo);
}

/**
 * 1. FLOWER TUNNEL: 7 curved rose-and-greenery arches with fairy lights & pink/gold glow
 * placed right before the Proposal Sanctuary.
 */
export function buildFlowerTunnel(
  scene: THREE.Scene,
  proposalZ: number,
  roseGeo: THREE.BufferGeometry,
  track: <T extends { dispose: () => void }>(item: T) => T
): FlowerTunnelHandles {
  const archCount = 7;
  const tunnelMinZ = proposalZ + 4.0;
  const tunnelMaxZ = proposalZ + 9.4;
  const halfWidth = 1.92;
  const peakY = 3.38;

  // Single curved arch path reused via InstancedMesh across all 7 arches
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-halfWidth, 0, 0),
    new THREE.Vector3(-halfWidth + 0.06, 1.85, 0),
    new THREE.Vector3(-halfWidth * 0.62, 2.95, 0),
    new THREE.Vector3(0, peakY, 0),
    new THREE.Vector3(halfWidth * 0.62, 2.95, 0),
    new THREE.Vector3(halfWidth - 0.06, 1.85, 0),
    new THREE.Vector3(halfWidth, 0, 0),
  ]);

  const vineMat = track(
    new THREE.MeshStandardMaterial({ color: '#3b6442', roughness: 0.78 })
  );
  const archTubeGeo = track(new THREE.TubeGeometry(archCurve, 28, 0.055, 7, false));
  const archInst = new THREE.InstancedMesh(archTubeGeo, vineMat, archCount);

  const zPositions: number[] = [];
  for (let i = 0; i < archCount; i++) {
    const frac = i / (archCount - 1);
    const z = THREE.MathUtils.lerp(tunnelMaxZ, tunnelMinZ, frac);
    zPositions.push(z);
    _dummy.position.set(0, 0, z);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    archInst.setMatrixAt(i, _dummy.matrix);
  }
  archInst.instanceMatrix.needsUpdate = true;
  archInst.computeBoundingSphere();
  scene.add(archInst);

  // Longitudinal overhead vine runners tying all arches into a continuous tunnel
  const runnerAngles = [0.24, 0.37, 0.5, 0.63, 0.76];
  const runnerGeo = track(
    new THREE.CylinderGeometry(0.022, 0.022, tunnelMaxZ - tunnelMinZ + 0.25, 6)
  );
  runnerGeo.rotateX(Math.PI / 2);
  const runnerInst = new THREE.InstancedMesh(runnerGeo, vineMat, runnerAngles.length);
  const midTunnelZ = (tunnelMinZ + tunnelMaxZ) / 2;
  runnerAngles.forEach((t, idx) => {
    const pt = archCurve.getPoint(t);
    _dummy.position.set(pt.x, pt.y, midTunnelZ);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    runnerInst.setMatrixAt(idx, _dummy.matrix);
  });
  runnerInst.instanceMatrix.needsUpdate = true;
  runnerInst.computeBoundingSphere();
  scene.add(runnerInst);

  // Instanced foliage leaves (along arches + overhead runners)
  const leavesPerArch = 28;
  const runnerLeaves = 36;
  const totalLeaves = archCount * leavesPerArch + runnerLeaves;
  const leafGeo = createLeafGeometry(track);
  const leafMat = track(
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.68 })
  );
  const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, totalLeaves);
  const leafPalette = ['#4b7f52', '#5b9261', '#3b6a43', '#6ca46e'];
  let leafIdx = 0;

  for (let a = 0; a < archCount; a++) {
    const az = zPositions[a];
    for (let j = 0; j < leavesPerArch; j++) {
      const t = 0.04 + (j / (leavesPerArch - 1)) * 0.92;
      const pt = archCurve.getPoint(t);
      const sideJitter = ((j % 3) - 1) * 0.08;
      _dummy.position.set(
        pt.x + sideJitter * 0.6,
        pt.y + ((j % 2) - 0.5) * 0.07,
        az + ((j % 5) - 2) * 0.045
      );
      _dummy.rotation.set(
        ((j * 1.3) % Math.PI) - 1.2,
        (j * 2.1) % (Math.PI * 2),
        ((a + j) % 4) * 0.45
      );
      const s = 0.85 + ((a + j) % 4) * 0.12;
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      leafInst.setMatrixAt(leafIdx, _dummy.matrix);
      _color.set(leafPalette[(a + j) % leafPalette.length]);
      leafInst.setColorAt(leafIdx, _color);
      leafIdx++;
    }
  }

  for (let r = 0; r < runnerLeaves; r++) {
    const rt = runnerAngles[r % runnerAngles.length];
    const pt = archCurve.getPoint(rt);
    const rz = THREE.MathUtils.lerp(tunnelMinZ, tunnelMaxZ, r / Math.max(1, runnerLeaves - 1));
    _dummy.position.set(pt.x + ((r % 2) - 0.5) * 0.09, pt.y - 0.03, rz);
    _dummy.rotation.set(0.4, r * 1.4, (r % 3) * 0.5);
    _dummy.scale.setScalar(0.95);
    _dummy.updateMatrix();
    leafInst.setMatrixAt(leafIdx, _dummy.matrix);
    _color.set(leafPalette[r % leafPalette.length]);
    leafInst.setColorAt(leafIdx, _color);
    leafIdx++;
  }
  leafInst.instanceMatrix.needsUpdate = true;
  if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
  leafInst.computeBoundingSphere();
  scene.add(leafInst);

  // Instanced roses along all 7 arches (blush pink, rose pink, crimson & ivory)
  const rosesPerArch = 18;
  const totalRoses = archCount * rosesPerArch;
  const roseMat = track(
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.52 })
  );
  const roseInst = new THREE.InstancedMesh(roseGeo, roseMat, totalRoses);
  const rosePalette = ['#e84a6f', '#f48aa8', '#f9c2d1', '#d63356', '#fde0e7'];
  let roseIdx = 0;

  for (let a = 0; a < archCount; a++) {
    const az = zPositions[a];
    for (let j = 0; j < rosesPerArch; j++) {
      const t = 0.06 + (j / (rosesPerArch - 1)) * 0.88;
      const pt = archCurve.getPoint(t);
      const tangent = archCurve.getTangent(t);
      // Offset gently inward/sideways along the arch
      const inDir = -Math.sign(pt.x || 1);
      _dummy.position.set(
        pt.x + inDir * 0.055,
        pt.y + ((j % 3) - 1) * 0.04,
        az + ((j % 2) === 0 ? 0.05 : -0.05)
      );
      _dummy.rotation.set(
        Math.PI * 0.25 * (j % 2 === 0 ? 1 : -1),
        (a * 0.9 + j * 1.4) % (Math.PI * 2),
        Math.atan2(tangent.y, tangent.x) * 0.4
      );
      const rs = 0.88 + ((a + j) % 4) * 0.14;
      _dummy.scale.setScalar(rs);
      _dummy.updateMatrix();
      roseInst.setMatrixAt(roseIdx, _dummy.matrix);
      _color.set(rosePalette[(a * 3 + j) % rosePalette.length]);
      roseInst.setColorAt(roseIdx, _color);
      roseIdx++;
    }
  }
  roseInst.instanceMatrix.needsUpdate = true;
  if (roseInst.instanceColor) roseInst.instanceColor.needsUpdate = true;
  roseInst.computeBoundingSphere();
  scene.add(roseInst);

  // Instanced warm fairy lights woven through the tunnel arches
  const bulbsPerArch = 13;
  const totalBulbs = archCount * bulbsPerArch;
  const bulbGeo = track(new THREE.SphereGeometry(0.032, 7, 7));
  const bulbMat = track(
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.42, 1.16, 0.84) })
  );
  const bulbInst = new THREE.InstancedMesh(bulbGeo, bulbMat, totalBulbs);
  const fairyMirrorPositions: THREE.Vector3[] = [];
  let bulbIdx = 0;

  for (let a = 0; a < archCount; a++) {
    const az = zPositions[a];
    for (let j = 0; j < bulbsPerArch; j++) {
      const t = 0.08 + (j / (bulbsPerArch - 1)) * 0.84;
      const pt = archCurve.getPoint(t);
      const bx = pt.x * 0.95;
      const by = pt.y - 0.055;
      const bz = az + ((j % 2) === 0 ? 0.06 : -0.06);
      _dummy.position.set(bx, by, bz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      bulbInst.setMatrixAt(bulbIdx++, _dummy.matrix);
      if (j % 2 === 0) {
        fairyMirrorPositions.push(new THREE.Vector3(bx, by, bz));
      }
    }
  }
  bulbInst.instanceMatrix.needsUpdate = true;
  bulbInst.computeBoundingSphere();
  scene.add(bulbInst);

  // Soft pink & warm gold tunnel lighting (2 lightweight PointLights, no shadow maps)
  const tunnelPinkLight = new THREE.PointLight('#ffadc8', 0.82, 10.5, 1.7);
  tunnelPinkLight.position.set(0, 2.85, (tunnelMinZ + tunnelMaxZ) / 2 + 1.1);
  scene.add(tunnelPinkLight);

  const tunnelGoldLight = new THREE.PointLight('#ffdfaa', 0.78, 10.5, 1.7);
  tunnelGoldLight.position.set(0, 2.85, (tunnelMinZ + tunnelMaxZ) / 2 - 1.1);
  scene.add(tunnelGoldLight);

  return {
    bounds: {
      minZ: tunnelMinZ,
      maxZ: tunnelMaxZ,
      halfWidth,
      peakY,
    },
    fairyMirrorPositions,
  };
}

/**
 * 2. HANGING ROSES AND PAPER HEARTS:
 * Instanced strands of roses, paper hearts, and small star lanterns hanging above head height
 * in the main gallery and proposal area, gently swaying without blocking frames or couple.
 */
export function buildHangingOrnaments(
  scene: THREE.Scene,
  startGalleryZ: number,
  bayCount: number,
  baySpacing: number,
  proposalZ: number,
  backWallZ: number,
  wallHeight: number,
  roseGeo: THREE.BufferGeometry,
  heartGeo: THREE.BufferGeometry,
  track: <T extends { dispose: () => void }>(item: T) => T
): HangingOrnamentsHandles {
  interface StrandSpec {
    ax: number;
    az: number;
    length: number;
    phase: number;
    speed: number;
    roseCount: number;
    hasHeart: boolean;
    hasStar: boolean;
  }

  const strands: StrandSpec[] = [];
  let idxSeed = 0;

  const pushStrand = (ax: number, az: number, length: number, hasHeart: boolean, hasStar: boolean) => {
    idxSeed++;
    strands.push({
      ax,
      az,
      length: THREE.MathUtils.clamp(length, 0.55, 1.45), // bottom y >= 4.6 - 1.45 = 3.15m (well above head & frames!)
      phase: idxSeed * 1.17,
      speed: 0.75 + (idxSeed % 4) * 0.14,
      roseCount: length > 1.05 ? 3 : 2,
      hasHeart,
      hasStar,
    });
  };

  // Main gallery strands placed in aisle gaps between bays and along outer ceiling edges (never blocking photos)
  for (let b = 0; b < bayCount; b++) {
    const bayZ = startGalleryZ - b * baySpacing;
    const gapZ = bayZ - baySpacing * 0.5;
    pushStrand(-3.85, bayZ + 1.9, 0.72 + (b % 3) * 0.24, true, b % 2 === 0);
    pushStrand(3.85, bayZ + 1.9, 0.92 + ((b + 1) % 3) * 0.22, true, b % 2 === 1);
    pushStrand(-1.42, gapZ, 0.68 + ((b + 1) % 2) * 0.28, b % 2 === 0, true);
    pushStrand(1.42, gapZ, 0.84 + (b % 2) * 0.26, b % 2 === 1, true);
    pushStrand(-4.4, gapZ, 1.18 + (b % 2) * 0.2, true, false);
    pushStrand(4.4, gapZ, 1.08 + ((b + 1) % 2) * 0.25, true, false);
  }

  // Proposal Sanctuary flanking strands (keeping central sightline to proposal screen & neon sign clear)
  const sanctZ1 = proposalZ + 2.4;
  const sanctZ2 = backWallZ + 1.5;
  pushStrand(-3.6, sanctZ1, 1.12, true, true);
  pushStrand(3.6, sanctZ1, 1.24, true, true);
  pushStrand(-4.5, (sanctZ1 + sanctZ2) / 2, 1.32, true, false);
  pushStrand(4.5, (sanctZ1 + sanctZ2) / 2, 1.28, true, false);
  pushStrand(-3.4, sanctZ2, 0.95, true, true);
  pushStrand(3.4, sanctZ2, 1.02, true, true);

  // Subtle warm lights high in main gallery & proposal canopy
  const galleryGlow = new THREE.PointLight('#ffe8cb', 0.48, 14, 1.8);
  galleryGlow.position.set(0, wallHeight - 0.55, startGalleryZ - (bayCount - 1) * baySpacing * 0.5);
  scene.add(galleryGlow);

  const sanctGlow = new THREE.PointLight('#ffe2cf', 0.52, 11, 1.8);
  sanctGlow.position.set(0, wallHeight - 0.5, proposalZ + 1.2);
  scene.add(sanctGlow);

  // Count instances
  let totalRoses = 0;
  let totalHearts = 0;
  let totalStars = 0;
  strands.forEach((s) => {
    totalRoses += s.roseCount;
    if (s.hasHeart) totalHearts++;
    if (s.hasStar) totalStars++;
  });

  // Instanced thin golden silk cords (pivot at top ceiling anchor)
  const cordGeo = track(new THREE.CylinderGeometry(0.005, 0.005, 1, 5));
  cordGeo.translate(0, -0.5, 0);
  const cordMat = track(
    new THREE.MeshStandardMaterial({ color: '#d8be89', roughness: 0.45, metalness: 0.55 })
  );
  const cordInst = new THREE.InstancedMesh(cordGeo, cordMat, strands.length);
  cordInst.frustumCulled = false;
  scene.add(cordInst);

  // Instanced hanging roses
  const roseMat = track(
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.52 })
  );
  const roseInst = new THREE.InstancedMesh(roseGeo, roseMat, Math.max(1, totalRoses));
  roseInst.frustumCulled = false;
  const rosePalette = ['#ee5e80', '#f79ab3', '#fcd0dc', '#d9385a'];
  let rInit = 0;
  strands.forEach((s, si) => {
    for (let r = 0; r < s.roseCount; r++) {
      _color.set(rosePalette[(si + r) % rosePalette.length]);
      roseInst.setColorAt(rInit++, _color);
    }
  });
  if (roseInst.instanceColor) roseInst.instanceColor.needsUpdate = true;
  scene.add(roseInst);

  // Instanced origami paper hearts
  const heartMat = track(
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.58 })
  );
  const heartInst = new THREE.InstancedMesh(heartGeo, heartMat, Math.max(1, totalHearts));
  heartInst.frustumCulled = false;
  const heartPalette = ['#f8a4be', '#ffd5e2', '#e04f70', '#fff2f5'];
  for (let i = 0; i < totalHearts; i++) {
    _color.set(heartPalette[i % heartPalette.length]);
    heartInst.setColorAt(i, _color);
  }
  if (heartInst.instanceColor) heartInst.instanceColor.needsUpdate = true;
  scene.add(heartInst);

  // Instanced small glowing warm star lanterns
  const starGeo = createStarLanternGeometry(track);
  const starMat = track(
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.26, 0.98, 0.56) })
  );
  const starInst = new THREE.InstancedMesh(starGeo, starMat, Math.max(1, totalStars));
  starInst.frustumCulled = false;
  scene.add(starInst);

  const update = (elapsed: number) => {
    let rIdx = 0;
    let hIdx = 0;
    let stIdx = 0;

    for (let i = 0; i < strands.length; i++) {
      const s = strands[i];
      const swayZ = Math.sin(elapsed * s.speed + s.phase) * 0.055;
      const swayX = Math.cos(elapsed * s.speed * 0.78 + s.phase) * 0.04;
      const tipX = s.ax + Math.sin(swayZ) * s.length;
      const tipZ = s.az + Math.sin(swayX) * s.length;

      // Cord anchored at (ax, wallHeight, az)
      _dummy.position.set(s.ax, wallHeight, s.az);
      _dummy.rotation.set(swayX, 0, swayZ);
      _dummy.scale.set(1, s.length, 1);
      _dummy.updateMatrix();
      cordInst.setMatrixAt(i, _dummy.matrix);

      // Hanging roses distributed along upper/middle strand
      for (let r = 0; r < s.roseCount; r++) {
        const frac = 0.28 + (r / Math.max(1, s.roseCount)) * 0.45;
        const d = s.length * frac;
        _dummy.position.set(
          s.ax + Math.sin(swayZ) * d,
          wallHeight - d,
          s.az + Math.sin(swayX) * d
        );
        _dummy.rotation.set(swayX * 1.4, elapsed * 0.3 + s.phase + r, swayZ * 1.4);
        _dummy.scale.setScalar(1.05);
        _dummy.updateMatrix();
        roseInst.setMatrixAt(rIdx++, _dummy.matrix);
      }

      // Paper heart
      if (s.hasHeart) {
        const heartD = s.hasStar ? s.length * 0.78 : s.length;
        _dummy.position.set(
          s.ax + Math.sin(swayZ) * heartD,
          wallHeight - heartD,
          s.az + Math.sin(swayX) * heartD
        );
        _dummy.rotation.set(swayX, elapsed * 0.42 + s.phase, swayZ);
        _dummy.scale.setScalar(0.88);
        _dummy.updateMatrix();
        heartInst.setMatrixAt(hIdx++, _dummy.matrix);
      }

      // Small warm star lantern at the tip
      if (s.hasStar) {
        _dummy.position.set(tipX, wallHeight - s.length - 0.02, tipZ);
        _dummy.rotation.set(swayX * 0.6, elapsed * 0.55 + s.phase, swayZ * 0.6);
        _dummy.scale.setScalar(0.95);
        _dummy.updateMatrix();
        starInst.setMatrixAt(stIdx++, _dummy.matrix);
      }
    }

    cordInst.instanceMatrix.needsUpdate = true;
    roseInst.instanceMatrix.needsUpdate = true;
    heartInst.instanceMatrix.needsUpdate = true;
    starInst.instanceMatrix.needsUpdate = true;
  };

  update(0);
  return { update };
}

/**
 * 5. NAME NEON SIGN: Warm pink neon heart sign above the proposal screen reading "{YourName} + {PartnerName}".
 * Lights up with a realistic soft flicker at the end of the countdown and stays lit until the end.
 */
export function buildNameNeonSign(
  scene: THREE.Scene,
  backWallZ: number,
  maxAnisotropy: number,
  goldTrimMat: THREE.Material,
  track: <T extends { dispose: () => void }>(item: T) => T
): NameNeonSignHandles {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  drawNeonSignCanvas(canvas, 'Partner 1', 'Partner 2');

  const tex = track(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);

  const bezel = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.86, 0.88, 0.09)),
    goldTrimMat
  );
  bezel.position.set(0, 3.88, backWallZ + 0.25);
  scene.add(bezel);

  const signMat = track(
    new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(0.22, 0.16, 0.19),
    })
  );
  const signPlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(3.72, 0.76)),
    signMat
  );
  signPlane.position.set(0, 3.88, backWallZ + 0.305);
  scene.add(signPlane);

  // Subtle mirrored copy for the polished marble floor reflection
  const mirrorMat = track(
    new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(0.18, 0.12, 0.14),
      side: THREE.DoubleSide,
    })
  );
  const mirrorMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(3.72, 0.76)),
    mirrorMat
  );
  mirrorMesh.position.set(0, -3.88, backWallZ + 0.305);
  mirrorMesh.scale.y = -1;

  const neonLight = new THREE.PointLight('#ff82b6', 0, 7.2, 1.7);
  neonLight.position.set(0, 3.88, backWallZ + 1.05);
  scene.add(neonLight);

  let wasActive = false;
  let flickerClock = 0;

  return {
    mirrorMesh,
    setCoupleNames: (yourName: string, partnerName: string) => {
      drawNeonSignCanvas(canvas, yourName, partnerName);
      tex.needsUpdate = true;
    },
    update: (dt: number, elapsed: number, active: boolean) => {
      if (!active) {
        wasActive = false;
        flickerClock = 0;
        signMat.color.setRGB(0.22, 0.16, 0.19);
        mirrorMat.color.setRGB(0.14, 0.1, 0.12);
        neonLight.intensity = THREE.MathUtils.damp(neonLight.intensity, 0, 8, dt);
        return;
      }

      if (!wasActive) {
        wasActive = true;
        flickerClock = 0;
      }
      flickerClock += dt;

      // Soft authentic neon startup flicker during first 0.95s, then gentle steady glow
      let level = 1.0;
      if (flickerClock < 0.95) {
        const f = flickerClock;
        if (f < 0.08) level = 0.25;
        else if (f < 0.15) level = 0.95;
        else if (f < 0.23) level = 0.3;
        else if (f < 0.34) level = 0.92;
        else if (f < 0.42) level = 0.48;
        else level = 0.72 + ((f - 0.42) / 0.53) * 0.28;
      } else {
        level = 0.96 + Math.sin(elapsed * 3.2) * 0.035;
      }

      // Keep brightness balanced (<= ~1.04) so bloom threshold 0.9 adds only a gentle halo without washing out text
      signMat.color.setRGB(1.04 * level, 0.95 * level, 1.0 * level);
      mirrorMat.color.setRGB(0.68 * level, 0.55 * level, 0.62 * level);
      neonLight.intensity = 0.62 * level;
    },
  };
}

/**
 * 4. ROSE PETAL RAIN (150 instanced petals) + YES CELEBRATION CONFETTI (72 instanced pieces).
 */
export function createInstancedPetalAndConfettiSystem(
  scene: THREE.Scene,
  wallHeight: number,
  track: <T extends { dispose: () => void }>(item: T) => T
): PetalAndConfettiSystem {
  const MAX_PETALS = 150;
  const petalGeo = createCuppedPetalGeometry(track);
  const petalMat = track(
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      side: THREE.DoubleSide,
    })
  );
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, MAX_PETALS);
  petalInst.frustumCulled = false;

  const petalPalette = ['#d82b4b', '#e14b6a', '#f47296', '#f8a5bc', '#ea3e61'];
  for (let i = 0; i < MAX_PETALS; i++) {
    _color.set(petalPalette[i % petalPalette.length]);
    petalInst.setColorAt(i, _color);
    _dummy.scale.set(0, 0, 0);
    _dummy.updateMatrix();
    petalInst.setMatrixAt(i, _dummy.matrix);
  }
  if (petalInst.instanceColor) petalInst.instanceColor.needsUpdate = true;
  petalInst.instanceMatrix.needsUpdate = true;
  scene.add(petalInst);

  interface PetalState {
    active: boolean;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    rx: number;
    ry: number;
    rz: number;
    vrx: number;
    vry: number;
    vrz: number;
    phase: number;
    scale: number;
  }

  const petals: PetalState[] = Array.from({ length: MAX_PETALS }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: -0.6,
    vz: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    vrx: 1,
    vry: 1,
    vrz: 1,
    phase: Math.random() * Math.PI * 2,
    scale: 1,
  }));

  let spawnAcc = 0;

  // Celebratory Confetti Pool (72 instanced fluttering ribbons)
  const MAX_CONFETTI = 72;
  const confettiGeo = track(new THREE.PlaneGeometry(0.065, 0.11));
  const confettiMat = track(
    new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide })
  );
  const confettiInst = new THREE.InstancedMesh(confettiGeo, confettiMat, MAX_CONFETTI);
  confettiInst.frustumCulled = false;

  const confettiPalette = ['#f47296', '#f6c453', '#fff0f5', '#e11d48', '#fbcfe8'];
  for (let i = 0; i < MAX_CONFETTI; i++) {
    _color.set(confettiPalette[i % confettiPalette.length]);
    confettiInst.setColorAt(i, _color);
    _dummy.scale.set(0, 0, 0);
    _dummy.updateMatrix();
    confettiInst.setMatrixAt(i, _dummy.matrix);
  }
  if (confettiInst.instanceColor) confettiInst.instanceColor.needsUpdate = true;
  confettiInst.instanceMatrix.needsUpdate = true;
  scene.add(confettiInst);

  interface ConfettiState {
    active: boolean;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    rx: number;
    ry: number;
    rz: number;
    vrx: number;
    vry: number;
    vrz: number;
    life: number;
    maxLife: number;
    scale: number;
  }

  const confetti: ConfettiState[] = Array.from({ length: MAX_CONFETTI }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    vrx: 0,
    vry: 0,
    vrz: 0,
    life: 0,
    maxLife: 4,
    scale: 1,
  }));

  const spawnPetal = (mode: PetalRainMode, couplePos: THREE.Vector3, tb: TunnelBounds) => {
    const slot = petals.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;

    if (mode === 'tunnel') {
      slot.x = (Math.random() - 0.5) * (tb.halfWidth * 1.45);
      slot.y = tb.peakY - 0.35 - Math.random() * 0.6;
      slot.z = THREE.MathUtils.lerp(tb.minZ, tb.maxZ, Math.random());
      slot.vy = -(0.38 + Math.random() * 0.25);
    } else {
      const spreadX = mode === 'proposal' ? 6.2 : 4.6;
      const spreadZ = mode === 'proposal' ? 5.6 : 4.4;
      slot.x = couplePos.x + (Math.random() - 0.5) * spreadX;
      slot.y = wallHeight - 0.15 - Math.random() * 0.45;
      slot.z = couplePos.z + (Math.random() - 0.5) * spreadZ;
      slot.vy = -(0.58 + Math.random() * 0.42);
    }

    slot.vx = (Math.random() - 0.5) * 0.35;
    slot.vz = (Math.random() - 0.5) * 0.35;
    slot.rx = Math.random() * Math.PI * 2;
    slot.ry = Math.random() * Math.PI * 2;
    slot.rz = Math.random() * Math.PI * 2;
    slot.vrx = (Math.random() - 0.5) * 2.4;
    slot.vry = (Math.random() - 0.5) * 2.8;
    slot.vrz = (Math.random() - 0.5) * 2.2;
    slot.phase = Math.random() * Math.PI * 2;
    slot.scale = 0.78 + Math.random() * 0.58;
  };

  const burstConfetti = (origin: THREE.Vector3, count = 68) => {
    let spawned = 0;
    for (let i = 0; i < MAX_CONFETTI && spawned < count; i++) {
      const c = confetti[i];
      c.active = true;
      c.life = 0;
      c.maxLife = 4.2 + Math.random() * 1.8;
      c.x = origin.x + (Math.random() - 0.5) * 0.9;
      c.y = origin.y + 0.9 + Math.random() * 0.6;
      c.z = origin.z + (Math.random() - 0.5) * 0.9;
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.9 + Math.random() * 2.2;
      c.vx = Math.cos(ang) * spd;
      c.vy = 2.2 + Math.random() * 2.4;
      c.vz = Math.sin(ang) * spd;
      c.rx = Math.random() * Math.PI * 2;
      c.ry = Math.random() * Math.PI * 2;
      c.rz = Math.random() * Math.PI * 2;
      c.vrx = (Math.random() - 0.5) * 7.5;
      c.vry = (Math.random() - 0.5) * 7.5;
      c.vrz = (Math.random() - 0.5) * 6.5;
      c.scale = 0.75 + Math.random() * 0.6;
      spawned++;
    }
  };

  const update = (
    dt: number,
    elapsed: number,
    mode: PetalRainMode,
    couplePos: THREE.Vector3,
    tb: TunnelBounds
  ) => {
    const targetRate =
      mode === 'proposal'
        ? 38
        : mode === 'countdown'
          ? 16
          : mode === 'light'
            ? 14
            : mode === 'tunnel'
              ? 6
              : 0;

    if (targetRate > 0) {
      spawnAcc += dt * targetRate;
      const maxPerStep = Math.min(8, Math.floor(spawnAcc));
      if (maxPerStep > 0) {
        spawnAcc -= maxPerStep;
        for (let i = 0; i < maxPerStep; i++) {
          spawnPetal(mode, couplePos, tb);
        }
      }
    } else {
      spawnAcc = 0;
    }

    for (let i = 0; i < MAX_PETALS; i++) {
      const p = petals[i];
      if (!p.active) {
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        petalInst.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      p.x += (p.vx + Math.sin(elapsed * 1.9 + p.phase) * 0.24) * dt;
      p.y += p.vy * dt;
      p.z += (p.vz + Math.cos(elapsed * 1.65 + p.phase) * 0.24) * dt;
      p.rx += p.vrx * dt;
      p.ry += p.vry * dt;
      p.rz += p.vrz * dt;

      if (p.y <= 0.03) {
        p.active = false;
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        petalInst.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      const fadeOut = p.y < 0.35 ? p.y / 0.35 : 1;
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.rx, p.ry, p.rz);
      _dummy.scale.setScalar(p.scale * fadeOut);
      _dummy.updateMatrix();
      petalInst.setMatrixAt(i, _dummy.matrix);
    }
    petalInst.instanceMatrix.needsUpdate = true;

    // Confetti physics update
    for (let i = 0; i < MAX_CONFETTI; i++) {
      const c = confetti[i];
      if (!c.active) {
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        confettiInst.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      c.life += dt;
      if (c.life >= c.maxLife || c.y <= 0.025) {
        c.active = false;
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        confettiInst.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      // Gravity + gentle air drag flutter
      c.vy -= 2.4 * dt;
      c.vy = Math.max(c.vy, -0.85);
      c.vx *= 1 - Math.min(0.6, 0.85 * dt);
      c.vz *= 1 - Math.min(0.6, 0.85 * dt);

      c.x += (c.vx + Math.sin(elapsed * 3.1 + i) * 0.22) * dt;
      c.y += c.vy * dt;
      c.z += (c.vz + Math.cos(elapsed * 2.8 + i) * 0.22) * dt;
      c.rx += c.vrx * dt;
      c.ry += c.vry * dt;
      c.rz += c.vrz * dt;

      const fade = Math.max(0, 1 - Math.max(0, c.life - (c.maxLife - 0.8)) / 0.8);
      _dummy.position.set(c.x, c.y, c.z);
      _dummy.rotation.set(c.rx, c.ry, c.rz);
      _dummy.scale.setScalar(c.scale * fade);
      _dummy.updateMatrix();
      confettiInst.setMatrixAt(i, _dummy.matrix);
    }
    confettiInst.instanceMatrix.needsUpdate = true;
  };

  return { burstConfetti, update };
}
