import * as THREE from 'three';
import { AvatarAppearance, ExperienceStage } from '../types/museum';

export interface ArticulatedAvatar {
  root: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  hairBack?: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  ringBox?: THREE.Group;
  ringLid?: THREE.Group;
  headAnchor: THREE.Object3D;
  shadowMesh: THREE.Mesh;
  materials: {
    hair: THREE.MeshStandardMaterial;
    top: THREE.MeshStandardMaterial;
    sleeve: THREE.MeshStandardMaterial;
    pants: THREE.MeshStandardMaterial;
    skin: THREE.MeshStandardMaterial;
  };
}

function createCapsulePart(
  radius: number,
  length: number,
  material: THREE.Material
): THREE.Mesh {
  const geo = new THREE.CapsuleGeometry(radius, length, 8, 16);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createSneaker(soleMat: THREE.Material, upperMat: THREE.Material): THREE.Group {
  const shoe = new THREE.Group();
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.036, 0.22), soleMat);
  sole.position.set(0, 0.018, 0.03);
  sole.castShadow = true;
  sole.receiveShadow = true;
  shoe.add(sole);

  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.058, 0.19), upperMat);
  upper.position.set(0, 0.058, 0.02);
  upper.castShadow = true;
  shoe.add(upper);

  const toe = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 12, 10),
    upperMat
  );
  toe.scale.set(1, 0.65, 1.15);
  toe.position.set(0, 0.052, 0.11);
  toe.castShadow = true;
  shoe.add(toe);

  return shoe;
}

function createRingBox(): { box: THREE.Group; lid: THREE.Group } {
  const box = new THREE.Group();

  const velvetMat = new THREE.MeshStandardMaterial({
    color: 0x1e181b,
    roughness: 0.85,
    metalness: 0.05,
  });
  const innerMat = new THREE.MeshStandardMaterial({
    color: 0xf7eef1,
    roughness: 0.65,
  });
  const platinumMat = new THREE.MeshStandardMaterial({
    color: 0xe6e8ec,
    roughness: 0.15,
    metalness: 0.95,
  });
  const diamondMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.02,
    metalness: 0.1,
    clearcoat: 1.0,
    emissive: 0xdbeafe,
    emissiveIntensity: 0.55,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.042, 0.085), velvetMat);
  base.castShadow = true;
  box.add(base);

  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.012, 0.068), innerMat);
  cushion.position.y = 0.022;
  box.add(cushion);

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0035, 10, 24), platinumMat);
  band.position.set(0, 0.036, 0);
  band.rotation.y = Math.PI / 4;
  box.add(band);

  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.009, 0), diamondMat);
  gem.position.set(0, 0.053, 0);
  box.add(gem);

  const lid = new THREE.Group();
  lid.position.set(0, 0.021, -0.041);
  const lidTop = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.022, 0.085), velvetMat);
  lidTop.position.set(0, 0.011, 0.041);
  lid.add(lidTop);
  lid.rotation.x = -Math.PI * 0.58;
  box.add(lid);

  return { box, lid };
}

