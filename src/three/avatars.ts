import * as THREE from 'three';
import { AvatarOutfit } from '../types/museum';
import {
  createPinkJamdaniPalluTexture,
  createRedPrintedPanjabiTexture,
  createWhitePinkJamdaniSareeTexture,
} from './proceduralTextures';

export type AvatarStage =
  | 'intro'
  | 'entrance'
  | 'tour'
  | 'dance'
  | 'heart_pose'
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
  leftForePivot: THREE.Group;
  rightForePivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
  mouth: THREE.Mesh;
  headAnchor: THREE.Object3D;
  ringBox?: THREE.Group;
  ringLidPivot?: THREE.Group;
  ringSparkles?: THREE.Group;
  ringLight?: THREE.PointLight;
  ringTarget?: THREE.Object3D;
  ringInBoxGroup?: THREE.Group;
  wornRingGroup?: THREE.Group;
  wornRingVisible: boolean;
  isRightPartner: boolean;
  walkBlend: number;
  danceBlend: number;
  ringOpenBlend: number;
  applyOutfit: (outfit: AvatarOutfit) => void;
  dispose: () => void;
}

export function createCoupleAvatar(
  isRightPartner: boolean,
  shadowTex: THREE.CanvasTexture
): ArticulatedAvatar {
  const root = new THREE.Group();
  root.scale.setScalar(isRightPartner ? 0.945 : 1.03);

  const trackedDisposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    trackedDisposables.push(item);
    return item;
  };

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.92, 0.92)),
    track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.7,
      })
    )
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.014;
  shadow.renderOrder = 2;
  root.add(shadow);

  // Warm medium South Asian skin tones matching the reference photo
  const skinMat = track(
    new THREE.MeshStandardMaterial({
      color: isRightPartner ? '#d3a182' : '#c99272',
      roughness: 0.62,
    })
  );
  const hairMat = track(
    new THREE.MeshStandardMaterial({
      color: '#171415',
      roughness: 0.86,
    })
  );
  const browMat = track(
    new THREE.MeshStandardMaterial({
      color: '#1a1515',
      roughness: 0.85,
    })
  );
  const stubbleMat = track(
    new THREE.MeshStandardMaterial({
      color: '#2b2220',
      roughness: 0.94,
      transparent: true,
      opacity: 0.78,
    })
  );
  const eyeWhiteMat = track(
    new THREE.MeshStandardMaterial({
      color: '#f8f4ef',
      roughness: 0.35,
    })
  );
  const irisMat = track(
    new THREE.MeshStandardMaterial({
      color: '#1f1512',
      roughness: 0.25,
    })
  );
  const catchlightMat = track(
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
    })
  );
  const lipMat = track(
    new THREE.MeshStandardMaterial({
      color: isRightPartner ? '#b65b4f' : '#9c6658',
      roughness: 0.54,
    })
  );
  const blushMat = track(
    new THREE.MeshStandardMaterial({
      color: '#dd8378',
      transparent: true,
      opacity: 0.28,
      roughness: 0.78,
    })
  );
  const bindiMat = track(
    new THREE.MeshStandardMaterial({
      color: '#c92234',
      roughness: 0.4,
    })
  );

  // Glasses materials
  const glassLensMat = track(
    new THREE.MeshStandardMaterial({
      color: '#dce8f4',
      transparent: true,
      opacity: 0.19,
      roughness: 0.08,
      metalness: 0.18,
      depthWrite: false,
    })
  );
  const boyFrameMat = track(
    new THREE.MeshStandardMaterial({
      color: '#1b1817',
      roughness: 0.35,
      metalness: 0.25,
    })
  );
  const boyLowerRimMat = track(
    new THREE.MeshStandardMaterial({
      color: '#8c745a',
      roughness: 0.3,
      metalness: 0.75,
    })
  );
  const girlFrameMat = track(
    new THREE.MeshStandardMaterial({
      color: '#88a196',
      transparent: true,
      opacity: 0.88,
      roughness: 0.24,
      metalness: 0.15,
    })
  );
  const girlLowerRimMat = track(
    new THREE.MeshStandardMaterial({
      color: '#9db4aa',
      roughness: 0.28,
      metalness: 0.55,
    })
  );

  // Garment materials & photo-accurate procedural fabrics
  const redPanjabiTex = !isRightPartner ? track(createRedPrintedPanjabiTexture()) : null;
  const redPanjabiMat = track(
    new THREE.MeshStandardMaterial({
      map: redPanjabiTex,
      color: '#ffffff',
      roughness: 0.76,
    })
  );
  const panjabiSolidRedMat = track(
    new THREE.MeshStandardMaterial({
      color: '#c41e35',
      roughness: 0.72,
    })
  );

  const whiteSareeTex = isRightPartner ? track(createWhitePinkJamdaniSareeTexture()) : null;
  const pinkPalluTex = isRightPartner ? track(createPinkJamdaniPalluTexture()) : null;
  const whiteSareeMat = track(
    new THREE.MeshStandardMaterial({
      map: whiteSareeTex,
      color: '#ffffff',
      roughness: 0.72,
    })
  );
  const pinkPalluMat = track(
    new THREE.MeshStandardMaterial({
      map: pinkPalluTex,
      color: '#ffffff',
      roughness: 0.72,
      side: THREE.DoubleSide,
    })
  );
  const whiteBlouseMat = track(
    new THREE.MeshStandardMaterial({
      color: '#f5f1ea',
      roughness: 0.7,
    })
  );
  const blouseTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: '#dc2a50',
      roughness: 0.68,
    })
  );

  const topMat = track(
    new THREE.MeshStandardMaterial({
      color: isRightPartner ? '#f5f1ea' : '#c41e35',
      roughness: 0.72,
    })
  );
  const sleeveMat = track(
    new THREE.MeshStandardMaterial({
      color: isRightPartner ? '#f5f1ea' : '#c41e35',
      roughness: 0.72,
    })
  );
  const pantsMat = track(
    new THREE.MeshStandardMaterial({
      color: isRightPartner ? '#f6f2eb' : '#1e1f24',
      roughness: 0.78,
    })
  );
  const shoeMat = track(
    new THREE.MeshStandardMaterial({
      color: isRightPartner ? '#d5c9bd' : '#1a1a1c',
      roughness: 0.7,
    })
  );

  // Cultural / Modern outfit shared materials
  const bengaliCreamMat = track(
    new THREE.MeshStandardMaterial({
      color: '#fbf5e8',
      roughness: 0.68,
    })
  );
  const bengaliRedMat = track(
    new THREE.MeshStandardMaterial({
      color: '#b81d2a',
      roughness: 0.62,
    })
  );
  const goldAccentMat = track(
    new THREE.MeshStandardMaterial({
      color: '#d4a348',
      roughness: 0.3,
      metalness: 0.8,
    })
  );
  const chokerBeadMat = track(
    new THREE.MeshStandardMaterial({
      color: '#9e2632',
      roughness: 0.45,
      metalness: 0.25,
    })
  );
  const modernDressMat = track(
    new THREE.MeshStandardMaterial({
      color: isRightPartner ? '#2a5a4e' : '#1f2430',
      roughness: 0.56,
    })
  );

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Articulated Legs with Hip + Knee Joints (supports true one-knee-on-ground proposal!)
  const makeLeg = (xOff: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOff, 0.72, 0);

    const thigh = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.088, 0.26, 6, 12)),
      pantsMat
    );
    thigh.position.y = -0.17;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.34, 0);
    legPivot.add(kneePivot);

    const shin = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.078, 0.26, 6, 12)),
      pantsMat
    );
    shin.position.y = -0.15;
    shin.castShadow = true;
    kneePivot.add(shin);

    const shoe = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.14, 0.09, 0.24)),
      shoeMat
    );
    shoe.position.set(0, -0.32, -0.03);
    shoe.castShadow = true;
    kneePivot.add(shoe);

    return { legPivot, kneePivot };
  };

  const leftLeg = makeLeg(-0.11);
  const rightLeg = makeLeg(0.11);
  const leftLegPivot = leftLeg.legPivot;
  const rightLegPivot = rightLeg.legPivot;
  const leftKneePivot = leftLeg.kneePivot;
  const rightKneePivot = rightLeg.kneePivot;
  bodyPivot.add(leftLegPivot, rightLegPivot);

  // Torso (swaps between photo printed Panjabi / white saree blouse and outfit presets)
  const torso = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.175, 0.34, 8, 16)),
    isRightPartner ? whiteBlouseMat : redPanjabiMat
  );
  torso.scale.set(isRightPartner ? 0.98 : 1.08, 1, 0.72);
  torso.position.y = 1.03;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Articulated Arms with Shoulder + Elbow Joints (supports half-sleeves, ring giving & heart pose!)
  const armUpperMeshes: THREE.Mesh[] = [];
  const armForeMeshes: THREE.Mesh[] = [];
  const armCuffRings: THREE.Mesh[] = [];

  const makeArm = (xOff: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOff, 1.24, 0);

    const upper = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.054, 0.21, 6, 10)),
      isRightPartner ? whiteBlouseMat : redPanjabiMat
    );
    upper.position.y = -0.155;
    upper.castShadow = true;
    armPivot.add(upper);
    armUpperMeshes.push(upper);

    if (isRightPartner) {
      // Crimson-pink Jamdani border trim on short saree blouse sleeves
      const cuff = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.056, 0.058, 0.036, 12)),
        blouseTrimMat
      );
      cuff.position.y = -0.245;
      armPivot.add(cuff);
      armCuffRings.push(cuff);
    }

    const forePivot = new THREE.Group();
    forePivot.position.set(0, -0.25, 0);
    armPivot.add(forePivot);

    const fore = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.046, 0.22, 6, 10)),
      skinMat
    );
    fore.position.y = -0.14;
    fore.castShadow = true;
    forePivot.add(fore);
    armForeMeshes.push(fore);

    const hand = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.051, 10, 10)),
      skinMat
    );
    hand.position.y = -0.275;
    forePivot.add(hand);

    return { armPivot, forePivot };
  };

  const leftArm = makeArm(isRightPartner ? -0.205 : -0.222);
  const rightArm = makeArm(isRightPartner ? 0.205 : 0.222);
  const leftArmPivot = leftArm.armPivot;
  const rightArmPivot = rightArm.armPivot;
  const leftForePivot = leftArm.forePivot;
  const rightForePivot = rightArm.forePivot;
  bodyPivot.add(leftArmPivot, rightArmPivot);

  // ---- HEAD, SCULPTED FACIAL FEATURES, GLASSES & PHOTO-ACCURATE HAIRSTYLES ----
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.38, 0);
  bodyPivot.add(headGroup);

  const neck = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.054, 0.066, 0.105, 12)),
    skinMat
  );
  neck.position.y = 0.02;
  headGroup.add(neck);

  // Face shape: gentle rounder-oval for him, soft sculpted oval for her
  const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.175, 22, 18)), skinMat);
  head.scale.set(isRightPartner ? 0.95 : 1.03, 1.03, isRightPartner ? 0.93 : 0.97);
  head.position.y = 0.19;
  head.castShadow = true;
  headGroup.add(head);

  // Ears
  const earGeo = track(new THREE.SphereGeometry(0.032, 10, 10));
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.scale.set(0.42, 0.92, 0.65);
    ear.position.set(side * (isRightPartner ? 0.164 : 0.178), 0.184, 0.008);
    headGroup.add(ear);
  });

  // Delicate nose bridge & tip (-Z is forward)
  const noseBridge = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.011, 0.032, 6, 8)),
    skinMat
  );
  noseBridge.position.set(0, 0.184, isRightPartner ? -0.16 : -0.167);
  noseBridge.rotation.x = 0.22;
  headGroup.add(noseBridge);

  const noseTip = new THREE.Mesh(track(new THREE.SphereGeometry(0.016, 10, 8)), skinMat);
  noseTip.scale.set(1.08, 0.85, 0.95);
  noseTip.position.set(0, 0.164, isRightPartner ? -0.167 : -0.174);
  headGroup.add(noseTip);

  // Expressive eyes (sclera + dark iris + specular catchlight) + arched eyebrows
  const eyeZ = isRightPartner ? -0.153 : -0.16;
  const eyeX = isRightPartner ? 0.056 : 0.06;
  const scleraGeo = track(new THREE.SphereGeometry(0.016, 10, 8));
  const irisGeo = track(new THREE.SphereGeometry(0.0115, 10, 8));
  const glintGeo = track(new THREE.SphereGeometry(0.0038, 6, 6));
  const browGeo = track(new THREE.CapsuleGeometry(0.0055, 0.044, 4, 8));

  [-1, 1].forEach((side) => {
    const sclera = new THREE.Mesh(scleraGeo, eyeWhiteMat);
    sclera.scale.set(1.32, 0.72, 0.42);
    sclera.position.set(side * eyeX, 0.206, eyeZ);
    headGroup.add(sclera);

    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.scale.set(0.95, 0.95, 0.36);
    iris.position.set(side * eyeX, 0.206, eyeZ - 0.005);
    headGroup.add(iris);

    const glint = new THREE.Mesh(glintGeo, catchlightMat);
    glint.position.set(side * eyeX + 0.004, 0.21, eyeZ - 0.009);
    headGroup.add(glint);

    const brow = new THREE.Mesh(browGeo, browMat);
    brow.rotation.z = Math.PI / 2 - side * 0.12;
    brow.position.set(side * eyeX, 0.236, eyeZ - 0.001);
    headGroup.add(brow);
  });

  // Gentle warm closed smile arc
  const mouth = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.03, 0.0052, 6, 14, Math.PI * 0.68)),
    lipMat
  );
  mouth.rotation.x = Math.PI * 0.84;
  mouth.rotation.z = Math.PI * 0.16;
  mouth.position.set(0, 0.128, isRightPartner ? -0.156 : -0.163);
  headGroup.add(mouth);

  // Glasses builder (Dark browline for him, Translucent Sage-Green rounded cat-eye for her)
  const buildGlasses = () => {
    const gGroup = new THREE.Group();
    const zFront = isRightPartner ? -0.175 : -0.183;
    const gX = isRightPartner ? 0.059 : 0.063;
    const gY = 0.205;

    if (!isRightPartner) {
      // Boy: Dark rectangular browline + slim metallic lower wire + nose bridge + temples
      const upperBarGeo = track(new THREE.BoxGeometry(0.078, 0.011, 0.009));
      const sideBarGeo = track(new THREE.BoxGeometry(0.007, 0.044, 0.008));
      const lowerBarGeo = track(new THREE.BoxGeometry(0.074, 0.005, 0.007));
      const lensGeo = track(new THREE.PlaneGeometry(0.07, 0.042));
      const templeGeo = track(new THREE.BoxGeometry(0.007, 0.007, 0.175));

      [-1, 1].forEach((side) => {
        const cx = side * gX;
        const topRim = new THREE.Mesh(upperBarGeo, boyFrameMat);
        topRim.position.set(cx, gY + 0.023, zFront);
        gGroup.add(topRim);

        const outerSide = new THREE.Mesh(sideBarGeo, boyLowerRimMat);
        outerSide.position.set(cx + side * 0.036, gY, zFront);
        gGroup.add(outerSide);

        const innerSide = new THREE.Mesh(sideBarGeo, boyLowerRimMat);
        innerSide.position.set(cx - side * 0.036, gY, zFront);
        gGroup.add(innerSide);

        const bottomRim = new THREE.Mesh(lowerBarGeo, boyLowerRimMat);
        bottomRim.position.set(cx, gY - 0.022, zFront);
        gGroup.add(bottomRim);

        const lens = new THREE.Mesh(lensGeo, glassLensMat);
        lens.position.set(cx, gY, zFront + 0.002);
        gGroup.add(lens);

        const temple = new THREE.Mesh(templeGeo, boyFrameMat);
        temple.position.set(side * 0.158, gY + 0.01, zFront + 0.088);
        temple.rotation.y = side * -0.14;
        gGroup.add(temple);
      });

      const bridge = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.032, 0.009, 0.008)),
        boyFrameMat
      );
      bridge.position.set(0, gY + 0.017, zFront);
      gGroup.add(bridge);
    } else {
      // Girl: Translucent sage-green rounded cat-eye frames
      const upperArcGeo = track(new THREE.TorusGeometry(0.038, 0.0065, 6, 16, Math.PI * 1.05));
      const lowerRingGeo = track(new THREE.TorusGeometry(0.037, 0.0038, 6, 18));
      const lensGeo = track(new THREE.CircleGeometry(0.036, 16));
      const templeGeo = track(new THREE.BoxGeometry(0.006, 0.006, 0.168));

      [-1, 1].forEach((side) => {
        const cx = side * gX;
        const upperRim = new THREE.Mesh(upperArcGeo, girlFrameMat);
        upperRim.position.set(cx, gY + 0.002, zFront);
        upperRim.rotation.z = side * 0.14;
        gGroup.add(upperRim);

        const lowerRim = new THREE.Mesh(lowerRingGeo, girlLowerRimMat);
        lowerRim.position.set(cx, gY, zFront + 0.001);
        gGroup.add(lowerRim);

        const lens = new THREE.Mesh(lensGeo, glassLensMat);
        lens.position.set(cx, gY, zFront + 0.002);
        gGroup.add(lens);

        const temple = new THREE.Mesh(templeGeo, girlFrameMat);
        temple.position.set(side * 0.148, gY + 0.008, zFront + 0.084);
        temple.rotation.y = side * -0.13;
        gGroup.add(temple);
      });

      const bridge = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.028, 0.0065, 0.007)),
        girlFrameMat
      );
      bridge.position.set(0, gY + 0.012, zFront);
      gGroup.add(bridge);
    }

    headGroup.add(gGroup);
  };
  buildGlasses();

  // Subtle photo-accurate facial extras (Boy moustache & trimmed beard; Girl tiny red bindi & soft cheek blush)
  let girlDefaultBindi: THREE.Mesh | null = null;
  if (!isRightPartner) {
    // Neat light moustache hugging upper lip naturally
    const stacheGeo = track(new THREE.CapsuleGeometry(0.0044, 0.02, 4, 8));
    [-1, 1].forEach((side) => {
      const stache = new THREE.Mesh(stacheGeo, stubbleMat);
      stache.position.set(side * 0.017, 0.141, -0.163);
      stache.rotation.z = side * -1.34;
      headGroup.add(stache);
    });

    // Subtle trimmed chin & jawline stubble shadow hugging the lower chin contour cleanly
    const chinStubble = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.082, 0.0095, 6, 18, Math.PI * 0.92)),
      stubbleMat
    );
    chinStubble.rotation.x = Math.PI * 0.45;
    chinStubble.rotation.z = Math.PI * 0.04;
    chinStubble.scale.set(1.18, 1.0, 0.56);
    chinStubble.position.set(0, 0.066, -0.074);
    headGroup.add(chinStubble);
  } else {
    // Soft cheek warmth
    const cheekGeo = track(new THREE.SphereGeometry(0.028, 10, 8));
    [-1, 1].forEach((side) => {
      const cheek = new THREE.Mesh(cheekGeo, blushMat);
      cheek.scale.set(1.1, 0.75, 0.35);
      cheek.position.set(side * 0.086, 0.166, -0.135);
      headGroup.add(cheek);
    });

    // Small crimson bindi between brows (always worn in 'default' and 'bengali')
    girlDefaultBindi = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.009, 8, 8)),
      bindiMat
    );
    girlDefaultBindi.scale.set(1, 1, 0.45);
    girlDefaultBindi.position.set(0, 0.238, -0.165);
    headGroup.add(girlDefaultBindi);
  }

  // Hairstyles
  if (isRightPartner) {
    // Girl: Long, center-parted dark wavy hair flowing over shoulders and back
    const backCrown = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.18, 18, 14)),
      hairMat
    );
    backCrown.scale.set(0.98, 1.03, 0.96);
    backCrown.position.set(0, 0.205, 0.022);
    headGroup.add(backCrown);

    // Center-parted left & right hair domes framing forehead naturally
    const partGeo = track(new THREE.SphereGeometry(0.118, 14, 12));
    [-1, 1].forEach((side) => {
      const partDome = new THREE.Mesh(partGeo, hairMat);
      partDome.scale.set(0.95, 0.85, 1.08);
      partDome.position.set(side * 0.064, 0.282, -0.025);
      partDome.rotation.z = side * -0.24;
      headGroup.add(partDome);

      // Long wavy side strands framing face & draping down front of shoulders
      const sideWave = new THREE.Mesh(
        track(new THREE.CapsuleGeometry(0.046, 0.27, 6, 10)),
        hairMat
      );
      sideWave.scale.set(0.68, 1, 0.78);
      sideWave.position.set(side * 0.144, 0.03, 0.028);
      sideWave.rotation.z = side * 0.07;
      sideWave.rotation.x = 0.07;
      sideWave.castShadow = true;
      headGroup.add(sideWave);
    });

    // Full flowing wavy back hair down upper back
    const backFlow = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.142, 0.34, 8, 14)),
      hairMat
    );
    backFlow.scale.set(1.06, 1, 0.48);
    backFlow.position.set(0, -0.025, 0.094);
    backFlow.rotation.x = 0.07;
    backFlow.castShadow = true;
    headGroup.add(backFlow);
  } else {
    // Boy: Tapered clean sides/back + thick wavy textured swept-up top hair
    const hairCap = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.184, 18, 14)),
      hairMat
    );
    hairCap.scale.set(1.03, 1.0, 0.98);
    hairCap.position.set(0, 0.215, 0.024);
    headGroup.add(hairCap);

    // Tapered sideburns/sides just above ears
    const sideFadeGeo = track(new THREE.BoxGeometry(0.036, 0.11, 0.11));
    [-1, 1].forEach((side) => {
      const fade = new THREE.Mesh(sideFadeGeo, hairMat);
      fade.position.set(side * 0.166, 0.23, 0.005);
      headGroup.add(fade);
    });

    // Textured wavy volume swept slightly upward and to the side on top
    const topWaves: Array<[number, number, number, number, number, number, number]> = [
      [0, 0.345, -0.045, 0.145, 0.072, 0.125, -0.15],
      [-0.065, 0.335, -0.075, 0.092, 0.065, 0.095, -0.25],
      [0.068, 0.338, -0.068, 0.095, 0.065, 0.095, 0.18],
      [-0.02, 0.328, -0.105, 0.088, 0.056, 0.075, -0.1],
      [0.045, 0.322, -0.095, 0.082, 0.052, 0.075, 0.22],
      [0, 0.31, 0.065, 0.145, 0.075, 0.115, 0],
    ];
    topWaves.forEach(([x, y, z, sx, sy, sz, rz]) => {
      const wave = new THREE.Mesh(track(new THREE.SphereGeometry(1, 12, 10)), hairMat);
      wave.scale.set(sx, sy, sz);
      wave.position.set(x, y, z);
      wave.rotation.z = rz;
      headGroup.add(wave);
    });
  }

  // ---- PHOTO-ACCURATE DEFAULT OUTFIT SUB-GROUPS ----
  const photoDefaultGroup = new THREE.Group();
  bodyPivot.add(photoDefaultGroup);

  if (!isRightPartner) {
    // BOY DEFAULT: Crimson printed half-sleeve Panjabi tunic skirt + Mandarin collar + front placket
    const defaultPanjabiSkirt = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.185, 0.224, 0.39, 18)),
      redPanjabiMat
    );
    defaultPanjabiSkirt.scale.set(1.07, 1, 0.76);
    defaultPanjabiSkirt.position.y = 0.74;
    defaultPanjabiSkirt.castShadow = true;
    photoDefaultGroup.add(defaultPanjabiSkirt);

    const collar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.064, 0.075, 0.048, 16)),
      panjabiSolidRedMat
    );
    collar.position.set(0, 1.35, 0);
    photoDefaultGroup.add(collar);

    const placket = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.04, 0.27, 0.022)),
      panjabiSolidRedMat
    );
    placket.position.set(0, 1.155, -0.128);
    photoDefaultGroup.add(placket);
  } else {
    // GIRL DEFAULT: White & crimson-pink Jamdani saree + body-hugging diagonal pallu + gold/red choker & earrings
    const sareeSkirt = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.17, 0.268, 0.74, 20)),
      whiteSareeMat
    );
    sareeSkirt.scale.set(1.05, 1, 0.84);
    sareeSkirt.position.y = 0.45;
    sareeSkirt.castShadow = true;
    photoDefaultGroup.add(sareeSkirt);

    // Body-hugging diagonal Jamdani pallu wrapping across chest from right waist (+X) to left shoulder (-X)
    const palluTorsoWrap = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.18, 0.184, 0.24, 20, 1, true, Math.PI * 0.56, Math.PI * 1.12)),
      pinkPalluMat
    );
    palluTorsoWrap.scale.set(1.0, 1, 0.76);
    palluTorsoWrap.position.set(-0.008, 1.06, -0.003);
    palluTorsoWrap.rotation.z = -0.52;
    photoDefaultGroup.add(palluTorsoWrap);

    // Smooth folded Jamdani sash over left shoulder (-X)
    const palluShoulder = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.046, 0.13, 6, 12)),
      pinkPalluMat
    );
    palluShoulder.scale.set(1.18, 0.48, 1.32);
    palluShoulder.position.set(-0.115, 1.258, -0.002);
    palluShoulder.rotation.x = Math.PI / 2;
    palluShoulder.rotation.z = 0.18;
    photoDefaultGroup.add(palluShoulder);

    // Tapered pleated pallu tail hugging the left back
    const palluBack = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.068, 0.088, 0.46, 14)),
      pinkPalluMat
    );
    palluBack.scale.set(1.08, 1, 0.24);
    palluBack.position.set(-0.072, 1.02, 0.116);
    palluBack.rotation.z = -0.15;
    photoDefaultGroup.add(palluBack);

    // Antique gold & red beaded choker necklace close around neck
    const chokerRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.068, 0.011, 8, 18)),
      goldAccentMat
    );
    chokerRing.rotation.x = Math.PI * 0.48;
    chokerRing.position.set(0, 1.355, -0.012);
    photoDefaultGroup.add(chokerRing);

    const beadGeo = track(new THREE.SphereGeometry(0.0085, 6, 6));
    for (let b = -3; b <= 3; b++) {
      const ang = b * 0.26;
      const bead = new THREE.Mesh(beadGeo, b % 2 === 0 ? chokerBeadMat : goldAccentMat);
      bead.position.set(Math.sin(ang) * 0.072, 1.342, -Math.cos(ang) * 0.072 - 0.005);
      photoDefaultGroup.add(bead);
    }

    // Tiny gold earrings peeking under hair
    const earringGeo = track(new THREE.SphereGeometry(0.012, 8, 8));
    [-1, 1].forEach((side) => {
      const earring = new THREE.Mesh(earringGeo, goldAccentMat);
      earring.position.set(side * 0.165, 0.148, 0.005);
      headGroup.add(earring);
      // Tie visibility to photoDefaultGroup? Keep earrings on headGroup cleanly or toggle via applyOutfit
      earring.userData.isDefaultEarring = true;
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
  leftForePivot.add(bengaliWristLeft);
  rightForePivot.add(bengaliWristRight);

  const modernGroup = new THREE.Group();
  modernGroup.visible = false;
  bodyPivot.add(modernGroup);

  if (!isRightPartner) {
    // BOY: Cream Panjabi tunic skirt + gold placket + maroon/gold Uttorio stole + Topor crown
    const panjabiSkirt = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.185, 0.23, 0.42, 16)),
      bengaliCreamMat
    );
    panjabiSkirt.scale.set(1.05, 1, 0.78);
    panjabiSkirt.position.y = 0.72;
    bengaliGroup.add(panjabiSkirt);

    const goldPlacket = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.055, 0.28, 0.04)),
      goldAccentMat
    );
    goldPlacket.position.set(0, 1.12, -0.13);
    bengaliGroup.add(goldPlacket);

    const uttorio = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.21, 0.036, 8, 18)),
      bengaliRedMat
    );
    uttorio.scale.set(1.05, 1.35, 0.72);
    uttorio.position.set(0.02, 1.06, -0.02);
    uttorio.rotation.z = -0.35;
    bengaliGroup.add(uttorio);

    const toporBase = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.185, 0.19, 0.075, 16)),
      goldAccentMat
    );
    toporBase.position.y = 0.36;
    bengaliHeadGroup.add(toporBase);

    const toporCone = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.17, 0.34, 16)),
      bengaliCreamMat
    );
    toporCone.position.y = 0.56;
    bengaliHeadGroup.add(toporCone);

    const toporTip = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.03, 8, 8)),
      goldAccentMat
    );
    toporTip.position.y = 0.74;
    bengaliHeadGroup.add(toporTip);

    // Modern boy: crisp collar tie accent
    const tie = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.045, 0.24, 0.03)),
      goldAccentMat
    );
    tie.position.set(0, 1.12, -0.135);
    modernGroup.add(tie);
  } else {
    // GIRL: Red-bordered white wedding Shari skirt + aanchal drape + gold necklace + shakha-pola + hair flower
    const shariSkirt = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.175, 0.27, 0.74, 18)),
      bengaliCreamMat
    );
    shariSkirt.scale.set(1.06, 1, 0.84);
    shariSkirt.position.y = 0.45;
    shariSkirt.castShadow = true;
    bengaliGroup.add(shariSkirt);

    const shariPar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.258, 0.276, 0.11, 18)),
      bengaliRedMat
    );
    shariPar.scale.set(1.06, 1, 0.84);
    shariPar.position.y = 0.12;
    bengaliGroup.add(shariPar);

    const goldBorder = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.26, 0.012, 6, 20)),
      goldAccentMat
    );
    goldBorder.rotation.x = Math.PI / 2;
    goldBorder.scale.set(1.06, 0.84, 1);
    goldBorder.position.y = 0.175;
    bengaliGroup.add(goldBorder);

    const aanchal = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.14, 0.56, 0.28)),
      bengaliCreamMat
    );
    aanchal.position.set(-0.04, 1.05, 0);
    aanchal.rotation.z = -0.45;
    bengaliGroup.add(aanchal);

    const aanchalRed = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.035, 0.57, 0.29)),
      bengaliRedMat
    );
    aanchalRed.position.set(-0.09, 1.05, 0);
    aanchalRed.rotation.z = -0.45;
    bengaliGroup.add(aanchalRed);

    const necklace = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.11, 0.016, 8, 16)),
      goldAccentMat
    );
    necklace.rotation.x = Math.PI * 0.42;
    necklace.position.set(0, 1.27, -0.05);
    bengaliGroup.add(necklace);

    [bengaliWristLeft, bengaliWristRight].forEach((wrist) => {
      const shakha = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.056, 0.012, 6, 14)),
        bengaliCreamMat
      );
      shakha.rotation.x = Math.PI / 2;
      shakha.position.y = -0.19;
      wrist.add(shakha);

      const pola = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.057, 0.012, 6, 14)),
        bengaliRedMat
      );
      pola.rotation.x = Math.PI / 2;
      pola.position.y = -0.22;
      wrist.add(pola);
    });

    const hairFlower = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.062, 10, 8)),
      bengaliRedMat
    );
    hairFlower.position.set(0.15, 0.2, 0.04);
    bengaliHeadGroup.add(hairFlower);

    // Modern girl: chic flared evening gown skirt
    const modernSkirt = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.17, 0.29, 0.68, 18)),
      modernDressMat
    );
    modernSkirt.scale.set(1.06, 1, 0.84);
    modernSkirt.position.y = 0.48;
    modernSkirt.castShadow = true;
    modernGroup.add(modernSkirt);
  }

  const applyOutfit = (outfit: AvatarOutfit) => {
    const isDefault = outfit === 'default';
    photoDefaultGroup.visible = isDefault;
    bengaliGroup.visible = outfit === 'bengali';
    bengaliHeadGroup.visible = outfit === 'bengali';
    bengaliWristLeft.visible = outfit === 'bengali';
    bengaliWristRight.visible = outfit === 'bengali';
    modernGroup.visible = outfit === 'modern';

    if (girlDefaultBindi) {
      girlDefaultBindi.visible = outfit !== 'modern';
    }
    headGroup.children.forEach((child) => {
      if (child.userData.isDefaultEarring) {
        child.visible = isDefault;
      }
    });
    armCuffRings.forEach((ring) => {
      ring.visible = isDefault;
    });

    if (outfit === 'bengali') {
      torso.material = topMat;
      armUpperMeshes.forEach((m) => {
        m.material = sleeveMat;
      });
      armForeMeshes.forEach((m) => {
        m.material = sleeveMat;
      });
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
      torso.material = topMat;
      armUpperMeshes.forEach((m) => {
        m.material = sleeveMat;
      });
      armForeMeshes.forEach((m) => {
        m.material = sleeveMat;
      });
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
      // Photo-faithful default: Red printed half-sleeve Panjabi & White/Pink Jamdani saree + short blouse
      torso.material = isRightPartner ? whiteBlouseMat : redPanjabiMat;
      armUpperMeshes.forEach((m) => {
        m.material = isRightPartner ? whiteBlouseMat : redPanjabiMat;
      });
      armForeMeshes.forEach((m) => {
        m.material = skinMat; // bare forearms for half-sleeve look
      });
      pantsMat.color.set(isRightPartner ? '#f6f2eb' : '#1e1f24');
      shoeMat.color.set(isRightPartner ? '#d5c9bd' : '#1a1a1c');
    }
  };

  const headAnchor = new THREE.Object3D();
  headAnchor.position.set(0, 0.48, 0);
  headGroup.add(headAnchor);

  // Velvet proposal ring box on partner 1's right hand + worn diamond ring on partner 2's left hand
  let ringBox: THREE.Group | undefined;
  let ringLidPivot: THREE.Group | undefined;
  let ringSparkles: THREE.Group | undefined;
  let ringLight: THREE.PointLight | undefined;
  let ringTarget: THREE.Object3D | undefined;
  let ringInBoxGroup: THREE.Group | undefined;
  let wornRingGroup: THREE.Group | undefined;

  if (!isRightPartner) {
    ringBox = new THREE.Group();
    const velvetOuterMat = track(
      new THREE.MeshStandardMaterial({ color: '#1b141a', roughness: 0.75 })
    );
    const velvetInnerMat = track(
      new THREE.MeshStandardMaterial({ color: '#7a192b', roughness: 0.85 })
    );
    const ringBandMat = track(
      new THREE.MeshStandardMaterial({
        color: '#e5bc5b',
        roughness: 0.2,
        metalness: 0.92,
      })
    );

    const baseBox = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.13, 0.055, 0.13)),
      velvetOuterMat
    );
    const cushion = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.105, 0.02, 0.105)),
      velvetInnerMat
    );
    cushion.position.y = 0.028;

    ringLidPivot = new THREE.Group();
    ringLidPivot.position.set(0, 0.032, 0.06);
    const lidMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.13, 0.024, 0.13)),
      velvetOuterMat
    );
    lidMesh.position.set(0, 0.012, -0.06);
    ringLidPivot.add(lidMesh);

    ringInBoxGroup = new THREE.Group();
    const goldBand = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.022, 0.0055, 8, 18)),
      ringBandMat
    );
    goldBand.position.set(0, 0.05, 0);

    const diamond = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(0.02, 0)),
      track(
        new THREE.MeshStandardMaterial({
          color: '#ffffff',
          emissive: '#ffe9f2',
          emissiveIntensity: 1.25,
          roughness: 0.08,
          metalness: 0.95,
        })
      )
    );
    diamond.position.set(0, 0.074, 0);
    ringTarget = diamond;

    ringSparkles = new THREE.Group();
    ringSparkles.position.copy(diamond.position);
    const glintMat = track(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.6, 1.45, 1.2),
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const bladeGeo = track(new THREE.PlaneGeometry(0.095, 0.012));
    const blade1 = new THREE.Mesh(bladeGeo, glintMat);
    const blade2 = new THREE.Mesh(bladeGeo, glintMat);
    blade2.rotation.z = Math.PI / 2;
    const blade3 = new THREE.Mesh(bladeGeo, glintMat);
    blade3.rotation.y = Math.PI / 2;
    ringSparkles.add(blade1, blade2, blade3);

    ringInBoxGroup.add(goldBand, diamond, ringSparkles);

    ringLight = new THREE.PointLight('#ffe4b8', 0, 2.6, 1.8);
    ringLight.position.set(0, 0.14, -0.02);

    ringBox.add(baseBox, cushion, ringLidPivot, ringInBoxGroup, ringLight);
    ringBox.position.set(0, -0.31, -0.09);
    ringBox.visible = false;
    rightForePivot.add(ringBox);
  } else {
    // Engagement ring that appears on partner 2's left hand when partner 1 slips it on after Yes
    wornRingGroup = new THREE.Group();
    const wornBand = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.029, 0.006, 8, 18)),
      goldAccentMat
    );
    wornBand.rotation.x = Math.PI / 2;
    const wornDiamond = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(0.017, 0)),
      track(
        new THREE.MeshStandardMaterial({
          color: '#ffffff',
          emissive: '#ffe9f2',
          emissiveIntensity: 1.35,
          roughness: 0.08,
          metalness: 0.95,
        })
      )
    );
    wornDiamond.position.set(0, 0.008, -0.032);
    wornRingGroup.add(wornBand, wornDiamond);
    wornRingGroup.position.set(0, -0.275, -0.015);
    wornRingGroup.visible = false;
    leftForePivot.add(wornRingGroup);
  }

  root.position.set(isRightPartner ? 0.21 : -0.21, 0, 0);

  return {
    root,
    bodyPivot,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftForePivot,
    rightForePivot,
    leftLegPivot,
    rightLegPivot,
    leftKneePivot,
    rightKneePivot,
    mouth,
    headAnchor,
    ringBox,
    ringLidPivot,
    ringSparkles,
    ringLight,
    ringTarget,
    ringInBoxGroup,
    wornRingGroup,
    wornRingVisible: false,
    isRightPartner,
    walkBlend: 0,
    danceBlend: 0,
    ringOpenBlend: 0,
    applyOutfit,
    dispose: () => {
      trackedDisposables.forEach((d) => {
        try {
          d.dispose();
        } catch {
          // Ignore disposal errors
        }
      });
    },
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
  danceTime = 0,
  yesElapsed = 0
): void {
  const rate = 1 - Math.exp(-8 * dt);
  const idleBreath = Math.sin(elapsed * 2.1) * 0.012;

  // Reset engagement ring when replaying from start
  if (stage === 'intro' || stage === 'entrance' || stage === 'tour') {
    luna.wornRingVisible = false;
  }
  if (luna.wornRingGroup) {
    luna.wornRingGroup.visible = luna.wornRingVisible;
  }

  // Broad, happy beaming smiles during joyful stages & heart pose
  const isBeaming =
    stage === 'yes_celebration' ||
    stage === 'kissing' ||
    stage === 'dance' ||
    stage === 'heart_pose' ||
    stage === 'final';
  const smileScaleX = isBeaming ? 1.24 : 1.0;
  const smileScaleY = isBeaming ? 1.32 : 1.0;
  theo.mouth.scale.x = THREE.MathUtils.lerp(theo.mouth.scale.x, smileScaleX, rate);
  theo.mouth.scale.y = THREE.MathUtils.lerp(theo.mouth.scale.y, smileScaleY, rate);
  luna.mouth.scale.x = THREE.MathUtils.lerp(luna.mouth.scale.x, smileScaleX, rate);
  luna.mouth.scale.y = THREE.MathUtils.lerp(luna.mouth.scale.y, smileScaleY, rate);

  const isWaltzing = stage === 'dance' && danceReachedCenter;
  theo.danceBlend = THREE.MathUtils.damp(theo.danceBlend, isWaltzing ? 1 : 0, 4.2, dt);
  luna.danceBlend = THREE.MathUtils.damp(luna.danceBlend, isWaltzing ? 1 : 0, 4.2, dt);

  const isProposalKneel =
    stage === 'ring_closeup' || stage === 'proposing' || stage === 'proposal_modal';

  // Yes Celebration: 0..2.15s = Boy stays on one knee & slips ring onto Girl's left hand; 2.15s+ = stands up in joy
  const isGivingRingOnKnee = stage === 'yes_celebration' && yesElapsed < 2.15;

  if (isProposalKneel || isGivingRingOnKnee) {
    theo.ringOpenBlend = THREE.MathUtils.damp(theo.ringOpenBlend, 1, 3.6, dt);

    if (isGivingRingOnKnee && yesElapsed >= 1.2) {
      luna.wornRingVisible = true;
      if (luna.wornRingGroup) luna.wornRingGroup.visible = true;
    }

    theo.root.position.x = THREE.MathUtils.lerp(theo.root.position.x, -0.52, rate);
    theo.root.position.z = THREE.MathUtils.lerp(theo.root.position.z, 0.12, rate);
    theo.root.rotation.y = THREE.MathUtils.lerp(theo.root.rotation.y, -Math.PI * 0.44, rate);

    // True one-knee-on-the-ground pose: left foot planted flat forward, right knee resting on floor
    theo.bodyPivot.position.y = THREE.MathUtils.lerp(theo.bodyPivot.position.y, -0.3, rate);
    theo.bodyPivot.rotation.x = THREE.MathUtils.lerp(theo.bodyPivot.rotation.x, -0.07, rate);
    theo.bodyPivot.rotation.z = THREE.MathUtils.lerp(theo.bodyPivot.rotation.z, 0, rate);
    theo.leftLegPivot.rotation.x = THREE.MathUtils.lerp(theo.leftLegPivot.rotation.x, 1.34, rate);
    theo.leftKneePivot.rotation.x = THREE.MathUtils.lerp(theo.leftKneePivot.rotation.x, -1.34, rate);
    theo.rightLegPivot.rotation.x = THREE.MathUtils.lerp(theo.rightLegPivot.rotation.x, -0.24, rate);
    theo.rightKneePivot.rotation.x = THREE.MathUtils.lerp(theo.rightKneePivot.rotation.x, -1.3, rate);

    const reachBlend = isGivingRingOnKnee
      ? THREE.MathUtils.clamp(yesElapsed / 1.15, 0, 1)
      : 0;
    theo.leftArmPivot.rotation.x = THREE.MathUtils.lerp(theo.leftArmPivot.rotation.x, 0.14, rate);
    theo.leftArmPivot.rotation.z = THREE.MathUtils.lerp(theo.leftArmPivot.rotation.z, 0, rate);
    theo.leftForePivot.rotation.x = THREE.MathUtils.lerp(theo.leftForePivot.rotation.x, 0.15, rate);
    theo.leftForePivot.rotation.z = THREE.MathUtils.lerp(theo.leftForePivot.rotation.z, 0, rate);

    theo.rightArmPivot.rotation.x = THREE.MathUtils.lerp(
      theo.rightArmPivot.rotation.x,
      1.16 + reachBlend * 0.24,
      rate
    );
    theo.rightArmPivot.rotation.z = THREE.MathUtils.lerp(theo.rightArmPivot.rotation.z, 0.1, rate);
    theo.rightForePivot.rotation.x = THREE.MathUtils.lerp(
      theo.rightForePivot.rotation.x,
      0.26 + reachBlend * 0.14,
      rate
    );
    theo.rightForePivot.rotation.z = THREE.MathUtils.lerp(theo.rightForePivot.rotation.z, 0, rate);
    theo.headGroup.rotation.x = THREE.MathUtils.lerp(theo.headGroup.rotation.x, 0.22, rate);

    if (theo.ringBox) {
      theo.ringBox.visible = !(isGivingRingOnKnee && yesElapsed >= 1.35);
    }
    if (theo.ringInBoxGroup) {
      theo.ringInBoxGroup.visible = !(isGivingRingOnKnee && yesElapsed >= 1.2);
    }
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

    luna.root.position.x = THREE.MathUtils.lerp(luna.root.position.x, 0.48, rate);
    luna.root.position.z = THREE.MathUtils.lerp(luna.root.position.z, 0.08, rate);
    luna.root.rotation.y = THREE.MathUtils.lerp(luna.root.rotation.y, Math.PI * 0.45, rate);

    luna.bodyPivot.position.y = THREE.MathUtils.lerp(luna.bodyPivot.position.y, idleBreath, rate);
    luna.bodyPivot.rotation.x = THREE.MathUtils.lerp(luna.bodyPivot.rotation.x, 0, rate);
    luna.bodyPivot.rotation.z = THREE.MathUtils.lerp(luna.bodyPivot.rotation.z, 0, rate);
    luna.leftLegPivot.rotation.x = THREE.MathUtils.lerp(luna.leftLegPivot.rotation.x, 0, rate);
    luna.rightLegPivot.rotation.x = THREE.MathUtils.lerp(luna.rightLegPivot.rotation.x, 0, rate);
    luna.leftKneePivot.rotation.x = THREE.MathUtils.lerp(luna.leftKneePivot.rotation.x, 0, rate);
    luna.rightKneePivot.rotation.x = THREE.MathUtils.lerp(luna.rightKneePivot.rotation.x, 0, rate);

    // Girl extends her left hand gracefully toward him as he slips on the ring
    const lunaHandX = isGivingRingOnKnee ? 1.14 : 0.88;
    luna.leftArmPivot.rotation.x = THREE.MathUtils.lerp(luna.leftArmPivot.rotation.x, lunaHandX, rate);
    luna.leftArmPivot.rotation.z = THREE.MathUtils.lerp(luna.leftArmPivot.rotation.z, -0.18, rate);
    luna.leftForePivot.rotation.x = THREE.MathUtils.lerp(
      luna.leftForePivot.rotation.x,
      isGivingRingOnKnee ? 0.24 : 0.14,
      rate
    );
    luna.leftForePivot.rotation.z = THREE.MathUtils.lerp(luna.leftForePivot.rotation.z, 0, rate);
    luna.rightArmPivot.rotation.x = THREE.MathUtils.lerp(luna.rightArmPivot.rotation.x, 0.1, rate);
    luna.rightArmPivot.rotation.z = THREE.MathUtils.lerp(luna.rightArmPivot.rotation.z, 0, rate);
    luna.rightForePivot.rotation.x = THREE.MathUtils.lerp(luna.rightForePivot.rotation.x, 0, rate);
    luna.rightForePivot.rotation.z = THREE.MathUtils.lerp(luna.rightForePivot.rotation.z, 0, rate);
    luna.headGroup.rotation.x = THREE.MathUtils.lerp(
      luna.headGroup.rotation.x,
      isGivingRingOnKnee ? -0.16 : -0.1,
      rate
    );
    return;
  }

  theo.ringOpenBlend = 0;
  if (theo.ringBox) theo.ringBox.visible = false;
  if (theo.ringInBoxGroup) theo.ringInBoxGroup.visible = true;
  if (theo.ringLight) theo.ringLight.intensity = 0;

  // Post-Dance Smiling Hand-Heart Pose facing the camera (+Z) for Framed Keepsake Photo
  if (stage === 'heart_pose') {
    const faceCamRate = Math.max(rate, 0.24);
    theo.root.position.x = THREE.MathUtils.lerp(theo.root.position.x, -0.235, faceCamRate);
    theo.root.position.z = THREE.MathUtils.lerp(theo.root.position.z, 0, faceCamRate);
    let tDiff = Math.PI - 0.05 - theo.root.rotation.y;
    while (tDiff > Math.PI) tDiff -= Math.PI * 2;
    while (tDiff < -Math.PI) tDiff += Math.PI * 2;
    theo.root.rotation.y += tDiff * faceCamRate;

    luna.root.position.x = THREE.MathUtils.lerp(luna.root.position.x, 0.235, faceCamRate);
    luna.root.position.z = THREE.MathUtils.lerp(luna.root.position.z, 0, faceCamRate);
    let lDiff = Math.PI + 0.05 - luna.root.rotation.y;
    while (lDiff > Math.PI) lDiff -= Math.PI * 2;
    while (lDiff < -Math.PI) lDiff += Math.PI * 2;
    luna.root.rotation.y += lDiff * faceCamRate;

    [theo, luna].forEach((av, idx) => {
      av.bodyPivot.position.y = THREE.MathUtils.lerp(av.bodyPivot.position.y, idleBreath, faceCamRate);
      av.bodyPivot.rotation.x = THREE.MathUtils.lerp(av.bodyPivot.rotation.x, 0, faceCamRate);
      // Slight affectionate head-to-head lean toward center (when facing +Z, local +X = world -X)
      av.bodyPivot.rotation.z = THREE.MathUtils.lerp(
        av.bodyPivot.rotation.z,
        idx === 0 ? 0.055 : -0.055,
        faceCamRate
      );
      av.leftLegPivot.rotation.x = THREE.MathUtils.lerp(av.leftLegPivot.rotation.x, 0, faceCamRate);
      av.rightLegPivot.rotation.x = THREE.MathUtils.lerp(av.rightLegPivot.rotation.x, 0, faceCamRate);
      av.leftKneePivot.rotation.x = THREE.MathUtils.lerp(av.leftKneePivot.rotation.x, 0, faceCamRate);
      av.rightKneePivot.rotation.x = THREE.MathUtils.lerp(av.rightKneePivot.rotation.x, 0, faceCamRate);
      av.headGroup.rotation.x = THREE.MathUtils.lerp(av.headGroup.rotation.x, -0.03, faceCamRate);
    });

    // Outer arms (theo's right, luna's left when facing +Z) curve overhead into a heart arch
    theo.rightArmPivot.rotation.x = THREE.MathUtils.lerp(theo.rightArmPivot.rotation.x, 0.18, faceCamRate);
    theo.rightArmPivot.rotation.z = THREE.MathUtils.lerp(theo.rightArmPivot.rotation.z, 2.82, faceCamRate);
    theo.rightForePivot.rotation.x = THREE.MathUtils.lerp(theo.rightForePivot.rotation.x, 0.08, faceCamRate);
    theo.rightForePivot.rotation.z = THREE.MathUtils.lerp(theo.rightForePivot.rotation.z, 1.62, faceCamRate);

    luna.leftArmPivot.rotation.x = THREE.MathUtils.lerp(luna.leftArmPivot.rotation.x, 0.18, faceCamRate);
    luna.leftArmPivot.rotation.z = THREE.MathUtils.lerp(luna.leftArmPivot.rotation.z, -2.82, faceCamRate);
    luna.leftForePivot.rotation.x = THREE.MathUtils.lerp(luna.leftForePivot.rotation.x, 0.08, faceCamRate);
    luna.leftForePivot.rotation.z = THREE.MathUtils.lerp(luna.leftForePivot.rotation.z, -1.62, faceCamRate);

    // Inner hands (theo's left, luna's right when facing +Z) meet gently in front forming a shared heart
    theo.leftArmPivot.rotation.x = THREE.MathUtils.lerp(theo.leftArmPivot.rotation.x, 0.84, faceCamRate);
    theo.leftArmPivot.rotation.z = THREE.MathUtils.lerp(theo.leftArmPivot.rotation.z, -0.34, faceCamRate);
    theo.leftForePivot.rotation.x = THREE.MathUtils.lerp(theo.leftForePivot.rotation.x, 0.36, faceCamRate);
    theo.leftForePivot.rotation.z = THREE.MathUtils.lerp(theo.leftForePivot.rotation.z, -0.56, faceCamRate);

    luna.rightArmPivot.rotation.x = THREE.MathUtils.lerp(luna.rightArmPivot.rotation.x, 0.84, faceCamRate);
    luna.rightArmPivot.rotation.z = THREE.MathUtils.lerp(luna.rightArmPivot.rotation.z, 0.34, faceCamRate);
    luna.rightForePivot.rotation.x = THREE.MathUtils.lerp(luna.rightForePivot.rotation.x, 0.36, faceCamRate);
    luna.rightForePivot.rotation.z = THREE.MathUtils.lerp(luna.rightForePivot.rotation.z, 0.56, faceCamRate);
    return;
  }

  if (stage === 'kissing') {
    theo.root.position.x = THREE.MathUtils.lerp(theo.root.position.x, -0.17, rate);
    theo.root.position.z = THREE.MathUtils.lerp(theo.root.position.z, 0.0, rate);
    theo.root.rotation.y = THREE.MathUtils.lerp(theo.root.rotation.y, -Math.PI * 0.5, rate);

    luna.root.position.x = THREE.MathUtils.lerp(luna.root.position.x, 0.17, rate);
    luna.root.position.z = THREE.MathUtils.lerp(luna.root.position.z, 0.0, rate);
    luna.root.rotation.y = THREE.MathUtils.lerp(luna.root.rotation.y, Math.PI * 0.5, rate);

    theo.bodyPivot.position.y = THREE.MathUtils.lerp(theo.bodyPivot.position.y, idleBreath, rate);
    luna.bodyPivot.position.y = THREE.MathUtils.lerp(luna.bodyPivot.position.y, idleBreath, rate);
    theo.bodyPivot.rotation.x = THREE.MathUtils.lerp(theo.bodyPivot.rotation.x, 0, rate);
    luna.bodyPivot.rotation.x = THREE.MathUtils.lerp(luna.bodyPivot.rotation.x, 0, rate);
    theo.bodyPivot.rotation.z = THREE.MathUtils.lerp(theo.bodyPivot.rotation.z, 0, rate);
    luna.bodyPivot.rotation.z = THREE.MathUtils.lerp(luna.bodyPivot.rotation.z, 0, rate);

    [theo, luna].forEach((av) => {
      av.leftLegPivot.rotation.x = THREE.MathUtils.lerp(av.leftLegPivot.rotation.x, 0, rate);
      av.rightLegPivot.rotation.x = THREE.MathUtils.lerp(av.rightLegPivot.rotation.x, 0, rate);
      av.leftKneePivot.rotation.x = THREE.MathUtils.lerp(av.leftKneePivot.rotation.x, 0, rate);
      av.rightKneePivot.rotation.x = THREE.MathUtils.lerp(av.rightKneePivot.rotation.x, 0, rate);
      av.leftForePivot.rotation.set(0, 0, 0);
      av.rightForePivot.rotation.set(0, 0, 0);
    });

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
    luna.wornRingVisible = true;
    if (luna.wornRingGroup) luna.wornRingGroup.visible = true;

    const joyBounce = Math.abs(Math.sin(elapsed * 3.4)) * 0.045;
    theo.root.position.x = THREE.MathUtils.lerp(theo.root.position.x, -0.34, rate);
    theo.root.position.z = THREE.MathUtils.lerp(theo.root.position.z, 0.06, rate);
    theo.root.rotation.y = THREE.MathUtils.lerp(theo.root.rotation.y, -Math.PI * 0.44, rate);

    luna.root.position.x = THREE.MathUtils.lerp(luna.root.position.x, 0.34, rate);
    luna.root.position.z = THREE.MathUtils.lerp(luna.root.position.z, 0.06, rate);
    luna.root.rotation.y = THREE.MathUtils.lerp(luna.root.rotation.y, Math.PI * 0.44, rate);

    [theo, luna].forEach((av, idx) => {
      av.bodyPivot.position.y = THREE.MathUtils.lerp(av.bodyPivot.position.y, joyBounce, rate);
      av.bodyPivot.rotation.x = THREE.MathUtils.lerp(av.bodyPivot.rotation.x, 0, rate);
      av.bodyPivot.rotation.z = THREE.MathUtils.lerp(
        av.bodyPivot.rotation.z,
        Math.sin(elapsed * 2.4 + idx * Math.PI) * 0.05,
        rate
      );
      av.leftLegPivot.rotation.x = THREE.MathUtils.lerp(av.leftLegPivot.rotation.x, 0, rate);
      av.rightLegPivot.rotation.x = THREE.MathUtils.lerp(av.rightLegPivot.rotation.x, 0, rate);
      av.leftKneePivot.rotation.x = THREE.MathUtils.lerp(av.leftKneePivot.rotation.x, 0, rate);
      av.rightKneePivot.rotation.x = THREE.MathUtils.lerp(av.rightKneePivot.rotation.x, 0, rate);
      av.leftForePivot.rotation.x = THREE.MathUtils.lerp(av.leftForePivot.rotation.x, 0, rate);
      av.leftForePivot.rotation.z = THREE.MathUtils.lerp(av.leftForePivot.rotation.z, 0, rate);
      av.rightForePivot.rotation.x = THREE.MathUtils.lerp(av.rightForePivot.rotation.x, 0, rate);
      av.rightForePivot.rotation.z = THREE.MathUtils.lerp(av.rightForePivot.rotation.z, 0, rate);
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
      av.leftKneePivot.rotation.x = THREE.MathUtils.lerp(av.leftKneePivot.rotation.x, 0, rate);
      av.rightKneePivot.rotation.x = THREE.MathUtils.lerp(av.rightKneePivot.rotation.x, 0, rate);
      av.leftForePivot.rotation.x = THREE.MathUtils.lerp(av.leftForePivot.rotation.x, 0, rate);
      av.leftForePivot.rotation.z = THREE.MathUtils.lerp(av.leftForePivot.rotation.z, 0, rate);
      av.rightForePivot.rotation.x = THREE.MathUtils.lerp(av.rightForePivot.rotation.x, 0, rate);
      av.rightForePivot.rotation.z = THREE.MathUtils.lerp(av.rightForePivot.rotation.z, 0, rate);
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
    av.leftKneePivot.rotation.x = THREE.MathUtils.lerp(
      Math.min(0, -legSwing * 0.32),
      -dipLeftLeg * 0.5,
      d
    );
    av.rightKneePivot.rotation.x = THREE.MathUtils.lerp(
      Math.min(0, legSwing * 0.32),
      0,
      d
    );

    const idleHead = Math.sin(elapsed * 1.6 + idx * 0.6) * 0.022 * (1 - b * 0.5);
    const danceHead = Math.sin(waltzPhase * 0.5 + idx) * 0.045 + dipHeadX;
    av.headGroup.rotation.x = THREE.MathUtils.lerp(idleHead, danceHead, d);

    av.leftForePivot.rotation.x = THREE.MathUtils.lerp(av.leftForePivot.rotation.x, 0, rate);
    av.leftForePivot.rotation.z = THREE.MathUtils.lerp(av.leftForePivot.rotation.z, 0, rate);
    av.rightForePivot.rotation.x = THREE.MathUtils.lerp(av.rightForePivot.rotation.x, 0, rate);
    av.rightForePivot.rotation.z = THREE.MathUtils.lerp(av.rightForePivot.rotation.z, 0, rate);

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
