import * as THREE from 'three';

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
  isRightPartner: boolean;
  walkBlend: number;
}

export type AvatarStage =
  | 'entrance'
  | 'tour'
  | 'proposing'
  | 'proposal_modal'
  | 'accepted'
  | 'kiss_prompt'
  | 'kissing';

export function createCoupleAvatar(
  isRightPartner: boolean,
  shadowTex: THREE.CanvasTexture
): ArticulatedAvatar {
  const root = new THREE.Group();

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.9),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.014;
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

  if (!isRightPartner) {
    // White vest trim matching Theo in video
    const vest = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.31, 8, 16), sleeveMat);
    vest.scale.set(0.95, 0.98, 0.74);
    vest.position.set(0, 1.03, 0.01);
    vest.castShadow = true;
    bodyPivot.add(vest);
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
    // Long flowing hair matching Luna in video
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.188, 18, 14), hairMat);
    crown.position.set(0, 0.21, 0.01);
    headGroup.add(crown);

    const backHair = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.34, 8, 14), hairMat);
    backHair.scale.set(1.06, 1, 0.62);
    backHair.position.set(0, -0.02, 0.08);
    backHair.castShadow = true;
    headGroup.add(backHair);
  } else {
    // Curly short hair matching Theo in video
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

  const headAnchor = new THREE.Object3D();
  headAnchor.position.set(0, 0.48, 0);
  headGroup.add(headAnchor);

  // Velvet proposal ring box attached to Theo's right hand
  let ringBox: THREE.Group | undefined;
  if (!isRightPartner) {
    ringBox = new THREE.Group();
    const baseBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.06, 0.11),
      new THREE.MeshStandardMaterial({ color: '#1b181b', roughness: 0.6 })
    );
    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.022, 0.11),
      new THREE.MeshStandardMaterial({ color: '#2b2226', roughness: 0.55 })
    );
    lid.position.set(0, 0.052, -0.04);
    lid.rotation.x = -0.85;
    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.024, 0),
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#ffd8e4',
        emissiveIntensity: 0.8,
        roughness: 0.1,
        metalness: 0.9,
      })
    );
    diamond.position.set(0, 0.045, 0);
    ringBox.add(baseBox, lid, diamond);
    ringBox.position.set(0, -0.56, -0.08);
    ringBox.visible = false;
    rightArmPivot.add(ringBox);
  }

  root.position.set(isRightPartner ? 0.28 : -0.28, 0, 0);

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
    isRightPartner,
    walkBlend: 0,
  };
}

