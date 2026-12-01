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
    this.ctx.fillStyle='rgba(0,0,0,.16)';
    this.ctx.beginPath();
    this.ctx.ellipse(x,y+ry*.7,rx,ry,0,0,Math.PI*2);
    this.ctx.fill();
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
  flame(x, y, r) {
    const gradient = this.ctx.createRadialGradient(x, y, 1, x, y, r);
    gradient.addColorStop(0, '#FFF176');
    gradient.addColorStop(.45, '#FFB300');
    gradient.addColorStop(1, 'rgba(255,82,0,0)');
    this.ctx.fillStyle = gradient;
    this.ctx.beginPath();
    this.ctx.arc(x, y, r, 0, Math.PI * 2);
    this.ctx.fill();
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
    this.ctx.fillStyle = CONFIG.GRASS_COLOR;
    this.ctx.beginPath();
    this.ctx.arc(center, center, radius, 0, Math.PI * 2);
    this.ctx.fill();
    for (const patch of (world.patches || [])) {
      this.ctx.fillStyle = patch.tone === 0 ? 'rgba(0,64,24,0.05)' : 'rgba(255,255,214,0.028)';
      this.ctx.beginPath();
      this.ctx.ellipse(patch.x, patch.y, patch.r, patch.r * 0.62, 0, 0, Math.PI * 2);
      this.ctx.fill();
    }
    this.drawDecorations(world.decorations || []);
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
  drawDecorations(decorations) {
    for (const decoration of decorations) {
      if (decoration.type === 'tuft') {
        this.ctx.strokeStyle = '#1E9B52';
        this.ctx.lineWidth = 1.5;
        for (const offset of [-.55, 0, .55]) {
          this.ctx.beginPath();
          this.ctx.moveTo(decoration.x, decoration.y + 2);
          this.ctx.lineTo(decoration.x + offset * decoration.size, decoration.y - decoration.size);
          this.ctx.stroke();
        }
      } else if (decoration.type === 'flower') {
        this.ctx.fillStyle = '#FFF4F6';
        for (const [x, y] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) {
          this.ctx.beginPath();
          this.ctx.arc(decoration.x + x, decoration.y + y, decoration.size * .42, 0, Math.PI * 2);
          this.ctx.fill();
        }
        this.ctx.fillStyle = '#F8BBD0';
        this.ctx.fillRect(decoration.x - 1, decoration.y - 1, 2, 2);
      } else {
        this.ctx.fillStyle = '#8D9A94';
        this.ctx.beginPath();
        this.ctx.ellipse(decoration.x, decoration.y, decoration.size, decoration.size * .55, .3, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }
  }
  drawResource(resource) {
    if (resource.type === 'bush' && resource.resources === 0) {
      this.shadow(resource.x, resource.y + 5, 13, 5);
      this.ctx.fillStyle = '#795548';
      this.ctx.fillRect(resource.x - 7, resource.y - 2, 14, 13);
      this.ctx.strokeStyle = '#2E7D32';
      this.ctx.lineWidth = 2;
      for (const offset of [-4, 4]) {
        this.ctx.beginPath();
        this.ctx.moveTo(resource.x + offset, resource.y);
        this.ctx.lineTo(resource.x + offset * 1.5, resource.y - 8);
        this.ctx.stroke();
      }
      return;
    }
    this.shadow(resource.x, resource.y + resource.size * .28, resource.size * .48, resource.size * .16);
    if (resource.type === 'tree') {
      this.ctx.fillStyle = '#8B4513';
      this.ctx.fillRect(resource.x - 7, resource.y + 4, 14, resource.size * .58);
      this.ctx.fillStyle = CONFIG.TREE_COLOR;
      this.ctx.strokeStyle = '#176B3A';
      this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.arc(resource.x, resource.y, resource.size / 2, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();
      this.ctx.fillStyle = 'rgba(255,255,255,0.16)';
      this.ctx.beginPath();
      this.ctx.arc(resource.x - resource.size / 6, resource.y - resource.size / 6, resource.size / 4.5, 0, Math.PI * 2);
      this.ctx.fill();
    } else if (resource.type === 'rock') {
      this.ctx.fillStyle = CONFIG.ROCK_COLOR;
      this.ctx.strokeStyle = '#596568';
      this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.ellipse(resource.x, resource.y, resource.size / 2, resource.size * .4, -.2, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();
      this.ctx.fillStyle = '#AAB7B8';
      this.ctx.beginPath();
      this.ctx.ellipse(
        resource.x - resource.size / 6, resource.y - resource.size / 8,
        resource.size / 7, resource.size / 10, -.2, 0, Math.PI * 2
      );
      this.ctx.fill();
    } else {
      this.ctx.fillStyle = CONFIG.BUSH_COLOR;
      this.ctx.strokeStyle = '#6C3483';
      this.ctx.lineWidth = 3;
      this.ctx.beginPath();
      this.ctx.arc(resource.x, resource.y, resource.size / 2, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();
      this.ctx.fillStyle = '#FF6B6B';
      for (let i = 0; i < 4; i++) {
        const angle = i * Math.PI / 2;
        this.ctx.beginPath();
        this.ctx.arc(
          resource.x + Math.cos(angle) * resource.size / 3,
          resource.y + Math.sin(angle) * resource.size / 3,
          3, 0, Math.PI * 2
        );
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
    }
    this.ctx.fillStyle = '#5D4935';
    this.ctx.fillRect(x - 3, wall.y - 5, wall.size + 6, 10);
  }
  drawTrap(trap) {
    this.shadow(trap.x, trap.y + 6, 16, 5);
    this.ctx.fillStyle = '#4E342E';
    this.ctx.beginPath();
    this.ctx.arc(trap.x, trap.y, 13, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.fillStyle = '#B0BEC5';
    this.ctx.strokeStyle = '#607D8B';
    this.ctx.lineWidth = 1;
    for (const [ox, oy] of [[-9, 3], [-4, -4], [1, 4], [6, -3], [10, 3]]) {
      this.ctx.beginPath();
      this.ctx.moveTo(trap.x + ox - 3, trap.y + oy + 4);
      this.ctx.lineTo(trap.x + ox, trap.y + oy - 6);
      this.ctx.lineTo(trap.x + ox + 3, trap.y + oy + 4);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();
    }
  }
  drawCampfire(campfire) {
    this.shadow(campfire.x, campfire.y + 12, 29, 8);
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      this.ctx.fillStyle = i % 2 ? '#7F8C8D' : '#95A5A6';
      this.ctx.beginPath();
      this.ctx.arc(campfire.x + Math.cos(angle) * 19, campfire.y + Math.sin(angle) * 12, 6, 0, Math.PI * 2);
      this.ctx.fill();
    }
    this.ctx.strokeStyle = '#6D3F22';
    this.ctx.lineWidth = 8;
    for (const angle of [-.55, .55]) {
      this.ctx.beginPath();
      this.ctx.moveTo(campfire.x - Math.cos(angle) * 17, campfire.y - Math.sin(angle) * 17);
      this.ctx.lineTo(campfire.x + Math.cos(angle) * 17, campfire.y + Math.sin(angle) * 17);
      this.ctx.stroke();
    }
    if (campfire.fuel <= 0) return;
    const size = (18.5 + 3.5 * Math.sin(this.frame * .31 + campfire.x))
      * (.6 + .4 * Math.min(1, campfire.fuel / CONFIG.CAMPFIRE_FUEL_TIME));
    const gradient = this.ctx.createRadialGradient(campfire.x, campfire.y - 6, 1, campfire.x, campfire.y - 4, size);
    gradient.addColorStop(0, '#FFF59D');
    gradient.addColorStop(.35, '#FFD54F');
    gradient.addColorStop(.72, '#FF7A21');
    gradient.addColorStop(1, 'rgba(255,69,0,0)');
    this.ctx.fillStyle = gradient;
    this.ctx.beginPath();
    this.ctx.arc(campfire.x, campfire.y - 5, size, 0, Math.PI * 2);
    this.ctx.fill();
  }
  drawTorch(x,y,fuel) {
    if(fuel<=0)return;
    this.ctx.strokeStyle='#6D4C41';
    this.ctx.lineWidth=5;
    this.ctx.beginPath();
    this.ctx.moveTo(x,y+11);
    this.ctx.lineTo(x,y-12);
    this.ctx.stroke();
    this.flame(x, y - 15, 13);
  }
  drawWolf(wolf) {
    this.shadow(wolf.x, wolf.y + 7, 24, 7);
    this.ctx.save();
    this.ctx.translate(wolf.x, wolf.y);
    this.ctx.rotate(wolf.heading ?? Math.PI);
    this.ctx.strokeStyle = '#1B2631';
    this.ctx.lineWidth = 3;
    this.ctx.fillStyle = CONFIG.WOLF_COLOR;
    this.ctx.beginPath();
    this.ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.stroke();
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
    this.ctx.beginPath();
    this.ctx.moveTo(-18, -2);
    this.ctx.quadraticCurveTo(-29, -12, -32, -4);
    this.ctx.stroke();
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
    this.shadow(player.x, player.y + 10, 18, 6);
    const [dx, dy] = ({ up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[player.facing] || [0, 1]);
    this.ctx.strokeStyle = '#5D4037';
    this.ctx.lineWidth = 6;
    this.ctx.beginPath();
    this.ctx.arc(player.x - dx * 5, player.y - dy * 5, 14, -1, 1);
    this.ctx.stroke();
    this.ctx.fillStyle = '#8D6E63';
    this.ctx.strokeStyle = '#5D4037';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.arc(player.x - dx * 11, player.y - dy * 11, 9, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.stroke();
    this.ctx.fillStyle = CONFIG.PLAYER_COLOR;
    this.ctx.strokeStyle = '#4A150E';
    this.ctx.lineWidth = 4;
    this.ctx.beginPath();
    this.ctx.arc(player.x, player.y, 15, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.stroke();
    this.ctx.fillStyle = '#F5CBA7';
    this.ctx.beginPath();
    this.ctx.arc(player.x + dx * 5, player.y + dy * 5, 8, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.fillStyle = '#3E2723';
    this.ctx.beginPath();
    this.ctx.moveTo(player.x + dx * 25, player.y + dy * 25);
    this.ctx.lineTo(player.x + dx * 14 - dy * 6, player.y + dy * 14 + dx * 6);
    this.ctx.lineTo(player.x + dx * 14 + dy * 6, player.y + dy * 14 - dx * 6);
    this.ctx.closePath();
    this.ctx.fill();
    if (player.carriedTorch) {
      const x = player.x + dx * 34;
      const y = player.y + dy * 34;
      this.ctx.strokeStyle = '#6D4C41';
      this.ctx.lineWidth = 5;
      this.ctx.beginPath();
      this.ctx.moveTo(player.x + dx * 12, player.y + dy * 12);
      this.ctx.lineTo(x, y);
      this.ctx.stroke();
      this.flame(x, y, 14);
    }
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
