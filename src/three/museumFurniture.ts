import * as THREE from 'three';
import { createGuestBookTexture } from './proceduralTextures';

export interface MuseumMaterialPalette {
  plasterWall: THREE.MeshStandardMaterial;
  oak: THREE.MeshStandardMaterial;
  darkOak: THREE.MeshStandardMaterial;
  marble: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  linenCushion: THREE.MeshPhysicalMaterial;
  velvetCrimson: THREE.MeshPhysicalMaterial;
  glassCase: THREE.MeshPhysicalMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  bulbWarm: THREE.MeshBasicMaterial;
  crystal: THREE.MeshStandardMaterial;
  rosePetal: THREE.MeshStandardMaterial;
  leaf: THREE.MeshStandardMaterial;
}

export type TrackFn = <T extends { dispose: () => void }>(item: T) => T;

/**
 * Multi-tier brass & crystal statement chandelier (Entrance Hall & Proposal Hall).
 */
export function buildStatementChandelier(
  scale: number,
  mats: MuseumMaterialPalette,
  track: TrackFn
): THREE.Group {
  const grp = new THREE.Group();

  // Ceiling canopy & downrod
  const canopy = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.18, 0.22, 0.09, 16)),
    mats.gold
  );
  canopy.position.y = -0.045;
  grp.add(canopy);

  const stem = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.025, 0.032, 0.95, 10)),
    mats.gold
  );
  stem.position.y = -0.48;
  grp.add(stem);

  const hub = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.11, 14, 10)),
    mats.gold
  );
  hub.position.y = -0.92;
  grp.add(hub);

  const tiers: Array<{ r: number; y: number; bulbs: number; dropCount: number }> = [
    { r: 0.72, y: -0.82, bulbs: 8, dropCount: 16 },
    { r: 0.44, y: -1.12, bulbs: 6, dropCount: 12 },
  ];

  const ringDummy = new THREE.Object3D();
  const totalDrops = tiers.reduce((acc, t) => acc + t.dropCount, 0);
  const totalBulbs = tiers.reduce((acc, t) => acc + t.bulbs, 0);

  const dropGeo = track(new THREE.OctahedronGeometry(0.042, 0));
  dropGeo.scale(0.62, 1.55, 0.62);
  const dropInst = new THREE.InstancedMesh(dropGeo, mats.crystal, totalDrops);

  const bulbGeo = track(new THREE.SphereGeometry(0.036, 8, 8));
  const bulbInst = new THREE.InstancedMesh(bulbGeo, mats.bulbWarm, totalBulbs);

  const candleGeo = track(new THREE.CylinderGeometry(0.018, 0.02, 0.11, 8));
  const candleInst = new THREE.InstancedMesh(candleGeo, mats.marble, totalBulbs);

  let dIdx = 0;
  let bIdx = 0;

  tiers.forEach((tier, tIdx) => {
    const ring = new THREE.Mesh(
      track(new THREE.TorusGeometry(tier.r, 0.024, 10, 32)),
      mats.gold
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = tier.y;
    grp.add(ring);

    // Spokes to central stem
    for (let s = 0; s < 4; s++) {
      const a = (s / 4) * Math.PI * 2 + tIdx * 0.4;
      const spoke = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.01, 0.01, tier.r, 6)),
        mats.gold
      );
      spoke.rotation.z = Math.PI / 2;
      spoke.rotation.y = a;
      spoke.position.set(Math.cos(a) * (tier.r * 0.5), tier.y + 0.04, -Math.sin(a) * (tier.r * 0.5));
      grp.add(spoke);
    }

    for (let b = 0; b < tier.bulbs; b++) {
      const a = (b / tier.bulbs) * Math.PI * 2;
      const bx = Math.cos(a) * tier.r;
      const bz = Math.sin(a) * tier.r;

      ringDummy.position.set(bx, tier.y + 0.06, bz);
      ringDummy.rotation.set(0, 0, 0);
      ringDummy.scale.setScalar(1);
      ringDummy.updateMatrix();
      candleInst.setMatrixAt(bIdx, ringDummy.matrix);

      ringDummy.position.set(bx, tier.y + 0.14, bz);
      ringDummy.updateMatrix();
      bulbInst.setMatrixAt(bIdx, ringDummy.matrix);
      bIdx++;
    }

    for (let d = 0; d < tier.dropCount; d++) {
      const a = (d / tier.dropCount) * Math.PI * 2;
      ringDummy.position.set(
        Math.cos(a) * tier.r,
        tier.y - 0.11 - (d % 2) * 0.04,
        Math.sin(a) * tier.r
      );
      ringDummy.rotation.set(0, a, 0);
      ringDummy.scale.setScalar(1);
      ringDummy.updateMatrix();
      dropInst.setMatrixAt(dIdx++, ringDummy.matrix);
    }
  });

  dropInst.instanceMatrix.needsUpdate = true;
  dropInst.computeBoundingSphere();
  bulbInst.instanceMatrix.needsUpdate = true;
  bulbInst.computeBoundingSphere();
  candleInst.instanceMatrix.needsUpdate = true;
  candleInst.computeBoundingSphere();

  grp.add(dropInst, bulbInst, candleInst);

  // Bottom crystal finial
  const finial = new THREE.Mesh(dropGeo, mats.crystal);
  finial.position.y = -1.32;
  finial.scale.setScalar(1.35);
  grp.add(finial);

  grp.scale.setScalar(scale);
  return grp;
}

