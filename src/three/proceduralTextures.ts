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

  // Pale warm marble base (bright, clean, no film grain or noise)
  ctx.fillStyle = '#f3efe8';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle soft marble veining
  ctx.strokeStyle = 'rgba(182, 168, 148, 0.14)';
  ctx.lineWidth = 2;
  for (let v = 0; v < 5; v++) {
    ctx.beginPath();
    const startY = 40 + v * 96;
    ctx.moveTo(0, startY);
    ctx.bezierCurveTo(
      150,
      startY + (v % 2 === 0 ? 22 : -22),
      340,
      startY + (v % 2 === 0 ? -18 : 18),
      512,
      startY + 8
    );
    ctx.stroke();
  }

  // Clean large marble slab seams
  ctx.strokeStyle = 'rgba(170, 156, 136, 0.18)';
  ctx.lineWidth = 1.5;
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