export function updateCoupleAnimation(
  theo: ArticulatedAvatar,
  luna: ArticulatedAvatar,
  dt: number,
  elapsed: number,
  walkSpeed: number,
  stage: AvatarStage
): void {
  const rate = 1 - Math.exp(-8 * dt);
  const idleBreath = Math.sin(elapsed * 2.1) * 0.012;

  if (stage === 'proposing' || stage === 'proposal_modal') {
    theo.root.position.x = THREE.MathUtils.lerp(theo.root.position.x, -0.62, rate);
    theo.root.position.z = THREE.MathUtils.lerp(theo.root.position.z, 0.15, rate);
    theo.root.rotation.y = THREE.MathUtils.lerp(theo.root.rotation.y, -Math.PI * 0.42, rate);

    theo.bodyPivot.position.y = THREE.MathUtils.lerp(theo.bodyPivot.position.y, -0.34, rate);
    theo.leftLegPivot.rotation.x = THREE.MathUtils.lerp(theo.leftLegPivot.rotation.x, 1.05, rate);
    theo.rightLegPivot.rotation.x = THREE.MathUtils.lerp(theo.rightLegPivot.rotation.x, -1.12, rate);
    theo.leftArmPivot.rotation.x = THREE.MathUtils.lerp(theo.leftArmPivot.rotation.x, 0.12, rate);
    theo.rightArmPivot.rotation.x = THREE.MathUtils.lerp(theo.rightArmPivot.rotation.x, 1.18, rate);
    theo.rightArmPivot.rotation.z = THREE.MathUtils.lerp(theo.rightArmPivot.rotation.z, 0.14, rate);
    theo.headGroup.rotation.x = THREE.MathUtils.lerp(theo.headGroup.rotation.x, 0.18, rate);
    if (theo.ringBox) theo.ringBox.visible = true;

    luna.root.position.x = THREE.MathUtils.lerp(luna.root.position.x, 0.56, rate);
    luna.root.position.z = THREE.MathUtils.lerp(luna.root.position.z, 0.08, rate);
    luna.root.rotation.y = THREE.MathUtils.lerp(luna.root.rotation.y, Math.PI * 0.45, rate);

    luna.bodyPivot.position.y = THREE.MathUtils.lerp(luna.bodyPivot.position.y, idleBreath, rate);
    luna.leftLegPivot.rotation.x = THREE.MathUtils.lerp(luna.leftLegPivot.rotation.x, 0, rate);
    luna.rightLegPivot.rotation.x = THREE.MathUtils.lerp(luna.rightLegPivot.rotation.x, 0, rate);
    luna.leftArmPivot.rotation.x = THREE.MathUtils.lerp(luna.leftArmPivot.rotation.x, 0.95, rate);
    luna.leftArmPivot.rotation.z = THREE.MathUtils.lerp(luna.leftArmPivot.rotation.z, -0.22, rate);
    luna.rightArmPivot.rotation.x = THREE.MathUtils.lerp(luna.rightArmPivot.rotation.x, 0.1, rate);
    luna.headGroup.rotation.x = THREE.MathUtils.lerp(luna.headGroup.rotation.x, -0.1, rate);
    return;
  }

  if (theo.ringBox) theo.ringBox.visible = false;

  if (stage === 'kissing') {
    theo.root.position.x = THREE.MathUtils.lerp(theo.root.position.x, -0.17, rate);
    theo.root.position.z = THREE.MathUtils.lerp(theo.root.position.z, 0.0, rate);
    theo.root.rotation.y = THREE.MathUtils.lerp(theo.root.rotation.y, -Math.PI * 0.5, rate);

    luna.root.position.x = THREE.MathUtils.lerp(luna.root.position.x, 0.17, rate);
    luna.root.position.z = THREE.MathUtils.lerp(luna.root.position.z, 0.0, rate);
    luna.root.rotation.y = THREE.MathUtils.lerp(luna.root.rotation.y, Math.PI * 0.5, rate);

    theo.bodyPivot.position.y = THREE.MathUtils.lerp(theo.bodyPivot.position.y, idleBreath, rate);
    luna.bodyPivot.position.y = THREE.MathUtils.lerp(luna.bodyPivot.position.y, idleBreath, rate);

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

  if (stage === 'accepted' || stage === 'kiss_prompt') {
    theo.root.position.x = THREE.MathUtils.lerp(theo.root.position.x, -0.45, rate);
    theo.root.position.z = THREE.MathUtils.lerp(theo.root.position.z, 0.1, rate);
    theo.root.rotation.y = THREE.MathUtils.lerp(theo.root.rotation.y, -Math.PI * 0.45, rate);

    luna.root.position.x = THREE.MathUtils.lerp(luna.root.position.x, 0.45, rate);
    luna.root.position.z = THREE.MathUtils.lerp(luna.root.position.z, 0.1, rate);
    luna.root.rotation.y = THREE.MathUtils.lerp(luna.root.rotation.y, Math.PI * 0.45, rate);

    [theo, luna].forEach((av) => {
      av.bodyPivot.position.y = THREE.MathUtils.lerp(av.bodyPivot.position.y, idleBreath, rate);
      av.leftLegPivot.rotation.x = THREE.MathUtils.lerp(av.leftLegPivot.rotation.x, 0, rate);
      av.rightLegPivot.rotation.x = THREE.MathUtils.lerp(av.rightLegPivot.rotation.x, 0, rate);
      av.leftArmPivot.rotation.x = THREE.MathUtils.lerp(av.leftArmPivot.rotation.x, 0.15, rate);
      av.rightArmPivot.rotation.x = THREE.MathUtils.lerp(av.rightArmPivot.rotation.x, 0.15, rate);
      av.leftArmPivot.rotation.z = THREE.MathUtils.lerp(av.leftArmPivot.rotation.z, 0, rate);
      av.rightArmPivot.rotation.z = THREE.MathUtils.lerp(av.rightArmPivot.rotation.z, 0, rate);
      av.headGroup.rotation.x = THREE.MathUtils.lerp(av.headGroup.rotation.x, 0, rate);
    });
    return;
  }

  // Hand-in-hand tour walking + idle breathing
  theo.root.position.x = THREE.MathUtils.lerp(theo.root.position.x, -0.25, rate);
  theo.root.position.z = THREE.MathUtils.lerp(theo.root.position.z, 0, rate);
  theo.root.rotation.y = THREE.MathUtils.lerp(theo.root.rotation.y, 0, rate);

  luna.root.position.x = THREE.MathUtils.lerp(luna.root.position.x, 0.25, rate);
  luna.root.position.z = THREE.MathUtils.lerp(luna.root.position.z, 0, rate);
  luna.root.rotation.y = THREE.MathUtils.lerp(luna.root.rotation.y, 0, rate);

  const cycle = elapsed * 7.4;
  [theo, luna].forEach((av, idx) => {
    av.walkBlend = THREE.MathUtils.damp(av.walkBlend, walkSpeed, 6.5, dt);
    const b = av.walkBlend;
    const phase = cycle + idx * 0.12;
    const legSwing = Math.sin(phase) * 0.45 * b;
    const bob = Math.abs(Math.sin(phase)) * 0.032 * b + idleBreath * (1 - b);

    av.bodyPivot.position.y = bob;
    av.leftLegPivot.rotation.x = legSwing;
    av.rightLegPivot.rotation.x = -legSwing;
    av.headGroup.rotation.x = Math.sin(elapsed * 1.6 + idx) * 0.025 * (1 - b * 0.5);

    if (!av.isRightPartner) {
      // Theo's right hand reaches lightly to Luna's left hand
      av.rightArmPivot.rotation.z = THREE.MathUtils.lerp(av.rightArmPivot.rotation.z, 0.2, rate);
      av.rightArmPivot.rotation.x = 0.08 + legSwing * 0.2;
      av.leftArmPivot.rotation.z = THREE.MathUtils.lerp(av.leftArmPivot.rotation.z, 0, rate);
      av.leftArmPivot.rotation.x = -legSwing * 0.55;
    } else {
      av.leftArmPivot.rotation.z = THREE.MathUtils.lerp(av.leftArmPivot.rotation.z, -0.2, rate);
      av.leftArmPivot.rotation.x = 0.08 - legSwing * 0.2;
      av.rightArmPivot.rotation.z = THREE.MathUtils.lerp(av.rightArmPivot.rotation.z, 0, rate);
      av.rightArmPivot.rotation.x = legSwing * 0.55;
    }
  });
}
