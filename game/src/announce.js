// Screen-reader announcement queue for the #status live region.
// One message is consumed per rendered frame, in order, so simultaneous
// events (a wolf bite on the same frame as a craft) are all delivered.
export class Announcer {
  constructor() {
    this.queue = [];
  }

  push(message) {
    this.queue.push(message);
    while (this.queue.length > 3) this.queue.shift();
  }

  next() {
    return this.queue.length ? this.queue.shift() : null;
  }

  get size() {
    return this.queue.length;
  }
}
