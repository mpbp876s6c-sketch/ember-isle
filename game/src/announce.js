// Screen-reader announcement queue for the #status live region.
// One message is consumed per rendered frame, in order, so simultaneous
// events (a wolf bite on the same frame as a craft) are all delivered.
// The queue is uncapped: producers are per-frame human-scale events and it drains one message per frame, so no legitimate message is ever dropped.
export class Announcer {
  constructor() {
    this.queue = [];
  }

  push(message) {
    this.queue.push(message);
  }

  next() {
    return this.queue.length ? this.queue.shift() : null;
  }

  get size() {
    return this.queue.length;
  }
}