function buildStylizedHead(
  skinMat: THREE.Material,
  hairMat: THREE.Material,
  isFemale: boolean
): { headGroup: THREE.Group; hairBack?: THREE.Group; headAnchor: THREE.Object3D } {
  const headGroup = new THREE.Group();

  // Smooth rounded head
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.148, 22, 18), skinMat);
  cranium.scale.set(0.96, 1.04, 0.96);
  cranium.position.y = 0.14;
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.028, 10, 10);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.position.set(-0.14, 0.135, 0);
  leftEar.scale.set(0.55, 0.9, 0.7);
  headGroup.add(leftEar);

  const rightEar = new THREE.Mesh(earGeo, skinMat);
  rightEar.position.set(0.14, 0.135, 0);
  rightEar.scale.set(0.55, 0.9, 0.7);
  headGroup.add(rightEar);

  // Expressive eyes + catchlights
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1b1617, roughness: 0.25 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xf497ab,
    roughness: 0.8,
    transparent: true,
    opacity: 0.45,
  });

  [-0.048, 0.048].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 10), eyeMat);
    eye.position.set(ex, 0.145, 0.134);
    eye.scale.set(0.9, 1.15, 0.5);
    headGroup.add(eye);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 8), shineMat);
    shine.position.set(ex + 0.005, 0.151, 0.142);
    headGroup.add(shine);

    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), blushMat);
    blush.position.set(ex * 1.45, 0.115, 0.125);
    blush.scale.set(1.2, 0.65, 0.4);
    headGroup.add(blush);
  });

  let hairBack: THREE.Group | undefined;

  if (!isFemale) {
    // Theo's sculpted curly hair silhouette (multiple curls)
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.156, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    cap.position.set(0, 0.155, -0.01);
    cap.castShadow = true;
    headGroup.add(cap);

    const curlOffsets: Array<[number, number, number, number]> = [
      [0, 0.295, 0.02, 0.056],
      [-0.065, 0.275, 0.055, 0.052],
      [0.065, 0.275, 0.055, 0.052],
      [-0.105, 0.235, 0.075, 0.048],
      [0.105, 0.235, 0.075, 0.048],
      [-0.035, 0.265, 0.112, 0.046],
      [0.038, 0.262, 0.112, 0.046],
      [0, 0.245, 0.132, 0.042],
      [-0.125, 0.195, 0.01, 0.048],
      [0.125, 0.195, 0.01, 0.048],
      [-0.085, 0.225, -0.09, 0.056],
      [0.085, 0.225, -0.09, 0.056],
      [0, 0.225, -0.118, 0.058],
      [0, 0.15, -0.138, 0.055],
    ];
    curlOffsets.forEach(([x, y, z, r]) => {
      const curl = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), hairMat);
      curl.position.set(x, y, z);
      curl.castShadow = true;
      headGroup.add(curl);
    });
  } else {
    // Luna's long sleek dark hair
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.158, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    crown.position.set(0, 0.152, -0.008);
    crown.castShadow = true;
    headGroup.add(crown);

    // Side framing strands / curtain bangs
    [-1, 1].forEach((side) => {
      const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.24, 6, 10), hairMat);
      strand.position.set(side * 0.125, 0.06, 0.065);
      strand.rotation.z = side * -0.08;
      strand.castShadow = true;
      headGroup.add(strand);

      const bang = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), hairMat);
      bang.scale.set(1.1, 0.85, 0.8);
      bang.position.set(side * 0.068, 0.24, 0.105);
      headGroup.add(bang);
    });

    // Long flowing back hair
    hairBack = new THREE.Group();
    hairBack.position.set(0, 0.18, -0.09);

    const backSheet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.175, 0.44, 16, 1, false, Math.PI * 0.62, Math.PI * 0.76),
      hairMat
    );
    backSheet.position.set(0, -0.2, 0.02);
    backSheet.castShadow = true;
    hairBack.add(backSheet);

    const backVolume = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.28, 8, 14), hairMat);
    backVolume.scale.set(1.22, 1, 0.55);
    backVolume.position.set(0, -0.22, -0.035);
    backVolume.castShadow = true;
    hairBack.add(backVolume);

    headGroup.add(hairBack);
  }

  const headAnchor = new THREE.Object3D();
  headAnchor.position.set(0, 0.42, 0);
  headGroup.add(headAnchor);

  return { headGroup, hairBack, headAnchor };
}

