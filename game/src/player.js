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
    this.isDead = false;
  }
  
  update(input, world, wolves) {
    if (this.isDead) return;
    
    // Movement
    this.vx = 0;
    this.vy = 0;
    
    if (input.keys.w || input.keys.ArrowUp) this.vy = -CONFIG.PLAYER_SPEED;
    if (input.keys.s || input.keys.ArrowDown) this.vy = CONFIG.PLAYER_SPEED;
    if (input.keys.a || input.keys.ArrowLeft) this.vx = -CONFIG.PLAYER_SPEED;
    if (input.keys.d || input.keys.ArrowRight) this.vx = CONFIG.PLAYER_SPEED;
    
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
    
    for (const wolf of wolves) {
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
    
    // Eat berries
    if (input.keys.q && this.inventory.berries > 0) {
      this.inventory.berries--;
      this.hunger = Math.min(CONFIG.MAX_HUNGER, this.hunger + CONFIG.BERRY_HEAL);
    }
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
      
      // Deduct resources
      this.inventory.wood -= costs.wood;
      this.inventory.stone -= (costs.stone || 0);
      this.inventory.fibre -= (costs.fibre || 0);
      
      // Create item
      switch (type) {
        case 'CAMPFIRE':
          world.addCampfire(this.x, this.y);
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
          world.addWall(this.x, this.y);
          break;
      }
      return true;
    }
    return false;
  }
  
  attack(wolves) {
    for (let i = wolves.length - 1; i >= 0; i--) {
      const wolf = wolves[i];
      const dx = wolf.x - this.x;
      const dy = wolf.y - this.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance < CONFIG.PLAYER_SIZE + CONFIG.WOLF_SIZE) {
        wolves.splice(i, 1);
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
    this.isDead = false;
  }
}
