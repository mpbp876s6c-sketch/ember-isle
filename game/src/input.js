// Input handling

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = {};
    this.mouse = { x: 0, y: 0, down: false };
    this.justPressed = {};
    
    this.setup();
  }
  
  setup() {
    // Keyboard events
    window.addEventListener('keydown', (e) => {
      this.keys[e.key.toLowerCase()] = true;
      this.justPressed[e.key.toLowerCase()] = true;
      
      // Prevent spacebar from scrolling
      if (e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
      }
    });
    
    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });
    
    // Mouse events
    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
    });
    
    this.canvas.addEventListener('mousedown', (e) => {
      this.mouse.down = true;
      e.preventDefault();
    });
    
    this.canvas.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
    
    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });
    
    // Prevent default behavior for game keys
    window.addEventListener('keydown', (e) => {
      const gameKeys = ['w', 'a', 's', 'd', ' ', 'e', 'q', '1', '2', '3', 'r', 'i'];
      if (gameKeys.includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    });
  }
  
  update() {
    // Clear justPressed keys
    this.justPressed = {};
  }
  
  isKeyJustPressed(key) {
    return !!this.justPressed[key];
  }
  
  getMouseWorldPos(cameraX, cameraY) {
    return {
      x: this.mouse.x + cameraX,
      y: this.mouse.y + cameraY
    };
  }
}
