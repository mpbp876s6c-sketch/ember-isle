// Rendering system - FIXED VERSION

import { CONFIG } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cameraX = 0;
    this.cameraY = 0;
    this.cameraScale = 1;
    this.showInventory = false;
    this.showControls = true;
    this.gameState = 'title'; // title, playing, gameover
  }
  
  resize() {
    this.canvas.width = CONFIG.WIDTH;
    this.canvas.height = CONFIG.HEIGHT;
  }
  
  snapCamera(player) {
    this.cameraX = Math.max(0, Math.min(CONFIG.WORLD_SIZE - CONFIG.WIDTH, player.x - CONFIG.WIDTH / 2));
    this.cameraY = Math.max(0, Math.min(CONFIG.WORLD_SIZE - CONFIG.HEIGHT, player.y - CONFIG.HEIGHT / 2));
  }

  updateCamera(player) {
    const targetX = player.x - CONFIG.WIDTH / 2;
    const targetY = player.y - CONFIG.HEIGHT / 2;
    
    this.cameraX += (targetX - this.cameraX) * 0.1;
    this.cameraY += (targetY - this.cameraY) * 0.1;
    
    this.cameraX = Math.max(0, Math.min(CONFIG.WORLD_SIZE - CONFIG.WIDTH, this.cameraX));
    this.cameraY = Math.max(0, Math.min(CONFIG.WORLD_SIZE - CONFIG.HEIGHT, this.cameraY));
  }
  
  getTimeOfDay(time) {
    if (time < CONFIG.DAY_DURATION) {
      return { phase: 'day', blend: time / CONFIG.DAY_DURATION };
    } else if (time < CONFIG.DAY_DURATION + CONFIG.DUSK_DURATION) {
      return { phase: 'dusk', blend: (time - CONFIG.DAY_DURATION) / CONFIG.DUSK_DURATION };
    } else if (time < CONFIG.DAY_DURATION + CONFIG.DUSK_DURATION + CONFIG.NIGHT_DURATION) {
      return { phase: 'night', blend: (time - CONFIG.DAY_DURATION - CONFIG.DUSK_DURATION) / CONFIG.NIGHT_DURATION };
    } else {
      return { phase: 'dawn', blend: (time - CONFIG.DAY_DURATION - CONFIG.DUSK_DURATION - CONFIG.NIGHT_DURATION) / CONFIG.DAWN_DURATION };
    }
  }
  
  getSkyColor(timeOfDay) {
    switch (timeOfDay.phase) {
      case 'day':
        return CONFIG.DAY_SKY;
      case 'dusk':
        return this.blendColors(CONFIG.DAY_SKY, CONFIG.DUSK_SKY, timeOfDay.blend);
      case 'night':
        return timeOfDay.blend < 0.2
          ? this.blendColors(CONFIG.DUSK_SKY, CONFIG.NIGHT_SKY, timeOfDay.blend / 0.2)
          : CONFIG.NIGHT_SKY;
      case 'dawn':
        return this.blendColors(CONFIG.NIGHT_SKY, CONFIG.DAWN_SKY, timeOfDay.blend);
    }
    return CONFIG.DAY_SKY;
  }
  
  blendColors(color1, color2, t) {
    const r1 = parseInt(color1.slice(1, 3), 16);
    const g1 = parseInt(color1.slice(3, 5), 16);
    const b1 = parseInt(color1.slice(5, 7), 16);
    
    const r2 = parseInt(color2.slice(1, 3), 16);
    const g2 = parseInt(color2.slice(3, 5), 16);
    const b2 = parseInt(color2.slice(5, 7), 16);
    
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }
  
  drawWorld(world, time, wolves) {
    const timeOfDay = this.getTimeOfDay(time);
    const skyColor = this.getSkyColor(timeOfDay);
    const isNight = timeOfDay.phase === 'night' || timeOfDay.phase === 'dusk' || timeOfDay.phase === 'dawn';
    
    this.ctx.fillStyle = skyColor;
    this.ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
    
    this.ctx.save();
    this.ctx.translate(-this.cameraX, -this.cameraY);
    
    const centerX = CONFIG.WORLD_SIZE / 2;
    const centerY = CONFIG.WORLD_SIZE / 2;
    const islandRadius = CONFIG.WORLD_SIZE * 0.4;
    
    this.ctx.fillStyle = CONFIG.SAND_COLOR;
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, islandRadius * 1.1, 0, Math.PI * 2);
    this.ctx.fill();
    
    this.ctx.fillStyle = CONFIG.GRASS_COLOR;
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, islandRadius, 0, Math.PI * 2);
    this.ctx.fill();
    
    this.ctx.fillStyle = CONFIG.WATER_COLOR;
    this.ctx.fillRect(0, 0, CONFIG.WORLD_SIZE, CONFIG.WORLD_SIZE);
    this.ctx.fillStyle = CONFIG.GRASS_COLOR;
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, islandRadius, 0, Math.PI * 2);
    this.ctx.fill();
    
    this.ctx.fillStyle = '#8B7355';
    for (const wall of world.walls) {
      this.ctx.fillRect(
        wall.x - wall.size / 2,
        wall.y - wall.size / 2,
        wall.size,
        wall.size
      );
      this.ctx.strokeStyle = '#654321';
      this.ctx.lineWidth = 2;
      this.ctx.strokeRect(
        wall.x - wall.size / 2,
        wall.y - wall.size / 2,
        wall.size,
        wall.size
      );
    }
    
    for (const resource of world.resources) {
      switch (resource.type) {
        case 'tree':
          this.ctx.fillStyle = CONFIG.TREE_COLOR;
          this.ctx.beginPath();
          this.ctx.arc(resource.x, resource.y, resource.size / 2, 0, Math.PI * 2);
          this.ctx.fill();
          
          this.ctx.fillStyle = '#8B4513';
          this.ctx.fillRect(
            resource.x - 8,
            resource.y + resource.size / 4,
            16,
            resource.size / 2
          );
          break;
          
        case 'rock':
          this.ctx.fillStyle = CONFIG.ROCK_COLOR;
          this.ctx.beginPath();
          this.ctx.arc(resource.x, resource.y, resource.size / 2, 0, Math.PI * 2);
          this.ctx.fill();
          
          this.ctx.fillStyle = '#95A5A6';
          this.ctx.beginPath();
          this.ctx.arc(resource.x - resource.size / 4, resource.y - resource.size / 4, resource.size / 6, 0, Math.PI * 2);
          this.ctx.fill();
          break;
          
        case 'bush':
          this.ctx.fillStyle = CONFIG.BUSH_COLOR;
          this.ctx.beginPath();
          this.ctx.arc(resource.x, resource.y, resource.size / 2, 0, Math.PI * 2);
          this.ctx.fill();
          
          this.ctx.fillStyle = '#E74C3C';
          for (let i = 0; i < 4; i++) {
            const angle = (i / 4) * Math.PI * 2;
            this.ctx.beginPath();
            this.ctx.arc(
              resource.x + Math.cos(angle) * resource.size / 3,
              resource.y + Math.sin(angle) * resource.size / 3,
              resource.size / 8,
              0,
              Math.PI * 2
            );
            this.ctx.fill();
          }
          break;
      }
    }
    
    for (const campfire of world.campfires) {
      this.ctx.fillStyle = '#7D6608';
      this.ctx.beginPath();
      this.ctx.arc(campfire.x, campfire.y, campfire.size / 3, 0, Math.PI * 2);
      this.ctx.fill();
      
      if (campfire.fuel > 0) {
        const flameSize = campfire.size / 2 * (campfire.fuel / CONFIG.CAMPFIRE_FUEL_TIME);
        const gradient = this.ctx.createRadialGradient(
          campfire.x, campfire.y, 0,
          campfire.x, campfire.y, flameSize
        );
        gradient.addColorStop(0, '#FFA500');
        gradient.addColorStop(0.5, '#FF4500');
        gradient.addColorStop(1, 'transparent');
        
        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(campfire.x, campfire.y, flameSize, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }
    
    for (const torch of world.torches) {
      if (torch.fuel > 0) {
        const flameSize = 15 * (torch.fuel / CONFIG.TORCH_FUEL_TIME);
        const gradient = this.ctx.createRadialGradient(
          torch.x, torch.y, 0,
          torch.x, torch.y, flameSize
        );
        gradient.addColorStop(0, '#FFFF00');
        gradient.addColorStop(0.7, '#FFA500');
        gradient.addColorStop(1, 'transparent');
        
        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(torch.x, torch.y, flameSize, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }
    
    // Draw wolves from Wolves instance
    if (wolves && wolves.wolves) {
      for (const wolf of wolves.wolves) {
        this.ctx.fillStyle = CONFIG.WOLF_COLOR;
        this.ctx.beginPath();
        this.ctx.arc(wolf.x, wolf.y, CONFIG.WOLF_SIZE / 2, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.fillStyle = '#FF0000';
        this.ctx.beginPath();
        this.ctx.arc(wolf.x - 8, wolf.y - 5, 3, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.arc(wolf.x + 8, wolf.y - 5, 3, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }
    
    this.ctx.restore();
  }
  
  drawPlayer(player) {
    this.ctx.save();
    this.ctx.translate(-this.cameraX, -this.cameraY);
    
    this.ctx.fillStyle = CONFIG.PLAYER_COLOR;
    this.ctx.beginPath();
    this.ctx.arc(player.x, player.y, CONFIG.PLAYER_SIZE / 2, 0, Math.PI * 2);
    this.ctx.fill();
    
    this.ctx.fillStyle = '#FFFFFF';
    this.ctx.beginPath();
    this.ctx.arc(player.x, player.y - CONFIG.PLAYER_SIZE / 4, CONFIG.PLAYER_SIZE / 6, 0, Math.PI * 2);
    this.ctx.fill();
    
    this.ctx.restore();
  }
  
  drawHUD(player, time, wolves) {
    const timeOfDay = this.getTimeOfDay(time);
    const isNight = timeOfDay.phase === 'night';
    
    if (isNight) {
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      this.ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
    }
    
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    this.ctx.fillRect(10, 10, 200, 120);
    this.ctx.strokeStyle = '#555';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(10, 10, 200, 120);
    
    this.ctx.fillStyle = '#333';
    this.ctx.fillRect(20, 20, 180, 20);
    this.ctx.fillStyle = player.health > 30 ? '#E74C3C' : '#FF0000';
    this.ctx.fillRect(20, 20, (player.health / CONFIG.MAX_HEALTH) * 180, 20);
    this.ctx.fillStyle = '#FFF';
    this.ctx.font = '14px monospace';
    this.ctx.fillText(`Health: ${Math.floor(player.health)}`, 25, 35);
    
    this.ctx.fillStyle = '#333';
    this.ctx.fillRect(20, 50, 180, 20);
    this.ctx.fillStyle = player.hunger > 30 ? '#F39C12' : '#FFA500';
    this.ctx.fillRect(20, 50, (player.hunger / CONFIG.MAX_HUNGER) * 180, 20);
    this.ctx.fillStyle = '#FFF';
    this.ctx.fillText(`Hunger: ${Math.floor(player.hunger)}`, 25, 65);
    
    this.ctx.fillStyle = '#333';
    this.ctx.fillRect(20, 80, 180, 10);
    this.ctx.fillStyle = timeOfDay.phase === 'day' ? '#F1C40F' : '#3498DB';
    this.ctx.fillRect(20, 80, time * 180, 10);
    this.ctx.fillStyle = '#FFF';
    this.ctx.font = '12px monospace';
    this.ctx.fillText(`${timeOfDay.phase.toUpperCase()}`, 25, 95);
    
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    this.ctx.fillRect(CONFIG.WIDTH - 210, 10, 200, 100);
    this.ctx.strokeStyle = '#555';
    this.ctx.strokeRect(CONFIG.WIDTH - 210, 10, 200, 100);
    
    this.ctx.fillStyle = '#FFF';
    this.ctx.font = '14px monospace';
    this.ctx.fillText('INVENTORY', CONFIG.WIDTH - 200, 30);
    this.ctx.font = '12px monospace';
    this.ctx.fillText(`Wood: ${player.inventory.wood}`, CONFIG.WIDTH - 200, 50);
    this.ctx.fillText(`Stone: ${player.inventory.stone}`, CONFIG.WIDTH - 200, 65);
    this.ctx.fillText(`Berries: ${player.inventory.berries}`, CONFIG.WIDTH - 200, 80);
    this.ctx.fillText(`Fibre: ${player.inventory.fibre}`, CONFIG.WIDTH - 200, 95);
    
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    this.ctx.fillRect(10, CONFIG.HEIGHT - 50, 150, 40);
    this.ctx.fillStyle = '#FFF';
    this.ctx.font = '14px monospace';
    const wolfCount = wolves && wolves.wolves ? wolves.wolves.length : 0;
    this.ctx.fillText(`Wolves: ${wolfCount}`, 20, CONFIG.HEIGHT - 30);
    
    if (this.showControls) {
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      this.ctx.fillRect(CONFIG.WIDTH / 2 - 250, CONFIG.HEIGHT - 100, 500, 90);
      this.ctx.fillStyle = '#FFF';
      this.ctx.font = '12px monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('WASD/Arrows: Move | E: Gather | Space: Attack | Q: Eat Berries', CONFIG.WIDTH / 2, CONFIG.HEIGHT - 80);
      this.ctx.fillText('1: Campfire (3 wood, 2 stone) | 2: Torch (1 wood, 2 fibre) | 3: Wall (5 wood, 3 stone)', CONFIG.WIDTH / 2, CONFIG.HEIGHT - 60);
      this.ctx.fillText('R: Restart | I: Toggle Inventory', CONFIG.WIDTH / 2, CONFIG.HEIGHT - 40);
      this.ctx.textAlign = 'left';
    }
    
    if (player.isDead) {
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
      this.ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
      this.ctx.fillStyle = '#E74C3C';
      this.ctx.font = '48px monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('GAME OVER', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 50);
      this.ctx.fillStyle = '#FFF';
      this.ctx.font = '24px monospace';
      this.ctx.fillText('Press R to restart', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 + 20);
      this.ctx.textAlign = 'left';
    }
    
    if (this.gameState === 'title') {
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
      this.ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
      this.ctx.fillStyle = '#F39C12';
      this.ctx.font = '64px monospace';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('EMBER ISLE', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 100);
      this.ctx.fillStyle = '#FFF';
      this.ctx.font = '24px monospace';
      this.ctx.fillText('A Survival Adventure', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 30);
      this.ctx.font = '18px monospace';
      this.ctx.fillText('Gather resources. Craft tools. Survive the night.', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 + 20);
      this.ctx.fillText('Press SPACE to start', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 + 70);
      this.ctx.textAlign = 'left';
    }
  }
}
