// Player character

import { CONFIG } from './config.js';

export class Player {
  constructor() {
    this.x = CONFIG.WORLD_SIZE / 2;
    this.y = CONFIG.WORLD_SIZE / 2;
    this.vx = 0;
    this.vy = 0;
    this.health = CONFIG.MAX_HEALTH;
    this.hunger = CONFIG.MAX_HUNGER;
    this.inventory = {
      wood: 0,
      stone: 0,
      berries: 0,
      fibre: 0
    };
    this.carriedTorch = null;
    this.attackCooldown = 0;
    this.swingCooldown = 0;
    this.eatCooldown = 0;
    this.facing = 'down';
    this.isDead = false;
  }
  
  update(input, world, wolves, isNight) {
    if (this.isDead) return;
    
    // Movement
    this.vx = 0;
    this.vy = 0;
    
    if (input.keys.w || input.keys.arrowup) this.vy = -CONFIG.PLAYER_SPEED;
    if (input.keys.s || input.keys.arrowdown) this.vy = CONFIG.PLAYER_SPEED;
    if (input.keys.a || input.keys.arrowleft) this.vx = -CONFIG.PLAYER_SPEED;
    if (input.keys.d || input.keys.arrowright) this.vx = CONFIG.PLAYER_SPEED;

    if (this.vx !== 0 || this.vy !== 0) {
      if (Math.abs(this.vx) > Math.abs(this.vy)) {
        this.facing = this.vx > 0 ? 'right' : 'left';
      } else {
        this.facing = this.vy > 0 ? 'down' : 'up';
      }
    }
    
    // Normalize diagonal movement
    if (this.vx !== 0 && this.vy !== 0) {
      this.vx *= 0.7071;
      this.vy *= 0.7071;
    }
    
    // Check collision with walls
    const newX = this.x + this.vx;
    const newY = this.y + this.vy;
    
    let canMoveX = true;
    let canMoveY = true;
    
    for (const wall of world.walls) {
      const dx = wall.x - newX;
      const dy = wall.y - this.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance < CONFIG.PLAYER_SIZE / 2 + wall.size / 2) {
        canMoveX = false;
      }
      
      const dx2 = wall.x - this.x;
      const dy2 = wall.y - newY;
      const distance2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
      if (distance2 < CONFIG.PLAYER_SIZE / 2 + wall.size / 2) {
        canMoveY = false;
      }
    }
    
    this.x = canMoveX ? newX : this.x;
    this.y = canMoveY ? newY : this.y;
    
    // Keep within world bounds
    this.x = Math.max(CONFIG.PLAYER_SIZE / 2, Math.min(CONFIG.WORLD_SIZE - CONFIG.PLAYER_SIZE / 2, this.x));
    this.y = Math.max(CONFIG.PLAYER_SIZE / 2, Math.min(CONFIG.WORLD_SIZE - CONFIG.PLAYER_SIZE / 2, this.y));
    
    // Update carried torch position
    if (this.carriedTorch) {
      this.carriedTorch.x = this.x;
      this.carriedTorch.y = this.y;
    }
    
    // Hunger drain
    this.hunger -= CONFIG.HUNGER_DRAIN_RATE;
    if (this.hunger < 0) this.hunger = 0;
    
    // Health drain from starvation
    if (this.hunger <= 0) {
      this.health -= CONFIG.HEALTH_DRAIN_RATE;
    }
    
    // Check for wolf attacks
    if (this.attackCooldown > 0) {
      this.attackCooldown--;
    }
    if (this.swingCooldown > 0) {
      this.swingCooldown--;
    }
    if (this.eatCooldown > 0) {
      this.eatCooldown--;
    }
    