export function createAvatar(
  appearance: AvatarAppearance,
  isFemale: boolean,
  shadowTexture: THREE.Texture
): ArticulatedAvatar {
  const root = new THREE.Group();

  const materials = {
    hair: new THREE.MeshStandardMaterial({
      color: appearance.hairColor,
      roughness: 0.72,
      metalness: 0.04,
    }),
    top: new THREE.MeshStandardMaterial({
      color: appearance.topColor,
      roughness: 0.68,
      metalness: 0.02,
    }),
    sleeve: new THREE.MeshStandardMaterial({
      color: appearance.sleeveColor,
      roughness: 0.65,
      metalness: 0.02,
    }),
    pants: new THREE.MeshStandardMaterial({
      color: appearance.pantsColor,
      roughness: 0.78,
      metalness: 0.02,
    }),
    skin: new THREE.MeshStandardMaterial({
      color: appearance.skinTone,
      roughness: 0.56,
      metalness: 0.02,
    }),
  };

  const sneakerUpperMat = new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.45 });
  const sneakerSoleMat = new THREE.MeshStandardMaterial({ color: 0xd9d4cc, roughness: 0.7 });
  const trimWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfaf8f5, roughness: 0.55 });

  // Ground contact shadow
  const shadowGeo = new THREE.PlaneGeometry(0.85, 0.85);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.012;
  root.add(shadowMesh);

  // Pelvis pivot (center height of hips ~0.78m)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, isFemale ? 0.76 : 0.79, 0);
  root.add(pelvis);

  const hipBlock = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.135 : 0.145, isFemale ? 0.142 : 0.142, 0.15, 16),
    materials.pants
  );
  hipBlock.scale.set(1.12, 1, 0.78);
  hipBlock.castShadow = true;
  pelvis.add(hipBlock);

  // Torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.06, 0);
  pelvis.add(torso);

  const torsoHeight = isFemale ? 0.40 : 0.44;
  const torsoTopR = isFemale ? 0.135 : 0.165;
  const torsoBotR = isFemale ? 0.125 : 0.142;
  const chestMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(torsoTopR, torsoBotR, torsoHeight, 18),
    materials.top
  );
  chestMesh.scale.set(1.12, 1, 0.72);
  chestMesh.position.y = torsoHeight / 2;
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torso.add(chestMesh);

  // Varsity collar / sweater hem trim for Theo
  if (!isFemale) {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.088, 0.02, 8, 18),
      trimWhiteMat
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, torsoHeight - 0.01, 0.01);
    torso.add(collar);

    const hem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.146, 0.146, 0.045, 18),
      trimWhiteMat
    );
    hem.scale.set(1.13, 1, 0.74);
    hem.position.y = 0.025;
    torso.add(hem);
  }

  // Neck + Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.09, 12), materials.skin);
  neck.position.set(0, torsoHeight + 0.03, 0);
  torso.add(neck);

  const { headGroup, hairBack, headAnchor } = buildStylizedHead(
    materials.skin,
    materials.hair,
    isFemale
  );
  headGroup.position.set(0, torsoHeight + 0.055, 0);
  torso.add(headGroup);

  // Arms
  const armOffsetX = isFemale ? 0.165 : 0.195;
  const shoulderY = torsoHeight - 0.045;
  const armMat = isFemale ? materials.top : materials.sleeve;
  const upperArmLen = isFemale ? 0.19 : 0.21;
  const forearmLen = isFemale ? 0.17 : 0.19;
  const armR = isFemale ? 0.042 : 0.048;

  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * armOffsetX, shoulderY, 0);
    torso.add(shoulder);

    const upper = createCapsulePart(armR, upperArmLen, armMat);
    upper.position.y = -upperArmLen / 2 - 0.02;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -upperArmLen - 0.04;
    shoulder.add(elbow);

    const lower = createCapsulePart(armR * 0.88, forearmLen, isFemale ? armMat : materials.skin);
    lower.position.y = -forearmLen / 2 - 0.01;
    elbow.add(lower);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), materials.skin);
    hand.position.y = -forearmLen - 0.035;
    hand.castShadow = true;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Ring box in Theo's right hand
  let ringBox: THREE.Group | undefined;
  let ringLid: THREE.Group | undefined;
  if (!isFemale) {
    const rb = createRingBox();
    ringBox = rb.box;
    ringLid = rb.lid;
    ringBox.position.set(0, -forearmLen - 0.06, 0.04);
    ringBox.visible = false;
    rightArm.elbow.add(ringBox);
  }

  // Legs
  const hipOffsetX = isFemale ? 0.08 : 0.088;
  const thighLen = isFemale ? 0.29 : 0.31;
  const shinLen = isFemale ? 0.30 : 0.31;
  const legR = isFemale ? 0.062 : 0.066;

  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * hipOffsetX, -0.04, 0);
    pelvis.add(hip);

    const thigh = createCapsulePart(legR, thighLen, materials.pants);
    thigh.position.y = -thighLen / 2 - 0.03;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -thighLen - 0.05;
    hip.add(knee);

    const shin = createCapsulePart(legR * 0.88, shinLen, materials.pants);
    shin.position.y = -shinLen / 2 - 0.02;
    knee.add(shin);

    const sneaker = createSneaker(sneakerSoleMat, sneakerUpperMat);
    sneaker.position.set(0, -shinLen - 0.085, 0);
    knee.add(sneaker);

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  return {
    root,
    pelvis,
    torso,
    headGroup,
    hairBack,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    ringBox,
    ringLid,
    headAnchor,
    shadowMesh,
    materials,
  };
}

