import * as THREE from 'three';
import { DecorItemType } from '../types/museum';
import { createNeonSignTexture } from './proceduralTextures';

const sharedGoldMat = new THREE.MeshStandardMaterial({
  color: 0xd8b878,
  roughness: 0.28,
  metalness: 0.85,
});

const sharedWoodMat = new THREE.MeshStandardMaterial({
  color: 0xb88e65,
  roughness: 0.58,
  metalness: 0.04,
});

const sharedIvoryMat = new THREE.MeshStandardMaterial({
  color: 0xf8f4ec,
  roughness: 0.52,
  metalness: 0.04,
});

const sharedBlushMat = new THREE.MeshStandardMaterial({
  color: 0xf2b5c4,
  roughness: 0.5,
  metalness: 0.04,
});

const sharedLeafMat = new THREE.MeshStandardMaterial({
  color: 0x6f8f6e,
  roughness: 0.68,
  metalness: 0.02,
});

export function createDecorMesh(
  type: DecorItemType,
  customText: string | undefined,
  maxAnisotropy: number,
  decorId?: string
): THREE.Group {
  const group = new THREE.Group();
  if (decorId) group.userData.decorId = decorId;

  switch (type) {
    case 'flowers': {
      const vase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.19, 0.42, 16),
        sharedIvoryMat
      );
      vase.position.y = 0.21;
      vase.castShadow = true;
      group.add(vase);

      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.145, 0.018, 8, 20),
        sharedGoldMat
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.41;
      group.add(collar);

      const bloomColors = [0xf4a9bc, 0xfbe7ec, 0xe87d99, 0xf7c6d2];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.01, 0.012, 0.36, 6),
          sharedLeafMat
        );
        stem.position.set(Math.cos(ang) * 0.06, 0.56, Math.sin(ang) * 0.06);
        stem.rotation.z = -Math.cos(ang) * 0.2;
        stem.rotation.x = Math.sin(ang) * 0.2;
        group.add(stem);

        const flower = new THREE.Mesh(
          new THREE.SphereGeometry(0.075, 10, 8),
          new THREE.MeshStandardMaterial({
            color: bloomColors[i % bloomColors.length],
            roughness: 0.6,
          })
        );
        flower.position.set(Math.cos(ang) * 0.11, 0.74 + (i % 2) * 0.05, Math.sin(ang) * 0.11);
        flower.castShadow = true;
        group.add(flower);
      }
      break;
    }

    case 'candles': {
      const tray = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.3, 0.035, 20),
        sharedGoldMat
      );
      tray.position.y = 0.018;
      tray.receiveShadow = true;
      group.add(tray);

      const flameMat = new THREE.MeshBasicMaterial({ color: 0xffdf9a });
      const offsets: Array<[number, number, number]> = [
        [-0.09, 0.32, -0.05],
        [0.1, 0.24, -0.04],
        [0.0, 0.18, 0.1],
      ];
      offsets.forEach(([cx, h, cz]) => {
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.058, h, 14),
          sharedIvoryMat
        );
        body.position.set(cx, 0.035 + h / 2, cz);
        body.castShadow = true;
        group.add(body);

        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.065, 8), flameMat);
        flame.position.set(cx, 0.035 + h + 0.04, cz);
        group.add(flame);
      });
      break;
    }

    case 'fairy_lights': {
      [-0.75, 0.75].forEach((px) => {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.024, 0.032, 1.85, 10),
          sharedGoldMat
        );
        post.position.set(px, 0.925, 0);
        post.castShadow = true;
        group.add(post);

        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.16, 0.04, 14),
          sharedIvoryMat
        );
        base.position.set(px, 0.02, 0);
        group.add(base);
      });

      const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe8b8 });
      const count = 9;
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const bx = THREE.MathUtils.lerp(-0.72, 0.72, t);
        const sag = Math.sin(t * Math.PI) * 0.25;
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), bulbMat);
        bulb.position.set(bx, 1.82 - sag, 0);
        group.add(bulb);
      }
      break;
    }

    case 'balloons': {
      const weight = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.14, 0.08, 14),
        sharedGoldMat
      );
      weight.position.y = 0.04;
      group.add(weight);

      const colors = [0xf4a5ba, 0xfaf2e8, 0xe8c47a];
      const coords: Array<[number, number, number]> = [
        [-0.14, 1.55, 0.04],
        [0.15, 1.68, -0.05],
        [0.02, 1.85, 0.08],
      ];
      coords.forEach(([bx, by, bz], i) => {
        const stringMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.004, 0.004, by - 0.12, 4),
          sharedIvoryMat
        );
        stringMesh.position.set(bx * 0.5, by / 2, bz * 0.5);
        group.add(stringMesh);

        const balloon = new THREE.Mesh(
          new THREE.SphereGeometry(0.2, 16, 14),
          new THREE.MeshStandardMaterial({
            color: colors[i],
            roughness: 0.28,
            metalness: 0.05,
          })
        );
        balloon.scale.set(0.92, 1.12, 0.92);
        balloon.position.set(bx, by, bz);
        balloon.castShadow = true;
        group.add(balloon);
      });
      break;
    }

    case 'teddy': {
      const furMat = new THREE.MeshStandardMaterial({ color: 0xc5936a, roughness: 0.86 });
      const snoutMat = new THREE.MeshStandardMaterial({ color: 0xebd2ba, roughness: 0.78 });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), furMat);
      body.scale.set(1, 1.15, 0.92);
      body.position.y = 0.24;
      body.castShadow = true;
      group.add(body);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 14), furMat);
      head.position.set(0, 0.54, 0.02);
      head.castShadow = true;
      group.add(head);

      [-0.12, 0.12].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), furMat);
        ear.position.set(ex, 0.68, 0.0);
        group.add(ear);

        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), furMat);
        foot.scale.set(0.85, 0.75, 1.25);
        foot.position.set(ex, 0.08, 0.16);
        group.add(foot);

        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.14, 6, 8), furMat);
        arm.position.set(ex * 1.65, 0.34, 0.06);
        arm.rotation.z = ex > 0 ? -0.45 : 0.45;
        group.add(arm);
      });

      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), snoutMat);
      snout.position.set(0, 0.51, 0.16);
      group.add(snout);

      const heart = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xd94b6c, roughness: 0.45 })
      );
      heart.scale.set(1.1, 1, 0.6);
      heart.position.set(0, 0.3, 0.2);
      group.add(heart);
      break;
    }

    case 'bench': {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.56), sharedWoodMat);
      seat.position.y = 0.45;
      seat.castShadow = true;
      seat.receiveShadow = true;
      group.add(seat);

      const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.05, 0.48), sharedIvoryMat);
      cushion.position.y = 0.51;
      group.add(cushion);

      [-0.75, 0.75].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.44, 0.48), sharedGoldMat);
        leg.position.set(lx, 0.22, 0);
        leg.castShadow = true;
        group.add(leg);
      });
      break;
    }

    case 'neon_heart': {
      const standBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.36, 0.05, 18),
        sharedGoldMat
      );
      standBase.position.y = 0.025;
      group.add(standBase);

      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 1.35, 10),
        sharedGoldMat
      );
      pole.position.y = 0.7;
      group.add(pole);

      const tex = createNeonSignTexture(customText || 'Forever', maxAnisotropy);
      const panel = new THREE.Mesh(
        new THREE.PlaneGeometry(1.55, 0.8),
        new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          side: THREE.DoubleSide,
        })
      );
      panel.position.set(0, 1.58, 0);
      group.add(panel);
      break;
    }

    case 'polaroid_string': {
      [-0.8, 0.8].forEach((px) => {
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.028, 1.7, 10),
          sharedGoldMat
        );
        pole.position.set(px, 0.85, 0);
        group.add(pole);
      });

      const twine = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.006, 1.6, 6),
        sharedWoodMat
      );
      twine.rotation.z = Math.PI / 2;
      twine.position.y = 1.56;
      group.add(twine);

      const tints = [0xf6ccd7, 0xf2e2cc, 0xdce6f5, 0xf4d8d8];
      [-0.5, -0.17, 0.17, 0.5].forEach((cx, idx) => {
        const card = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.27, 0.015), sharedIvoryMat);
        card.position.set(cx, 1.38 - Math.abs(cx) * 0.05, 0);
        card.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.08;
        card.castShadow = true;
        group.add(card);

        const inner = new THREE.Mesh(
          new THREE.PlaneGeometry(0.18, 0.18),
          new THREE.MeshStandardMaterial({ color: tints[idx], roughness: 0.55 })
        );
        inner.position.set(0, 0.02, 0.009);
        card.add(inner);
      });
      break;
    }

    case 'rug': {
      const outer = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.018, 2.2),
        new THREE.MeshStandardMaterial({ color: 0xf4e4e7, roughness: 0.92 })
      );
      outer.position.y = 0.009;
      outer.receiveShadow = true;
      group.add(outer);

      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(2.9, 0.021, 1.9),
        new THREE.MeshStandardMaterial({ color: 0xfbf8f2, roughness: 0.9 })
      );
      trim.position.y = 0.011;
      trim.receiveShadow = true;
      group.add(trim);
      break;
    }
  }

  // Invisible hit-box on layer 1 for selecting/dragging in Decorate mode
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.4, 1.1),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.7;
  if (decorId) hit.userData.decorId = decorId;
  hit.layers.enable(1);
  group.add(hit);

  return group;
}

