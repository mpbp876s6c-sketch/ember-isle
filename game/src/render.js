import { CONFIG } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cameraX = 0;
    this.cameraY = 0;
    this.showControls = true;
    this.gameState = 'title';
    this.frame = 0;
    this.lightCanvas = document.createElement('canvas');
    this.lightCtx = this.lightCanvas.getContext('2d');
  }
  resize() {
    this.canvas.width = this.lightCanvas.width = CONFIG.WIDTH;
    this.canvas.height = this.lightCanvas.height = CONFIG.HEIGHT;
  }
  snapCamera(p) {
    this.cameraX = Math.max(0, Math.min(CONFIG.WORLD_SIZE-CONFIG.WIDTH,p.x-CONFIG.WIDTH/2));
    this.cameraY = Math.max(0,Math.min(CONFIG.WORLD_SIZE-CONFIG.HEIGHT,p.y-CONFIG.HEIGHT/2));
  }
  updateCamera(p) {
    this.cameraX += (p.x-CONFIG.WIDTH/2-this.cameraX)*.1;
    this.cameraY += (p.y-CONFIG.HEIGHT/2-this.cameraY)*.1;
    this.cameraX=Math.max(0,Math.min(CONFIG.WORLD_SIZE-CONFIG.WIDTH,this.cameraX));
    this.cameraY=Math.max(0,Math.min(CONFIG.WORLD_SIZE-CONFIG.HEIGHT,this.cameraY));
  }
  getTimeOfDay(t) {
    if(t<CONFIG.DAY_DURATION)return{phase:'day',blend:t/CONFIG.DAY_DURATION};
    if(t<CONFIG.DAY_DURATION+CONFIG.DUSK_DURATION) {
      return{phase:'dusk',blend:(t-CONFIG.DAY_DURATION)/CONFIG.DUSK_DURATION};
    }
    if(t<CONFIG.DAY_DURATION+CONFIG.DUSK_DURATION+CONFIG.NIGHT_DURATION) {
      return{phase:'night',blend:(t-CONFIG.DAY_DURATION-CONFIG.DUSK_DURATION)/CONFIG.NIGHT_DURATION};
    }
    return{phase:'dawn',blend:(t-CONFIG.DAY_DURATION-CONFIG.DUSK_DURATION-CONFIG.NIGHT_DURATION)/CONFIG.DAWN_DURATION};
  }
  shadow(x,y,rx,ry=rx*.38) {
    this.ctx.save();
    this.ctx.translate(x, y + ry * .7);
    this.ctx.scale(rx, ry);
    const gradient = this.ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, 'rgba(0,0,0,0.20)');
    gradient.addColorStop(.58, 'rgba(0,0,0,0.12)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    this.ctx.fillStyle = gradient;
    this.ctx.beginPath();
    this.ctx.arc(0, 0, 1, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.restore();
  }
  vary(x, y, salt) {
    const h = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
    return h - Math.floor(h);
  }
  panel(x, y, w, h) {
    this.ctx.fillStyle = 'rgba(43,30,18,0.80)';
    this.ctx.strokeStyle = '#C98A4B';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    if (this.ctx.roundRect) this.ctx.roundRect(x, y, w, h, 10);
    else this.ctx.rect(x, y, w, h);
    this.ctx.fill();
    this.ctx.stroke();
  }
  flame(x, y, r, tipOffset = 0, midHeightScale = 1, coreScale = 1) {
    const drawLayer = (scale, fill, heightScale = 1) => {
      const size = r * scale;
      const height = size * heightScale;
      this.ctx.fillStyle = fill;
      this.ctx.beginPath();
      this.ctx.moveTo(x - size * .42, y);
      this.ctx.bezierCurveTo(x - size * .40, y - height * .55, x - size * .12, y - height * .95, x + tipOffset * scale, y - height * 1.25);
      this.ctx.bezierCurveTo(x + size * .12, y - height * .95, x + size * .40, y - height * .55, x + size * .42, y);
      this.ctx.closePath();
      this.ctx.fill();
    };
    drawLayer(1, '#FF7A21');
    drawLayer(.62, '#FFB300', midHeightScale);
    drawLayer(.34 * coreScale, '#FFFBE0');
  }

  drawWorld(world, time, wolves) {
    this.frame++;
    const center = CONFIG.WORLD_SIZE / 2;
    const radius = CONFIG.WORLD_SIZE * .4;
    this.ctx.fillStyle = CONFIG.WATER_COLOR;
    this.ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
    this.ctx.save();
    this.ctx.translate(-this.cameraX, -this.cameraY);
    this.ctx.fillStyle = CONFIG.WATER_COLOR;
    this.ctx.fillRect(0, 0, CONFIG.WORLD_SIZE, CONFIG.WORLD_SIZE);
    this.ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    this.ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const ang = i * .83 + .4;
      const rr = radius * (1.16 + this.vary(center, center, 80 + i) * .3);
      const wx = center + Math.cos(ang) * rr;
      const wy = center + Math.sin(ang) * rr;
      const waveRadius = 10 + this.vary(center, center, 90 + i) * 8;
      this.ctx.save();
      this.ctx.translate(wx, wy);
      this.ctx.rotate(ang);
      this.ctx.beginPath();
      this.ctx.arc(0, 0, waveRadius, .15 * Math.PI, .75 * Math.PI);
      this.ctx.stroke();
      this.ctx.restore();
    }
    this.ctx.fillStyle = CONFIG.SAND_COLOR;
    this.ctx.beginPath();
    this.ctx.arc(center, center, radius * 1.08, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    this.ctx.lineWidth = 13;
    this.ctx.stroke();
    this.ctx.strokeStyle = 'rgba(255,255,255,0.38)';
    this.ctx.lineWidth = 5;
    this.ctx.stroke();
    this.ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    this.ctx.lineWidth = 2;
    for (let i = 0; i < 45; i++) {
      const ang = i / 45 * Math.PI * 2;
      const fr = radius * 1.08 + Math.sin(i * 2.7) * 3;
      const fx = center + Math.cos(ang) * fr;
      const fy = center + Math.sin(ang) * fr;
      const foamRadius = 4 + this.vary(center, center, 100 + i) * 5;
      this.ctx.beginPath();
      this.ctx.arc(fx, fy, foamRadius, ang + 2.2, ang + 4.1);
      this.ctx.stroke();
    }
    this.ctx.fillStyle = CONFIG.GRASS_COLOR;
    this.ctx.beginPath();
    this.ctx.arc(center, center, radius, 0, Math.PI * 2);
    this.ctx.fill();
    const grassLight = this.ctx.createRadialGradient(center - radius * .28, center - radius * .28, 0, center, center, radius);
    grassLight.addColorStop(0, 'rgba(255,255,230,0.05)');
    grassLight.addColorStop(1, 'rgba(0,40,16,0.07)');
    this.ctx.fillStyle = grassLight;
    this.ctx.beginPath();
    this.ctx.arc(center, center, radius, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.strokeStyle = 'rgba(10,60,30,0.35)';
    this.ctx.lineWidth = 3;
    this.ctx.stroke();
    const grassPatches = (world.patches || []).filter((patch, index) => this.vary(patch.x, patch.y, 300 + index) < .75);
    for (let i = 0; i < grassPatches.length; i++) {
      const patch = grassPatches[i];
      const patchRadius = patch.r * (.9 + this.vary(patch.x, patch.y, 320 + i) * .25);
      const patchHeight = patchRadius * (.48 + this.vary(patch.x, patch.y, 340 + i) * .26);
      const patchAngle = (this.vary(patch.x, patch.y, 360 + i) - .5) * .7;
      const patchAlpha = .05 + this.vary(patch.x, patch.y, 380 + i) * .04;
      const patchColor = patch.tone === 0
        ? `rgba(0,64,24,${patchAlpha})`
        : `rgba(255,255,214,${patchAlpha})`;
      const patchGradient = this.ctx.createRadialGradient(patch.x, patch.y, 0, patch.x, patch.y, patchRadius);
      patchGradient.addColorStop(0, patchColor);
      patchGradient.addColorStop(.58, patchColor);
      patchGradient.addColorStop(1, 'rgba(0,0,0,0)');
      this.ctx.fillStyle = patchGradient;
      this.ctx.beginPath();
      this.ctx.ellipse(patch.x, patch.y, patchRadius, patchHeight, patchAngle, 0, Math.PI * 2);
      this.ctx.fill();
    }
    this.drawDecorations(world.decorations || [], world.campfires || []);
    const cellSize = 120;
    const minCell = Math.floor((center - radius) / cellSize);
    const maxCell = Math.ceil((center + radius) / cellSize);
    this.ctx.lineWidth = 1.4;
    for (let cellY = minCell; cellY <= maxCell; cellY++) {
      for (let cellX = minCell; cellX <= maxCell; cellX++) {
        const wx = (cellX + .5) * cellSize;
        const wy = (cellY + .5) * cellSize;
        if (Math.hypot(wx - center, wy - center) > radius - 18) continue;
        const choice = this.vary(cellX, cellY, 500);
        if (choice >= .53) continue;
        const ax = wx + (this.vary(cellX, cellY, 501) - .5) * 48;
        const ay = wy + (this.vary(cellX, cellY, 502) - .5) * 48;
        if (Math.hypot(ax - center, ay - center) > radius - 8) continue;
        const campDistance = Math.min(...(world.campfires || []).map(campfire => Math.hypot(ax - campfire.x, ay - campfire.y)), Infinity);
        if (campDistance < 112 && this.vary(cellX, cellY, 504) < .72) continue;
        const tuftScale = campDistance < 160 ? .58 : .82 + this.vary(cellX, cellY, 505) * .36;
        const tuftTone = this.vary(cellX, cellY, 506);
        this.ctx.strokeStyle = tuftTone < .5 ? 'rgba(23,113,58,0.38)' : 'rgba(43,143,77,0.42)';
        if (choice < .42) {
          if (this.vary(cellX, cellY, 503) < .55) {
            for (const offset of [-3, 0, 3]) {
              this.ctx.beginPath();
              this.ctx.moveTo(ax, ay + 2);
              this.ctx.quadraticCurveTo(ax + offset * .35, ay - 3 * tuftScale, ax + offset, ay - 6 * tuftScale + Math.abs(offset) * .25);
              this.ctx.stroke();
            }
          } else {
            this.ctx.fillStyle = 'rgba(225,224,164,0.30)';
            this.ctx.fillRect(ax - 3, ay, 1.5, 1.5);
            this.ctx.fillRect(ax + 3, ay - 2, 1.5, 1.5);
          }
        } else {
          for (const offset of [-5, -2.5, 0, 2.5, 5]) {
            this.ctx.beginPath();
            this.ctx.moveTo(ax, ay + 3);
            this.ctx.quadraticCurveTo(ax + offset * .35, ay - 4 * tuftScale, ax + offset, ay - 9 * tuftScale + Math.abs(offset) * .3);
            this.ctx.stroke();
          }
        }
      }
    }
    for (const resource of world.resources) this.drawResource(resource);
    for (const wall of world.walls) this.drawWall(wall);
    for (const trap of world.traps || []) this.drawTrap(trap);
    for (const campfire of world.campfires) this.drawCampfire(campfire);
    for (const torch of world.torches) {
      if (!torch.carried) this.drawTorch(torch.x, torch.y, torch.fuel);
    }
    if (wolves?.wolves) {
      for (const wolf of wolves.wolves) this.drawWolf(wolf);
    }
    this.ctx.restore();
  }
  drawDecorations(decorations, campfires = []) {
    for (let decorationIndex = 0; decorationIndex < decorations.length; decorationIndex++) {
      const decoration = decorations[decorationIndex];
      if (decoration.type === 'tuft') {
        const campDistance = Math.min(...campfires.map(campfire => Math.hypot(decoration.x - campfire.x, decoration.y - campfire.y)), Infinity);
        if (campDistance < 105 && this.vary(decoration.x, decoration.y, 410 + decorationIndex) < .68) continue;
        const offsets = [-.6, -.3, 0, .3, .6];
        const heightScale = (campDistance < 150 ? .64 : 1) * (.88 + this.vary(decoration.x, decoration.y, 420 + decorationIndex) * .24);
        const toneShift = this.vary(decoration.x, decoration.y, 430 + decorationIndex);
        this.ctx.lineWidth = 1.8;
        for (let i = 0; i < offsets.length; i++) {
          const offset = offsets[i];
          this.ctx.strokeStyle = i % 2
            ? (toneShift < .5 ? '#2AAD62' : '#38C974')
            : (toneShift < .5 ? '#188B49' : '#249F57');
          this.ctx.beginPath();
          this.ctx.moveTo(decoration.x, decoration.y + 2);
          this.ctx.quadraticCurveTo(
            decoration.x + offset * decoration.size * .4,
            decoration.y - decoration.size * .55 * heightScale,
            decoration.x + offset * decoration.size,
            decoration.y - decoration.size * (.95 - Math.abs(offset) * .35) * heightScale
          );
          this.ctx.stroke();
        }
      } else if (decoration.type === 'flower') {
        this.ctx.strokeStyle = '#2E7D32';
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        this.ctx.moveTo(decoration.x, decoration.y + 5);
        this.ctx.lineTo(decoration.x, decoration.y - 1);
        this.ctx.stroke();
        for (const angle of [-.5, .5]) {
          this.ctx.save();
          this.ctx.translate(decoration.x, decoration.y + 2);
          this.ctx.rotate(angle);
          this.ctx.fillStyle = '#43A047';
          this.ctx.beginPath();
          this.ctx.ellipse(angle < 0 ? -2.2 : 2.2, 0, 3, 1.6, 0, 0, Math.PI * 2);
          this.ctx.fill();
          this.ctx.restore();
        }
        this.ctx.fillStyle = '#FFF4F6';
        this.ctx.strokeStyle = 'rgba(214,120,150,0.65)';
        this.ctx.lineWidth = .8;
        for (const [x, y] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) {
          this.ctx.beginPath();
          this.ctx.arc(decoration.x + x, decoration.y + y, decoration.size * .42, 0, Math.PI * 2);
          this.ctx.fill();
          this.ctx.stroke();
        }
        this.ctx.fillStyle = '#F8BBD0';
        this.ctx.fillRect(decoration.x - 1, decoration.y - 1, 2, 2);
      } else {
        const points = [];
        for (let i = 0; i < 5; i++) {
          const angle = i / 5 * Math.PI * 2 - Math.PI / 2;
          const pointRadius = decoration.size * (.75 + this.vary(decoration.x, decoration.y, i) * .3);
          points.push([
            decoration.x + Math.cos(angle) * pointRadius,
            decoration.y + Math.sin(angle) * pointRadius * .7
          ]);
        }
        this.ctx.fillStyle = '#8D9A94';
        this.ctx.strokeStyle = '#5F6B6C';
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        points.forEach(([x, y], i) => i ? this.ctx.lineTo(x, y) : this.ctx.moveTo(x, y));
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();
        this.ctx.fillStyle = 'rgba(220,228,228,0.5)';
        this.ctx.beginPath();
        this.ctx.moveTo(points[4][0], points[4][1]);
        this.ctx.lineTo(points[0][0], points[0][1]);
        this.ctx.lineTo(points[1][0], points[1][1]);
        this.ctx.lineTo(decoration.x, decoration.y);
        this.ctx.closePath();
        this.ctx.fill();
      }
    }
  }
  drawResource(resource) {
    if (resource.type === 'bush' && resource.resources === 0) {
      this.shadow(resource.x, resource.y + 5, 13, 5);
      this.ctx.fillStyle = '#795548';
      this.ctx.fillRect(resource.x - 7, resource.y - 2, 14, 13);
      this.ctx.strokeStyle = '#2E8B47';
      this.ctx.lineWidth = 2;
      for (const offset of [-4, 4]) {
        const tipX = resource.x + offset * 1.5;
        const tipY = resource.y - 8;
        this.ctx.beginPath();
        this.ctx.moveTo(resource.x + offset, resource.y);
        this.ctx.lineTo(tipX, tipY);
        this.ctx.stroke();
        this.ctx.fillStyle = '#2E8B47';
        this.ctx.beginPath();
        this.ctx.ellipse(tipX, tipY, 4, 2, offset < 0 ? -.45 : .45, 0, Math.PI * 2);
        this.ctx.fill();
      }
      return;
    }
    this.shadow(resource.x, resource.y + resource.size * .28, resource.size * .48, resource.size * .16);
    if (resource.type === 'tree') {
      const s = resource.size;
      const wVar = 0.9 + this.vary(resource.x, resource.y, 1) * 0.2;
      const hVar = 0.92 + this.vary(resource.x, resource.y, 2) * 0.2;
      const baseY = resource.y + s * 0.52;
      this.ctx.fillStyle = '#6D4C41';
      this.ctx.strokeStyle = '#43302A';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(resource.x - s * 0.10, baseY);
      this.ctx.lineTo(resource.x - s * 0.05, baseY - s * 0.36);
      this.ctx.lineTo(resource.x + s * 0.05, baseY - s * 0.36);
      this.ctx.lineTo(resource.x + s * 0.10, baseY);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      this.ctx.strokeStyle = '#54382C';
      this.ctx.lineWidth = 1.5;
      for (const barkY of [baseY - s * .12, baseY - s * .24]) {
        this.ctx.beginPath();
        this.ctx.moveTo(resource.x - s * .055, barkY);
        this.ctx.lineTo(resource.x + s * .055, barkY);
        this.ctx.stroke();
      }
      const widths = [0.60, 0.46, 0.31];
      const colors = ['#146636', '#177245', '#1E8A4C'];
      const lightColors = ['#2B8A4E', '#32965A', '#48AB68'];
      const darkColors = ['#0D4927', '#105333', '#156638'];
      for (let i = 0; i < 3; i++) {
        const layerBase = baseY - s * 0.20 - i * s * 0.26 * hVar;
        const apexY = layerBase - s * 0.36 * hVar;
        const halfW = s * widths[i] * wVar;
        const canopyGradient = this.ctx.createLinearGradient(resource.x - halfW, apexY, resource.x + halfW, layerBase);
        canopyGradient.addColorStop(0, lightColors[i]);
        canopyGradient.addColorStop(.48, colors[i]);
        canopyGradient.addColorStop(1, darkColors[i]);
        this.ctx.fillStyle = canopyGradient;
        this.ctx.strokeStyle = '#0B4427';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(resource.x - halfW, layerBase);
        this.ctx.quadraticCurveTo(resource.x - halfW * .30, layerBase - s * .10, resource.x, apexY);
        this.ctx.quadraticCurveTo(resource.x + halfW * .30, layerBase - s * .10, resource.x + halfW, layerBase);
        this.ctx.quadraticCurveTo(resource.x, layerBase + s * .05, resource.x - halfW, layerBase);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();
        this.ctx.fillStyle = 'rgba(4,40,20,0.25)';
        this.ctx.beginPath();
        this.ctx.moveTo(resource.x, apexY);
        this.ctx.lineTo(resource.x + halfW, layerBase);
        this.ctx.lineTo(resource.x, layerBase);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.strokeStyle = '#3FA95F';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(resource.x - halfW * .88, layerBase - s * .03);
        this.ctx.quadraticCurveTo(resource.x - halfW * .28, layerBase - s * .10, resource.x, apexY + s * .03);
        this.ctx.stroke();
        for (let n = 0; n < 5; n++) {
          const needleX = resource.x - halfW * .72 + halfW * 1.44 * ((n + .5) / 5)
            + (this.vary(resource.x, resource.y, 140 + i * 10 + n) - .5) * halfW * .12;
          const needleY = layerBase + (this.vary(resource.x, resource.y, 170 + i * 10 + n) - .5) * s * .025;
          const needleLength = s * (.035 + this.vary(resource.x, resource.y, 200 + i * 10 + n) * .025);
          this.ctx.strokeStyle = n % 2 ? 'rgba(89,184,105,0.72)' : 'rgba(7,70,35,0.72)';
          this.ctx.lineWidth = 1;
          for (const angle of [-.55, 0, .55]) {
            this.ctx.beginPath();
            this.ctx.moveTo(needleX, needleY);
            this.ctx.lineTo(needleX + Math.sin(angle) * needleLength, needleY + Math.cos(angle) * needleLength);
            this.ctx.stroke();
          }
        }
      }
    } else if (resource.type === 'rock') {
      const s = resource.size;
      const cx = resource.x;
      const cy = resource.y;
      const points = [];
      for (let k = 0; k < 7; k++) {
        const angle = k / 7 * Math.PI * 2 + (this.vary(cx, cy, 10 + k) - .5) * .4;
        const radius = s * (.40 + this.vary(cx, cy, 20 + k) * .15);
        points.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius * .78]);
      }
      this.ctx.fillStyle = CONFIG.ROCK_COLOR;
      this.ctx.strokeStyle = '#434B4C';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      points.forEach(([px, py], index) => index ? this.ctx.lineTo(px, py) : this.ctx.moveTo(px, py));
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      this.ctx.fillStyle = 'rgba(213,224,224,0.68)';
      this.ctx.beginPath();
      points.forEach(([px, py], index) => {
        const qx = cx + (px - cx) * .55 - s * .08;
        const qy = cy + (py - cy) * .55 - s * .09;
        if (index) this.ctx.lineTo(qx, qy);
        else this.ctx.moveTo(qx, qy);
      });
      this.ctx.closePath();
      this.ctx.fill();
      let topIndex = 0;
      let lowerRightIndex = 0;
      for (let i = 1; i < points.length; i++) {
        if (points[i][1] < points[topIndex][1]) topIndex = i;
        if (points[i][0] + points[i][1] > points[lowerRightIndex][0] + points[lowerRightIndex][1]) lowerRightIndex = i;
      }
      this.ctx.fillStyle = 'rgba(38,45,46,0.18)';
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy - s * .03);
      this.ctx.lineTo(points[lowerRightIndex]?.[0] ?? cx + s * .3, points[lowerRightIndex]?.[1] ?? cy + s * .2);
      this.ctx.lineTo(cx + s * .08, cy + s * .18);
      this.ctx.closePath();
      this.ctx.fill();
      const lowest = points.map((point, index) => ({ point, index }))
        .sort((a, b) => b.point[1] - a.point[1]).slice(0, 2);
      this.ctx.fillStyle = 'rgba(30,36,36,0.20)';
      this.ctx.beginPath();
      this.ctx.moveTo(...lowest[0].point);
      this.ctx.lineTo(...lowest[1].point);
      this.ctx.lineTo(cx, cy + s * .04);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.strokeStyle = '#E3E9E9';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(...points[(topIndex + points.length - 1) % points.length]);
      this.ctx.lineTo(...points[topIndex]);
      this.ctx.lineTo(...points[(topIndex + 1) % points.length]);
      this.ctx.stroke();
      this.ctx.strokeStyle = 'rgba(30,36,36,0.35)';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(cx, cy);
      this.ctx.lineTo(cx + (points[lowerRightIndex][0] - cx) * .6, cy + (points[lowerRightIndex][1] - cy) * .6);
      this.ctx.stroke();
      this.ctx.strokeStyle = 'rgba(40,44,46,0.55)';
      this.ctx.lineWidth = 1;
      const crackCount = 1 + (this.vary(cx, cy, 230) < .5 ? 0 : 1);
      for (let i = 0; i < crackCount; i++) {
        const startX = cx - s * (.18 - i * .08);
        const startY = cy - s * (.09 - i * .05);
        const bend = (this.vary(cx, cy, 231 + i) - .5) * s * .12;
        this.ctx.beginPath();
        this.ctx.moveTo(startX, startY);
        this.ctx.lineTo(cx + bend, cy - s * .01);
        this.ctx.lineTo(cx + s * (.12 + i * .05), cy + s * (.08 + i * .03));
        this.ctx.stroke();
      }
    } else {
      const s = resource.size;
      const cx = resource.x;
      const cy = resource.y;
      const blobs = [[-.30, .05, .30], [.30, .05, .30], [0, -.12, .33], [-.16, .03, .27], [.17, .02, .26]];
      const renderedBlobs = [];
      for (let i = 0; i < blobs.length; i++) {
        const [dx, dy, radius] = blobs[i];
        const bx = cx + dx * s * 1.417 + (this.vary(cx, cy, 30 + i) - .5) * s * .05;
        const by = cy + dy * s * 1.417 + (this.vary(cx, cy, 35 + i) - .5) * s * .04;
        const r = radius * s * 1.417;
        renderedBlobs.push([bx, by, r]);
        const blobColor = i < 3 ? '#1C6334' : '#43A85C';
        const foliageGradient = this.ctx.createRadialGradient(bx - r * .35, by - r * .35, r * .06, bx, by, r);
        foliageGradient.addColorStop(0, i < 3 ? '#3B8C55' : '#70C47F');
        foliageGradient.addColorStop(.5, blobColor);
        foliageGradient.addColorStop(1, i < 3 ? '#154A28' : '#328A48');
        this.ctx.fillStyle = foliageGradient;
        this.ctx.strokeStyle = '#174A29';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(bx, by, r, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.stroke();
      }
      for (let i = 3; i < 5; i++) {
        const [bx, by, r] = renderedBlobs[i];
        this.ctx.fillStyle = 'rgba(130,225,155,0.45)';
        this.ctx.beginPath();
        this.ctx.ellipse(bx - r * .35, by - r * .35, r * .42, r * .26, -.35, 0, Math.PI * 2);
        this.ctx.fill();
      }
      for (let i = 0; i < 11; i++) {
        const bx = cx + (this.vary(cx, cy, 40 + i) - .5) * s * .69;
        const by = cy + (this.vary(cx, cy, 50 + i) - .5) * s * .37;
        const br = Math.max(3.96, s * .1152);
        this.ctx.fillStyle = i % 2 ? '#E51C4B' : '#D71932';
        this.ctx.beginPath();
        this.ctx.arc(bx, by, br, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.fillStyle = 'rgba(255,255,255,0.8)';
        this.ctx.beginPath();
        this.ctx.arc(bx - br * .35, by - br * .35, 1, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }
  }
  drawWall(wall) {
    const x = wall.x - wall.size / 2;
    const y = wall.y - wall.size / 2;
    const plankWidth = wall.size / 4;
    this.shadow(wall.x, wall.y + wall.size / 2, wall.size * .55, 9);
    for (let i = 0; i < 4; i++) {
      const plankX = x + i * plankWidth;
      this.ctx.fillStyle = i % 2 ? '#7A6248' : '#8B7355';
      this.ctx.fillRect(plankX + 1, y + 8, plankWidth - 2, wall.size - 8);
      this.ctx.beginPath();
      this.ctx.moveTo(plankX + 1, y + 8);
      this.ctx.lineTo(plankX + plankWidth / 2, y);
      this.ctx.lineTo(plankX + plankWidth - 1, y + 8);
      this.ctx.fill();
      this.ctx.fillStyle = 'rgba(255,235,200,0.13)';
      this.ctx.beginPath();
      this.ctx.moveTo(plankX + 1, y + 8);
      this.ctx.lineTo(plankX + plankWidth / 2, y);
      this.ctx.lineTo(plankX + plankWidth - 1, y + 8);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.strokeStyle = 'rgba(62,39,35,0.35)';
      this.ctx.lineWidth = 1;
      for (const grainOffset of [.34, .68]) {
        const gx = plankX + plankWidth * grainOffset;
        this.ctx.beginPath();
        this.ctx.moveTo(gx, y + 11);
        this.ctx.quadraticCurveTo(gx + (grainOffset < .5 ? 2.2 : -2.2), y + wall.size * .35, gx - (grainOffset < .5 ? 1.2 : -1.2), y + wall.size * .58);
        this.ctx.quadraticCurveTo(gx + (grainOffset < .5 ? 1 : -1), y + wall.size * .78, gx, y + wall.size - 3);
        this.ctx.stroke();
      }
      this.ctx.fillStyle = '#2E2019';
      for (const nailY of [y + 12, y + wall.size - 5]) {
        this.ctx.beginPath();
        this.ctx.arc(plankX + plankWidth / 2, nailY, 1.2, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.fillStyle = 'rgba(255,238,210,0.72)';
        this.ctx.fillRect(plankX + plankWidth / 2 - 1, nailY - 1, 1, 1);
        this.ctx.fillStyle = '#2E2019';
      }
    }
    this.ctx.fillStyle = '#5D4935';
    this.ctx.fillRect(x - 3, wall.y - 5, wall.size + 6, 10);
    this.ctx.strokeStyle = 'rgba(46,32,25,0.5)';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(x, y, wall.size, wall.size);
  }
  drawTrap(trap) {
    this.shadow(trap.x, trap.y + 6, 16, 5);
    this.ctx.fillStyle = '#6D4C41';
    this.ctx.strokeStyle = '#33241C';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.arc(trap.x, trap.y, 13, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.stroke();
    this.ctx.strokeStyle = '#8D6E63';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.arc(trap.x, trap.y, 9, 0, Math.PI * 2);
    this.ctx.stroke();
    for (const [ox, oy] of [[-9, 3], [-4, -4], [1, 4], [6, -3], [10, 3]]) {
      const tipX = trap.x + ox + (this.vary(trap.x, trap.y, ox) - .5) * 2;
      const tipY = trap.y + oy - 10.5;
      const leftX = trap.x + ox - 2.8;
      const rightX = trap.x + ox + 2.8;
      const baseY = trap.y + oy + 3.5;
      this.ctx.fillStyle = '#B0BEC5';
      this.ctx.beginPath();
      this.ctx.moveTo(leftX, baseY);
      this.ctx.lineTo(tipX, tipY);
      this.ctx.lineTo(rightX, baseY);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.fillStyle = '#78909C';
      this.ctx.beginPath();
      this.ctx.moveTo(tipX, tipY);
      this.ctx.lineTo(rightX, baseY);
      this.ctx.lineTo(trap.x + ox, baseY);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.strokeStyle = '#455A64';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      this.ctx.moveTo(leftX, baseY);
      this.ctx.lineTo(tipX, tipY);
      this.ctx.lineTo(rightX, baseY);
      this.ctx.closePath();
      this.ctx.stroke();
    }
    this.ctx.fillStyle = '#455A64';
    this.ctx.beginPath();
    this.ctx.arc(trap.x, trap.y, 2.5, 0, Math.PI * 2);
    this.ctx.fill();
  }
  drawCampfire(campfire) {
    const x = campfire.x;
    const y = campfire.y;
    this.shadow(x, y + 13, 37, 10);
    let size;
    if (campfire.fuel > 0) {
      size = (24 + 4.5 * Math.sin(this.frame * .31 + campfire.x))
        * (.6 + .4 * Math.min(1, campfire.fuel / CONFIG.CAMPFIRE_FUEL_TIME));
      const glowRadius = size * 1.55;
      for (const [scale, inner, outer] of [
        [1, 'rgba(255,122,33,0.20)', 'rgba(255,69,0,0)'],
        [.68, 'rgba(255,190,55,0.28)', 'rgba(255,122,33,0)'],
        [.38, 'rgba(255,245,157,0.42)', 'rgba(255,213,79,0)']
      ]) {
        const gradient = this.ctx.createRadialGradient(x, y - 8, 0, x, y - 8, glowRadius * scale);
        gradient.addColorStop(0, inner);
        gradient.addColorStop(.72, inner.replace(/0\.[0-9]+\)/, '0.08)'));
        gradient.addColorStop(1, outer);
        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(x, y - 8, glowRadius * scale, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4 + .2;
      const sx = x + Math.cos(angle) * 26;
      const sy = y + Math.sin(angle) * 16;
      const r = 7 + this.vary(x, y, 60 + i) * 3;
      this.ctx.fillStyle = i % 2 ? '#7F8C8D' : '#95A5A6';
      this.ctx.strokeStyle = '#4E5656';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const pointAngle = k / 6 * Math.PI * 2;
        const pointRadius = r * (.8 + this.vary(x, y, 70 + i * 6 + k) * .35);
        const px = sx + Math.cos(pointAngle) * pointRadius;
        const py = sy + Math.sin(pointAngle) * pointRadius * .72;
        if (k) this.ctx.lineTo(px, py);
        else this.ctx.moveTo(px, py);
      }
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
      this.ctx.fillStyle = 'rgba(227,233,233,0.75)';
      this.ctx.beginPath();
      this.ctx.arc(sx - r * .25, sy - r * .25, Math.max(1.2, r * .16), 0, Math.PI * 2);
      this.ctx.fill();
    }
    for (const angle of [-.55, .55, 1.85]) {
      const startX = x - Math.cos(angle) * 20;
      const startY = y - Math.sin(angle) * 12;
      const endX = x + Math.cos(angle) * 20;
      const endY = y + Math.sin(angle) * 12;
      this.ctx.strokeStyle = '#6D3F22';
      this.ctx.lineWidth = 9;
      this.ctx.lineCap = 'round';
      this.ctx.beginPath();
      this.ctx.moveTo(startX, startY);
      this.ctx.lineTo(endX, endY);
      this.ctx.stroke();
      this.ctx.strokeStyle = '#8A5A30';
      this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.moveTo(startX - 1.5, startY - 1.5);
      this.ctx.lineTo(endX - 1.5, endY - 1.5);
      this.ctx.stroke();
      for (const [capX, capY] of [[startX, startY], [endX, endY]]) {
        this.ctx.fillStyle = '#D7CCC8';
        this.ctx.strokeStyle = '#6D4C41';
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        this.ctx.arc(capX, capY, 4.5, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.stroke();
        this.ctx.beginPath();
        this.ctx.arc(capX, capY, 2, 0, Math.PI * 2);
        this.ctx.stroke();
      }
    }
    this.ctx.lineCap = 'butt';
    this.ctx.fillStyle = 'rgba(255,112,67,0.85)';
    for (let i = 0; i < 3; i++) {
      const ex = x + (this.vary(x, y, 120 + i) - .5) * 15;
      const ey = y + (this.vary(x, y, 125 + i) - .5) * 8;
      this.ctx.beginPath();
      this.ctx.arc(ex, ey, 1.8, 0, Math.PI * 2);
      this.ctx.fill();
    }
    if (campfire.fuel <= 0) {
      this.ctx.fillStyle = '#9AA5A6';
      this.ctx.strokeStyle = '#626B6C';
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.ellipse(x, y + 2, 13, 5, 0, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();
      this.ctx.fillStyle = '#626B6C';
      for (const [ox, oy] of [[-4, 1], [5, 3]]) {
        this.ctx.beginPath();
        this.ctx.arc(x + ox, y + oy, 1.4, 0, Math.PI * 2);
        this.ctx.fill();
      }
      return;
    }
    const tipOffset = Math.sin(this.frame * .4 + campfire.x) * 1.5;
    this.flame(x, y + 2, size, tipOffset, 1.15, 1.08);
  }
  drawTorch(x,y,fuel) {
    if(fuel<=0)return;
    this.shadow(x, y + 17, 7, 2.5);
    this.ctx.strokeStyle='#6D4C41';
    this.ctx.lineWidth=4;
    this.ctx.lineCap='round';
    this.ctx.beginPath();
    this.ctx.moveTo(x,y+16);
    this.ctx.lineTo(x,y-19);
    this.ctx.stroke();
    this.ctx.strokeStyle='#54382C';
    this.ctx.lineWidth=1.2;
    this.ctx.beginPath();
    this.ctx.moveTo(x+1.2,y+14);
    this.ctx.lineTo(x+1.2,y-17);
    this.ctx.stroke();
    this.ctx.strokeStyle='#8D6E63';
    this.ctx.lineWidth=6;
    this.ctx.beginPath();
    this.ctx.moveTo(x,y-19);
    this.ctx.lineTo(x,y-25);
    this.ctx.stroke();
    this.ctx.strokeStyle='#5D4037';
    this.ctx.lineWidth=1.2;
    for (const wrapY of [-20, -22, -24]) {
      this.ctx.beginPath();
      this.ctx.moveTo(x-3,y+wrapY-1);
      this.ctx.lineTo(x+3,y+wrapY+1);
      this.ctx.stroke();
    }
    for (const [scale, alpha] of [[1, .12], [.68, .18], [.38, .25]]) {
      const glow = this.ctx.createRadialGradient(x, y - 30, 0, x, y - 30, 12 * scale);
      glow.addColorStop(0, `rgba(255,190,70,${alpha})`);
      glow.addColorStop(1, 'rgba(255,90,0,0)');
      this.ctx.fillStyle = glow;
      this.ctx.beginPath();
      this.ctx.arc(x, y - 30, 12 * scale, 0, Math.PI * 2);
      this.ctx.fill();
    }
    this.flame(x, y - 20, 12);
    this.ctx.lineCap='butt';
  }
  drawWolf(wolf) {
    this.shadow(wolf.x, wolf.y + 7, 24, 7);
    this.ctx.save();
    this.ctx.translate(wolf.x, wolf.y);
    this.ctx.rotate(wolf.heading ?? Math.PI);
    this.ctx.strokeStyle = '#232E3A';
    this.ctx.lineWidth = 4;
    this.ctx.lineCap = 'round';
    for (const x of [-13, -6, 8, 15]) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 5);
      this.ctx.lineTo(x, 14);
      this.ctx.stroke();
      this.ctx.lineWidth = 2.5;
      this.ctx.beginPath();
      this.ctx.moveTo(x, 14);
      this.ctx.lineTo(x + 3, 14);
      this.ctx.stroke();
      this.ctx.lineWidth = 4;
    }
    this.ctx.lineCap = 'butt';
    this.ctx.strokeStyle = '#1B2631';
    this.ctx.lineWidth = 3;
    this.ctx.fillStyle = CONFIG.WOLF_COLOR;
    this.ctx.beginPath();
    this.ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.stroke();
    this.ctx.save();
    this.ctx.beginPath();
    this.ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
    this.ctx.clip();
    this.ctx.fillStyle = 'rgba(0,0,0,0.22)';
    this.ctx.beginPath();
    this.ctx.ellipse(0, -5, 18, 6, 0, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.fillStyle = 'rgba(255,255,255,0.10)';
    this.ctx.beginPath();
    this.ctx.ellipse(0, 6, 13, 4.5, 0, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.restore();
    this.ctx.fillStyle = CONFIG.WOLF_COLOR;
    this.ctx.strokeStyle = '#1B2631';
    this.ctx.lineWidth = 1.5;
    for (const [tx, ty] of [[-11, -9], [-1, -11], [9, -10]]) {
      this.ctx.beginPath();
      this.ctx.moveTo(tx - 3, ty + 2);
      this.ctx.lineTo(tx, ty - 5);
      this.ctx.lineTo(tx + 3, ty + 2);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
    }
    this.ctx.strokeStyle = '#1B2631';
    this.ctx.lineWidth = 3;
    this.ctx.beginPath();
    this.ctx.arc(17, -2, 10, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.stroke();
    for (const [a, b, c, d, e, g] of [[13, -10, 14, -20, 20, -11], [20, -10, 25, -18, 26, -7]]) {
      this.ctx.beginPath();
      this.ctx.moveTo(a, b);
      this.ctx.lineTo(c, d);
      this.ctx.lineTo(e, g);
      this.ctx.fill();
      this.ctx.stroke();
    }
    this.ctx.lineWidth = 5;
    this.ctx.lineCap = 'round';
    this.ctx.beginPath();
    this.ctx.moveTo(-18, -2);
    this.ctx.quadraticCurveTo(-29, -12, -32, -4);
    this.ctx.stroke();
    this.ctx.strokeStyle = '#141C24';
    this.ctx.lineWidth = 5;
    this.ctx.beginPath();
    this.ctx.moveTo(-28, -8);
    this.ctx.quadraticCurveTo(-31, -9, -32, -4);
    this.ctx.stroke();
    this.ctx.lineCap = 'butt';
    this.ctx.fillStyle = '#10161D';
    this.ctx.beginPath();
    this.ctx.arc(26, -3, 2.2, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.fillStyle = '#ECEFF1';
    this.ctx.beginPath();
    this.ctx.moveTo(23, 2);
    this.ctx.lineTo(27.5, 2);
    this.ctx.lineTo(24.5, 7.5);
    this.ctx.closePath();
    this.ctx.fill();
    for (const y of [-5, 2]) {
      this.ctx.fillStyle = '#FF5252';
      this.ctx.beginPath();
      this.ctx.arc(23, y, 4, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.fillStyle = '#FFD6D6';
      this.ctx.beginPath();
      this.ctx.arc(24, y, 1.5, 0, Math.PI * 2);
      this.ctx.fill();
    }
    this.ctx.restore();
  }
  drawPlayer(player) {
    this.ctx.save();
    this.ctx.translate(-this.cameraX, -this.cameraY);
    this.shadow(player.x, player.y + 17, 17, 6);
    const [dx, dy] = ({ up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[player.facing] || [0, 1]);
    const px = player.x;
    const py = player.y;
    const sx = dx !== 0 ? dx : 1;
    const profile = dx !== 0;
    const front = dy > 0;
    const back = dy < 0;
    const moving = Math.abs(player.vx) + Math.abs(player.vy) > 0;
    const swing = moving ? Math.sin(this.frame * .35) * 3 : 0;
    const raises = [Math.max(0, swing), Math.max(0, -swing)];

    if (player.carriedTorch) {
      this.ctx.strokeStyle = '#6D4C41';
      this.ctx.lineWidth = 4;
      this.ctx.lineCap = 'round';
      this.ctx.beginPath();
      this.ctx.moveTo(px + sx * 12, py - 7);
      this.ctx.lineTo(px + sx * 25, py - 38);
      this.ctx.stroke();
      this.ctx.strokeStyle = '#8D6E63';
      this.ctx.lineWidth = 5.5;
      this.ctx.beginPath();
      this.ctx.moveTo(px + sx * 22.3, py - 31.5);
      this.ctx.lineTo(px + sx * 25, py - 38);
      this.ctx.stroke();
      this.ctx.strokeStyle = '#5D4037';
      this.ctx.lineWidth = 1.2;
      for (const t of [.83, .94]) {
        const hx = px + sx * (12 + 13 * t);
        const hy = py - 7 - 31 * t;
        this.ctx.beginPath();
        this.ctx.moveTo(hx - sx * 2.5, hy - 1.8);
        this.ctx.lineTo(hx + sx * 2.5, hy + 1.8);
        this.ctx.stroke();
      }
    }

    const legXs = profile ? [px - 6, px + 1] : [px - 7.5, px + 2];
    for (let i = 0; i < legXs.length; i++) {
      this.ctx.fillStyle = '#4E342E';
      this.ctx.strokeStyle = '#2E2019';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      this.ctx.rect(legXs[i], py + 7, 5.5, 9 - raises[i]);
      this.ctx.fill();
      this.ctx.stroke();
      this.ctx.fillStyle = '#2E2019';
      this.ctx.strokeStyle = '#1B1310';
      this.ctx.beginPath();
      this.ctx.ellipse(legXs[i] + 2.75, py + 16 - raises[i], 4.2, 2.4, 0, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();
      this.ctx.fillStyle = 'rgba(255,255,255,0.10)';
      this.ctx.beginPath();
      this.ctx.ellipse(legXs[i] + 1.5, py + 15.4 - raises[i], 1.8, .6, 0, 0, Math.PI * 2);
      this.ctx.fill();
    }

    const cloakPath = () => {
      this.ctx.beginPath();
      this.ctx.moveTo(px - 10, py - 5);
      this.ctx.lineTo(px + 10, py - 5);
      this.ctx.lineTo(px + 12.5, py + 9);
      this.ctx.lineTo(px + 5, py + 6.5);
      this.ctx.lineTo(px, py + 9);
      this.ctx.lineTo(px - 5, py + 6.5);
      this.ctx.lineTo(px - 12.5, py + 9);
      this.ctx.closePath();
    };
    cloakPath();
    this.ctx.fillStyle = CONFIG.PLAYER_COLOR;
    this.ctx.strokeStyle = '#6E1B10';
    this.ctx.lineWidth = 2;
    this.ctx.fill();
    this.ctx.stroke();
    this.ctx.save();
    cloakPath();
    this.ctx.clip();
    this.ctx.fillStyle = 'rgba(90,10,0,0.20)';
    this.ctx.fillRect(sx > 0 ? px - 14 : px, py - 7, 14, 18);
    this.ctx.restore();
    this.ctx.fillStyle = 'rgba(255,130,110,0.25)';
    this.ctx.beginPath();
    this.ctx.moveTo(px - sx * 8, py - 4);
    this.ctx.lineTo(px, py - 4);
    this.ctx.lineTo(px - sx * 1, py + 7);
    this.ctx.lineTo(px - sx * 8, py + 5);
    this.ctx.closePath();
    this.ctx.fill();
    this.ctx.fillStyle = '#5D4037';
    this.ctx.fillRect(px - 11, py + 2.5, 22, 3.5);
    this.ctx.fillStyle = '#E8C77A';
    this.ctx.fillRect(px - 1.5, py + 2.8, 3, 2.8);
    if (!back) {
      const pouchX = px - sx * 11 - 3;
      this.ctx.fillStyle = '#8D6E63';
      this.ctx.strokeStyle = '#5D4037';
      this.ctx.lineWidth = 1.2;
      this.ctx.fillRect(pouchX, py + 3.5, 6.5, 6.5);
      this.ctx.strokeRect(pouchX, py + 3.5, 6.5, 6.5);
      this.ctx.fillStyle = 'rgba(255,255,255,0.18)';
      this.ctx.fillRect(pouchX + 1, py + 4.5, 4.5, 1.2);
    }

    const drawArm = (shoulderX, shoulderY, handX, handY) => {
      this.ctx.strokeStyle = CONFIG.PLAYER_COLOR;
      this.ctx.lineWidth = 5.5;
      this.ctx.lineCap = 'round';
      this.ctx.beginPath();
      this.ctx.moveTo(shoulderX, shoulderY);
      this.ctx.lineTo(handX, handY);
      this.ctx.stroke();
      this.ctx.strokeStyle = 'rgba(255,150,125,0.35)';
      this.ctx.lineWidth = 1.2;
      this.ctx.beginPath();
      this.ctx.moveTo(shoulderX - sx, shoulderY - 1);
      this.ctx.lineTo(handX - sx, handY - 1);
      this.ctx.stroke();
      this.ctx.fillStyle = '#F5CBA7';
      this.ctx.strokeStyle = 'rgba(90,50,20,0.4)';
      this.ctx.lineWidth = .8;
      this.ctx.beginPath();
      this.ctx.arc(handX, handY, 3, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();
    };
    const freeHandY = player.swingCooldown > 0 ? py - 15 : py + 5;
    const freeHandX = px - sx * (player.swingCooldown > 0 ? 14 : 13);
    drawArm(px - sx * 9, py - 3, freeHandX, freeHandY);
    if (!player.carriedTorch) drawArm(px + sx * 9, py - 3, px + sx * 13, py + 5);

    if (back) {
      this.ctx.fillStyle = '#8D6E63';
      this.ctx.strokeStyle = '#54432F';
      this.ctx.lineWidth = 1.5;
      this.ctx.fillRect(px - 8, py - 12, 16, 5);
      this.ctx.strokeRect(px - 8, py - 12, 16, 5);
      this.ctx.beginPath();
      if (this.ctx.roundRect) this.ctx.roundRect(px - 8, py - 7, 16, 14, 3);
      else this.ctx.rect(px - 8, py - 7, 16, 14);
      this.ctx.fillStyle = '#7A6248';
      this.ctx.fill();
      this.ctx.stroke();
      this.ctx.beginPath();
      this.ctx.moveTo(px - 7, py - 2.5);
      this.ctx.lineTo(px + 7, py - 2.5);
      this.ctx.stroke();
    }

    this.ctx.fillStyle = CONFIG.PLAYER_COLOR;
    this.ctx.strokeStyle = '#6E1B10';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(px - sx * 8, py - 28);
    this.ctx.lineTo(px - sx * 19, py - 33);
    this.ctx.lineTo(px - sx * 5, py - 19);
    this.ctx.closePath();
    this.ctx.fill();
    this.ctx.stroke();
    this.ctx.beginPath();
    this.ctx.arc(px, py - 17, 13.5, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.stroke();
    this.ctx.fillStyle = 'rgba(255,135,115,0.25)';
    this.ctx.beginPath();
    this.ctx.arc(px - sx * 4, py - 21, 6.5, .9, 4.6);
    this.ctx.fill();
    this.ctx.fillStyle = 'rgba(92,12,8,0.28)';
    this.ctx.beginPath();
    this.ctx.moveTo(px + 2, py - 8);
    this.ctx.arc(px, py - 17, 13.5, .05 * Math.PI, .52 * Math.PI);
    this.ctx.lineTo(px + 2, py - 8);
    this.ctx.closePath();
    this.ctx.fill();

    if (!back) {
      const faceX = px + (profile ? sx * 2.5 : .5);
      this.ctx.fillStyle = '#F5CBA7';
      this.ctx.strokeStyle = 'rgba(110,27,16,0.35)';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      this.ctx.arc(faceX, py - 15, 9.5, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();
      this.ctx.strokeStyle = '#922B21';
      this.ctx.lineWidth = 2.5;
      this.ctx.beginPath();
      this.ctx.arc(faceX, py - 15, 9.5, 1.05 * Math.PI, 1.95 * Math.PI);
      this.ctx.stroke();
      const drawEye = (eyeX) => {
        this.ctx.fillStyle = '#26221F';
        this.ctx.beginPath();
        this.ctx.arc(eyeX, py - 15, 1.7, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.beginPath();
        this.ctx.arc(eyeX - .5, py - 15.5, .6, 0, Math.PI * 2);
        this.ctx.fill();
      };
      if (profile) {
        drawEye(px + sx * 6.5);
      } else {
        drawEye(px - 2.5);
        drawEye(px + 4.5);
        this.ctx.strokeStyle = '#8D5A3B';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.arc(px + 1, py - 10.5, 2, .15 * Math.PI, .85 * Math.PI);
        this.ctx.stroke();
        this.ctx.fillStyle = 'rgba(255,120,110,0.35)';
        for (const cheekX of [px - 5.5, px + 7.5]) {
          this.ctx.beginPath();
          this.ctx.ellipse(cheekX, py - 11, 1.9, 1.3, 0, 0, Math.PI * 2);
          this.ctx.fill();
        }
      }
    } else {
      this.ctx.strokeStyle = 'rgba(90,10,0,0.35)';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.arc(px, py - 17, 8.5, .1 * Math.PI, .9 * Math.PI);
      this.ctx.stroke();
    }

    if (player.carriedTorch) {
      drawArm(px + sx * 9, py - 3, px + sx * 17, py - 13);
      const flameX = px + sx * 26;
      const flameY = py - 42;
      for (const [scale, alpha] of [[1, .12], [.68, .18], [.38, .25]]) {
        const glow = this.ctx.createRadialGradient(flameX, flameY, 0, flameX, flameY, 13 * scale);
        glow.addColorStop(0, `rgba(255,190,70,${alpha})`);
        glow.addColorStop(1, 'rgba(255,90,0,0)');
        this.ctx.fillStyle = glow;
        this.ctx.beginPath();
        this.ctx.arc(flameX, flameY, 13 * scale, 0, Math.PI * 2);
        this.ctx.fill();
      }
      this.flame(flameX, py - 34, 13);
    }
    this.ctx.strokeStyle = 'rgba(255,190,120,0.40)';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.arc(px, py - 17, 14.5, -.45 * Math.PI, .1 * Math.PI);
    this.ctx.stroke();
    this.ctx.lineCap = 'butt';
    this.ctx.restore();
  }
  drawLighting(world, player, time, wolves, game) {
    const phase = this.getTimeOfDay(time).phase;
    if (phase === 'day') return;
    if (phase === 'dusk' || phase === 'dawn') {
      this.ctx.fillStyle = phase === 'dusk' ? 'rgba(255,110,40,.10)' : 'rgba(255,170,80,.12)';
      this.ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
    }
    const alpha = { dusk: .38, night: .85, dawn: .34 }[phase];
    const lightCtx = this.lightCtx;
    lightCtx.clearRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
    lightCtx.fillStyle = `rgba(5,8,18,${alpha})`;
    lightCtx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
    lightCtx.globalCompositeOperation = 'destination-out';
    const lightSources = world.getLightSources().map((light, i) => ({
      x: light.x - this.cameraX,
      y: light.y - this.cameraY,
      r: light.radius * (.7 + .3 * light.intensity) * (1 + .04 * Math.sin(this.frame * .19 + i * 2.1))
    }));
    lightSources.push({ x: player.x - this.cameraX, y: player.y - this.cameraY, r: 64 });
    for (const light of lightSources) {
      const gradient = lightCtx.createRadialGradient(light.x, light.y, light.r * .18, light.x, light.y, light.r);
      gradient.addColorStop(0, 'rgba(0,0,0,1)');
      gradient.addColorStop(.55, 'rgba(0,0,0,.82)');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = gradient;
      lightCtx.beginPath();
      lightCtx.arc(light.x, light.y, light.r, 0, Math.PI * 2);
      lightCtx.fill();
    }
    lightCtx.globalCompositeOperation = 'source-over';
    this.ctx.drawImage(this.lightCanvas, 0, 0);
    if (phase === 'dusk' || phase === 'dawn') {
      this.ctx.save();
      this.ctx.globalAlpha = 0.55;
    }
    const moonX = CONFIG.WIDTH - 300;
    const moonY = 84;
    const moonGlow = this.ctx.createRadialGradient(moonX, moonY, 0, moonX, moonY, 48);
    moonGlow.addColorStop(0, 'rgba(216,228,255,0.20)');
    moonGlow.addColorStop(1, 'rgba(216,228,255,0)');
    this.ctx.fillStyle = moonGlow;
    this.ctx.beginPath();
    this.ctx.arc(moonX, moonY, 48, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.fillStyle = '#E8EDF5';
    this.ctx.beginPath();
    this.ctx.arc(moonX, moonY, 26, 0, Math.PI * 2);
    this.ctx.fill();
    const daysSurvived = game?.daysSurvived ?? 0;
    if (daysSurvived === 0 || daysSurvived === 1) {
      this.ctx.fillStyle = '#0B1120';
      this.ctx.beginPath();
      this.ctx.arc(moonX + (daysSurvived === 0 ? 13 : 15), moonY + (daysSurvived === 0 ? -5 : 0), daysSurvived === 0 ? 23 : 24, 0, Math.PI * 2);
      this.ctx.fill();
    }
    if (phase === 'dusk' || phase === 'dawn') this.ctx.restore();

    if (phase === 'night') {
      for (let i = 0; i < 14; i++) {
        const t = this.frame * 0.011 + i * 2.399;
        const ox = Math.sin(t * 0.9 + i) * 185 + Math.sin(t * 2.3) * 24;
        const oy = Math.cos(t * 0.7 + i * 1.7) * 135 + Math.cos(t * 1.9) * 18;
        const sx = player.x - this.cameraX + ox;
        const sy = player.y - this.cameraY + oy - 12;
        const flicker = 0.4 + 0.3 * Math.sin(this.frame * 0.15 + i * 1.3);
        this.ctx.fillStyle = `rgba(255,236,160,${flicker * 0.35})`;
        this.ctx.beginPath();
        this.ctx.arc(sx, sy, 5, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.fillStyle = `rgba(255,244,190,${Math.min(1, flicker + 0.3)})`;
        this.ctx.beginPath();
        this.ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
        this.ctx.fill();
      }
      for (const wolf of (wolves?.wolves || [])) {
        const wx = wolf.x - this.cameraX;
        const wy = wolf.y - this.cameraY;
        if (lightSources.some(light => Math.hypot(wx - light.x, wy - light.y) < light.r)) continue;
        const h = wolf.heading ?? Math.PI;
        const hx = wx + Math.cos(h) * 21;
        const hy = wy + Math.sin(h) * 21;
        const px = -Math.sin(h);
        const py = Math.cos(h);
        for (const side of [-1, 1]) {
          const ex = hx + px * 5 * side + Math.cos(h) * 3;
          const ey = hy + py * 5 * side + Math.sin(h) * 3;
          this.ctx.fillStyle = 'rgba(255,64,40,0.22)';
          this.ctx.beginPath();
          this.ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
          this.ctx.fill();
          this.ctx.fillStyle = 'rgba(255,84,60,0.95)';
          this.ctx.beginPath();
          this.ctx.arc(ex, ey, 2.2, 0, Math.PI * 2);
          this.ctx.fill();
        }
      }
    }
  }
  drawHUD(player, time, wolves, game) {
    const phase = this.getTimeOfDay(time).phase;
    this.panel(10, 10, 220, 145);
    this.ctx.font = 'bold 14px monospace';
    for (const [y, value, max, color, label] of [
      [20, player.health, CONFIG.MAX_HEALTH, '#E74C3C', 'Health'],
      [50, player.hunger, CONFIG.MAX_HUNGER, '#F39C12', 'Hunger']
    ]) {
      this.ctx.fillStyle = '#1E150D';
      this.ctx.fillRect(20, y, 190, 20);
      this.ctx.fillStyle = color;
      this.ctx.fillRect(20, y, value / max * 190, 20);
      this.ctx.fillStyle = '#FFF';
      this.ctx.fillText(`${label}: ${Math.floor(value)}`, 25, y + 15);
    }
    this.ctx.fillStyle = '#1E150D';
    this.ctx.fillRect(20, 80, 190, 9);
    this.ctx.fillStyle = phase === 'day' ? '#F1C40F' : '#5DADE2';
    this.ctx.fillRect(20, 80, time * 190, 9);
    this.ctx.font = 'bold 13px monospace';
    this.ctx.fillStyle = '#FFF';
    this.ctx.fillText(phase.toUpperCase(), 20, 105);
    this.ctx.font = '12px monospace';
    this.ctx.fillStyle = '#F6D365';
    this.ctx.fillText(`Day ${(game?.daysSurvived ?? 0) + 1}`, 20, 124);
    this.ctx.fillStyle = '#FFF';
    this.ctx.fillText(`Survive ${game?.nightsTarget ?? 3} nights`, 20, 143);

    this.panel(CONFIG.WIDTH - 220, 10, 210, 105);
    this.ctx.fillStyle = '#FFF';
    this.ctx.font = 'bold 14px monospace';
    this.ctx.fillText('INVENTORY', CONFIG.WIDTH - 205, 31);
    this.ctx.font = '13px monospace';
    ['wood', 'stone', 'berries', 'fibre'].forEach((key, i) =>
      this.ctx.fillText(
        `${key[0].toUpperCase() + key.slice(1)}: ${player.inventory[key]}`,
        CONFIG.WIDTH - 205, 53 + i * 16
      )
    );
    this.panel(10, CONFIG.HEIGHT - 48, 155, 38);
    this.ctx.fillStyle = '#FFF';
    this.ctx.font = 'bold 14px monospace';
    this.ctx.fillText(`Wolves: ${wolves?.wolves?.length || 0}`, 22, CONFIG.HEIGHT - 24);

    if (this.showControls) {
      this.panel(CONFIG.WIDTH / 2 - 285, CONFIG.HEIGHT - 91, 570, 81);
      this.ctx.fillStyle = '#FFF';
      this.ctx.font = '12px monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(
        'WASD/Arrows: Move  |  E: Gather  |  Space: Attack  |  Q: Eat Berries',
        CONFIG.WIDTH / 2, CONFIG.HEIGHT - 69
      );
      this.ctx.fillText('1: Campfire  |  2: Torch  |  3: Wall  |  4: Spike Trap', CONFIG.WIDTH / 2, CONFIG.HEIGHT - 48);
      this.ctx.fillText('R: Restart  |  I: Toggle Help', CONFIG.WIDTH / 2, CONFIG.HEIGHT - 27);
      this.ctx.textAlign = 'left';
    }
    if (player.isDead || this.gameState === 'gameover') {
      this.drawEndOverlay('#E74C3C', 'GAME OVER', 'Press R to restart');
    }
    if (this.gameState === 'victory') {
      this.drawEndOverlay('#F4D03F', 'YOU SURVIVED 3 NIGHTS', 'Press R to play again');
    }
    if (this.gameState === 'title') {
      this.ctx.fillStyle = 'rgba(3,7,12,.9)';
      this.ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
      this.ctx.textAlign = 'center';
      this.ctx.fillStyle = '#F39C12';
      this.ctx.font = 'bold 64px monospace';
      this.ctx.fillText('EMBER ISLE', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 100);
      this.ctx.fillStyle = '#FFF';
      this.ctx.font = '24px monospace';
      this.ctx.fillText('A Survival Adventure', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 30);
      this.ctx.font = '18px monospace';
      this.ctx.fillText('Gather. Build. Survive the night.', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 + 20);
      this.ctx.fillText('Press SPACE to start', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 + 70);
      this.ctx.textAlign = 'left';
    }
  }
  drawEndOverlay(color,title,sub) {
    this.ctx.fillStyle='rgba(3,7,12,.84)';
    this.ctx.fillRect(0,0,CONFIG.WIDTH,CONFIG.HEIGHT);
    this.ctx.textAlign='center';
    this.ctx.fillStyle=color;
    this.ctx.font='bold 46px monospace';
    this.ctx.fillText(title,CONFIG.WIDTH/2,CONFIG.HEIGHT/2-35);
    this.ctx.fillStyle='#FFF';
    this.ctx.font='24px monospace';
    this.ctx.fillText(sub,CONFIG.WIDTH/2,CONFIG.HEIGHT/2+25);
    this.ctx.textAlign='left';
  }
}
