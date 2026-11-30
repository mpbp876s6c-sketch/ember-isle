// WebAudio sound effects

import { CONFIG } from './config.js';

export class AudioSystem {
  constructor() {
    this.audioContext = null;
    this.sounds = {};
    this.enabled = true;
    
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      this.createSounds();
    } catch (e) {
      console.log('WebAudio not supported:', e);
      this.enabled = false;
    }
  }
  
  createSounds() {
    // Gather sound
    this.sounds.gather = this.createBeep(400, 0.1, 'sawtooth');
    
    // Craft sound
    this.sounds.craft = this.createBeep(600, 0.15, 'square');
    
    // Attack sound
    this.sounds.attack = this.createBeep(300, 0.1, 'sine');
    
    // Eat sound
    this.sounds.eat = this.createBeep(200, 0.2, 'sine');
    
    // Wolf sound
    this.sounds.wolf = this.createBeep(150, 0.3, 'sawtooth');
    
    // Hurt sound
    this.sounds.hurt = this.createBeep(100, 0.2, 'square');
    
    // Night ambient
    this.sounds.night = this.createAmbient();
  }
  
  createBeep(frequency, duration, type) {
    return () => {
      if (!this.enabled || !this.audioContext) return;
      
      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext.destination);
      
      oscillator.frequency.value = frequency;
      oscillator.type = type;
      
      gainNode.gain.value = CONFIG.AUDIO_VOLUME;
      gainNode.gain.exponentialRampToValueAtTime(
        0.001,
        this.audioContext.currentTime + duration
      );
      
      oscillator.start();
      oscillator.stop(this.audioContext.currentTime + duration);
    };
  }
  
  createAmbient() {
    return () => {
      if (!this.enabled || !this.audioContext) return;
      
      // Create a low-frequency ambient noise
      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext.destination);
      
      oscillator.frequency.value = 80;
      oscillator.type = 'sine';
      
      // Very quiet
      gainNode.gain.value = CONFIG.AUDIO_VOLUME * 0.1;
      
      // Random frequency modulation
      oscillator.frequency.setValueAtTime(80, this.audioContext.currentTime);
      oscillator.frequency.linearRampToValueAtTime(
        85,
        this.audioContext.currentTime + 2
      );
      oscillator.frequency.linearRampToValueAtTime(
        80,
        this.audioContext.currentTime + 4
      );
      
      oscillator.start();
      
      // Stop after 4 seconds
      setTimeout(() => {
        oscillator.stop();
      }, 4000);
    };
  }
  
  play(soundName) {
    if (this.sounds[soundName]) {
      this.sounds[soundName]();
    }
  }
  
  playNightAmbient() {
    if (this.sounds.night) {
      this.sounds.night();
    }
  }
}
