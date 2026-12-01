import * as THREE from 'three';

export function createPaleMarbleFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Clean bright warm ivory-marble base (no noise specks or streaks)
  ctx.fillStyle = '#f2ede4';
  ctx.fillRect(0, 0, size, size);

  // Subtle soft marble veining
  ctx.strokeStyle = 'rgba(205, 194, 178, 0.24)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 120);
  ctx.bezierCurveTo(160, 95, 320, 165, 512, 130);
  ctx.moveTo(0, 380);
  ctx.bezierCurveTo(180, 410, 340, 340, 512, 395);
  ctx.stroke();

  // Crisp subtle marble slab seams
  ctx.strokeStyle = 'rgba(196, 184, 168, 0.34)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.strokeRect(0, 0, size, size);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 16);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createLightWoodFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ebdcc8';
  ctx.fillRect(0, 0, size, size);

  const plankH = size / 4;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ecdecb' : '#e6d5bf';
    ctx.fillRect(0, i * plankH, size, plankH - 2);
    ctx.fillStyle = 'rgba(182, 152, 118, 0.25)';
    ctx.fillRect(0, (i + 1) * plankH - 2, size, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 12);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createFrameCaptionTexture(
  title: string,
  caption: string,
  date: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fbf8f2';
  ctx.fillRect(0, 0, 512, 144);

  ctx.strokeStyle = '#dfd5c5';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 504, 136);

  ctx.fillStyle = '#9a8466';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${title.slice(0, 28)}  ·  ${date}`, 256, 40);

  ctx.fillStyle = '#3a332e';
  ctx.font = '400 20px "Plus Jakarta Sans", sans-serif';
  const line = caption.length > 48 ? `${caption.slice(0, 45)}...` : caption;
  ctx.fillText(line, 256, 86);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createRoomSignTexture(
  title: string,
  subtitle: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fcfaf6';
  ctx.fillRect(0, 0, 512, 144);

  ctx.strokeStyle = '#d3b886';
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 8, 496, 128);

  ctx.fillStyle = '#2b2623';
  ctx.font = '600 40px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(title.slice(0, 22), 256, 68);

  ctx.fillStyle = '#947e5c';
  ctx.font = '500 19px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, 256, 110);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createAnniversaryTexture(
  daysTogether: number,
  daysUntilNext: number,
  labelTogether: string,
  labelNext: string,
  daysWord: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fcf9f4';
  ctx.fillRect(0, 0, 640, 360);

  ctx.strokeStyle = '#d6bc8c';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, 612, 332);

  ctx.fillStyle = '#a0845c';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(labelTogether.toUpperCase(), 320, 76);

  ctx.fillStyle = '#c83b5c';
  ctx.font = '700 104px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`${daysTogether}`, 320, 190);

  ctx.fillStyle = '#3b3330';
  ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${daysWord}`, 320, 232);

  ctx.fillStyle = '#8b7b6e';
  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${labelNext}: ${daysUntilNext} ${daysWord}`, 320, 300);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createNeonSignTexture(
  text: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 256);

  // Heart outline
  ctx.save();
  ctx.translate(256, 128);
  ctx.strokeStyle = '#ff6b93';
  ctx.shadowColor = '#ff4d7d';
  ctx.shadowBlur = 18;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 72);
  ctx.bezierCurveTo(-110, 12, -120, -75, -52, -78);
  ctx.bezierCurveTo(-18, -80, 0, -48, 0, -40);
  ctx.bezierCurveTo(0, -48, 18, -80, 52, -78);
  ctx.bezierCurveTo(120, -75, 110, 12, 0, 72);
  ctx.stroke();
  ctx.restore();

  // Text inside neon heart
  ctx.fillStyle = '#fff5f8';
  ctx.shadowColor = '#ff5e8a';
  ctx.shadowBlur = 14;
  ctx.font = '600 34px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((text || 'Love').slice(0, 18), 256, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createFacadeTitleTexture(title: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#faf7f1';
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = '#292522';
  ctx.font = '600 44px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(30, 24, 20, 0.36)');
  grad.addColorStop(0.55, 'rgba(30, 24, 20, 0.14)');
  grad.addColorStop(1, 'rgba(30, 24, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return new THREE.CanvasTexture(canvas);
}

function drawKawaiiCat(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const drawMiniHeart = (hx: number, hy: number, r: number, color: string) => {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.4);
    ctx.bezierCurveTo(-r, -r * 0.4, -r * 1.1, -r * 1.1, 0, -r * 0.4);
    ctx.bezierCurveTo(r * 1.1, -r * 1.1, r, -r * 0.4, 0, r * 0.4);
    ctx.fill();
    ctx.restore();
  };
  drawMiniHeart(-68, -44, 10, '#f4a2b8');
  drawMiniHeart(66, -40, 10, '#f4a2b8');
  drawMiniHeart(-82, 6, 7, '#f8c3d0');
  drawMiniHeart(80, 10, 8, '#f8c3d0');

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#33292a';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(-36, -24);
  ctx.lineTo(-42, -62);
  ctx.lineTo(-12, -40);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(36, -24);
  ctx.lineTo(42, -62);
  ctx.lineTo(12, -40);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8bcc9';
  ctx.beginPath();
  ctx.moveTo(-33, -30);
  ctx.lineTo(-37, -50);
  ctx.lineTo(-18, -37);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(33, -30);
  ctx.lineTo(37, -50);
  ctx.lineTo(18, -37);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(0, 6, 48, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#2d2324';
  ctx.beginPath();
  ctx.arc(-18, -4, 4.8, 0, Math.PI * 2);
  ctx.arc(18, -4, 4.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(244, 143, 177, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-28, 7, 8, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(28, 7, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#33292a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-4, 6, 4, 0, Math.PI);
  ctx.arc(4, 6, 4, 0, Math.PI);
  ctx.stroke();

  ctx.fillStyle = '#d9385a';
  ctx.strokeStyle = '#33292a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 48);
  ctx.bezierCurveTo(-24, 34, -26, 14, -10, 14);
  ctx.bezierCurveTo(-3, 14, 0, 21, 0, 21);
  ctx.bezierCurveTo(0, 21, 3, 14, 10, 14);
  ctx.bezierCurveTo(26, 14, 24, 34, 0, 48);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(-19, 32, 8, 6, -0.3, 0, Math.PI * 2);
  ctx.ellipse(19, 32, 8, 6, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export interface ProposalTextureOptions {
  question: string;
  subtitle: string;
  yesLabel: string;
  noLabel: string;
  accepted: boolean;
  acceptedMessage: string;
  senderName: string;
  noCount: number;
}

export function drawProposalScreenCanvas(
  canvas: HTMLCanvasElement,
  opts: ProposalTextureOptions
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fbf8f3';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#d8c5a0';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  drawKawaiiCat(ctx, w / 2, 165, 1.15);

  if (opts.accepted) {
    ctx.fillStyle = '#262122';
    ctx.font = '600 58px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(opts.acceptedMessage, w / 2, 330);

    ctx.fillStyle = '#8b7b7d';
    ctx.font = '500 30px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(opts.senderName, w / 2, 415);
    return;
  }

  ctx.fillStyle = '#262122';
  ctx.font = '600 54px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(opts.question, w / 2, 290);

  if (opts.subtitle) {
    ctx.fillStyle = '#8d7a7d';
    ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(opts.subtitle, w / 2, 342);
  }

  const yesScale = Math.min(1 + opts.noCount * 0.35, 2.35);
  const yesW = 190 * yesScale;
  const yesH = 68 * Math.min(1 + opts.noCount * 0.2, 1.7);
  const noW = 150;
  const noH = 64;
  const gap = 28;
  const totalW = yesW + gap + noW;
  const startX = w / 2 - totalW / 2;
  const btnY = 408 - yesH / 2 + 24;

  ctx.fillStyle = '#c83b5c';
  ctx.beginPath();
  ctx.roundRect(startX, btnY, yesW, yesH, yesH / 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = `600 ${Math.round(28 * Math.min(1 + opts.noCount * 0.14, 1.5))}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(opts.yesLabel, startX + yesW / 2, btnY + yesH / 2);

  const noX = startX + yesW + gap;
  const noY = btnY + (yesH - noH) / 2;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#dfd8ce';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(noX, noY, noW, noH, noH / 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#4a4243';
  ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(opts.noLabel, noX + noW / 2, noY + noH / 2);
  ctx.textBaseline = 'alphabetic';
}