/**
 * Long cushioned museum bench with tufted bolster, oak frame, brass legs & soft contact shadow.
 */
export function buildCushionedBench(
  length: number,
  mats: MuseumMaterialPalette,
  track: TrackFn,
  castShadow: boolean
): THREE.Group {
  const grp = new THREE.Group();
  const width = 0.72;
  const seatH = 0.44;

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(length + 0.45, width + 0.45)),
    mats.contactShadow
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  grp.add(shadow);

  // Oak plinth rail
  const rail = new THREE.Mesh(
    track(new THREE.BoxGeometry(length, 0.07, width)),
    mats.oak
  );
  rail.position.y = seatH - 0.07;
  rail.castShadow = castShadow;
  rail.receiveShadow = castShadow;
  grp.add(rail);

  // Plush upholstered cushion
  const cushion = new THREE.Mesh(
    track(new THREE.BoxGeometry(length - 0.04, 0.11, width - 0.04)),
    mats.linenCushion
  );
  cushion.position.y = seatH + 0.015;
  cushion.castShadow = castShadow;
  cushion.receiveShadow = castShadow;
  grp.add(cushion);

  // Tufted button accents along cushion center
  const tuftGeo = track(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 8));
  const tuftCount = Math.max(3, Math.floor(length / 0.48));
  for (let i = 0; i < tuftCount; i++) {
    const tx = -length * 0.36 + (i / Math.max(1, tuftCount - 1)) * (length * 0.72);
    const tuft = new THREE.Mesh(tuftGeo, mats.gold);
    tuft.position.set(tx, seatH + 0.072, 0);
    grp.add(tuft);
  }

  // Four tapered brass legs with floor pads
  const legGeo = track(new THREE.CylinderGeometry(0.028, 0.02, seatH - 0.1, 10));
  const xOff = length * 0.42;
  const zOff = width * 0.38;
  [
    [-xOff, -zOff],
    [xOff, -zOff],
    [-xOff, zOff],
    [xOff, zOff],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mats.gold);
    leg.position.set(lx, (seatH - 0.1) / 2, lz);
    leg.castShadow = castShadow;
    grp.add(leg);
  });

  return grp;
}

/**
 * Marble pedestal plinth topped with a sculpted flower vase, golden heart, or wedding rings.
 */
