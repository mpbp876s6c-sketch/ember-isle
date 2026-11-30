// Wolves AI and management

import { CONFIG } from './config.js';

export class Wolves {
  constructor() {
    this.wolves = [];
  }
  
  update(player, world, isNight, timeOfDay) {
    // Spawn wolves at night
    if (isNight && this.wolves.length < CONFIG.MAX_WOLVES) {
      if (Math.random() < CONFIG.WOLF_SPAWN_CHANCE) {
        this.spawnWolf(player, world);
      }
    }
    
    // Update each wolf
    for (const wolf of this.wolves) {
      this.updateWolf(wolf, player, world, timeOfDay);
    }
    
    // Remove wolves that are too far away during day
    if (!isNight) {
      this.wolves = this.wolves.filter(wolf => {
        const dx = wolf.x - player.x;
        const dy = wolf.y - player.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < CONFIG.WORLD_SIZE * 0.6;
      });
    }
  }
  
  spawnWolf(player, world) {
    // Spawn wolf at edge of island
    const angle = Math.random() * Math.PI * 2;
    const distance = CONFIG.WORLD_SIZE * 0.45;
    const centerX = CONFIG.WORLD_SIZE / 2;
    const centerY = CONFIG.WORLD_SIZE / 2;
    
    this.wolves.push({
      x: centerX + Math.cos(angle) * distance,
      y: centerY + Math.sin(angle) * distance,
      vx: 0,
      vy: 0,
      targetX: player.x,
      targetY: player.y,
      fleeTimer: 0
    });
  }
  
  updateWolf(wolf, player, world, timeOfDay) {
    // Get light sources
    const lightSources = world.getLightSources();
    
    // Check if wolf is scared of light
    let scared = false;
    let scaredDirectionX = 0;
    let scaredDirectionY = 0;
    
    for (const light of lightSources) {
      const dx = wolf.x - light.x;
      const dy = wolf.y - light.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance < light.radius * 1.5) {
        scared = true;
        // Move away from light
        const strength = (light.radius * 1.5 - distance) / (light.radius * 1.5);
        scaredDirectionX += (dx / distance) * strength;
        scaredDirectionY += (dy / distance) * strength;
      }
    }
    
    if (scared && wolf.fleeTimer <= 0) {
      // Flee from light
      const fleeLength = Math.sqrt(scaredDirectionX * scaredDirectionX + scaredDirectionY * scaredDirectionY);
      if (fleeLength > 0) {
        wolf.vx = (scaredDirectionX / fleeLength) * CONFIG.WOLF_SPEED * 1.5;
        wolf.vy = (scaredDirectionY / fleeLength) * CONFIG.WOLF_SPEED * 1.5;
        wolf.fleeTimer = 60; // Flee for 1 second
      }
    } else if (wolf.fleeTimer > 0) {
      // Continue fleeing
      wolf.fleeTimer--;
      if (wolf.fleeTimer <= 0) {
        // Reset to normal behavior
        wolf.vx = 0;
        wolf.vy = 0;
      }
    } else {
      // Normal behavior: chase player or wander
      const dx = player.x - wolf.x;
      const dy = player.y - wolf.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance < 500) { // Chase range
        // Move toward player
        wolf.vx = (dx / distance) * CONFIG.WOLF_SPEED;
        wolf.vy = (dy / distance) * CONFIG.WOLF_SPEED;
        wolf.targetX = player.x;
        wolf.targetY = player.y;
      } else {
        // Wander
        if (Math.random() < 0.02 || (wolf.vx === 0 && wolf.vy === 0)) {
          const angle = Math.random() * Math.PI * 2;
          const speed = CONFIG.WOLF_SPEED * 0.5;
          wolf.vx = Math.cos(angle) * speed;
          wolf.vy = Math.sin(angle) * speed;
          wolf.targetX = wolf.x + Math.cos(angle) * 100;
          wolf.targetY = wolf.y + Math.sin(angle) * 100;
        }
        
        // Check if reached target or stuck
        const targetDx = wolf.targetX - wolf.x;
        const targetDy = wolf.targetY - wolf.y;
        const targetDistance = Math.sqrt(targetDx * targetDx + targetDy * targetDy);
        
        if (targetDistance < 10) {
          wolf.vx = 0;
          wolf.vy = 0;
        }
      }
    }
    
    // Update position
    wolf.x += wolf.vx;
    wolf.y += wolf.vy;
    
    // Keep within world bounds
    wolf.x = Math.max(CONFIG.WOLF_SIZE / 2, Math.min(CONFIG.WORLD_SIZE - CONFIG.WOLF_SIZE / 2, wolf.x));
    wolf.y = Math.max(CONFIG.WOLF_SIZE / 2, Math.min(CONFIG.WORLD_SIZE - CONFIG.WOLF_SIZE / 2, wolf.y));
    
    // Avoid obstacles
    for (const wall of world.walls) {
      const dx = wall.x - wolf.x;
      const dy = wall.y - wolf.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance < CONFIG.WOLF_SIZE / 2 + wall.size / 2) {
        // Push away from wall
        const pushStrength = 2;
        wolf.x -= (dx / distance) * pushStrength;
        wolf.y -= (dy / distance) * pushStrength;
      }
    }
  }
}
