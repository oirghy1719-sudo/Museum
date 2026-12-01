import * as THREE from 'three';
import { AvatarOutfit } from '../types/museum';

export type AvatarStage =
  | 'intro'
  | 'entrance'
  | 'tour'
  | 'dance'
  | 'memory_flash'
  | 'countdown'
  | 'ring_closeup'
  | 'proposing'
  | 'proposal_modal'
  | 'yes_celebration'
  | 'accepted'
  | 'kiss_prompt'
  | 'kissing'
  | 'final';

export interface ArticulatedAvatar {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  headAnchor: THREE.Object3D;
  ringBox?: THREE.Group;
  ringLidPivot?: THREE.Group;
  ringSparkles?: THREE.Group;
  ringLight?: THREE.PointLight;
  ringTarget?: THREE.Object3D;
  isRightPartner: boolean;
  walkBlend: number;
  danceBlend: number;
  ringOpenBlend: number;
  applyOutfit: (outfit: AvatarOutfit) => void;
}

export function createCoupleAvatar(
  isRightPartner: boolean,
  shadowTex: THREE.CanvasTexture
): ArticulatedAvatar {
  const root = new THREE.Group();

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.92),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.014;
  shadow.renderOrder = 2;
  root.add(shadow);

  const skinMat = new THREE.MeshStandardMaterial({
    color: isRightPartner ? '#eed1bf' : '#ebbfa4',
    roughness: 0.65,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: '#1b1716',
    roughness: 0.85,
  });
  const topMat = new THREE.MeshStandardMaterial({
    color: '#ef9db4',
    roughness: 0.72,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: isRightPartner ? '#ef9db4' : '#f6f3ee',
    roughness: 0.72,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: isRightPartner ? '#f5f4f0' : '#1e1e22',
    roughness: 0.78,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: isRightPartner ? '#d5c9bd' : '#1a1a1c',
    roughness: 0.7,
  });

  // Cultural / Modern outfit shared materials
  const bengaliCreamMat = new THREE.MeshStandardMaterial({
    color: '#fbf5e8',
    roughness: 0.68,
  });
  const bengaliRedMat = new THREE.MeshStandardMaterial({
    color: '#b81d2a',
    roughness: 0.62,
  });
  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: '#d9ae4e',
    roughness: 0.32,
    metalness: 0.78,
  });
  const modernDressMat = new THREE.MeshStandardMaterial({
    color: isRightPartner ? '#2a5a4e' : '#1f2430',
    roughness: 0.56,
  });

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Legs
  const makeLeg = (xOff: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOff, 0.72, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.28, 6, 12), pantsMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.28, 6, 12), pantsMat);
    shin.position.y = -0.48;
    shin.castShadow = true;
    legPivot.add(shin);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.24), shoeMat);
    shoe.position.set(0, -0.66, -0.03);
    shoe.castShadow = true;
    legPivot.add(shoe);

    return legPivot;
  };

  const leftLegPivot = makeLeg(-0.11);
  const rightLegPivot = makeLeg(0.11);
  bodyPivot.add(leftLegPivot, rightLegPivot);

  // Torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.34, 8, 16), topMat);
  torso.scale.set(1.06, 1, 0.72);
  torso.position.y = 1.03;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Default outfit vest for left partner
  let defaultVestMesh: THREE.Mesh | null = null;
  if (!isRightPartner) {
    defaultVestMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.18, 0.31, 8, 16),
      sleeveMat
    );
    defaultVestMesh.scale.set(0.95, 0.98, 0.74);
    defaultVestMesh.position.set(0, 1.03, 0.01);
    defaultVestMesh.castShadow = true;
    bodyPivot.add(defaultVestMesh);
  }

  // Arms
  const makeArm = (xOff: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOff, 1.24, 0);

    const upper = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.056, 0.24, 6, 10),
      isRightPartner ? topMat : sleeveMat
    );
    upper.position.y = -0.16;
    upper.castShadow = true;
    armPivot.add(upper);

    const fore = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.048, 0.22, 6, 10),
      isRightPartner ? topMat : sleeveMat
    );
    fore.position.y = -0.38;
    fore.castShadow = true;
    armPivot.add(fore);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), skinMat);
    hand.position.y = -0.52;
    armPivot.add(hand);

    return armPivot;
  };

  const leftArmPivot = makeArm(-0.24);
  const rightArmPivot = makeArm(0.24);
  bodyPivot.add(leftArmPivot, rightArmPivot);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.38, 0);
  bodyPivot.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.1, 10), skinMat);
  neck.position.y = 0.02;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.175, 18, 16), skinMat);
  head.position.y = 0.19;
  head.castShadow = true;
  headGroup.add(head);

  if (isRightPartner) {
    // Long flowing hair
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.188, 18, 14), hairMat);
    crown.position.set(0, 0.21, 0.01);
    headGroup.add(crown);

    const backHair = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.34, 8, 14), hairMat);
    backHair.scale.set(1.06, 1, 0.62);
    backHair.position.set(0, -0.02, 0.08);
    backHair.castShadow = true;
    headGroup.add(backHair);
  } else {
    // Curly short hair
    const puffs = [
      [0, 0.32, 0, 0.14],
      [-0.1, 0.28, 0.04, 0.11],
      [0.1, 0.28, 0.04, 0.11],
      [-0.08, 0.26, -0.08, 0.11],
      [0.08, 0.26, -0.08, 0.11],
      [0, 0.24, 0.12, 0.12],
    ];
    puffs.forEach(([x, y, z, r]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), hairMat);
      puff.position.set(x, y, z);
      headGroup.add(puff);
    });
  }

  // ---- OUTFIT ACCENT SUB-GROUPS (toggle visibility, lightweight reuse) ----
  const bengaliGroup = new THREE.Group();
  bengaliGroup.visible = false;
  bodyPivot.add(bengaliGroup);

  const bengaliHeadGroup = new THREE.Group();
  bengaliHeadGroup.visible = false;
  headGroup.add(bengaliHeadGroup);

  const bengaliWristLeft = new THREE.Group();
  const bengaliWristRight = new THREE.Group();
  bengaliWristLeft.visible = false;
  bengaliWristRight.visible = false;
  leftArmPivot.add(bengaliWristLeft);
  rightArmPivot.add(bengaliWristRight);

  const modernGroup = new THREE.Group();
  modernGroup.visible = false;
  bodyPivot.add(modernGroup);

  if (!isRightPartner) {
    // BOY: Cream Panjabi tunic skirt + gold placket + maroon/gold Uttorio stole + Topor crown
    const panjabiSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.185, 0.23, 0.42, 16),
      bengaliCreamMat
    );
    panjabiSkirt.scale.set(1.05, 1, 0.78);
    panjabiSkirt.position.y = 0.72;
    bengaliGroup.add(panjabiSkirt);

    const goldPlacket = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.28, 0.04),
      goldAccentMat
    );
    goldPlacket.position.set(0, 1.12, -0.13);
    bengaliGroup.add(goldPlacket);

    const uttorio = new THREE.Mesh(
      new THREE.TorusGeometry(0.21, 0.036, 8, 18),
      bengaliRedMat
    );
    uttorio.scale.set(1.05, 1.35, 0.72);
    uttorio.position.set(0.02, 1.06, -0.02);
    uttorio.rotation.z = -0.35;
    bengaliGroup.add(uttorio);

    // Conical white-and-gold Topor wedding crown
    const toporBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.185, 0.19, 0.075, 16),
      goldAccentMat
    );
    toporBase.position.y = 0.34;
    bengaliHeadGroup.add(toporBase);

    const toporCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.17, 0.34, 16),
      bengaliCreamMat
    );
    toporCone.position.y = 0.54;
    bengaliHeadGroup.add(toporCone);

    const toporTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 8, 8),
      goldAccentMat
    );
    toporTip.position.y = 0.72;
    bengaliHeadGroup.add(toporTip);

    // Modern boy: crisp collar tie accent
    const tie = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, 0.24, 0.03),
      goldAccentMat
    );
    tie.position.set(0, 1.12, -0.135);
    modernGroup.add(tie);
  } else {
    // GIRL: Red-bordered white Shari skirt + aanchal drape + gold necklace + shakha-pola + hair flower
    const shariSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.175, 0.27, 0.74, 18),
      bengaliCreamMat
    );
    shariSkirt.scale.set(1.06, 1, 0.84);
    shariSkirt.position.y = 0.45;
    shariSkirt.castShadow = true;
    bengaliGroup.add(shariSkirt);

    // Bold sindoor-red border (par) at saree hem
    const shariPar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.258, 0.276, 0.11, 18),
      bengaliRedMat
    );
    shariPar.scale.set(1.06, 1, 0.84);
    shariPar.position.y = 0.12;
    bengaliGroup.add(shariPar);

    // Gold trim along par
    const goldBorder = new THREE.Mesh(
      new THREE.TorusGeometry(0.26, 0.012, 6, 20),
      goldAccentMat
    );
    goldBorder.rotation.x = Math.PI / 2;
    goldBorder.scale.set(1.06, 0.84, 1);
    goldBorder.position.y = 0.175;
    bengaliGroup.add(goldBorder);

    // Diagonal aanchal pallu sash across chest & shoulder
    const aanchal = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.56, 0.28),
      bengaliCreamMat
    );
    aanchal.position.set(-0.04, 1.05, 0);
    aanchal.rotation.z = -0.45;
    bengaliGroup.add(aanchal);

    const aanchalRed = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, 0.57, 0.29),
      bengaliRedMat
    );
    aanchalRed.position.set(-0.09, 1.05, 0);
    aanchalRed.rotation.z = -0.45;
    bengaliGroup.add(aanchalRed);

    // Gold necklace
    const necklace = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.016, 8, 16),
      goldAccentMat
    );
    necklace.rotation.x = Math.PI * 0.42;
    necklace.position.set(0, 1.27, -0.05);
    bengaliGroup.add(necklace);

    // Shakha-Pola (red & white bangles) on both wrists
    [bengaliWristLeft, bengaliWristRight].forEach((wrist) => {
      const shakha = new THREE.Mesh(
        new THREE.TorusGeometry(0.056, 0.012, 6, 14),
        bengaliCreamMat
      );
      shakha.rotation.x = Math.PI / 2;
      shakha.position.y = -0.44;
      wrist.add(shakha);

      const pola = new THREE.Mesh(
        new THREE.TorusGeometry(0.057, 0.012, 6, 14),
        bengaliRedMat
      );
      pola.rotation.x = Math.PI / 2;
      pola.position.y = -0.47;
      wrist.add(pola);
    });

    // Red flower tucked in hair + tiny bindi
    const hairFlower = new THREE.Mesh(
      new THREE.SphereGeometry(0.062, 10, 8),
      bengaliRedMat
    );
    hairFlower.position.set(0.15, 0.2, 0.04);
    bengaliHeadGroup.add(hairFlower);

    const bindi = new THREE.Mesh(
      new THREE.SphereGeometry(0.016, 8, 8),
      bengaliRedMat
    );
    bindi.position.set(0, 0.225, -0.172);
    bengaliHeadGroup.add(bindi);

    // Modern girl: chic flared evening gown skirt
    const modernSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.29, 0.68, 18),
      modernDressMat
    );
    modernSkirt.scale.set(1.06, 1, 0.84);
    modernSkirt.position.y = 0.48;
    modernSkirt.castShadow = true;
    modernGroup.add(modernSkirt);
  }

  const applyOutfit = (outfit: AvatarOutfit) => {
    bengaliGroup.visible = outfit === 'bengali';
    bengaliHeadGroup.visible = outfit === 'bengali';
    bengaliWristLeft.visible = outfit === 'bengali';
    bengaliWristRight.visible = outfit === 'bengali';
    modernGroup.visible = outfit === 'modern';
    if (defaultVestMesh) {
      defaultVestMesh.visible = outfit === 'default';
    }

    if (outfit === 'bengali') {
      if (isRightPartner) {
        topMat.color.set('#b81d2a'); // crimson blouse
        sleeveMat.color.set('#b81d2a');
        pantsMat.color.set('#fbf5e8');
        shoeMat.color.set('#d4a64a');
      } else {
        topMat.color.set('#fbf5e8'); // cream silk panjabi
        sleeveMat.color.set('#fbf5e8');
        pantsMat.color.set('#f6eedc'); // cream dhuti
        shoeMat.color.set('#7a4b2a');
      }
    } else if (outfit === 'modern') {
      if (isRightPartner) {
        topMat.color.set('#2a5a4e'); // emerald evening gown
        sleeveMat.color.set('#2a5a4e');
        pantsMat.color.set('#2a5a4e');
        shoeMat.color.set('#c9aa6e');
      } else {
        topMat.color.set('#1f2430'); // midnight blazer
        sleeveMat.color.set('#1f2430');
        pantsMat.color.set('#191c24');
        shoeMat.color.set('#141416');
      }
    } else {
      topMat.color.set('#ef9db4');
      sleeveMat.color.set(isRightPartner ? '#ef9db4' : '#f6f3ee');
      pantsMat.color.set(isRightPartner ? '#f5f4f0' : '#1e1e22');
      shoeMat.color.set(isRightPartner ? '#d5c9bd' : '#1a1a1c');
    }
  };

  const headAnchor = new THREE.Object3D();
  headAnchor.position.set(0, 0.48, 0);
  headGroup.add(headAnchor);

  // Velvet proposal ring box attached to partner 1's right hand (with hinged lid, diamond, star glints & light)
  let ringBox: THREE.Group | undefined;
  let ringLidPivot: THREE.Group | undefined;
  let ringSparkles: THREE.Group | undefined;
  let ringLight: THREE.PointLight | undefined;
  let ringTarget: THREE.Object3D | undefined;

  if (!isRightPartner) {
    ringBox = new THREE.Group();
    const velvetOuterMat = new THREE.MeshStandardMaterial({ color: '#1b141a', roughness: 0.75 });
    const velvetInnerMat = new THREE.MeshStandardMaterial({ color: '#7a192b', roughness: 0.85 });
    const ringBandMat = new THREE.MeshStandardMaterial({
      color: '#e5bc5b',
      roughness: 0.2,
      metalness: 0.92,
    });

    const baseBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.055, 0.13),
      velvetOuterMat
    );
    const cushion = new THREE.Mesh(
      new THREE.BoxGeometry(0.105, 0.02, 0.105),
      velvetInnerMat
    );
    cushion.position.y = 0.028;

    ringLidPivot = new THREE.Group();
    ringLidPivot.position.set(0, 0.032, 0.06);
    const lidMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.024, 0.13),
      velvetOuterMat
    );
    lidMesh.position.set(0, 0.012, -0.06);
    ringLidPivot.add(lidMesh);

    const goldBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.022, 0.0055, 8, 18),
      ringBandMat
    );
    goldBand.position.set(0, 0.05, 0);

    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.02, 0),
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#ffe9f2',
        emissiveIntensity: 1.25,
        roughness: 0.08,
        metalness: 0.95,
      })
    );
    diamond.position.set(0, 0.074, 0);
    ringTarget = diamond;

    // Small rotating star glints around the diamond
    ringSparkles = new THREE.Group();
    ringSparkles.position.copy(diamond.position);
    const glintMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.6, 1.45, 1.2),
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const bladeGeo = new THREE.PlaneGeometry(0.095, 0.012);
    const blade1 = new THREE.Mesh(bladeGeo, glintMat);
    const blade2 = new THREE.Mesh(bladeGeo, glintMat);
    blade2.rotation.z = Math.PI / 2;
    const blade3 = new THREE.Mesh(bladeGeo, glintMat);
    blade3.rotation.y = Math.PI / 2;
    ringSparkles.add(blade1, blade2, blade3);

    ringLight = new THREE.PointLight('#ffe4b8', 0, 2.6, 1.8);
    ringLight.position.set(0, 0.14, -0.02);

    ringBox.add(baseBox, cushion, ringLidPivot, goldBand, diamond, ringSparkles, ringLight);
    ringBox.position.set(0, -0.56, -0.09);
    ringBox.visible = false;
    rightArmPivot.add(ringBox);
  }

  root.position.set(isRightPartner ? 0.21 : -0.21, 0, 0);

  return {
    root,
    bodyPivot,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    headAnchor,
    ringBox,
    ringLidPivot,
    ringSparkles,
    ringLight,
    ringTarget,
    isRightPartner,
    walkBlend: 0,
    danceBlend: 0,
    ringOpenBlend: 0,
    applyOutfit,
  };
}

