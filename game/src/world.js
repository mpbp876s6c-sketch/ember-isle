// World generation and management

import { CONFIG } from './config.js';

function mulberry32(seed) {
  let state = seed >>> 0;
  return function rand() {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class World {
  constructor(seed = CONFIG.SEED) {
    this.seed = seed;
    this.resources = [];
    this.campfires = [];
    this.walls = [];
    this.traps = [];
    this.torches = [];
    this.decorations = [];
    this.patches = [];
    this.generate();
  }
  
  generate() {
    const rand = mulberry32(this.seed);
    
    // Generate island shape (circle)
    const centerX = CONFIG.WORLD_SIZE / 2;
    const centerY = CONFIG.WORLD_SIZE / 2;
    const islandRadius = CONFIG.WORLD_SIZE * 0.4;
    
    // Generate trees
    for (let i = 0; i < CONFIG.RESOURCE_COUNTS.TREE; i++) {
      let x, y, attempts = 0;
      do {
        const angle = rand() * Math.PI * 2;
        const radius = rand() * islandRadius * 0.7;
        x = centerX + Math.cos(angle) * radius;
        y = centerY + Math.sin(angle) * radius;
        attempts++;
      } while (this.isTooClose(x, y, 80) && attempts < 100);
      
      if (attempts < 100) {
        this.resources.push({
          type: 'tree',
          x, y,
          size: 40 + rand() * 20,
          resources: 3
        });
      }
    }
    
    // Generate rocks
    for (let i = 0; i < CONFIG.RESOURCE_COUNTS.ROCK; i++) {
      let x, y, attempts = 0;
      do {
        const angle = rand() * Math.PI * 2;
        const radius = rand() * islandRadius * 0.8;
        x = centerX + Math.cos(angle) * radius;
        y = centerY + Math.sin(angle) * radius;
        attempts++;
      } while (this.isTooClose(x, y, 60) && attempts < 100);
      
      if (attempts < 100) {
        this.resources.push({
          type: 'rock',
          x, y,
          size: 30 + rand() * 15,
          resources: 2
        });
      }
    }
    
    // Generate bushes
    for (let i = 0; i < CONFIG.RESOURCE_COUNTS.BUSH; i++) {
      let x, y, attempts = 0;
      do {
        const angle = rand() * Math.PI * 2;
        const radius = rand() * islandRadius * 0.9;
        x = centerX + Math.cos(angle) * radius;
        y = centerY + Math.sin(angle) * radius;
        attempts++;
      } while (this.isTooClose(x, y, 40) && attempts < 100);
      
      if (attempts < 100) {
        this.resources.push({
          type: 'bush',
          x, y,
          size: 25 + rand() * 10,
          resources: 2
        });
      }
    }

    // Decorations intentionally come after resources so their random calls do
    // not alter the established resource layout for a seed.
    for (const [type, count, minSize, sizeRange] of [
      ['tuft', 130, 5, 5],
      ['flower', 36, 3, 3],
      ['pebble', 44, 3, 5]
    ]) {
      for (let i = 0; i < count; i++) {
        const angle = rand() * Math.PI * 2;
        const radius = Math.sqrt(rand()) * islandRadius * 0.97;
        this.decorations.push({
          type,
          x: centerX + Math.cos(angle) * radius,
          y: centerY + Math.sin(angle) * radius,
          size: minSize + rand() * sizeRange
        });
      }
    }

    this.patches = Array.from({ length: 24 }, () => {
      const angle = rand() * Math.PI * 2;
      const radius = Math.sqrt(rand()) * islandRadius * 0.95;
      return {
        x: centerX + Math.cos(angle) * radius,
        y: centerY + Math.sin(angle) * radius,
        r: 60 + rand() * 110,
        tone: rand() < 0.5 ? 0 : 1
      };
    });
  }
  
  isTooClose(x, y, minDist) {
    for (const resource of this.resources) {
      const dx = resource.x - x;
      const dy = resource.y - y;
      if (Math.hypot(dx, dy) < minDist) {
        return true;
      }
    }
    return false;
  }
  
  getResourceAt(x, y, radius = CONFIG.PLAYER_SIZE) {
    for (let i = 0; i < this.resources.length; i++) {
      const resource = this.resources[i];
      if (resource.resources <= 0) continue;
      const dx = resource.x - x;
      const dy = resource.y - y;
      const distance = Math.hypot(dx, dy);
      
      if (distance < radius + resource.size / 2) {
        return { resource, index: i };
      }
    }
    return null;
  }
  
  gatherResource(index) {
    const resource = this.resources[index];
    resource.resources--;
    if (resource.resources <= 0) {
      if (resource.type === 'bush') {
        resource.regrow = 2400;
      } else {
        this.resources.splice(index, 1);
      }
    }
    return resource.type;
  }
  
  addCampfire(x, y) {
    this.campfires.push({
      x, y,
      fuel: CONFIG.CAMPFIRE_FUEL_TIME,
      size: CONFIG.CAMPFIRE_SIZE
    });
  }
  
  addWall(x, y) {
    this.walls.push({ x, y, size: CONFIG.TILE_SIZE });
  }

  addTrap(x, y) {
    this.traps.push({ x, y, size: 30 });
  }
  
  addTorch(x, y) {
    this.torches.push({
      x, y,
      fuel: CONFIG.TORCH_FUEL_TIME,
      carried: false
    });
  }
  
  update() {
    for (const resource of this.resources) {
      if (resource.type === 'bush' && resource.resources === 0 && resource.regrow > 0) {
        resource.regrow--;
        if (resource.regrow === 0) resource.resources = 2;
      }
    }

    // Update campfire fuel
    for (const campfire of this.campfires) {
      if (campfire.fuel > 0) {
        campfire.fuel--;
      }
    }
    
    // Update torch fuel
    for (let i = this.torches.length - 1; i >= 0; i--) {
      const torch = this.torches[i];
      if (torch.fuel > 0) {
        torch.fuel--;
      }
      if (torch.fuel <= 0) {
        this.torches.splice(i, 1);
      }
    }
  }
  
  getLightSources() {
    const sources = [];
    
    for (const campfire of this.campfires) {
      if (campfire.fuel > 0) {
        sources.push({
          x: campfire.x,
          y: campfire.y,
          radius: CONFIG.CAMPFIRE_LIGHT_RADIUS,
          intensity: campfire.fuel / CONFIG.CAMPFIRE_FUEL_TIME
        });
      }
    }
    
    for (const torch of this.torches) {
      if (torch.fuel > 0) {
        sources.push({
          x: torch.x,
          y: torch.y,
          radius: CONFIG.TORCH_LIGHT_RADIUS,
          intensity: torch.fuel / CONFIG.TORCH_FUEL_TIME
        });
      }
    }
    
    return sources;
  }
}
