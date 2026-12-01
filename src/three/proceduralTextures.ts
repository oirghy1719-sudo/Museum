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
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fbf8f2';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#ceb27a';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 120);

  ctx.fillStyle = '#25211e';
  ctx.font = '600 44px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text || 'Our Museum', 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPlacardTexture(
  title: string,
  dateStr: string,
  indexNumber: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fcfaf6';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#d9c8a9';
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, 506, 186);

  ctx.fillStyle = '#8b7b68';
  ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    `PLATE ${String(indexNumber).padStart(2, '0')}  ·  ${dateStr || ''}`.toUpperCase(),
    256,
    54
  );

  ctx.fillStyle = '#1b1917';
  ctx.font = '600 34px "Cormorant Garamond", Georgia, serif';
  const safeTitle = title.length > 26 ? `${title.slice(0, 25)}…` : title;
  ctx.fillText(safeTitle, 256, 118);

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