export function createLoveLetterDesk(): THREE.Group {
  const desk = new THREE.Group();

  const top = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.07, 0.72), sharedIvoryMat);
  top.position.y = 0.82;
  top.castShadow = true;
  top.receiveShadow = true;
  desk.add(top);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.025, 0.75), sharedGoldMat);
  trim.position.y = 0.785;
  desk.add(trim);

  [
    [-0.58, -0.28],
    [0.58, -0.28],
    [-0.58, 0.28],
    [0.58, 0.28],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.78, 10), sharedGoldMat);
    leg.position.set(lx, 0.39, lz);
    leg.castShadow = true;
    desk.add(leg);
  });

  // Parchment letter & wax seal
  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.012, 0.3),
    new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.75 })
  );
  paper.position.set(0, 0.86, 0.05);
  paper.rotation.y = 0.12;
  paper.userData.isLoveLetterDesk = true;
  paper.layers.enable(1);
  desk.add(paper);

  const waxSeal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.038, 0.014, 14),
    new THREE.MeshStandardMaterial({ color: 0xc83b5c, roughness: 0.4 })
  );
  waxSeal.position.set(0.08, 0.87, 0.1);
  desk.add(waxSeal);

  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 1.1, 0.85),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.55;
  hit.userData.isLoveLetterDesk = true;
  hit.layers.enable(1);
  desk.add(hit);

  return desk;
}

