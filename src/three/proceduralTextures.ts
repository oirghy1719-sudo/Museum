import * as THREE from 'three';

export interface ProposalScreenOptions {
  question: string;
  subtitle: string;
  yesLabel: string;
  noLabel: string;
  accepted: boolean;
  acceptedMessage: string;
  senderName: string;
  noCount: number;
}

export function createMuseumFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Polished white-and-pink marble base (clean, luminous, no film grain)
  const baseGrad = ctx.createLinearGradient(0, 0, 512, 512);
  baseGrad.addColorStop(0, '#fcf8f9');
  baseGrad.addColorStop(0.38, '#f8edf0');
  baseGrad.addColorStop(0.72, '#fbf6f7');
  baseGrad.addColorStop(1, '#f6e7eb');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft blush-pink marble clouding patches
  const clouds: Array<[number, number, number, string]> = [
    [130, 140, 165, 'rgba(242, 204, 214, 0.22)'],
    [390, 360, 185, 'rgba(238, 196, 209, 0.2)'],
    [400, 110, 120, 'rgba(246, 224, 216, 0.18)'],
    [110, 410, 130, 'rgba(240, 206, 216, 0.16)'],
  ];
  clouds.forEach(([cx, cy, r, col]) => {
    const cg = ctx.createRadialGradient(cx, cy, 8, cx, cy, r);
    cg.addColorStop(0, col);
    cg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = cg;
    ctx.fillRect(0, 0, 512, 512);
  });

  // Delicate rose-taupe & pale-gold marble veining
  for (let v = 0; v < 7; v++) {
    ctx.beginPath();
    const startY = 24 + v * 74;
    ctx.strokeStyle =
      v % 3 === 0 ? 'rgba(206, 164, 152, 0.16)' : 'rgba(196, 146, 162, 0.19)';
    ctx.lineWidth = v % 2 === 0 ? 1.8 : 1.1;
    ctx.moveTo(0, startY);
    ctx.bezierCurveTo(
      140,
      startY + (v % 2 === 0 ? 28 : -24),
      330,
      startY + (v % 2 === 0 ? -22 : 26),
      512,
      startY + (v % 2 === 0 ? 10 : -12)
    );
    ctx.stroke();

    // Fine branching secondary vein
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(210, 175, 182, 0.12)';
    ctx.lineWidth = 0.8;
    ctx.moveTo(180 + v * 14, startY + (v % 2 === 0 ? 12 : -10));
    ctx.quadraticCurveTo(280, startY + (v % 2 === 0 ? 44 : -38), 430, startY + 28);
    ctx.stroke();
  }

  // Polished marble tile seams
  ctx.strokeStyle = 'rgba(198, 170, 176, 0.22)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 16);
  return tex;
}