export function buildMarblePlinthWithSculpture(
  variant: 'vase' | 'heart' | 'rings',
  mats: MuseumMaterialPalette,
  track: TrackFn,
  castShadow: boolean
): THREE.Group {
  const grp = new THREE.Group();
  const plinthH = 0.96;

  // Contact shadow
  const shadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.95, 0.95)),
    mats.contactShadow
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  grp.add(shadow);

  // Base molding
  const base = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.56, 0.09, 0.56)),
    mats.marble
  );
  base.position.y = 0.045;
  base.castShadow = castShadow;
  base.receiveShadow = castShadow;
  grp.add(base);

  // Brass skirting collar
  const collar = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.5, 0.03, 0.5)),
    mats.gold
  );
  collar.position.y = 0.105;
  grp.add(collar);

  // Column shaft
  const shaft = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.44, plinthH - 0.18, 0.44)),
    mats.marble
  );
  shaft.position.y = 0.12 + (plinthH - 0.18) / 2;
  shaft.castShadow = castShadow;
  shaft.receiveShadow = castShadow;
  grp.add(shaft);

  // Top cap
  const cap = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.54, 0.06, 0.54)),
    mats.marble
  );
  cap.position.y = plinthH - 0.03;
  cap.receiveShadow = castShadow;
  grp.add(cap);

  const topY = plinthH;

  if (variant === 'vase') {
    const vasePts = [
      new THREE.Vector2(0.08, 0),
      new THREE.Vector2(0.14, 0.12),
      new THREE.Vector2(0.12, 0.25),
      new THREE.Vector2(0.06, 0.34),
      new THREE.Vector2(0.09, 0.4),
    ];
    const vase = new THREE.Mesh(
      track(new THREE.LatheGeometry(vasePts, 18)),
      mats.crystal
    );
    vase.position.y = topY;
    vase.castShadow = castShadow;
    grp.add(vase);

    // Blush rose blooms + foliage stems
    const leafGeo = track(new THREE.ConeGeometry(0.045, 0.22, 6));
    const budGeo = track(new THREE.SphereGeometry(0.052, 10, 8));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leaf = new THREE.Mesh(leafGeo, mats.leaf);
      leaf.position.set(Math.cos(a) * 0.07, topY + 0.45, Math.sin(a) * 0.07);
      leaf.rotation.z = -Math.cos(a) * 0.48;
      leaf.rotation.x = Math.sin(a) * 0.48;
      grp.add(leaf);

      const bud = new THREE.Mesh(budGeo, mats.rosePetal);
      bud.position.set(
        Math.cos(a + 0.3) * 0.065,
        topY + 0.48 + (i % 2) * 0.05,
        Math.sin(a + 0.3) * 0.065
      );
      grp.add(bud);
    }
  } else if (variant === 'heart') {
    const stand = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.11, 0.14, 0.05, 16)),
      mats.gold
    );
    stand.position.y = topY + 0.025;
    grp.add(stand);

    const shape = new THREE.Shape();
    shape.moveTo(0, -0.14);
    shape.bezierCurveTo(-0.22, 0.04, -0.2, 0.24, -0.06, 0.21);
    shape.bezierCurveTo(-0.01, 0.19, 0, 0.14, 0, 0.11);
    shape.bezierCurveTo(0, 0.14, 0.01, 0.19, 0.06, 0.21);
    shape.bezierCurveTo(0.2, 0.24, 0.22, 0.04, 0, -0.14);
    const heartGeo = track(
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.06,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.016,
        bevelSegments: 2,
      })
    );
    heartGeo.center();
    const heart = new THREE.Mesh(heartGeo, mats.gold);
    heart.position.y = topY + 0.25;
    heart.castShadow = castShadow;
    grp.add(heart);
  } else {
    // Interlocked sculpted golden wedding rings
    const cushion = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.28, 0.06, 0.28)),
      mats.velvetCrimson
    );
    cushion.position.y = topY + 0.03;
    grp.add(cushion);

    const ringGeo = track(new THREE.TorusGeometry(0.11, 0.022, 12, 28));
    const r1 = new THREE.Mesh(ringGeo, mats.gold);
    r1.position.set(-0.045, topY + 0.17, 0);
    r1.rotation.set(0.32, 0.45, 0);
    r1.castShadow = castShadow;
    grp.add(r1);

    const r2 = new THREE.Mesh(ringGeo, mats.gold);
    r2.position.set(0.045, topY + 0.17, 0.02);
    r2.rotation.set(-0.28, -0.45, 0.25);
    r2.castShadow = castShadow;
    grp.add(r2);
  }

  return grp;
}

