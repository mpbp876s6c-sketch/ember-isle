// Game configuration constants

export const CONFIG = {
  // Canvas
  WIDTH: 1280,
  HEIGHT: 720,
  
  // World
  WORLD_SIZE: 3000,
  TILE_SIZE: 64,
  SEED: 12345,
  
  // Day/Night cycle (90 seconds total)
  DAY_LENGTH: 5400, // frames at 60 FPS
  DAY_DURATION: 0.35, // portion of cycle that is day
  DUSK_DURATION: 0.075, // portion of cycle that is dusk
  NIGHT_DURATION: 0.45, // portion of cycle that is night
  DAWN_DURATION: 0.125, // portion of cycle that is dawn
  
  // Colors
  DAY_SKY: '#87CEEB',
  DUSK_SKY: '#FFA07A',
  NIGHT_SKY: '#0A0E1A',
  DAWN_SKY: '#FFB347',
  SAND_COLOR: '#F4D03F',
  GRASS_COLOR: '#2ECC71',
  WATER_COLOR: '#3498DB',
  TREE_COLOR: '#27AE60',
  ROCK_COLOR: '#7F8C8D',
  BUSH_COLOR: '#9B59B6',
  
  // Player
  PLAYER_SIZE: 32,
  PLAYER_SPEED: 4,
  PLAYER_COLOR: '#E74C3C',
  
  // Health & Hunger
  MAX_HEALTH: 100,
  MAX_HUNGER: 100,
  HUNGER_DRAIN_RATE: 0.02, // per frame
  HEALTH_DRAIN_RATE: 0.1, // when hunger is 0
  BERRY_HEAL: 25,
  
  // Wolves
  WOLF_SIZE: 28,
  WOLF_SPEED: 2.5,
  WOLF_COLOR: '#34495E',
  WOLF_SPAWN_CHANCE: 0.005, // per frame at night
  MAX_WOLVES: 8,
  WOLF_DAMAGE: 10,
  WOLF_ATTACK_COOLDOWN: 30, // frames
  
  // Resources
  RESOURCE_COUNTS: {
    TREE: 25,
    ROCK: 20,
    BUSH: 15
  },
  
  // Crafting costs
  CRAFT_COSTS: {
    CAMPFIRE: { wood: 3, stone: 2 },
    TORCH: { wood: 1, fibre: 2 },
    WALL: { wood: 5, stone: 3 }
  },
  
  // Campfire
  CAMPFIRE_SIZE: 48,
  CAMPFIRE_LIGHT_RADIUS: 200,
  CAMPFIRE_FUEL_TIME: 6000, // frames
  
  // Torch
  TORCH_LIGHT_RADIUS: 120,
  TORCH_FUEL_TIME: 3000,
  
  // Inventory
  INVENTORY_SLOTS: 4,
  
  // Audio
  AUDIO_VOLUME: 0.3
};