function drawAlponaMandala(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  strokeColor: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = strokeColor;

  // Outer scalloped ring
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  const petals = 16;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    // Scallop arc & rice-paste dot
    ctx.beginPath();
    ctx.arc(radius * 0.88, 0, radius * 0.14, -Math.PI * 0.55, Math.PI * 0.55);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(radius * 1.07, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Inner lotus petal
    ctx.beginPath();
    ctx.moveTo(radius * 0.25, 0);
    ctx.quadraticCurveTo(radius * 0.52, radius * 0.16, radius * 0.72, 0);
    ctx.quadraticCurveTo(radius * 0.52, -radius * 0.16, radius * 0.25, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Concentric inner rings & center star
  ctx.lineWidth = 2.5;
  [0.62, 0.34, 0.14].forEach((r) => {
    ctx.beginPath();
    ctx.arc(0, 0, radius * r, 0, Math.PI * 2);
    ctx.stroke();
  });

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function createBengaliFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Rich terracotta-red traditional floor base
  ctx.fillStyle = '#9c3629';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle terracotta tile variation
  ctx.fillStyle = 'rgba(130, 34, 24, 0.22)';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillRect(256, 256, 256, 256);

  // Warm tile seams
  ctx.strokeStyle = 'rgba(245, 224, 198, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 510, 510);

  // Rice-paste white Alpona mandala in center & corners
  const riceWhite = 'rgba(253, 248, 240, 0.9)';
  drawAlponaMandala(ctx, 256, 256, 154, riceWhite);

  // Corner paisley / kolka dots
  [
    [0, 0],
    [512, 0],
    [0, 512],
    [512, 512],
  ].forEach(([cx, cy]) => {
    drawAlponaMandala(ctx, cx, cy, 86, 'rgba(253, 248, 240, 0.72)');
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 6);
  return tex;
}

export function createAlponaRugTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Deep festive crimson rug
  ctx.fillStyle = '#8e1b22';
  ctx.fillRect(0, 0, 512, 512);

  // Gold & cream woven border
  ctx.strokeStyle = '#e0b861';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 476, 476);

  ctx.strokeStyle = '#fcf6ec';
  ctx.lineWidth = 4;
  ctx.strokeRect(34, 34, 444, 444);

  drawAlponaMandala(ctx, 256, 256, 178, '#fcf6ec');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createKulaArtTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  // Bamboo weave ochre base
  ctx.fillStyle = '#d5a864';
  ctx.fillRect(0, 0, 256, 320);

  ctx.strokeStyle = 'rgba(135, 86, 36, 0.25)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 320; y += 12) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  for (let x = 0; x < 256; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 320);
    ctx.stroke();
  }

  // Sindoor-red traditional border & white alpona lotus
  ctx.strokeStyle = '#b42029';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, 232, 296);

  drawAlponaMandala(ctx, 128, 160, 74, '#fffaf2');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRickshawArtTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Traditional Bengali cycle-rickshaw bright painted hood pattern
  ctx.fillStyle = '#b91c2b';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 20, 256, 26);
  ctx.fillRect(0, 210, 256, 26);

  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 52, 256, 14);
  ctx.fillRect(0, 190, 256, 14);

  // Decorative lotus blossom & white dots
  drawAlponaMandala(ctx, 128, 128, 50, '#fef3c7');
  ctx.fillStyle = '#ffffff';
  for (let x = 16; x < 256; x += 32) {
    ctx.beginPath();
    ctx.arc(x, 33, 5, 0, Math.PI * 2);
    ctx.arc(x, 223, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFacadeSignTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 224;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 0, 224);
  bg.addColorStop(0, '#f9f5ec');
  bg.addColorStop(1, '#efe7d8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 224);

  ctx.strokeStyle = '#c4a265';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 1004, 204);
  ctx.strokeStyle = 'rgba(196, 162, 101, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 984, 184);

  ctx.fillStyle = '#1f1b18';
  const safeText = (text || 'Our Museum').trim();
  const fontSize = safeText.length > 26 ? 56 : safeText.length > 18 ? 68 : 78;
  ctx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(safeText, 512, 114, 920);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const clean = (text || '').trim().replace(/\s+/g, ' ');
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const test = current ? `${current} ${words[i]}` : words[i];
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = [current, ...words.slice(i + 1)].join(' ');
        let trimmed = rest;
        while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
          trimmed = trimmed.slice(0, -1);
        }
        lines.push(trimmed.length < rest.length ? `${trimmed.trim()}…` : trimmed);
        return lines;
      }
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