/**
 * Glass museum display case (vitrine) containing a love letter with wax seal or keepsake ring box.
 */
export function buildGlassDisplayCase(
  variant: 'letter' | 'keepsake',
  mats: MuseumMaterialPalette,
  track: TrackFn,
  castShadow: boolean
): THREE.Group {
  const grp = new THREE.Group();
  const baseH = 0.92;
  const caseW = 0.72;
  const caseD = 0.58;
  const glassH = 0.48;

  const shadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(caseW + 0.35, caseD + 0.35)),
    mats.contactShadow
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  grp.add(shadow);

  const ped = new THREE.Mesh(
    track(new THREE.BoxGeometry(caseW, baseH, caseD)),
    mats.darkOak
  );
  ped.position.y = baseH / 2;
  ped.castShadow = castShadow;
  ped.receiveShadow = castShadow;
  grp.add(ped);

  const deck = new THREE.Mesh(
    track(new THREE.BoxGeometry(caseW - 0.06, 0.03, caseD - 0.06)),
    mats.linenCushion
  );
  deck.position.y = baseH + 0.015;
  grp.add(deck);

  // Brass corner frame posts for vitrine
  const postGeo = track(new THREE.BoxGeometry(0.022, glassH, 0.022));
  const px = caseW / 2 - 0.02;
  const pz = caseD / 2 - 0.02;
  [
    [-px, -pz],
    [px, -pz],
    [-px, pz],
    [px, pz],
  ].forEach(([x, z]) => {
    const post = new THREE.Mesh(postGeo, mats.gold);
    post.position.set(x, baseH + glassH / 2, z);
    grp.add(post);
  });

  const topRim = new THREE.Mesh(
    track(new THREE.BoxGeometry(caseW, 0.024, caseD)),
    mats.gold
  );
  topRim.position.y = baseH + glassH;
  grp.add(topRim);

  // Contents inside vitrine
  if (variant === 'letter') {
    const parchment = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.38, 0.012, 0.28)),
      mats.marble
    );
    parchment.position.set(0, baseH + 0.04, 0);
    parchment.rotation.y = 0.14;
    grp.add(parchment);

    const waxSeal = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.032, 0.034, 0.014, 14)),
      mats.velvetCrimson
    );
    waxSeal.position.set(0.06, baseH + 0.052, 0.05);
    grp.add(waxSeal);
  } else {
    const ringBox = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.16, 0.09, 0.16)),
      mats.velvetCrimson
    );
    ringBox.position.set(0, baseH + 0.075, 0);
    grp.add(ringBox);

    const ring = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.042, 0.01, 10, 20)),
      mats.gold
    );
    ring.position.set(0, baseH + 0.14, 0);
    ring.rotation.x = 0.45;
    grp.add(ring);
  }

  // Optical glass hood rendered after interior keepsakes (depthWrite: false)
  const glassHood = new THREE.Mesh(
    track(new THREE.BoxGeometry(caseW - 0.025, glassH - 0.02, caseD - 0.025)),
    mats.glassCase
  );
  glassHood.position.y = baseH + glassH / 2;
  glassHood.renderOrder = 3;
  grp.add(glassHood);

  return grp;
}

/**
 * Instanced brass stanchion posts + draped crimson velvet ropes between adjacent points.
 */