export function createMemoryJar(): THREE.Group {
  const stand = new THREE.Group();

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.92, 18), sharedIvoryMat);
  ped.position.y = 0.46;
  ped.castShadow = true;
  ped.receiveShadow = true;
  stand.add(ped);

  const pedCap = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 18), sharedGoldMat);
  pedCap.position.y = 0.94;
  stand.add(pedCap);

  // Glass jar (soft translucent ivory-tint without extra render pass)
  const jar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.17, 0.38, 18),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  jar.position.y = 1.15;
  stand.add(jar);

  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 16), sharedWoodMat);
  lid.position.y = 1.36;
  stand.add(lid);

  // Colorful folded paper notes inside
  const noteColors = [0xf4a5ba, 0xfde2b8, 0xcde3f5, 0xf7c5d2, 0xdff2e1];
  for (let i = 0; i < 6; i++) {
    const roll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.14, 8),
      new THREE.MeshStandardMaterial({ color: noteColors[i % noteColors.length], roughness: 0.65 })
    );
    const a = (i / 6) * Math.PI * 2;
    roll.position.set(Math.cos(a) * 0.06, 1.07 + (i % 2) * 0.06, Math.sin(a) * 0.06);
    roll.rotation.set(0.5, a, 0.4);
    stand.add(roll);
  }

  const hit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 1.5, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.75;
  hit.userData.isMemoryJar = true;
  hit.layers.enable(1);
  stand.add(hit);

  return stand;
}

export function createPottedPlant(): THREE.Group {
  const plant = new THREE.Group();

  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.18, 0.42, 16),
    sharedIvoryMat
  );
  pot.position.y = 0.21;
  pot.castShadow = true;
  plant.add(pot);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 8, 18), sharedGoldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.42;
  plant.add(rim);

  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), sharedLeafMat);
    leaf.scale.set(0.65, 1.65, 0.45);
    leaf.position.set(Math.cos(ang) * 0.15, 0.65 + (i % 2) * 0.14, Math.sin(ang) * 0.15);
    leaf.rotation.z = -Math.cos(ang) * 0.35;
    leaf.rotation.x = Math.sin(ang) * 0.35;
    leaf.castShadow = true;
    plant.add(leaf);
  }

  return plant;
}