export function createPlacardTexture(
  title: string,
  dateStr: string,
  caption = '',
  indexNumber = 1,
  style: 'white' | 'gold' = 'white'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  if (style === 'gold') {
    const grad = ctx.createLinearGradient(0, 0, 512, 320);
    grad.addColorStop(0, '#ead8b1');
    grad.addColorStop(0.5, '#f4e8ca');
    grad.addColorStop(1, '#dfc58e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = '#9c7c3e';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 496, 304);
  } else {
    ctx.fillStyle = '#fcfaf6';
    ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = '#d4c3a3';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 496, 304);
  }

  ctx.fillStyle = style === 'gold' ? '#5c4724' : '#7a6e60';
  ctx.font = '600 18px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(
    `NO. ${String(indexNumber).padStart(2, '0')}  ·  ${dateStr || ''}`.toUpperCase(),
    32,
    28
  );

  ctx.fillStyle = '#1b1815';
  ctx.font = '600 34px "Cormorant Garamond", Georgia, serif';
  const safeTitle = title.length > 30 ? `${title.slice(0, 29)}…` : title;
  ctx.fillText(safeTitle, 32, 60, 448);

  // Delicate divider line
  ctx.strokeStyle = style === 'gold' ? 'rgba(130, 98, 44, 0.35)' : 'rgba(180, 162, 132, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(32, 108);
  ctx.lineTo(140, 108);
  ctx.stroke();

  if (caption && caption.trim()) {
    ctx.fillStyle = style === 'gold' ? '#362b18' : '#4a433c';
    ctx.font = '500 22px "Cormorant Garamond", Georgia, serif';
    const lines = wrapLines(ctx, caption, 448, 4);
    lines.forEach((line, idx) => {
      ctx.fillText(line, 32, 128 + idx * 34, 448);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPlasterWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f6f1e8';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle Venetian plaster clouding (smooth radial washes, zero harsh noise/dithering)
  const washes: Array<[number, number, number, string]> = [
    [120, 130, 190, 'rgba(236, 228, 214, 0.28)'],
    [380, 340, 210, 'rgba(232, 222, 208, 0.25)'],
    [390, 110, 160, 'rgba(255, 252, 246, 0.32)'],
    [130, 400, 175, 'rgba(255, 250, 242, 0.26)'],
  ];
  washes.forEach(([x, y, r, col]) => {
    const g = ctx.createRadialGradient(x, y, 10, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(246, 241, 232, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

export function createHerringboneOakTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d4b895';
  ctx.fillRect(0, 0, 512, 512);

  const plankW = 64;
  const plankL = 128;
  const oakShades = ['#d8be9c', '#ceb18d', '#dfc7a8', '#c8a984', '#d4b692'];

  const drawPlank = (x: number, y: number, w: number, h: number, idx: number) => {
    ctx.fillStyle = oakShades[idx % oakShades.length];
    ctx.fillRect(x, y, w, h);

    // Subtle longitudinal wood grain lines
    ctx.strokeStyle = 'rgba(138, 102, 64, 0.14)';
    ctx.lineWidth = 1;
    const horizontal = w > h;
    const count = 4;
    for (let g = 1; g <= count; g++) {
      ctx.beginPath();
      if (horizontal) {
        const py = y + (g / (count + 1)) * h;
        ctx.moveTo(x + 2, py);
        ctx.lineTo(x + w - 2, py + ((idx % 2) * 2 - 1));
      } else {
        const px = x + (g / (count + 1)) * w;
        ctx.moveTo(px, y + 2);
        ctx.lineTo(px + ((idx % 2) * 2 - 1), y + h - 2);
      }
      ctx.stroke();
    }

    // Fine bevel seam
    ctx.strokeStyle = 'rgba(104, 76, 46, 0.24)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  };

  // Classic alternating parquet / herringbone tile grid
  let idx = 0;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const bx = col * plankL;
      const by = row * plankL;
      if ((row + col) % 2 === 0) {
        drawPlank(bx, by, plankL, plankW, idx++);
        drawPlank(bx, by + plankW, plankL, plankW, idx++);
      } else {
        drawPlank(bx, by, plankW, plankL, idx++);
        drawPlank(bx + plankW, by, plankW, plankL, idx++);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 10);
  return tex;
}

export function createCarpetRunnerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Rich muted museum claret runner
  ctx.fillStyle = '#742233';
  ctx.fillRect(0, 0, 256, 512);

  // Subtle woven textile cross-hatch
  ctx.fillStyle = 'rgba(255, 232, 224, 0.035)';
  for (let y = 0; y < 512; y += 6) {
    ctx.fillRect(0, y, 256, 2);
  }
  ctx.fillStyle = 'rgba(30, 8, 14, 0.07)';
  for (let x = 0; x < 256; x += 6) {
    ctx.fillRect(x, 0, 2, 512);
  }

  // Brushed gold & cream border stripes along left/right edges
  ctx.fillStyle = '#c8a664';
  ctx.fillRect(14, 0, 8, 512);
  ctx.fillRect(234, 0, 8, 512);

  ctx.fillStyle = '#efe0be';
  ctx.fillRect(26, 0, 3, 512);
  ctx.fillRect(227, 0, 3, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  return tex;
}

export function createGalleryTitleTexture(
  title: string,
  subtitle = ''
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 1024, 256);

  // Subtle translucent ivory backing plaque with slim gold rules
  ctx.fillStyle = 'rgba(249, 245, 237, 0.94)';
  ctx.fillRect(24, 24, 976, 208);

  ctx.strokeStyle = '#c5a567';
  ctx.lineWidth = 3;
  ctx.strokeRect(32, 32, 960, 192);

  if (subtitle) {
    ctx.fillStyle = '#7e6c56';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(subtitle.toUpperCase(), 512, 82, 880);
  }

  ctx.fillStyle = '#1f1b18';
  ctx.font = '600 66px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 512, subtitle ? 148 : 128, 900);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBrassNameplateTexture(
  yourName: string,
  partnerName: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 224;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 768, 224);
  grad.addColorStop(0, '#c7a45d');
  grad.addColorStop(0.5, '#ebd39b');
  grad.addColorStop(1, '#b89149');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 224);

  ctx.strokeStyle = '#6f5321';
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 12, 744, 200);

  ctx.fillStyle = '#473311';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PERMANENT COLLECTION OF', 384, 64);

  const label = `${yourName.trim() || 'Partner 1'} & ${partnerName.trim() || 'Partner 2'}`;
  const fontSize = label.length > 26 ? 44 : 56;
  ctx.fillStyle = '#231808';
  ctx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(label, 384, 134, 680);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGuestBookTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fbf7ee';
  ctx.fillRect(0, 0, 512, 320);

  // Center spine crease
  const spineGrad = ctx.createLinearGradient(236, 0, 276, 0);
  spineGrad.addColorStop(0, 'rgba(120, 100, 78, 0)');
  spineGrad.addColorStop(0.5, 'rgba(120, 100, 78, 0.25)');
  spineGrad.addColorStop(1, 'rgba(120, 100, 78, 0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(236, 0, 40, 320);

  ctx.fillStyle = '#3b3228';
  ctx.font = '600 24px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Guest Book', 128, 56);
  ctx.fillText('Signatures', 384, 56);

  ctx.strokeStyle = 'rgba(155, 138, 114, 0.45)';
  ctx.lineWidth = 1.5;
  for (let y = 94; y <= 274; y += 30) {
    ctx.beginPath();
    ctx.moveTo(34, y);
    ctx.lineTo(226, y);
    ctx.moveTo(286, y);
    ctx.lineTo(478, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFallbackMemoryTexture(
  title: string,
  dateStr: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 384);
  grad.addColorStop(0, '#faf6ef');
  grad.addColorStop(1, '#f0e6dc');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 384);

  ctx.strokeStyle = '#d4be96';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 476, 348);

  ctx.fillStyle = '#25211e';
  ctx.font = '600 34px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(title.slice(0, 26), 256, 178);

  ctx.fillStyle = '#7a6f64';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(dateStr, 256, 224);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(30, 24, 20, 0.36)');
  grad.addColorStop(0.6, 'rgba(30, 24, 20, 0.12)');
  grad.addColorStop(1, 'rgba(30, 24, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFrameWallShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 134, 48, 128, 128, 126);
  grad.addColorStop(0, 'rgba(35, 28, 22, 0.24)');
  grad.addColorStop(0.65, 'rgba(35, 28, 22, 0.09)');
  grad.addColorStop(1, 'rgba(35, 28, 22, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawMiniHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-10, -2, -10, -12, 0, -6);
  ctx.bezierCurveTo(10, -12, 10, -2, 0, 6);
  ctx.fill();
  ctx.restore();
}

function drawKawaiiCat(ctx: CanvasRenderingContext2D, cx: number, cy: number, celebrating: boolean) {
  ctx.save();
  ctx.translate(cx, cy);

  drawMiniHeart(ctx, -95, -52, 22, '#f29cb2');
  drawMiniHeart(ctx, 95, -48, 22, '#f29cb2');
  drawMiniHeart(ctx, -85, 22, 16, '#f6c1ce');
  drawMiniHeart(ctx, 88, 26, 16, '#f6c1ce');

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#332928';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-46, -24);
  ctx.lineTo(-56, -72);
  ctx.lineTo(-18, -46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(46, -24);
  ctx.lineTo(56, -72);
  ctx.lineTo(18, -46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8c3d0';
  ctx.beginPath();
  ctx.moveTo(-42, -32);
  ctx.lineTo(-49, -60);
  ctx.lineTo(-24, -44);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(42, -32);
  ctx.lineTo(49, -60);
  ctx.lineTo(24, -44);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(0, -10, 56, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(244, 152, 174, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-30, -2, 10, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(30, -2, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#2d2524';
  ctx.fillStyle = '#2d2524';
  if (celebrating) {
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-20, -12, 8, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(20, -12, 8, Math.PI, 0);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(-20, -14, 7, 0, Math.PI * 2);
    ctx.arc(20, -14, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-22, -16, 2.6, 0, Math.PI * 2);
    ctx.arc(18, -16, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#332928';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-7, -2);
  ctx.quadraticCurveTo(-3, 4, 0, -1);
  ctx.quadraticCurveTo(3, 4, 7, -2);
  ctx.stroke();

  drawMiniHeart(ctx, 0, 28, 34, '#e04f70');

  ctx.restore();
}

export function drawProposalScreenCanvas(
  canvas: HTMLCanvasElement,
  opts: ProposalScreenOptions
): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = '#f8f4ec';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#d9c8a9';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  drawKawaiiCat(ctx, w / 2, 150, opts.accepted);

  if (opts.accepted) {
    ctx.fillStyle = '#1d1a19';
    ctx.font = '600 62px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(opts.acceptedMessage, w / 2, 305);

    ctx.fillStyle = '#756b60';
    ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(opts.senderName, w / 2, 370);
    return;
  }

  ctx.fillStyle = '#1b1918';
  ctx.font = '600 58px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(opts.question, w / 2, 275);

  if (opts.subtitle) {
    ctx.fillStyle = '#7a6f64';
    ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(opts.subtitle, w / 2, 326);
  }

  const yesScale = Math.min(1 + opts.noCount * 0.34, 2.35);
  const yesW = Math.min(200 * yesScale, w * 0.72);
  const yesH = Math.min(68 * (1 + opts.noCount * 0.22), 140);
  const showNo = opts.noCount < 4;

  const yesX = showNo ? w / 2 - yesW * 0.62 - 14 : w / 2 - yesW / 2;
  const yesY = 395 - yesH / 2;

  ctx.fillStyle = '#c83b5c';
  drawRoundedRect(ctx, yesX, yesY, yesW, yesH, yesH / 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = `600 ${Math.round(28 + Math.min(opts.noCount, 4) * 5)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(opts.yesLabel, yesX + yesW / 2, yesY + yesH / 2 + 2);

  if (showNo) {
    const noW = Math.max(150 - opts.noCount * 16, 92);
    const noH = Math.max(60 - opts.noCount * 6, 44);
    const noX = yesX + yesW + 24;
    const noY = 395 - noH / 2;

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#dfd6c8';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, noX, noY, noW, noH, noH / 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#332e2c';
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(opts.noLabel, noX + noW / 2, noY + noH / 2 + 1);
  }
}

export function drawSecretBannerCanvas(
  canvas: HTMLCanvasElement,
  message: string
): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#2a1522');
  grad.addColorStop(0.5, '#3b1b2d');
  grad.addColorStop(1, '#23111c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#e5be6a';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  ctx.strokeStyle = 'rgba(229, 190, 106, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, w - 52, h - 52);

  drawMiniHeart(ctx, 76, h / 2, 26, '#f47296');
  drawMiniHeart(ctx, w - 76, h / 2, 26, '#f47296');

  ctx.fillStyle = '#fdf4e7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const safeMsg = message.trim() || 'You are my favorite person';
  const fontSize = safeMsg.length > 36 ? 38 : safeMsg.length > 28 ? 44 : 50;
  ctx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(safeMsg, w / 2, h / 2, w - 190);
}

function strokeNeonHeartOutline(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size / 24, size / 24);
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-14, -2, -14, -15, 0, -7);
  ctx.bezierCurveTo(14, -15, 14, -2, 0, 8);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

export function drawNeonSignCanvas(
  canvas: HTMLCanvasElement,
  yourName: string,
  partnerName: string
): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  // Deep smoked rose-plum backing so warm pink neon stays crisp and readable
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#221019');
  bg.addColorStop(0.5, '#2d1321');
  bg.addColorStop(1, '#200f18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle soft radial warm pink ambient behind text
  const amb = ctx.createRadialGradient(w / 2, h / 2, 24, w / 2, h / 2, w * 0.46);
  amb.addColorStop(0, 'rgba(255, 110, 168, 0.24)');
  amb.addColorStop(1, 'rgba(255, 110, 168, 0)');
  ctx.fillStyle = amb;
  ctx.fillRect(0, 0, w, h);

  // Outer neon rounded border
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = '#ff5a9c';
  ctx.shadowBlur = 16;
  ctx.strokeStyle = '#ff7eb3';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 18, 18, w - 36, h - 36, 26);
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffe5f0';
  ctx.lineWidth = 1.6;
  drawRoundedRect(ctx, 18, 18, w - 36, h - 36, 26);
  ctx.stroke();

  // Flanking neon heart outlines
  ctx.shadowColor = '#ff4d94';
  ctx.shadowBlur = 18;
  ctx.strokeStyle = '#ff80b5';
  ctx.lineWidth = 5;
  strokeNeonHeartOutline(ctx, 96, h / 2 + 4, 48);
  strokeNeonHeartOutline(ctx, w - 96, h / 2 + 4, 48);

  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#fff0f6';
  ctx.lineWidth = 2;
  strokeNeonHeartOutline(ctx, 96, h / 2 + 4, 48);
  strokeNeonHeartOutline(ctx, w - 96, h / 2 + 4, 48);

  // Main neon text: "{YourName} + {PartnerName}"
  const label = `${yourName.trim() || 'Partner 1'} + ${partnerName.trim() || 'Partner 2'}`;
  const fontSize = label.length > 28 ? 50 : label.length > 20 ? 60 : 70;
  ctx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Soft outer warm pink glow
  ctx.shadowColor = '#ff4f95';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#ff7cb2';
  ctx.fillText(label, w / 2, h / 2 + 2, w - 250);

  // Inner bright legible filament
  ctx.shadowColor = '#ff9dc6';
  ctx.shadowBlur = 6;
  ctx.fillStyle = '#fff1f7';
  ctx.fillText(label, w / 2, h / 2 + 2, w - 250);
  ctx.restore();
}

function drawJamdaniPaisley(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fillCol: string,
  strokeCol: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fillCol;
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = Math.max(1.2, size * 0.08);
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.55);
  ctx.bezierCurveTo(size * 0.45, -size * 0.35, size * 0.5, size * 0.25, 0, size * 0.55);
  ctx.bezierCurveTo(-size * 0.45, size * 0.35, -size * 0.35, -size * 0.15, 0, -size * 0.55);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff7f8';
  ctx.beginPath();
  ctx.arc(0, size * 0.08, size * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function createRedPrintedPanjabiTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Rich crimson red cotton base matching the photo's Panjabi
  const bg = ctx.createLinearGradient(0, 0, 512, 512);
  bg.addColorStop(0, '#ca1f37');
  bg.addColorStop(0.5, '#be1a30');
  bg.addColorStop(1, '#c81d34');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  const ink = 'rgba(255, 224, 230, 0.86)';
  const faintInk = 'rgba(255, 200, 212, 0.58)';
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;

  // Traditional block-print vertical & grid panels
  const cell = 64;
  for (let gy = 0; gy < 512; gy += cell) {
    for (let gx = 0; gx < 512; gx += cell) {
      const idx = (gx / cell + gy / cell) % 4;
      ctx.save();
      ctx.translate(gx, gy);

      ctx.strokeStyle = faintInk;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(3, 3, cell - 6, cell - 6);

      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      if (idx === 0) {
        // Diamond floral lattice
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cell / 2, 10);
        ctx.lineTo(cell - 10, cell / 2);
        ctx.lineTo(cell / 2, cell - 10);
        ctx.lineTo(10, cell / 2);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cell / 2, cell / 2, 5.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (idx === 1) {
        // Triangle temple zig-zag rows
        ctx.lineWidth = 1.4;
        for (let r = 14; r <= 50; r += 18) {
          for (let tx = 10; tx <= 46; tx += 12) {
            ctx.beginPath();
            ctx.moveTo(tx, r + 6);
            ctx.lineTo(tx + 5, r - 4);
            ctx.lineTo(tx + 10, r + 6);
            ctx.closePath();
            ctx.stroke();
          }
        }
      } else if (idx === 2) {
        // Concentric geometric motif with dots
        ctx.lineWidth = 1.5;
        ctx.strokeRect(14, 14, cell - 28, cell - 28);
        ctx.strokeRect(22, 22, cell - 44, cell - 44);
        for (let d = 12; d <= 52; d += 10) {
          ctx.beginPath();
          ctx.arc(d, 9, 1.8, 0, Math.PI * 2);
          ctx.arc(d, 55, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Fine vertical dotted stripes & paisley sprig
        ctx.lineWidth = 1.4;
        for (let lx = 12; lx <= 52; lx += 10) {
          ctx.beginPath();
          ctx.moveTo(lx, 10);
          ctx.lineTo(lx, 54);
          ctx.stroke();
        }
        drawJamdaniPaisley(ctx, cell / 2, cell / 2, 18, ink, '#a41428');
      }
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export function createWhitePinkJamdaniSareeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Crisp ivory-white cotton Jamdani saree base
  ctx.fillStyle = '#f8f5ef';
  ctx.fillRect(0, 0, 512, 512);

  // Delicate subtle pleated shading lines
  ctx.strokeStyle = 'rgba(218, 208, 198, 0.35)';
  ctx.lineWidth = 2;
  for (let x = 16; x < 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 420);
    ctx.stroke();
  }

  // Scattered tiny crimson-pink floral buti across the body
  for (let y = 44; y < 380; y += 72) {
    for (let x = 32; x < 512; x += 72) {
      const ox = x + ((y / 72) % 2) * 32;
      ctx.fillStyle = '#df3156';
      ctx.beginPath();
      ctx.arc(ox, y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f06c88';
      for (let p = 0; p < 4; p++) {
        const a = (p / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(ox + Math.cos(a) * 5.5, y + Math.sin(a) * 5.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Rose-crimson Jamdani paisley & scalloped border along lower hem (y = 392..512)
  ctx.fillStyle = '#d9284c';
  ctx.fillRect(0, 398, 512, 12);
  ctx.fillRect(0, 492, 512, 20);

  ctx.fillStyle = '#fdf4f6';
  ctx.fillRect(0, 410, 512, 82);

  for (let x = 24; x < 512; x += 48) {
    drawJamdaniPaisley(ctx, x, 451, 34, '#e33b60', '#c41e42');
    ctx.fillStyle = '#e33b60';
    ctx.beginPath();
    ctx.arc(x + 24, 420, 4, 0, Math.PI * 2);
    ctx.arc(x + 24, 482, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function createPinkJamdaniPalluTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8f5ef';
  ctx.fillRect(0, 0, 256, 512);

  // Crimson-pink striped Jamdani edges
  ctx.fillStyle = '#dd294f';
  ctx.fillRect(0, 0, 22, 512);
  ctx.fillRect(234, 0, 22, 512);

  ctx.strokeStyle = '#e54e6e';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 0, 200, 512);

  // Ornate pink paisley & diamond Jamdani weave along the pallu drape
  for (let y = 32; y < 500; y += 58) {
    drawJamdaniPaisley(ctx, 76, y, 28, '#e33b60', '#bf1d41');
    drawJamdaniPaisley(ctx, 180, y, 28, '#e33b60', '#bf1d41');
    ctx.fillStyle = '#df2c52';
    ctx.beginPath();
    ctx.arc(128, y + 18, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}