export function buildVelvetStanchions(
  ropeSpans: Array<[THREE.Vector3, THREE.Vector3]>,
  mats: MuseumMaterialPalette,
  track: TrackFn
): THREE.Group {
  const grp = new THREE.Group();
  if (ropeSpans.length === 0) return grp;

  // Deduplicate post positions
  const posts: THREE.Vector3[] = [];
  const seen = new Set<string>();
  ropeSpans.forEach(([a, b]) => {
    [a, b].forEach((p) => {
      const k = `${p.x.toFixed(2)},${p.z.toFixed(2)}`;
      if (!seen.has(k)) {
        seen.add(k);
        posts.push(p);
      }
    });
  });

  const postH = 0.88;
  const baseGeo = track(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 16));
  const poleGeo = track(new THREE.CylinderGeometry(0.022, 0.026, postH, 10));
  const finialGeo = track(new THREE.SphereGeometry(0.048, 12, 10));

  const baseInst = new THREE.InstancedMesh(baseGeo, mats.gold, posts.length);
  const poleInst = new THREE.InstancedMesh(poleGeo, mats.gold, posts.length);
  const finialInst = new THREE.InstancedMesh(finialGeo, mats.gold, posts.length);

  const dummy = new THREE.Object3D();
  posts.forEach((p, idx) => {
    dummy.position.set(p.x, 0.02, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    baseInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, postH / 2 + 0.02, p.z);
    dummy.updateMatrix();
    poleInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, postH + 0.04, p.z);
    dummy.updateMatrix();
    finialInst.setMatrixAt(idx, dummy.matrix);
  });

  baseInst.instanceMatrix.needsUpdate = true;
  baseInst.computeBoundingSphere();
  poleInst.instanceMatrix.needsUpdate = true;
  poleInst.computeBoundingSphere();
  finialInst.instanceMatrix.needsUpdate = true;
  finialInst.computeBoundingSphere();
  grp.add(baseInst, poleInst, finialInst);

  // Draped catenary velvet ropes
  ropeSpans.forEach(([a, b]) => {
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(a.x, postH - 0.08, a.z),
      new THREE.Vector3(mid.x, postH - 0.28, mid.z),
      new THREE.Vector3(b.x, postH - 0.08, b.z),
    ]);
    const ropeMesh = new THREE.Mesh(
      track(new THREE.TubeGeometry(curve, 14, 0.024, 7, false)),
      mats.velvetCrimson
    );
    grp.add(ropeMesh);
  });

  return grp;
}

/**
 * Entrance Hall Reception Desk with marble counter, oak paneling, brass lamp & open Guest Book.
 */