export function applyAvatarAppearance(
  avatar: ArticulatedAvatar,
  appearance: AvatarAppearance
): void {
  avatar.materials.hair.color.set(appearance.hairColor);
  avatar.materials.top.color.set(appearance.topColor);
  avatar.materials.sleeve.color.set(appearance.sleeveColor);
  avatar.materials.pants.color.set(appearance.pantsColor);
  avatar.materials.skin.color.set(appearance.skinTone);
}

let currentWalkBlend = 0;

export function updateCoupleAnimation(
  theo: ArticulatedAvatar,
  luna: ArticulatedAvatar,
  dt: number,
  elapsed: number,
  walkSpeed: number,
  stage: ExperienceStage
): void {
  const damp = (curr: number, target: number, rate = 9) =>
    THREE.MathUtils.damp(curr, target, rate, dt);

  const targetBlend = stage === 'tour' ? THREE.MathUtils.clamp(walkSpeed, 0, 1) : 0;
  currentWalkBlend = damp(currentWalkBlend, targetBlend, 10);

  const stride = Math.sin(elapsed * 7.2) * currentWalkBlend * 0.56;
  const walkBob = Math.abs(Math.sin(elapsed * 7.2)) * 0.03 * currentWalkBlend;
  const idleBreath = Math.sin(elapsed * 2.1) * 0.01 * (1 - currentWalkBlend);
  const bob = walkBob + idleBreath;

  // Target transforms for avatars inside the coupleRig
  if (stage === 'proposing' || stage === 'proposal_modal') {
    // Theo on left, kneeling on right knee facing +X (toward Luna)
    theo.root.position.x = damp(theo.root.position.x, -0.68, 6);
    theo.root.position.z = damp(theo.root.position.z, 0.0, 6);
    theo.root.rotation.y = damp(theo.root.rotation.y, Math.PI / 2, 7);

    // Luna on right, facing -X (toward Theo)
    luna.root.position.x = damp(luna.root.position.x, 0.65, 6);
    luna.root.position.z = damp(luna.root.position.z, 0.0, 6);
    luna.root.rotation.y = damp(luna.root.rotation.y, -Math.PI / 2, 7);

    // Theo kneeling pose
    theo.pelvis.position.y = damp(theo.pelvis.position.y, 0.43, 7);
    theo.torso.rotation.x = damp(theo.torso.rotation.x, 0.14, 7);
    theo.headGroup.rotation.x = damp(theo.headGroup.rotation.x, -0.18, 7);
    theo.headGroup.rotation.y = damp(theo.headGroup.rotation.y, 0.04, 7);

    // Left leg planted forward
    theo.leftHip.rotation.x = damp(theo.leftHip.rotation.x, -1.35, 7);
    theo.leftKnee.rotation.x = damp(theo.leftKnee.rotation.x, 1.38, 7);
    // Right knee resting down
    theo.rightHip.rotation.x = damp(theo.rightHip.rotation.x, 0.18, 7);
    theo.rightKnee.rotation.x = damp(theo.rightKnee.rotation.x, 1.48, 7);

    // Theo holds out ring box with right arm
    theo.rightShoulder.rotation.x = damp(theo.rightShoulder.rotation.x, -1.12, 7);
    theo.rightShoulder.rotation.z = damp(theo.rightShoulder.rotation.z, 0.15, 7);
    theo.rightElbow.rotation.x = damp(theo.rightElbow.rotation.x, -0.35, 7);
    theo.leftShoulder.rotation.x = damp(theo.leftShoulder.rotation.x, 0.18, 7);
    theo.leftShoulder.rotation.z = damp(theo.leftShoulder.rotation.z, -0.25, 7);
    theo.leftElbow.rotation.x = damp(theo.leftElbow.rotation.x, -0.25, 7);

    if (theo.ringBox && theo.ringLid) {
      theo.ringBox.visible = true;
      theo.ringLid.rotation.x = damp(theo.ringLid.rotation.x, -Math.PI * 0.65, 6);
    }

    // Luna surprised hand-to-mouth pose
    luna.pelvis.position.y = damp(luna.pelvis.position.y, 0.76 + Math.sin(elapsed * 2.2) * 0.008, 7);
    luna.torso.rotation.x = damp(luna.torso.rotation.x, -0.05, 7);
    luna.headGroup.rotation.x = damp(luna.headGroup.rotation.x, 0.14, 7);
    luna.headGroup.rotation.y = damp(luna.headGroup.rotation.y, 0, 7);
    luna.leftHip.rotation.x = damp(luna.leftHip.rotation.x, 0, 7);
    luna.leftKnee.rotation.x = damp(luna.leftKnee.rotation.x, 0, 7);
    luna.rightHip.rotation.x = damp(luna.rightHip.rotation.x, 0, 7);
    luna.rightKnee.rotation.x = damp(luna.rightKnee.rotation.x, 0, 7);

    luna.rightShoulder.rotation.x = damp(luna.rightShoulder.rotation.x, -1.45, 7);
    luna.rightShoulder.rotation.z = damp(luna.rightShoulder.rotation.z, -0.35, 7);
    luna.rightElbow.rotation.x = damp(luna.rightElbow.rotation.x, -1.45, 7);
    luna.leftShoulder.rotation.x = damp(luna.leftShoulder.rotation.x, -0.25, 7);
    luna.leftShoulder.rotation.z = damp(luna.leftShoulder.rotation.z, -0.15, 7);
    luna.leftElbow.rotation.x = damp(luna.leftElbow.rotation.x, -0.45, 7);
    return;
  }

  if (theo.ringBox) {
    theo.ringBox.visible = false;
  }

  if (stage === 'accepted' || stage === 'kiss_prompt') {
    theo.root.position.x = damp(theo.root.position.x, -0.44, 6);
    theo.root.position.z = damp(theo.root.position.z, 0, 6);
    theo.root.rotation.y = damp(theo.root.rotation.y, Math.PI / 2, 7);

    luna.root.position.x = damp(luna.root.position.x, 0.44, 6);
    luna.root.position.z = damp(luna.root.position.z, 0, 6);
    luna.root.rotation.y = damp(luna.root.rotation.y, -Math.PI / 2, 7);

    [theo, luna].forEach((av, i) => {
      av.pelvis.position.y = damp(av.pelvis.position.y, (i === 0 ? 0.79 : 0.76) + Math.sin(elapsed * 2.4 + i) * 0.01, 7);
      av.torso.rotation.x = damp(av.torso.rotation.x, 0.03, 7);
      av.headGroup.rotation.x = damp(av.headGroup.rotation.x, i === 0 ? 0.06 : -0.06, 7);
      av.headGroup.rotation.y = damp(av.headGroup.rotation.y, 0, 7);
      av.leftHip.rotation.x = damp(av.leftHip.rotation.x, 0, 7);
      av.leftKnee.rotation.x = damp(av.leftKnee.rotation.x, 0, 7);
      av.rightHip.rotation.x = damp(av.rightHip.rotation.x, 0, 7);
      av.rightKnee.rotation.x = damp(av.rightKnee.rotation.x, 0, 7);
      av.leftShoulder.rotation.x = damp(av.leftShoulder.rotation.x, -0.15, 7);
      av.leftShoulder.rotation.z = damp(av.leftShoulder.rotation.z, -0.12, 7);
      av.leftElbow.rotation.x = damp(av.leftElbow.rotation.x, -0.22, 7);
      av.rightShoulder.rotation.x = damp(av.rightShoulder.rotation.x, -0.15, 7);
      av.rightShoulder.rotation.z = damp(av.rightShoulder.rotation.z, 0.12, 7);
      av.rightElbow.rotation.x = damp(av.rightElbow.rotation.x, -0.22, 7);
    });
    return;
  }

  if (stage === 'kissing') {
    theo.root.position.x = damp(theo.root.position.x, -0.17, 5);
    theo.root.position.z = damp(theo.root.position.z, 0, 5);
    theo.root.rotation.y = damp(theo.root.rotation.y, Math.PI / 2, 7);

    luna.root.position.x = damp(luna.root.position.x, 0.17, 5);
    luna.root.position.z = damp(luna.root.position.z, 0, 5);
    luna.root.rotation.y = damp(luna.root.rotation.y, -Math.PI / 2, 7);

    theo.pelvis.position.y = damp(theo.pelvis.position.y, 0.78, 7);
    theo.torso.rotation.x = damp(theo.torso.rotation.x, 0.14, 6);
    theo.headGroup.rotation.x = damp(theo.headGroup.rotation.x, 0.12, 6);
    theo.headGroup.rotation.z = damp(theo.headGroup.rotation.z, 0.14, 6);
    theo.leftHip.rotation.x = damp(theo.leftHip.rotation.x, -0.06, 6);
    theo.rightHip.rotation.x = damp(theo.rightHip.rotation.x, 0.08, 6);
    theo.leftKnee.rotation.x = damp(theo.leftKnee.rotation.x, 0.12, 6);
    theo.rightKnee.rotation.x = damp(theo.rightKnee.rotation.x, 0.04, 6);

    theo.leftShoulder.rotation.x = damp(theo.leftShoulder.rotation.x, -0.78, 6);
    theo.leftShoulder.rotation.z = damp(theo.leftShoulder.rotation.z, -0.35, 6);
    theo.leftElbow.rotation.x = damp(theo.leftElbow.rotation.x, -0.75, 6);
    theo.rightShoulder.rotation.x = damp(theo.rightShoulder.rotation.x, -0.78, 6);
    theo.rightShoulder.rotation.z = damp(theo.rightShoulder.rotation.z, 0.35, 6);
    theo.rightElbow.rotation.x = damp(theo.rightElbow.rotation.x, -0.75, 6);

    luna.pelvis.position.y = damp(luna.pelvis.position.y, 0.77, 7);
    luna.torso.rotation.x = damp(luna.torso.rotation.x, 0.10, 6);
    luna.headGroup.rotation.x = damp(luna.headGroup.rotation.x, -0.14, 6);
    luna.headGroup.rotation.z = damp(luna.headGroup.rotation.z, -0.14, 6);
    luna.leftHip.rotation.x = damp(luna.leftHip.rotation.x, 0.06, 6);
    luna.rightHip.rotation.x = damp(luna.rightHip.rotation.x, -0.05, 6);
    luna.leftKnee.rotation.x = damp(luna.leftKnee.rotation.x, 0.08, 6);
    luna.rightKnee.rotation.x = damp(luna.rightKnee.rotation.x, 0.08, 6);

    luna.leftShoulder.rotation.x = damp(luna.leftShoulder.rotation.x, -1.05, 6);
    luna.leftShoulder.rotation.z = damp(luna.leftShoulder.rotation.z, -0.28, 6);
    luna.leftElbow.rotation.x = damp(luna.leftElbow.rotation.x, -0.82, 6);
    luna.rightShoulder.rotation.x = damp(luna.rightShoulder.rotation.x, -1.05, 6);
    luna.rightShoulder.rotation.z = damp(luna.rightShoulder.rotation.z, 0.28, 6);
    luna.rightElbow.rotation.x = damp(luna.rightElbow.rotation.x, -0.82, 6);
    return;
  }

  // Smoothly blended idle breathing + walking hand-in-hand
  theo.root.position.x = damp(theo.root.position.x, -0.29, 7);
  theo.root.position.z = damp(theo.root.position.z, 0, 7);
  theo.root.rotation.y = damp(theo.root.rotation.y, 0, 8);

  luna.root.position.x = damp(luna.root.position.x, 0.29, 7);
  luna.root.position.z = damp(luna.root.position.z, 0, 7);
  luna.root.rotation.y = damp(luna.root.rotation.y, 0, 8);

  theo.pelvis.position.y = damp(theo.pelvis.position.y, 0.79 + bob, 12);
  theo.torso.rotation.x = damp(theo.torso.rotation.x, currentWalkBlend * 0.05, 8);
  theo.torso.scale.set(1, 1 + Math.sin(elapsed * 2.1) * 0.012 * (1 - currentWalkBlend), 1);
  theo.headGroup.rotation.x = damp(theo.headGroup.rotation.x, 0, 8);
  theo.headGroup.rotation.y = damp(
    theo.headGroup.rotation.y,
    THREE.MathUtils.lerp(0.14, Math.sin(elapsed * 1.4) * 0.06, currentWalkBlend),
    5
  );
  theo.headGroup.rotation.z = damp(theo.headGroup.rotation.z, 0, 8);

  theo.leftHip.rotation.x = stride;
  theo.leftKnee.rotation.x = Math.max(0, -stride * 0.85);
  theo.rightHip.rotation.x = -stride;
  theo.rightKnee.rotation.x = Math.max(0, stride * 0.85);

  theo.leftShoulder.rotation.x = -stride * 0.68 + Math.sin(elapsed * 2.1) * 0.025 * (1 - currentWalkBlend);
  theo.leftShoulder.rotation.z = damp(theo.leftShoulder.rotation.z, -0.1, 8);
  theo.leftElbow.rotation.x = damp(theo.leftElbow.rotation.x, -0.18, 8);
  theo.rightShoulder.rotation.x = damp(theo.rightShoulder.rotation.x, -0.22 - stride * 0.12, 8);
  theo.rightShoulder.rotation.z = damp(theo.rightShoulder.rotation.z, 0.32, 8);
  theo.rightElbow.rotation.x = damp(theo.rightElbow.rotation.x, -0.28, 8);

  luna.pelvis.position.y = damp(luna.pelvis.position.y, 0.76 + bob, 12);
  luna.torso.rotation.x = damp(luna.torso.rotation.x, currentWalkBlend * 0.04, 8);
  luna.torso.scale.set(1, 1 + Math.sin(elapsed * 2.1 + 0.5) * 0.012 * (1 - currentWalkBlend), 1);
  luna.headGroup.rotation.x = damp(luna.headGroup.rotation.x, 0, 8);
  luna.headGroup.rotation.y = damp(
    luna.headGroup.rotation.y,
    THREE.MathUtils.lerp(-0.14, -Math.sin(elapsed * 1.4) * 0.06, currentWalkBlend),
    5
  );
  luna.headGroup.rotation.z = damp(luna.headGroup.rotation.z, 0, 8);

  luna.leftHip.rotation.x = -stride;
  luna.leftKnee.rotation.x = Math.max(0, stride * 0.85);
  luna.rightHip.rotation.x = stride;
  luna.rightKnee.rotation.x = Math.max(0, -stride * 0.85);

  luna.leftShoulder.rotation.x = damp(luna.leftShoulder.rotation.x, -0.22 - stride * 0.12, 8);
  luna.leftShoulder.rotation.z = damp(luna.leftShoulder.rotation.z, -0.32, 8);
  luna.leftElbow.rotation.x = damp(luna.leftElbow.rotation.x, -0.28, 8);
  luna.rightShoulder.rotation.x = stride * 0.68 + Math.sin(elapsed * 2.1) * 0.025 * (1 - currentWalkBlend);
  luna.rightShoulder.rotation.z = damp(luna.rightShoulder.rotation.z, 0.1, 8);
  luna.rightElbow.rotation.x = damp(luna.rightElbow.rotation.x, -0.18, 8);

  if (luna.hairBack) {
    luna.hairBack.rotation.x = damp(
      luna.hairBack.rotation.x,
      THREE.MathUtils.lerp(0.02, 0.12 + Math.sin(elapsed * 7.2) * 0.06, currentWalkBlend),
      8
    );
  }
}
