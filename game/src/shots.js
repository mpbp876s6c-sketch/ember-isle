// Screenshot state setup

import { CONFIG } from './config.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Wolves } from './wolves.js';

export function setupShot(shotName, seed) {
  const world = new World(seed || CONFIG.SEED);
  const player = new Player();
  const wolves = new Wolves();
  
  // Common setup
  player.inventory = {
    wood: 5,
    stone: 4,
    berries: 3,
    fibre: 6
  };
  
  // Position player near center
  player.x = CONFIG.WORLD_SIZE / 2 + 100;
  player.y = CONFIG.WORLD_SIZE / 2;
  
  switch (shotName) {
    case 'day':
      // Midday, player gathering wood near trees
      player.x = CONFIG.WORLD_SIZE / 2 + 150;
      player.y = CONFIG.WORLD_SIZE / 2 - 100;
      // Add a campfire nearby
      world.addCampfire(CONFIG.WORLD_SIZE / 2, CONFIG.WORLD_SIZE / 2);
      // Add some walls
      world.addWall(CONFIG.WORLD_SIZE / 2 - 100, CONFIG.WORLD_SIZE / 2);
      world.addWall(CONFIG.WORLD_SIZE / 2 + 100, CONFIG.WORLD_SIZE / 2);
      return { world, player, wolves, time: 0.25 }; // Midday
      
    case 'craft':
      // Dusk, campfire built, inventory open
      player.x = CONFIG.WORLD_SIZE / 2;
      player.y = CONFIG.WORLD_SIZE / 2;
      // Add campfire with player nearby
      world.addCampfire(CONFIG.WORLD_SIZE / 2 + 80, CONFIG.WORLD_SIZE / 2);
      // Add torch
      world.addTorch(CONFIG.WORLD_SIZE / 2 - 80, CONFIG.WORLD_SIZE / 2);
      // Add more resources
      return { world, player, wolves, time: 0.65 }; // Dusk
      
    case 'night':
      // Night, wolves approaching, campfire lit
      player.x = CONFIG.WORLD_SIZE / 2;
      player.y = CONFIG.WORLD_SIZE / 2;
      // Add campfire
      world.addCampfire(CONFIG.WORLD_SIZE / 2, CONFIG.WORLD_SIZE / 2);
      // Add wolves
      for (let i = 0; i < 3; i++) {
        wolves.spawnWolf(player, world);
        // Position wolves around player
        const angle = (i / 3) * Math.PI * 2;
        const distance = 200;
        wolves.wolves[i].x = player.x + Math.cos(angle) * distance;
        wolves.wolves[i].y = player.y + Math.sin(angle) * distance;
      }
      return { world, player, wolves, time: 0.85 }; // Night
      
    case 'dawn':
      // Morning after surviving the night
      player.x = CONFIG.WORLD_SIZE / 2;
      player.y = CONFIG.WORLD_SIZE / 2;
      player.health = 70;
      player.hunger = 40;
      // Campfire almost out
      world.addCampfire(CONFIG.WORLD_SIZE / 2, CONFIG.WORLD_SIZE / 2);
      world.campfires[0].fuel = 500;
      // One wolf remaining in distance
      wolves.spawnWolf(player, world);
      wolves.wolves[0].x = player.x + 300;
      wolves.wolves[0].y = player.y + 200;
      return { world, player, wolves, time: 0.1 }; // Dawn
      
    default:
      return { world, player, wolves, time: 0.25 };
  }
}