export function buildReceptionDesk(
  mats: MuseumMaterialPalette,
  maxAnisotropy: number,
  track: TrackFn,
  castShadow: boolean
): THREE.Group {
  const grp = new THREE.Group();
  const deskW = 2.3;
  const deskH = 1.02;
  const deskD = 0.85;

  const shadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(deskW + 0.5, deskD + 0.5)),
    mats.contactShadow
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  grp.add(shadow);

  const body = new THREE.Mesh(
    track(new THREE.BoxGeometry(deskW, deskH - 0.08, deskD)),
    mats.darkOak
  );
  body.position.y = (deskH - 0.08) / 2;
  body.castShadow = castShadow;
  body.receiveShadow = castShadow;
  grp.add(body);

  const skirt = new THREE.Mesh(
    track(new THREE.BoxGeometry(deskW + 0.04, 0.1, deskD + 0.04)),
    mats.gold
  );
  skirt.position.y = 0.05;
  grp.add(skirt);

  const counter = new THREE.Mesh(
    track(new THREE.BoxGeometry(deskW + 0.12, 0.08, deskD + 0.12)),
    mats.marble
  );
  counter.position.y = deskH - 0.04;
  counter.castShadow = castShadow;
  counter.receiveShadow = castShadow;
  grp.add(counter);

  // Open archival Guest Book on top
  const bookCover = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.56, 0.03, 0.36)),
    mats.velvetCrimson
  );
  bookCover.position.set(-0.25, deskH + 0.015, 0.05);
  bookCover.rotation.y = 0.12;
  grp.add(bookCover);

  const bookTex = track(createGuestBookTexture());
  bookTex.anisotropy = Math.min(maxAnisotropy, 8);
  const pages = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.5, 0.32)),
    track(new THREE.MeshBasicMaterial({ map: bookTex }))
  );
  pages.rotation.x = -Math.PI / 2;
  pages.rotation.z = 0.12;
  pages.position.set(-0.25, deskH + 0.034, 0.05);
  grp.add(pages);

  // Brass banker/museum desk lamp
  const lampBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.09, 0.11, 0.04, 14)),
    mats.gold
  );
  lampBase.position.set(0.7, deskH + 0.02, -0.1);
  grp.add(lampBase);

  const lampNeck = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.015, 0.018, 0.36, 8)),
    mats.gold
  );
  lampNeck.position.set(0.7, deskH + 0.2, -0.1);
  grp.add(lampNeck);

  const shade = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.16, 0.14, 16, 1, true)),
    mats.gold
  );
  shade.position.set(0.64, deskH + 0.38, -0.04);
  shade.rotation.z = 0.24;
  grp.add(shade);

  const bulb = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.045, 8, 8)),
    mats.bulbWarm
  );
  bulb.position.set(0.64, deskH + 0.34, -0.04);
  grp.add(bulb);

  return grp;
}

/**
 * Curved velvet drapes flanking both sides of the Proposal Hall screen.
 */
export function buildVelvetDrapes(
  screenCenterY: number,
  backWallZ: number,
  hallHeight: number,
  mats: MuseumMaterialPalette,
  track: TrackFn
): THREE.Group {
  const grp = new THREE.Group();
  const drapeH = hallHeight - 0.55;
  const pleatGeo = track(new THREE.CylinderGeometry(0.16, 0.2, drapeH, 10));

  [-1, 1].forEach((side) => {
    // 6 soft vertical pleated folds curving around the screen flank
    for (let f = 0; f < 6; f++) {
      const px = side * (2.88 + f * 0.24);
      const pz = backWallZ + 0.36 + Math.sin((f / 5) * Math.PI) * 0.22;
      const pleat = new THREE.Mesh(pleatGeo, mats.velvetCrimson);
      pleat.position.set(px, drapeH / 2 + 0.08, pz);
      pleat.scale.set(0.85, 1, 0.65);
      grp.add(pleat);
    }

    // Gold tie-back band at waist height
    const tie = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.32, 0.025, 8, 18)),
      mats.gold
    );
    tie.rotation.x = Math.PI / 2;
    tie.scale.set(2.1, 0.55, 1);
    tie.position.set(side * 3.45, screenCenterY - 0.45, backWallZ + 0.48);
    grp.add(tie);
  });

  // Top gold curtain rod & pelmet bar
  const rod = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.032, 0.032, 8.6, 12)),
    mats.gold
  );
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, drapeH + 0.14, backWallZ + 0.44);
  grp.add(rod);

  return grp;
}

export interface ProposalRevealCurtains {
  group: THREE.Group;
  setOpenProgress: (openProgress: number) => void;
}

/**
 * 3D velvet stage curtains positioned directly in front of the proposal board.
 * Keeps the "Will you marry me?" screen hidden until the proposal reveal,
 * then smoothly parts open to reveal the board.
 */
