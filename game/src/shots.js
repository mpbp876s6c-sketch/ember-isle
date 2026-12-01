// Screenshot state setup

import { CONFIG } from './config.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Wolves } from './wolves.js';

export function setupShot(shotName, seed) {
  const world = new World(seed ?? CONFIG.SEED);
  const player = new Player();
  const wolves = new Wolves();
  
  // Common setup
  player.inventory = {
    wood: 5,
    stone: 4,
    berries: 3,
    fibre: 6
  };
  
  const centerX = CONFIG.WORLD_SIZE / 2;
  const centerY = CONFIG.WORLD_SIZE / 2;
  const stageWolf = (x, y, heading = Math.PI) => {
    wolves.spawnWolf(player, world);
    const wolf = wolves.wolves[wolves.wolves.length - 1];
    Object.assign(wolf, { x, y, vx: 0, vy: 0, heading });
  };
  const ringWalls = (cx, cy, gapIndex = 2) => {
    for (let i = 0; i < 8; i++) {
      if (i === gapIndex) continue;
      const a = i * Math.PI / 4;
      world.addWall(cx + Math.cos(a) * 92, cy + Math.sin(a) * 92);
    }
  };
  
  switch (shotName) {
    case 'day':
      const dayCampX = centerX + 600, dayCampY = centerY - 360;
      world.addCampfire(dayCampX, dayCampY);
      ringWalls(dayCampX, dayCampY);
      world.addTorch(dayCampX - 58, dayCampY + 38);
      world.addTorch(dayCampX + 62, dayCampY - 30);
      world.addTrap(dayCampX + 30, dayCampY + 150);
      world.addTrap(dayCampX - 120, dayCampY + 120);
      player.x = dayCampX + 46; player.y = dayCampY + 40; player.facing = 'down';
      stageWolf(dayCampX + 400, dayCampY - 120, Math.atan2(120, -400));
      return { world, player, wolves, time: 0.18 };
      
    case 'craft':
      world.addCampfire(centerX + 30, centerY - 6);
      ringWalls(centerX, centerY);
      world.addTorch(centerX - 64, centerY + 44);
      player.x = centerX - 30; player.y = centerY + 28; player.facing = 'right';
      player.inventory = { wood: 2, stone: 1, berries: 2, fibre: 1 };
      const held = { x: player.x, y: player.y, fuel: CONFIG.TORCH_FUEL_TIME, carried: true };
      world.torches.push(held);
      player.carriedTorch = held;
      return { world, player, wolves, time: 0.39 };
      
    case 'night':
      world.addCampfire(centerX, centerY);
      ringWalls(centerX, centerY);
      world.addTorch(centerX - 64, centerY + 28);
      world.addTorch(centerX + 64, centerY - 28);
      world.addTrap(centerX + 150, centerY + 30);
      world.addTrap(centerX - 140, centerY - 70);
      world.addTrap(centerX + 30, centerY - 152);
      world.addTrap(centerX - 60, centerY + 145);
      world.addTrap(centerX + 128, centerY + 96);
      player.x = centerX + 50; player.y = centerY + 14; player.facing = 'left';
      const nightWolves = [[268, -60], [-252, -128], [-96, -286], [196, 168], [-288, 96], [120, 30]];
      for (const [dx, dy] of nightWolves) {
        stageWolf(player.x + dx, player.y + dy, Math.atan2(-dy, -dx));
      }
      return { world, player, wolves, time: 0.62 };
      
    case 'dawn':
      const dawnCampX = centerX + 600, dawnCampY = centerY + 360;
      world.addCampfire(dawnCampX - 60, dawnCampY - 6);
      world.campfires[0].fuel = 400;
      ringWalls(dawnCampX, dawnCampY);
      world.addTorch(dawnCampX + 58, dawnCampY + 30);
      world.torches[world.torches.length - 1].fuel = 300;
      player.x = dawnCampX; player.y = dawnCampY; player.facing = 'right';
      player.health = 70; player.hunger = 39;
      stageWolf(player.x + 380, player.y + 220, Math.atan2(220, 380));
      return { world, player, wolves, time: 0.93 };
      
    default:
      return { world, player, wolves, time: 0.18 };
  }
}
