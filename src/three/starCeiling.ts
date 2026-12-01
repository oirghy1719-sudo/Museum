import * as THREE from 'three';
import { RoomId } from '../types/museum';

export interface StarCeilingSystem {
  group: THREE.Group;
  update: (dt: number, elapsed: number, activeRooms: Record<RoomId, boolean>) => void;
  dispose: () => void;
}

interface ShootingStar {
  line: THREE.Line;
  mat: THREE.LineBasicMaterial;
  active: boolean;
  life: number;
  maxLife: number;
  start: THREE.Vector3;
  vel: THREE.Vector3;
  nextSpawn: number;
}

interface FloatingLantern {
  x: number;
  y: number;
  z: number;
  speedY: number;
  swayPhase: number;
  scale: number;
  room: RoomId;
}

export function createStarCeilingSystem(
  roomRanges: Record<RoomId, { zMin: number; zMax: number }>,
  hallWidth: number,
  wallHeight: number,
  sanctuaryCeilingHeight = wallHeight
): StarCeilingSystem {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const group = new THREE.Group();

  const zGlobalMin = roomRanges.sanctuary.zMin;
  const zGlobalMax = roomRanges.foyer.zMax;
  const spanZ = zGlobalMax - zGlobalMin;
  const maxCeiling = Math.max(wallHeight, sanctuaryCeilingHeight);

  // 1. Per-room night-sky glass canopy (only shown for rooms with Star Ceiling enabled)
  const canopyMat = track(
    new THREE.MeshBasicMaterial({
      color: '#0b1026',
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  const roomCanopies = new Map<RoomId, THREE.Group>();
  (['foyer', 'gallery', 'sanctuary'] as RoomId[]).forEach((rid) => {
    const r = roomRanges[rid];
    const rLen = Math.max(2, r.zMax - r.zMin);
    const rMid = (r.zMin + r.zMax) / 2;
    const baseH = rid === 'sanctuary' ? sanctuaryCeilingHeight : wallHeight;

    const rg = new THREE.Group();
    rg.visible = false;

    const canopy = new THREE.Mesh(
      track(new THREE.PlaneGeometry(hallWidth + 1.4, rLen)),
      canopyMat
    );
    canopy.rotation.x = Math.PI / 2;
    canopy.position.set(0, baseH + 1.8, rMid);
    rg.add(canopy);

    group.add(rg);
    roomCanopies.set(rid, rg);
  });

  // 2. Thousands of tiny twinkling stars (2,400 points, 1 draw call)
  const starCount = 2400;
  const starPos = new Float32Array(starCount * 3);
  const starPhase = new Float32Array(starCount);
  const starSize = new Float32Array(starCount);
  const starColor = new Float32Array(starCount * 3);

  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#ffe9c4'),
    new THREE.Color('#cfe4ff'),
    new THREE.Color('#ffd6e4'),
  ];

  for (let i = 0; i < starCount; i++) {
    const sz = zGlobalMin + Math.random() * spanZ;
    const isSanct = sz <= roomRanges.sanctuary.zMax;
    const localBase = isSanct ? sanctuaryCeilingHeight : wallHeight;
    starPos[i * 3] = (Math.random() - 0.5) * (hallWidth + 1.0);
    starPos[i * 3 + 1] = localBase + 0.25 + Math.random() * 1.45;
    starPos[i * 3 + 2] = sz;
    starPhase[i] = Math.random() * Math.PI * 2;
    starSize[i] = 1.4 + Math.random() * 2.8;
    const col = palette[i % palette.length];
    starColor[i * 3] = col.r;
    starColor[i * 3 + 1] = col.g;
    starColor[i * 3 + 2] = col.b;
  }

  const starGeo = track(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhase, 1));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSize, 1));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(starColor, 3));

  const starMat = track(
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
      },
      vertexShader: `
        attribute float aPhase;
        attribute float aSize;
        attribute vec3 aColor;
        uniform float uTime;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vColor = aColor;
          vAlpha = 0.45 + 0.55 * (0.5 + 0.5 * sin(uTime * 2.2 + aPhase));
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (18.0 / max(1.0, -mvPosition.z));
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float glow = smoothstep(0.5, 0.05, d);
          gl_FragColor = vec4(vColor, glow * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  const starPoints = new THREE.Points(starGeo, starMat);
  group.add(starPoints);

  // 3. Shooting Stars (spawn every 10-15 seconds)
  const shootingStars: ShootingStar[] = [];
  for (let i = 0; i < 2; i++) {
    const lineGeo = track(new THREE.BufferGeometry());
    const pts = new Float32Array(6);
    lineGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const mat = track(
      new THREE.LineBasicMaterial({
        color: '#fff6d8',
        transparent: true,
        opacity: 0,
      })
    );
    const line = new THREE.Line(lineGeo, mat);
    line.visible = false;
    group.add(line);

    shootingStars.push({
      line,
      mat,
      active: false,
      life: 0,
      maxLife: 1.0,
      start: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      nextSpawn: 3 + i * 7, // First glimpse ~3s in, then every 10-15s
    });
  }

  // 4. Soft glowing paper lanterns floating gently upward (InstancedMesh)
  const lanternCount = 18;
  const lanternGeo = track(new THREE.CylinderGeometry(0.11, 0.085, 0.24, 10));
  const lanternMat = track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.25, 0.78, 0.34),
      transparent: true,
      opacity: 0.9,
    })
  );
  const lanternInst = new THREE.InstancedMesh(lanternGeo, lanternMat, lanternCount);
  lanternInst.frustumCulled = false;
  group.add(lanternInst);

  const rooms: RoomId[] = ['foyer', 'gallery', 'sanctuary'];
  const lanterns: FloatingLantern[] = [];
  for (let i = 0; i < lanternCount; i++) {
    const room = rooms[i % rooms.length];
    const r = roomRanges[room];
    const baseH = room === 'sanctuary' ? sanctuaryCeilingHeight : wallHeight;
    lanterns.push({
      room,
      x: (Math.random() - 0.5) * (hallWidth - 2.2),
      y: baseH - 0.4 + Math.random() * 1.8,
      z: r.zMin + Math.random() * (r.zMax - r.zMin),
      speedY: 0.16 + Math.random() * 0.14,
      swayPhase: Math.random() * Math.PI * 2,
      scale: 0.8 + Math.random() * 0.45,
    });
  }

  const dummy = new THREE.Object3D();

  return {
    group,
    update: (dt, elapsed, activeRooms) => {
      let anyActive = false;
      rooms.forEach((rid) => {
        const rg = roomCanopies.get(rid);
        const on = Boolean(activeRooms[rid]);
        if (rg) rg.visible = on;
        if (on) anyActive = true;
      });
      group.visible = anyActive;
      if (!anyActive) return;

      starMat.uniforms.uTime.value = elapsed;

      // Update shooting stars
      for (const s of shootingStars) {
        if (!s.active) {
          s.nextSpawn -= dt;
          if (s.nextSpawn <= 0) {
            s.active = true;
            s.life = 0;
            s.maxLife = 0.85 + Math.random() * 0.35;
            s.nextSpawn = 10 + Math.random() * 5; // 10-15 seconds interval
            s.start.set(
              (Math.random() - 0.5) * (hallWidth - 2),
              maxCeiling + 0.95 + Math.random() * 0.5,
              zGlobalMin + Math.random() * spanZ
            );
            s.vel.set(
              (Math.random() > 0.5 ? 1 : -1) * (4.5 + Math.random() * 2.5),
              -0.6,
              (Math.random() - 0.5) * 3.0
            );
            s.line.visible = true;
          }
          continue;
        }

        s.life += dt;
        if (s.life >= s.maxLife) {
          s.active = false;
          s.line.visible = false;
          continue;
        }
        const t = s.life / s.maxLife;
        s.mat.opacity = Math.sin(t * Math.PI);
        const posAttr = s.line.geometry.attributes.position as THREE.BufferAttribute;
        const headX = s.start.x + s.vel.x * s.life;
        const headY = s.start.y + s.vel.y * s.life;
        const headZ = s.start.z + s.vel.z * s.life;
        const tailFactor = Math.max(0, s.life - 0.14);
        posAttr.setXYZ(0, s.start.x + s.vel.x * tailFactor, s.start.y + s.vel.y * tailFactor, s.start.z + s.vel.z * tailFactor);
        posAttr.setXYZ(1, headX, headY, headZ);
        posAttr.needsUpdate = true;
      }

      // Update floating paper lanterns (only in enabled rooms)
      for (let i = 0; i < lanterns.length; i++) {
        const l = lanterns[i];
        if (!activeRooms[l.room]) {
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          lanternInst.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const baseH = l.room === 'sanctuary' ? sanctuaryCeilingHeight : wallHeight;
        l.y += l.speedY * dt;
        if (l.y > baseH + 1.65) {
          l.y = baseH - 0.45;
          const r = roomRanges[l.room];
          l.x = (Math.random() - 0.5) * (hallWidth - 2.2);
          l.z = r.zMin + Math.random() * (r.zMax - r.zMin);
        }
        const swayX = Math.sin(elapsed * 0.9 + l.swayPhase) * 0.14;
        dummy.position.set(l.x + swayX, l.y, l.z);
        dummy.rotation.y = elapsed * 0.25 + l.swayPhase;
        dummy.scale.setScalar(l.scale);
        dummy.updateMatrix();
        lanternInst.setMatrixAt(i, dummy.matrix);
      }
      lanternInst.instanceMatrix.needsUpdate = true;
    },
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