export function buildProposalRevealCurtains(
  screenCenterY: number,
  backWallZ: number,
  mats: MuseumMaterialPalette,
  track: TrackFn
): ProposalRevealCurtains {
  const grp = new THREE.Group();
  const halfSpan = 2.82;
  const curtainH = 3.24;
  const zPos = backWallZ + 0.48;
  const pleatCount = 9;
  const stepW = halfSpan / pleatCount;

  const panelGeo = track(new THREE.BoxGeometry(halfSpan, curtainH, 0.08));
  const pleatGeo = track(new THREE.CylinderGeometry(0.11, 0.13, curtainH, 10));
  const trimGeo = track(new THREE.BoxGeometry(0.06, curtainH, 0.105));

  const buildHalf = (dir: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(dir * halfSpan, screenCenterY, zPos);

    // Solid backing cloth so no lettering shows through seams when closed
    const backing = new THREE.Mesh(panelGeo, mats.velvetCrimson);
    backing.position.set(-dir * (halfSpan / 2), 0, -0.02);
    pivot.add(backing);

    // Rich pleated folds
    for (let i = 0; i < pleatCount; i++) {
      const lx = -dir * ((i + 0.5) * stepW);
      const pleat = new THREE.Mesh(pleatGeo, mats.velvetCrimson);
      pleat.scale.set(1.05, 1, 0.65);
      pleat.position.set(lx, 0, 0.025 + (i % 2) * 0.015);
      pivot.add(pleat);
    }

    // Gold inner edge trim & waist tie tassel
    const innerTrim = new THREE.Mesh(trimGeo, mats.gold);
    innerTrim.position.set(-dir * (halfSpan - 0.025), 0, 0.04);
    pivot.add(innerTrim);

    grp.add(pivot);
    return pivot;
  };

  const leftHalf = buildHalf(-1);
  const rightHalf = buildHalf(1);

  // Slim top gold pelmet rail framing the reveal curtain
  const pelmet = new THREE.Mesh(
    track(new THREE.BoxGeometry(halfSpan * 2 + 0.32, 0.14, 0.18)),
    mats.gold
  );
  pelmet.position.set(0, screenCenterY + curtainH / 2 + 0.04, zPos + 0.02);
  grp.add(pelmet);

  const setOpenProgress = (openProgress: number) => {
    const p = THREE.MathUtils.clamp(openProgress, 0, 1);
    const eased = p * p * (3 - 2 * p);
    const scaleX = THREE.MathUtils.lerp(1.0, 0.16, eased);
    leftHalf.scale.x = scaleX;
    rightHalf.scale.x = scaleX;
    // Slight forward gather thickness as velvet bunches up
    const scaleZ = THREE.MathUtils.lerp(1.0, 1.45, eased);
    leftHalf.scale.z = scaleZ;
    rightHalf.scale.z = scaleZ;
  };

  setOpenProgress(0);
  return { group: grp, setOpenProgress };
}

/**
 * Circular two-tier marble dais at the center of the Proposal Hall.
 */
export function buildCircularMarbleDais(
  centerZ: number,
  mats: MuseumMaterialPalette,
  track: TrackFn,
  receiveShadow: boolean
): THREE.Group {
  const grp = new THREE.Group();
  grp.position.set(0, 0, centerZ);

  const outerTier = new THREE.Mesh(
    track(new THREE.CylinderGeometry(2.35, 2.45, 0.035, 40)),
    mats.marble
  );
  outerTier.position.y = 0.0175;
  outerTier.receiveShadow = receiveShadow;
  grp.add(outerTier);

  const outerRim = new THREE.Mesh(
    track(new THREE.TorusGeometry(2.38, 0.022, 8, 48)),
    mats.gold
  );
  outerRim.rotation.x = Math.PI / 2;
  outerRim.position.y = 0.036;
  grp.add(outerRim);

  const innerTier = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.75, 1.82, 0.03, 40)),
    mats.marble
  );
  innerTier.position.y = 0.05;
  innerTier.receiveShadow = receiveShadow;
  grp.add(innerTier);

  const innerRim = new THREE.Mesh(
    track(new THREE.TorusGeometry(1.77, 0.018, 8, 44)),
    mats.gold
  );
  innerRim.rotation.x = Math.PI / 2;
  innerRim.position.y = 0.066;
  grp.add(innerRim);

  return grp;
}