export function updateCoupleAnimation(
  theo: ArticulatedAvatar,
  luna: ArticulatedAvatar,
  dt: number,
  elapsed: number,
  walkSpeed: number,
  stage: AvatarStage,
  danceReachedCenter = false,
  danceTime = 0
): void {
  const rate = 1 - Math.exp(-8 * dt);
  const idleBreath = Math.sin(elapsed * 2.1) * 0.012;

  const isWaltzing = stage === 'dance' && danceReachedCenter;
  theo.danceBlend = THREE.MathUtils.damp(theo.danceBlend, isWaltzing ? 1 : 0, 4.2, dt);
  luna.danceBlend = THREE.MathUtils.damp(luna.danceBlend, isWaltzing ? 1 : 0, 4.2, dt);

  const isProposalKneel =
    stage === 'ring_closeup' || stage === 'proposing' || stage === 'proposal_modal';

  if (isProposalKneel) {
    theo.ringOpenBlend = THREE.MathUtils.damp(theo.ringOpenBlend, 1, 3.2, dt);

    theo.root.position.x = THREE.MathUtils.lerp(theo.root.position.x, -0.56, rate);
    theo.root.position.z = THREE.MathUtils.lerp(theo.root.position.z, 0.12, rate);
    theo.root.rotation.y = THREE.MathUtils.lerp(theo.root.rotation.y, -Math.PI * 0.42, rate);

    theo.bodyPivot.position.y = THREE.MathUtils.lerp(theo.bodyPivot.position.y, -0.34, rate);
    theo.bodyPivot.rotation.z = THREE.MathUtils.lerp(theo.bodyPivot.rotation.z, 0, rate);
    theo.leftLegPivot.rotation.x = THREE.MathUtils.lerp(theo.leftLegPivot.rotation.x, 1.05, rate);
    theo.rightLegPivot.rotation.x = THREE.MathUtils.lerp(theo.rightLegPivot.rotation.x, -1.12, rate);
    theo.leftArmPivot.rotation.x = THREE.MathUtils.lerp(theo.leftArmPivot.rotation.x, 0.12, rate);
    theo.rightArmPivot.rotation.x = THREE.MathUtils.lerp(theo.rightArmPivot.rotation.x, 1.24, rate);
    theo.rightArmPivot.rotation.z = THREE.MathUtils.lerp(theo.rightArmPivot.rotation.z, 0.12, rate);
    theo.headGroup.rotation.x = THREE.MathUtils.lerp(theo.headGroup.rotation.x, 0.18, rate);

    if (theo.ringBox) theo.ringBox.visible = true;
    if (theo.ringLidPivot) {
      theo.ringLidPivot.rotation.x = THREE.MathUtils.lerp(0.05, 1.48, theo.ringOpenBlend);
    }
    if (theo.ringSparkles) {
      theo.ringSparkles.visible = theo.ringOpenBlend > 0.2;
      theo.ringSparkles.rotation.y = elapsed * 1.9;
      theo.ringSparkles.rotation.z = elapsed * 1.2;
      const pulse = (0.7 + 0.35 * Math.sin(elapsed * 5.2)) * theo.ringOpenBlend;
      theo.ringSparkles.scale.setScalar(pulse);
    }
    if (theo.ringLight) {
      theo.ringLight.intensity = 1.05 * theo.ringOpenBlend;
    }

    luna.root.position.x = THREE.MathUtils.lerp(luna.root.position.x, 0.56, rate);
    luna.root.position.z = THREE.MathUtils.lerp(luna.root.position.z, 0.08, rate);
    luna.root.rotation.y = THREE.MathUtils.lerp(luna.root.rotation.y, Math.PI * 0.45, rate);

    luna.bodyPivot.position.y = THREE.MathUtils.lerp(luna.bodyPivot.position.y, idleBreath, rate);
    luna.bodyPivot.rotation.z = THREE.MathUtils.lerp(luna.bodyPivot.rotation.z, 0, rate);
    luna.leftLegPivot.rotation.x = THREE.MathUtils.lerp(luna.leftLegPivot.rotation.x, 0, rate);
    luna.rightLegPivot.rotation.x = THREE.MathUtils.lerp(luna.rightLegPivot.rotation.x, 0, rate);
    luna.leftArmPivot.rotation.x = THREE.MathUtils.lerp(luna.leftArmPivot.rotation.x, 0.95, rate);
    luna.leftArmPivot.rotation.z = THREE.MathUtils.lerp(luna.leftArmPivot.rotation.z, -0.22, rate);
    luna.rightArmPivot.rotation.x = THREE.MathUtils.lerp(luna.rightArmPivot.rotation.x, 0.1, rate);
    luna.headGroup.rotation.x = THREE.MathUtils.lerp(luna.headGroup.rotation.x, -0.1, rate);
    return;
  }

  theo.ringOpenBlend = 0;
  if (theo.ringBox) theo.ringBox.visible = false;
  if (theo.ringLight) theo.ringLight.intensity = 0;

  if (stage === 'kissing') {
    theo.root.position.x = THREE.MathUtils.lerp(theo.root.position.x, -0.17, rate);
    theo.root.position.z = THREE.MathUtils.lerp(theo.root.position.z, 0.0, rate);
    theo.root.rotation.y = THREE.MathUtils.lerp(theo.root.rotation.y, -Math.PI * 0.5, rate);

    luna.root.position.x = THREE.MathUtils.lerp(luna.root.position.x, 0.17, rate);
    luna.root.position.z = THREE.MathUtils.lerp(luna.root.position.z, 0.0, rate);
    luna.root.rotation.y = THREE.MathUtils.lerp(luna.root.rotation.y, Math.PI * 0.5, rate);

    theo.bodyPivot.position.y = THREE.MathUtils.lerp(theo.bodyPivot.position.y, idleBreath, rate);
    luna.bodyPivot.position.y = THREE.MathUtils.lerp(luna.bodyPivot.position.y, idleBreath, rate);
    theo.bodyPivot.rotation.z = THREE.MathUtils.lerp(theo.bodyPivot.rotation.z, 0, rate);
    luna.bodyPivot.rotation.z = THREE.MathUtils.lerp(luna.bodyPivot.rotation.z, 0, rate);

    theo.leftLegPivot.rotation.x = THREE.MathUtils.lerp(theo.leftLegPivot.rotation.x, 0, rate);
    theo.rightLegPivot.rotation.x = THREE.MathUtils.lerp(theo.rightLegPivot.rotation.x, 0, rate);
    luna.leftLegPivot.rotation.x = THREE.MathUtils.lerp(luna.leftLegPivot.rotation.x, 0, rate);
    luna.rightLegPivot.rotation.x = THREE.MathUtils.lerp(luna.rightLegPivot.rotation.x, 0, rate);

    theo.leftArmPivot.rotation.x = THREE.MathUtils.lerp(theo.leftArmPivot.rotation.x, 0.95, rate);
    theo.leftArmPivot.rotation.z = THREE.MathUtils.lerp(theo.leftArmPivot.rotation.z, -0.24, rate);
    theo.rightArmPivot.rotation.x = THREE.MathUtils.lerp(theo.rightArmPivot.rotation.x, 0.92, rate);
    theo.rightArmPivot.rotation.z = THREE.MathUtils.lerp(theo.rightArmPivot.rotation.z, 0.24, rate);

    luna.leftArmPivot.rotation.x = THREE.MathUtils.lerp(luna.leftArmPivot.rotation.x, 0.95, rate);
    luna.leftArmPivot.rotation.z = THREE.MathUtils.lerp(luna.leftArmPivot.rotation.z, -0.22, rate);
    luna.rightArmPivot.rotation.x = THREE.MathUtils.lerp(luna.rightArmPivot.rotation.x, 0.95, rate);
    luna.rightArmPivot.rotation.z = THREE.MathUtils.lerp(luna.rightArmPivot.rotation.z, 0.22, rate);

    theo.headGroup.rotation.x = THREE.MathUtils.lerp(theo.headGroup.rotation.x, 0.07, rate);
    luna.headGroup.rotation.x = THREE.MathUtils.lerp(luna.headGroup.rotation.x, -0.06, rate);
    return;
  }

  if (stage === 'yes_celebration') {
    const joyBounce = Math.abs(Math.sin(elapsed * 3.4)) * 0.045;
    theo.root.position.x = THREE.MathUtils.lerp(theo.root.position.x, -0.34, rate);
    theo.root.position.z = THREE.MathUtils.lerp(theo.root.position.z, 0.06, rate);
    theo.root.rotation.y = THREE.MathUtils.lerp(theo.root.rotation.y, -Math.PI * 0.44, rate);

    luna.root.position.x = THREE.MathUtils.lerp(luna.root.position.x, 0.34, rate);
    luna.root.position.z = THREE.MathUtils.lerp(luna.root.position.z, 0.06, rate);
    luna.root.rotation.y = THREE.MathUtils.lerp(luna.root.rotation.y, Math.PI * 0.44, rate);

    [theo, luna].forEach((av, idx) => {
      av.bodyPivot.position.y = THREE.MathUtils.lerp(av.bodyPivot.position.y, joyBounce, rate);
      av.bodyPivot.rotation.z = THREE.MathUtils.lerp(
        av.bodyPivot.rotation.z,
        Math.sin(elapsed * 2.4 + idx * Math.PI) * 0.05,
        rate
      );
      av.leftLegPivot.rotation.x = THREE.MathUtils.lerp(av.leftLegPivot.rotation.x, 0, rate);
      av.rightLegPivot.rotation.x = THREE.MathUtils.lerp(av.rightLegPivot.rotation.x, 0, rate);
      // Warm joyful arms reaching out/up toward partner
      av.leftArmPivot.rotation.x = THREE.MathUtils.lerp(av.leftArmPivot.rotation.x, 1.15, rate);
      av.rightArmPivot.rotation.x = THREE.MathUtils.lerp(av.rightArmPivot.rotation.x, 1.15, rate);
      av.leftArmPivot.rotation.z = THREE.MathUtils.lerp(av.leftArmPivot.rotation.z, -0.28, rate);
      av.rightArmPivot.rotation.z = THREE.MathUtils.lerp(av.rightArmPivot.rotation.z, 0.28, rate);
      av.headGroup.rotation.x = THREE.MathUtils.lerp(av.headGroup.rotation.x, -0.06, rate);
    });
    return;
  }

  if (stage === 'accepted' || stage === 'kiss_prompt' || stage === 'final') {
    theo.root.position.x = THREE.MathUtils.lerp(theo.root.position.x, -0.42, rate);
    theo.root.position.z = THREE.MathUtils.lerp(theo.root.position.z, 0.08, rate);
    theo.root.rotation.y = THREE.MathUtils.lerp(theo.root.rotation.y, -Math.PI * 0.45, rate);

    luna.root.position.x = THREE.MathUtils.lerp(luna.root.position.x, 0.42, rate);
    luna.root.position.z = THREE.MathUtils.lerp(luna.root.position.z, 0.08, rate);
    luna.root.rotation.y = THREE.MathUtils.lerp(luna.root.rotation.y, Math.PI * 0.45, rate);

    [theo, luna].forEach((av) => {
      av.bodyPivot.position.y = THREE.MathUtils.lerp(av.bodyPivot.position.y, idleBreath, rate);
      av.bodyPivot.rotation.x = THREE.MathUtils.lerp(av.bodyPivot.rotation.x, 0, rate);
      av.bodyPivot.rotation.z = THREE.MathUtils.lerp(av.bodyPivot.rotation.z, 0, rate);
      av.leftLegPivot.rotation.x = THREE.MathUtils.lerp(av.leftLegPivot.rotation.x, 0, rate);
      av.rightLegPivot.rotation.x = THREE.MathUtils.lerp(av.rightLegPivot.rotation.x, 0, rate);
      av.leftArmPivot.rotation.x = THREE.MathUtils.lerp(av.leftArmPivot.rotation.x, 0.18, rate);
      av.rightArmPivot.rotation.x = THREE.MathUtils.lerp(av.rightArmPivot.rotation.x, 0.18, rate);
      av.leftArmPivot.rotation.z = THREE.MathUtils.lerp(av.leftArmPivot.rotation.z, 0, rate);
      av.rightArmPivot.rotation.z = THREE.MathUtils.lerp(av.rightArmPivot.rotation.z, 0, rate);
      av.headGroup.rotation.x = THREE.MathUtils.lerp(av.headGroup.rotation.x, 0, rate);
    });
    return;
  }

  // Smooth blend between Hand-Holding Walk and 4-Phase Western Ballroom Couple Dance
  const d = theo.danceBlend;
  const smoothStep01 = (t: number) => {
    const c = THREE.MathUtils.clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  };

  // Phase timings over 27s cycle:
  // 0..10.5s: Classic ballroom hold + waltz box step & sway
  // 10.5..17.0s: Underarm twirl (2 graceful turns under his raised left arm)
  // 17.0..22.0s: Waltz box step & sway
  // 22.0..27.0s: Romantic dip & graceful recovery
  const tLoop = danceTime % 27.5;
  const twirlBlend =
    tLoop >= 10.5 && tLoop <= 17.0
      ? Math.sin(smoothStep01((tLoop - 10.5) / 6.5) * Math.PI)
      : 0;
  const twirlFrac =
    tLoop >= 11.2 && tLoop <= 16.3
      ? smoothStep01((tLoop - 11.2) / 5.1)
      : tLoop > 16.3
        ? 1
        : 0;

  let dipBlend = 0;
  if (tLoop >= 22.0 && tLoop < 23.4) {
    dipBlend = smoothStep01((tLoop - 22.0) / 1.4);
  } else if (tLoop >= 23.4 && tLoop < 25.4) {
    dipBlend = 1;
  } else if (tLoop >= 25.4 && tLoop <= 27.0) {
    dipBlend = 1 - smoothStep01((tLoop - 25.4) / 1.6);
  }

  const waltzPhase = danceTime * 1.55;
  const waltzStep = Math.sin(waltzPhase) * 0.25 * (1 - dipBlend * 0.85);
  const waltzRise =
    (Math.sin(waltzPhase * 2) * 0.5 + 0.5) * 0.036 * (1 - dipBlend);
  const waltzSway = Math.sin(waltzPhase) * 0.075 * (1 - dipBlend);

  // Ballroom hold positioning (offset slightly in Z for natural shoulder-to-shoulder frame)
  const holdTheoX = -0.23 - twirlBlend * 0.11 + dipBlend * 0.04;
  const holdLunaX = 0.23 + twirlBlend * 0.14 - dipBlend * 0.03;
  const holdTheoZ = -0.025;
  const holdLunaZ = 0.025 + Math.sin(twirlFrac * Math.PI * 2) * 0.08 * twirlBlend;

  const targetTheoX = THREE.MathUtils.lerp(-0.205, holdTheoX, d);
  const targetLunaX = THREE.MathUtils.lerp(0.205, holdLunaX, d);
  const targetTheoZ = THREE.MathUtils.lerp(0, holdTheoZ, d);
  const targetLunaZ = THREE.MathUtils.lerp(0, holdLunaZ, d);

  const lunaTwirlYaw =
    tLoop >= 11.2 && tLoop <= 16.3 ? twirlFrac * Math.PI * 4 : 0;
  const targetTheoYaw = THREE.MathUtils.lerp(0, -Math.PI * 0.5, d);
  const targetLunaYaw = THREE.MathUtils.lerp(0, Math.PI * 0.5 + lunaTwirlYaw, d);

  theo.root.position.x = THREE.MathUtils.lerp(theo.root.position.x, targetTheoX, rate);
  theo.root.position.z = THREE.MathUtils.lerp(theo.root.position.z, targetTheoZ, rate);
  theo.root.rotation.y = THREE.MathUtils.lerp(theo.root.rotation.y, targetTheoYaw, rate);

  luna.root.position.x = THREE.MathUtils.lerp(luna.root.position.x, targetLunaX, rate);
  luna.root.position.z = THREE.MathUtils.lerp(luna.root.position.z, targetLunaZ, rate);
  luna.root.rotation.y =
    twirlBlend > 0.05 && d > 0.7
      ? targetLunaYaw
      : THREE.MathUtils.lerp(luna.root.rotation.y, Math.PI * 0.5 * d, rate);

  const cycle = elapsed * 7.4;
  const joinedSwing = Math.sin(cycle) * 0.22;

  [theo, luna].forEach((av, idx) => {
    av.walkBlend = THREE.MathUtils.damp(av.walkBlend, walkSpeed, 6.5, dt);
    const b = av.walkBlend * (1 - d);
    const legSwing = Math.sin(cycle) * 0.45 * b;
    const walkBob = Math.abs(Math.sin(cycle)) * 0.03 * b + idleBreath * (1 - b);

    const waltzLeg = idx === 0 ? waltzStep : -waltzStep;
    const swayDir = idx === 0 ? waltzSway : -waltzSway;

    // Romantic Dip torso & leg adjustments (+rotation.x leans +Y torso backward toward +Z)
    const dipBodyY = idx === 0 ? -0.11 * dipBlend : -0.17 * dipBlend;
    const dipLeanX = idx === 0 ? -0.22 * dipBlend : 0.56 * dipBlend;
    const dipHeadX = idx === 0 ? -0.1 * dipBlend : -0.18 * dipBlend;

    av.bodyPivot.position.y = THREE.MathUtils.lerp(walkBob, waltzRise + dipBodyY, d);
    av.bodyPivot.rotation.x = THREE.MathUtils.lerp(0, dipLeanX, d);
    av.bodyPivot.rotation.z = THREE.MathUtils.lerp(0, swayDir, d);

    const dipLeftLeg = idx === 0 ? 0.36 * dipBlend : 0.48 * dipBlend;
    const dipRightLeg = idx === 0 ? -0.28 * dipBlend : -0.12 * dipBlend;
    av.leftLegPivot.rotation.x = THREE.MathUtils.lerp(legSwing, waltzLeg + dipLeftLeg, d);
    av.rightLegPivot.rotation.x = THREE.MathUtils.lerp(-legSwing, -waltzLeg + dipRightLeg, d);

    const idleHead = Math.sin(elapsed * 1.6 + idx * 0.6) * 0.022 * (1 - b * 0.5);
    const danceHead = Math.sin(waltzPhase * 0.5 + idx) * 0.045 + dipHeadX;
    av.headGroup.rotation.x = THREE.MathUtils.lerp(idleHead, danceHead, d);

    if (!av.isRightPartner) {
      // Boy: walking linked right hand; ballroom hold (left hand extended holding her right, right hand on her waist)
      const walkRightX = 0.14 + joinedSwing * b;
      const walkLeftX = -legSwing * 0.55;

      // During twirl, his left arm raises high to form the twirl arch; during dip, both arms cradle her
      const ballRightX = 0.88 + waltzSway * 0.3 + dipBlend * 0.28;
      const ballRightZ = 0.28 - dipBlend * 0.08;
      const ballLeftX = 0.82 - waltzSway * 0.25 + twirlBlend * 1.65 + dipBlend * 0.24;
      const ballLeftZ = -0.38 - twirlBlend * 0.15 + dipBlend * 0.14;

      av.rightArmPivot.rotation.x = THREE.MathUtils.lerp(walkRightX, ballRightX, d);
      av.rightArmPivot.rotation.z = THREE.MathUtils.lerp(0.24, ballRightZ, d);
      av.leftArmPivot.rotation.x = THREE.MathUtils.lerp(walkLeftX, ballLeftX, d);
      av.leftArmPivot.rotation.z = THREE.MathUtils.lerp(0, ballLeftZ, d);
    } else {
      // Girl: walking linked left hand; ballroom hold (left hand on his shoulder, right hand held in his left)
      const walkLeftX = 0.14 + joinedSwing * b;
      const walkRightX = legSwing * 0.55;

      // During twirl, her right arm reaches overhead to his raised hand & left arm flares slightly; during dip, right arm sweeps gracefully
      const ballLeftX = 0.96 - waltzSway * 0.25 - twirlBlend * 0.45 + dipBlend * 0.22;
      const ballLeftZ = -0.26 - twirlBlend * 0.28;
      const ballRightX = 0.84 + waltzSway * 0.25 + twirlBlend * 1.62 - dipBlend * 0.35;
      const ballRightZ = 0.38 - twirlBlend * 0.16 + dipBlend * 0.38;

      av.leftArmPivot.rotation.x = THREE.MathUtils.lerp(walkLeftX, ballLeftX, d);
      av.leftArmPivot.rotation.z = THREE.MathUtils.lerp(-0.24, ballLeftZ, d);
      av.rightArmPivot.rotation.x = THREE.MathUtils.lerp(walkRightX, ballRightX, d);
      av.rightArmPivot.rotation.z = THREE.MathUtils.lerp(0, ballRightZ, d);
    }
  });
}
