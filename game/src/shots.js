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
  
  switch (shotName) {
    case 'day':
      world.addCampfire(centerX, centerY);
      world.addWall(centerX - 110, centerY);
      world.addWall(centerX + 110, centerY);
      player.x = centerX + 64;
      player.y = centerY + 58;
      player.facing = 'down';
      stageWolf(centerX + 330, centerY - 170, Math.PI * 0.8);
      return { world, player, wolves, time: 0.18 };
      
    case 'craft':
      player.x = centerX;
      player.y = centerY;
      player.facing = 'right';
      player.inventory = { wood: 2, stone: 1, berries: 2, fibre: 1 };
      world.addCampfire(centerX + 76, centerY + 10);
      world.addWall(centerX - 76, centerY - 6);
      world.addTorch(player.x, player.y);
      world.torches[0].carried = true;
      player.carriedTorch = world.torches[0];
      return { world, player, wolves, time: 0.39 };
      
    case 'night':
      player.x = centerX + 88;
      player.y = centerY;
      player.facing = 'left';
      world.addCampfire(centerX, centerY);
      [[315, -95], [-300, 35], [-75, -320]].forEach(([dx, dy]) => {
        stageWolf(player.x + dx, player.y + dy, Math.atan2(-dy, -dx));
      });
      return { world, player, wolves, time: 0.62 };
      
    case 'dawn':
      const campX = centerX + 600;
      const campY = centerY + 360;
      player.x = campX;
      player.y = campY;
      player.facing = 'right';
      player.health = 70;
      player.hunger = 39;
      world.addCampfire(campX - 76, campY - 8);
      world.campfires[0].fuel = 400;
      stageWolf(player.x + 380, player.y + 220, Math.atan2(-220, -380));
      return { world, player, wolves, time: 0.93 };
      
    default:
      return { world, player, wolves, time: 0.18 };
  }
}
