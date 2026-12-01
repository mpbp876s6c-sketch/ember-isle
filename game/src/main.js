// Main game module

import { CONFIG } from './config.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Wolves } from './wolves.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { AudioSystem } from './audio.js';
import { setupShot } from './shots.js';
import { Announcer } from './announce.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.renderer = new Renderer(this.canvas);
    this.input = new Input(this.canvas);
    this.audio = new AudioSystem();
    
    this.world = null;
    this.player = null;
    this.wolves = null;
    
    this.time = 0; // 0-1 through day/night cycle
    this.frameCount = 0;
    this.nextAmbientStep = 0;
    this.lastTime = 0;
    this.accumulator = 0;
    this.fixedStep = 1000 / 60;
    this.daysSurvived = 0;
    this.nightsTarget = 3;
    this.running = true;
    this.isShot = false;
    this.statusEl = document.getElementById('status');
    this.lastPhase = null;
    this.lastState = null;
    this.announcer = new Announcer();
    this.starvingWarned = false;
    
    this.setupFromURL();
    this.init();
    this.resize();
    this.animate(0);
    
    window.addEventListener('resize', () => this.resize());
  }
  
  setupFromURL() {
    const urlParams = new URLSearchParams(window.location.search);
    const shotName = urlParams.get('shot');
    const parsed = parseInt(urlParams.get('seed'));
    const seed = Number.isNaN(parsed) ? CONFIG.SEED : parsed;
    
    if (shotName) {
      // Setup for screenshot
      const { world, player, wolves, time } = setupShot(shotName, seed);
      this.world = world;
      this.player = player;
      this.wolves = wolves;
      this.time = time;
      this.isShot = true;
      this.renderer.gameState = 'playing';
      this.renderer.snapCamera(player);
      this.renderer.showControls = false;
    } else {
      // Normal game setup
      this.world = new World();
      this.player = new Player();
      this.wolves = new Wolves();
      this.time = 0.25; // Start at midday
    }
  }
  
  init() {
    this.renderer.resize();
    
    // Start game on space press
    window.addEventListener('keydown', (e) => {
      if (e.key === ' ' && this.renderer.gameState === 'title') {
        this.renderer.gameState = 'playing';
      }
    });
  }
  
  resize() {
    this.renderer.resize();
  }
  
  animate(timestamp) {
    if (!this.lastTime) this.lastTime = timestamp;
    const deltaTime = timestamp - this.lastTime;
    this.lastTime = timestamp;
    
    if (this.running) {
      this.accumulator += deltaTime;
      let steps = 0;
      while (this.accumulator >= this.fixedStep && steps < 5) {
        this.update(this.fixedStep);
        this.accumulator -= this.fixedStep;
        steps++;
      }
      if (steps === 5 && this.accumulator >= this.fixedStep) {
        this.accumulator %= this.fixedStep;
      }
      this.render();
    }
    
    requestAnimationFrame((ts) => this.animate(ts));
  }
  
  update(deltaTime) {
    if (this.isShot) {
      this.input.update();
      return;
    }
    if (this.input.isKeyJustPressed('r')) {
      this.resetRun();
      this.input.update();
      return;
    }

    if (this.renderer.gameState !== 'playing') {
      this.input.update();
      return;
    }
    
    // Update time (90 second day/night cycle)
    const previousPhase = this.renderer.getTimeOfDay(this.time).phase;
    this.time += deltaTime / (90000); // 90 seconds at 60 FPS = 5400 frames
    if (this.time >= 1) this.time %= 1;
    const timeOfDay = this.renderer.getTimeOfDay(this.time);
    if (previousPhase === 'night' && timeOfDay.phase === 'dawn') {
      this.daysSurvived++;
      if (this.daysSurvived >= this.nightsTarget) {
        this.renderer.gameState = 'victory';
        this.input.update();
        return;
      }
    }
    
    // Update world
    this.world.update();
    
    // Update wolves
    const isNight = timeOfDay.phase === 'night';
    this.wolves.update(this.player, this.world, isNight, this.time);
    
    // Update player
    const healthBefore = this.player.health;
    this.player.update(this.input, this.world, this.wolves.wolves, isNight);
    if (healthBefore - this.player.health >= CONFIG.WOLF_DAMAGE) {
      this.announce(`A wolf bit you. ${this.vitalsText()}.`);
    }
    if (this.player.hunger <= 0 && !this.starvingWarned) {
      this.starvingWarned = true;
      this.announce('You are starving. Press Q to eat a berry.');
    } else if (this.player.hunger > 20) {
      this.starvingWarned = false;
    }
    
    // Handle player actions
    if (this.input.isKeyJustPressed('e') || (this.input.mouse.down && this.frameCount % 10 === 0)) {
      if (this.player.gather(this.world)) {
        this.audio.play('gather');
        this.announce(`Gathered. ${this.inventoryText()}.`);
      }
    }
    
    if (this.input.isKeyJustPressed(' ')) {
      if (this.player.attack(this.wolves.wolves)) {
        this.audio.play('attack');
        this.announce('You drove off a wolf.');
      }
    }
    
    if (this.input.isKeyJustPressed('1')) {
      if (this.player.craft('CAMPFIRE', this.world)) {
        this.audio.play('craft');
        this.announce(`Built a campfire. ${this.inventoryText()}.`);
      }
    }
    
    if (this.input.isKeyJustPressed('2')) {
      if (this.player.craft('TORCH', this.world)) {
        this.audio.play('craft');
        this.announce(`Crafted a torch. ${this.inventoryText()}.`);
      }
    }
    
    if (this.input.isKeyJustPressed('3')) {
      if (this.player.craft('WALL', this.world)) {
        this.audio.play('craft');
        this.announce(`Built a wall. ${this.inventoryText()}.`);
      }
    }

    if (this.input.isKeyJustPressed('4')) {
      if (this.player.craft('TRAP', this.world)) {
        this.audio.play('craft');
        this.announce(`Set a spike trap. ${this.inventoryText()}.`);
      }
    }
    
    if (this.input.isKeyJustPressed('q')) {
      if (this.player.eatBerry()) {
        this.audio.play('eat');
        this.announce(`Ate a berry. ${this.vitalsText()}.`);
      }
    }
    
    if (this.input.isKeyJustPressed('i')) {
      this.renderer.showControls = !this.renderer.showControls;
    }
    
    // Update camera
    this.renderer.updateCamera(this.player);
    
    // Play night ambient sounds occasionally
    if (isNight && this.frameCount >= this.nextAmbientStep && Math.random() < 0.01) {
      this.audio.playNightAmbient();
      this.nextAmbientStep = this.frameCount + 300;
    }

    if (this.player.isDead) {
      this.renderer.gameState = 'gameover';
    }
    
    this.frameCount++;
    this.input.update();
  }

  resetRun() {
    this.player.reset();
    this.world = new World();
    this.wolves = new Wolves();
    this.time = 0.25;
    this.frameCount = 0;
    this.nextAmbientStep = 0;
    this.daysSurvived = 0;
    this.starvingWarned = false;
    this.renderer.gameState = 'playing';
    this.announce('New run started. Day 1. Health and hunger full.');
  }

  announce(message) {
    this.announcer.push(message);
  }

  vitalsText() {
    return `Health ${Math.round(this.player.health)}, hunger ${Math.round(this.player.hunger)}`;
  }

  inventoryText() {
    const inv = this.player.inventory;
    return `Wood ${inv.wood}, stone ${inv.stone}, berries ${inv.berries}, fibre ${inv.fibre}`;
  }
  
  render() {
    this.renderer.drawWorld(this.world, this.time, this.wolves);
    this.renderer.drawPlayer(this.player);
    this.renderer.drawLighting(this.world, this.player, this.time, this.wolves, this);
    this.renderer.drawHUD(this.player, this.time, this.wolves, this);

    const announcement = this.announcer.next();
    const phase = this.renderer.getTimeOfDay(this.time).phase;
    const state = this.renderer.gameState;
    if (announcement !== null) {
      this.statusEl.textContent = announcement;
    } else if (phase !== this.lastPhase || state !== this.lastState) {
      if (state === 'title') {
        this.statusEl.textContent = 'Ember Isle. Press space to start.';
      } else if (state === 'gameover') {
        this.statusEl.textContent = 'Game over. Press R to restart.';
      } else if (state === 'victory') {
        this.statusEl.textContent = 'Victory. You survived 3 nights.';
      } else {
        const capitalizedPhase = phase[0].toUpperCase() + phase.slice(1);
        this.statusEl.textContent = `${capitalizedPhase}, day ${this.daysSurvived + 1}. ${this.vitalsText()}.`;
      }
      this.lastPhase = phase;
      this.lastState = state;
    }
  }
}

// Start the game when the page loads
window.addEventListener('load', () => {
  new Game();
});