    for (const wolf of isNight ? wolves : []) {
      const dx = wolf.x - this.x;
      const dy = wolf.y - this.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance < CONFIG.PLAYER_SIZE / 2 + CONFIG.WOLF_SIZE / 2) {
        if (this.attackCooldown === 0) {
          this.health -= CONFIG.WOLF_DAMAGE;
          this.attackCooldown = CONFIG.WOLF_ATTACK_COOLDOWN;
        }
      }
    }
    
    // Check death
    if (this.health <= 0) {
      this.health = 0;
      this.isDead = true;
    }
    
    if (this.carriedTorch && this.carriedTorch.fuel <= 0) {
      this.carriedTorch = null;
    }
  }

  eatBerry() {
    if (this.eatCooldown > 0 || this.inventory.berries <= 0 || this.isDead) return false;
    this.inventory.berries--;
    this.hunger = Math.min(CONFIG.MAX_HUNGER, this.hunger + CONFIG.BERRY_HUNGER);
    this.health = Math.min(CONFIG.MAX_HEALTH, this.health + CONFIG.BERRY_HEALTH);
    this.eatCooldown = 15;
    return true;
  }
  
  gather(world) {
    const resource = world.getResourceAt(this.x, this.y);
    if (resource) {
      const type = world.gatherResource(resource.index);
      switch (type) {
        case 'tree':
          this.inventory.wood++;
          this.inventory.fibre += Math.floor(Math.random() * 2);
          break;
        case 'rock':
          this.inventory.stone++;
          break;
        case 'bush':
          this.inventory.berries++;
          this.inventory.fibre += Math.floor(Math.random() * 2);
          break;
      }
      return true;
    }
    return false;
  }
  
  craft(type, world) {
    const costs = CONFIG.CRAFT_COSTS[type];
    
    // Check if player has enough resources
    if (this.inventory.wood >= costs.wood && 
        this.inventory.stone >= (costs.stone || 0) &&
        this.inventory.fibre >= (costs.fibre || 0)) {
      
      const directions = {
        up: { x: 0, y: -1 },
        down: { x: 0, y: 1 },
        left: { x: -1, y: 0 },
        right: { x: 1, y: 0 }
      };
      const direction = directions[this.facing];
      let placementDistance = 56;
      let placementX = this.x + direction.x * placementDistance;
      let placementY = this.y + direction.y * placementDistance;

      if (type !== 'TORCH') {
        const isPlacementValid = () => {
          if (placementX < 48 || placementX > CONFIG.WORLD_SIZE - 48 ||
              placementY < 48 || placementY > CONFIG.WORLD_SIZE - 48) {
            return false;
          }
          if (world.walls.some(wall => Math.hypot(placementX - wall.x, placementY - wall.y) < 52)) {
            return false;
          }
          if (world.campfires.some(campfire => Math.hypot(placementX - campfire.x, placementY - campfire.y) < 48)) {
            return false;
          }
          return !world.resources.some(resource =>
            Math.hypot(placementX - resource.x, placementY - resource.y) < resource.size / 2 + 24
          );
        };

        let nudges = 0;
        while (!isPlacementValid() && nudges < 4) {
          placementDistance += 10;
          placementX = this.x + direction.x * placementDistance;
          placementY = this.y + direction.y * placementDistance;
          nudges++;
        }
        if (!isPlacementValid()) return false;
      }

      // Deduct resources only after finding a valid placement point.
      this.inventory.wood -= costs.wood;
      this.inventory.stone -= (costs.stone || 0);
      this.inventory.fibre -= (costs.fibre || 0);

      switch (type) {
        case 'CAMPFIRE':
          world.addCampfire(placementX, placementY);
          break;
        case 'TORCH':
          const torch = {
            x: this.x,
            y: this.y,
            fuel: CONFIG.TORCH_FUEL_TIME,
            carried: true
          };
          world.torches.push(torch);
          this.carriedTorch = torch;
          break;
        case 'WALL':
          world.addWall(placementX, placementY);
          break;
      }
      return true;
    }
    return false;
  }
  
  attack(wolves) {
    if (this.swingCooldown > 0) return false;

    for (let i = wolves.length - 1; i >= 0; i--) {
      const wolf = wolves[i];
      const dx = wolf.x - this.x;
      const dy = wolf.y - this.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance < CONFIG.PLAYER_SIZE + CONFIG.WOLF_SIZE) {
        wolves.splice(i, 1);
        this.swingCooldown = 18;
        return true;
      }
    }
    return false;
  }
  
  reset() {
    this.x = CONFIG.WORLD_SIZE / 2;
    this.y = CONFIG.WORLD_SIZE / 2;
    this.health = CONFIG.MAX_HEALTH;
    this.hunger = CONFIG.MAX_HUNGER;
    this.inventory = { wood: 0, stone: 0, berries: 0, fibre: 0 };
    this.carriedTorch = null;
    this.attackCooldown = 0;
    this.swingCooldown = 0;
    this.eatCooldown = 0;
    this.facing = 'down';
    this.isDead = false;
  }
}
