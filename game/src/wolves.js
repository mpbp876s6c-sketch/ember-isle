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
    
    const lightSources = world.getLightSources();

    for (const wolf of this.wolves) {
      this.updateWolf(wolf, player, world, isNight, timeOfDay, lightSources);
    }
    
    // Remove wolves that are too far away during day
    if (!isNight) {
      this.wolves = this.wolves.filter(wolf => {
        const dx = wolf.x - player.x;
        const dy = wolf.y - player.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance <= 600;
      });
    }
  }
  
  spawnWolf(player, world) {
    // Spawn wolf at edge of island
    const angle = Math.random() * Math.PI * 2;
    const distance = 1000 + Math.random() * 150;
    const centerX = CONFIG.WORLD_SIZE / 2;
    const centerY = CONFIG.WORLD_SIZE / 2;
    
    this.wolves.push({
      x: centerX + Math.cos(angle) * distance,
      y: centerY + Math.sin(angle) * distance,
      vx: 0,
      vy: 0,
      targetX: player.x,
      targetY: player.y,
      fleeTimer: 0,
      heading: Math.PI
    });
  }
  
  updateWolf(wolf, player, world, isNight, timeOfDay, lightSources) {
    if (!isNight) {
      let dx = wolf.x - player.x;
      let dy = wolf.y - player.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance < 0.001) {
        dx = 1;
        dy = 0;
      }
      const safeDistance = distance < 0.001 ? 1 : distance;
      wolf.vx = (dx / safeDistance) * CONFIG.WOLF_SPEED;
      wolf.vy = (dy / safeDistance) * CONFIG.WOLF_SPEED;
      wolf.heading = Math.atan2(wolf.vy, wolf.vx);
      wolf.x += wolf.vx;
      wolf.y += wolf.vy;
      wolf.x = Math.max(CONFIG.WOLF_SIZE / 2, Math.min(CONFIG.WORLD_SIZE - CONFIG.WOLF_SIZE / 2, wolf.x));
      wolf.y = Math.max(CONFIG.WOLF_SIZE / 2, Math.min(CONFIG.WORLD_SIZE - CONFIG.WOLF_SIZE / 2, wolf.y));
      return;
    }

    // Check if wolf is scared of light
    // Fear radius is the lit core the player sees: light.radius scaled by the same fuel factor the renderer uses (flicker aside).
    let scared = false;
    let scaredDirectionX = 0;
    let scaredDirectionY = 0;
    
    for (const light of lightSources) {
      const dx = wolf.x - light.x;
      const dy = wolf.y - light.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const fearRadius = light.radius * (0.7 + 0.3 * light.intensity);
      
      if (distance < fearRadius) {
        scared = true;
        // Move away from light
        const strength = (fearRadius - distance) / fearRadius;
        if (distance < 0.001) {
          scaredDirectionX += strength;
        } else {
          scaredDirectionX += (dx / distance) * strength;
          scaredDirectionY += (dy / distance) * strength;
        }
      }
    }
    
    if (scared && wolf.fleeTimer <= 0) {
      // Flee from light
      const fleeLength = Math.sqrt(scaredDirectionX * scaredDirectionX + scaredDirectionY * scaredDirectionY);
      const fleeX = fleeLength < 0.001 ? 1 : scaredDirectionX;
      const fleeY = fleeLength < 0.001 ? 0 : scaredDirectionY;
      const safeFleeLength = fleeLength < 0.001 ? 1 : fleeLength;
      wolf.vx = (fleeX / safeFleeLength) * CONFIG.WOLF_SPEED * 1.5;
      wolf.vy = (fleeY / safeFleeLength) * CONFIG.WOLF_SPEED * 1.5;
      wolf.fleeTimer = 60; // Flee for 1 second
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
      
      if (distance < 800) { // Chase range
        // Move toward player
        const chaseX = distance < 0.001 ? 1 : dx;
        const chaseY = distance < 0.001 ? 0 : dy;
        const safeDistance = distance < 0.001 ? 1 : distance;
        wolf.vx = (chaseX / safeDistance) * CONFIG.WOLF_SPEED;
        wolf.vy = (chaseY / safeDistance) * CONFIG.WOLF_SPEED;
        wolf.targetX = player.x;
        wolf.targetY = player.y;
      } else {
        // Wander
        if (Math.random() < 0.02 || (wolf.vx === 0 && wolf.vy === 0)) {
          const angle = Math.random() * Math.PI * 2;
          const speed = CONFIG.WOLF_SPEED * 0.5;
          const playerX = distance < 0.001 ? 1 : dx / distance;
          const playerY = distance < 0.001 ? 0 : dy / distance;
          const wanderX = Math.cos(angle) + playerX;
          const wanderY = Math.sin(angle) + playerY;
          const wanderLength = Math.sqrt(wanderX * wanderX + wanderY * wanderY);
          const safeWanderX = wanderLength < 0.001 ? 1 : wanderX;
          const safeWanderY = wanderLength < 0.001 ? 0 : wanderY;
          const safeWanderLength = wanderLength < 0.001 ? 1 : wanderLength;
          wolf.vx = (safeWanderX / safeWanderLength) * speed;
          wolf.vy = (safeWanderY / safeWanderLength) * speed;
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
    if (Math.hypot(wolf.vx, wolf.vy) > 0.01) {
      wolf.heading = Math.atan2(wolf.vy, wolf.vx);
    }
    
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
        const pushX = distance < 0.001 ? 1 : dx;
        const pushY = distance < 0.001 ? 0 : dy;
        const safeDistance = distance < 0.001 ? 1 : distance;
        wolf.x -= (pushX / safeDistance) * pushStrength;
        wolf.y -= (pushY / safeDistance) * pushStrength;
      }
    }
  }
}
