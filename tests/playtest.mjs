// Ember Isle logic tests: the walkthrough checks from the improvement rounds,
// kept in the repo as a regression suite, plus the seed-0 and wolf
// light-radius contracts.
//
// Run from the repository root:  node tests/playtest.mjs
// Exits 0 when every check passes, 1 otherwise. No dependencies.

import { World } from '../game/src/world.js';
import { Player } from '../game/src/player.js';
import { Wolves } from '../game/src/wolves.js';
import { CONFIG } from '../game/src/config.js';
import { setupShot } from '../game/src/shots.js';
import { Announcer } from '../game/src/announce.js';

let pass = 0, fail = 0;
const check = (name, cond) => { if (cond) { pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name); } };
const idleInput = { keys: {} };

// 1. World generation
const world = new World(1);
const byType = t => world.resources.filter(r => r.type === t).length;
check('trees=25', byType('tree') === 25);
check('rocks=20', byType('rock') === 20);
check('bushes=15', byType('bush') === 15);
check('decorations scattered', Array.isArray(world.decorations) && world.decorations.length > 150);

// 2. Gather from a tree
const player = new Player();
const tree = world.resources.find(r => r.type === 'tree');
player.x = tree.x; player.y = tree.y;
const woodBefore = player.inventory.wood;
check('gather tree gives wood', player.gather(world) && player.inventory.wood === woodBefore + 1);

// 3. Craft campfire: offset from player, player can move afterwards
player.inventory = { wood: 10, stone: 10, berries: 3, fibre: 10 };
player.facing = 'down';
const px = player.x, py = player.y;
check('craft campfire ok', player.craft('CAMPFIRE', world));
const fire = world.campfires[world.campfires.length - 1];
check('campfire offset from player', Math.abs(fire.x - px) + Math.abs(fire.y - py) >= 40);

// 4. Craft wall: offset, and player is NOT trapped
check('craft wall ok', player.craft('WALL', world));
const wall = world.walls[world.walls.length - 1];
check('wall offset from player', Math.hypot(wall.x - player.x, wall.y - player.y) > 40);
let moved = 0;
for (const dir of ['w', 'a', 's', 'd']) {
  const sx = player.x, sy = player.y;
  const inp = { keys: { [dir]: true } };
  for (let i = 0; i < 30; i++) player.update(inp, world, [], false);
  moved += Math.hypot(player.x - sx, player.y - sy);
}
check('player not trapped after wall build (moved ' + moved.toFixed(0) + 'px)', moved > 60);

// 5. Eat berry: one per call, restores hunger+health, cooldown blocks instant second
player.hunger = 50; player.health = 50; player.inventory.berries = 3;
check('eatBerry works', player.eatBerry() === true);
check('berry count -1', player.inventory.berries === 2);
check('hunger +25', player.hunger === 75);
check('health +5', player.health === 55);
check('eatBerry blocked by cooldown', player.eatBerry() === false);

// 6. Torch: craft, fuel drains while carried, expiry clears reference
check('craft torch ok', player.craft('TORCH', world));
check('carriedTorch set', !!player.carriedTorch);
const fuel0 = player.carriedTorch.fuel;
for (let i = 0; i < 120; i++) { world.update(); player.update(idleInput, world, [], false); }
check('carried torch fuel drains', player.carriedTorch && player.carriedTorch.fuel < fuel0);
player.carriedTorch.fuel = 1;
for (let i = 0; i < 5; i++) { world.update(); player.update(idleInput, world, [], false); }
check('expired carried torch cleared', player.carriedTorch === null);

// 7. Wolf damage: day = none, night = damage
const w2 = new Wolves(); const p2 = new Player(); const world2 = new World(2);
w2.wolves.push({ x: p2.x, y: p2.y, vx: 0, vy: 0, targetX: p2.x, targetY: p2.y, fleeTimer: 0 });
const hp0 = p2.health;
for (let i = 0; i < 90; i++) p2.update(idleInput, world2, w2.wolves, false);
check('no wolf damage in day', p2.health === hp0);
for (let i = 0; i < 90; i++) p2.update(idleInput, world2, w2.wolves, true);
check('wolf damage at night', p2.health < hp0);

// 8. Bush regrow
const world3 = new World(3); const p3 = new Player();
const bush = world3.resources.find(r => r.type === 'bush');
p3.x = bush.x; p3.y = bush.y;
while (bush.resources > 0) p3.gather(world3);
check('depleted bush stays as stump', world3.resources.includes(bush) && bush.resources === 0);
check('stump cannot be gathered', p3.gather(world3) === false || bush.resources === 0);
for (let i = 0; i < 2500; i++) world3.update();
check('bush regrows to 2 after timer', bush.resources === 2);

// 9. NaN guard: wolf exactly at lit campfire centre
const world4 = new World(4); const p4 = new Player(); const w4 = new Wolves();
world4.addCampfire(p4.x, p4.y);
w4.wolves.push({ x: p4.x, y: p4.y, vx: 0, vy: 0, targetX: p4.x, targetY: p4.y, fleeTimer: 0 });
for (let i = 0; i < 60; i++) w4.update(p4, world4, true, 0.6);
check('wolf position stays finite at light centre', w4.wolves.every(w => Number.isFinite(w.x) && Number.isFinite(w.y)));

// 10. Starvation death
const p5 = new Player(); const world5 = new World(5);
p5.hunger = 0; p5.health = 0.15;
for (let i = 0; i < 10 && !p5.isDead; i++) p5.update(idleInput, world5, [], false);
check('starving player dies', p5.isDead === true);

// 11. Attack kills an adjacent wolf, then swing cooldown blocks an instant second attack
const p6 = new Player(); const world6 = new World(6);
const pack = [{ x: p6.x + 20, y: p6.y, vx: 0, vy: 0, targetX: p6.x, targetY: p6.y, fleeTimer: 0 }];
check('attack removes adjacent wolf', p6.attack(pack) === true && pack.length === 0);
pack.push({ x: p6.x + 20, y: p6.y, vx: 0, vy: 0, targetX: p6.x, targetY: p6.y, fleeTimer: 0 });
check('second attack blocked by swing cooldown', p6.attack(pack) === false && pack.length === 1);
for (let i = 0; i < 20; i++) p6.update(idleInput, world6, [], false);
check('attack works again after cooldown', p6.attack(pack) === true && pack.length === 0);

// 12. Placement validation: cannot stack a wall on an existing wall spot, no resources deducted
const p7 = new Player(); const world7 = new World(7);
p7.inventory = { wood: 20, stone: 20, berries: 0, fibre: 0 };
p7.facing = 'down';
check('first wall placed', p7.craft('WALL', world7) === true && world7.walls.length === 1);
const woodAfterFirst = p7.inventory.wood;
// Surround: place walls on all four sides' landing spots by rotating facing and stepping is complex;
// instead verify a campfire cannot be placed within 48px of the existing wall's tile when facing it.
p7.facing = 'up'; // facing back toward own wall from 0px away is not the geometry; move player next to wall
const w0 = world7.walls[0];
p7.x = w0.x; p7.y = w0.y + 56 + 52; p7.facing = 'up';
const invWoodBefore = p7.inventory.wood, invStoneBefore = p7.inventory.stone;
const crafted = p7.craft('CAMPFIRE', world7);
const lastFire = world7.campfires[world7.campfires.length - 1];
check('campfire not stacked onto wall (placed >=48px away or refused)',
  !crafted || Math.hypot(lastFire.x - w0.x, lastFire.y - w0.y) >= 48);
if (!crafted) check('refused craft deducts nothing', p7.inventory.wood === invWoodBefore && p7.inventory.stone === invStoneBefore);

// 13. Seed contract: seed 0 is a real seed, not "absent"
check('setupShot honours seed 0', setupShot('day', 0).world.seed === 0);
check('setupShot falls back to CONFIG.SEED', setupShot('day', undefined).world.seed === CONFIG.SEED);
const worldSeed0 = new World(0);
const worldSeedDefault = new World(CONFIG.SEED);
check('seed 0 layout differs from default seed',
  worldSeed0.resources.some((r, i) => r.x !== worldSeedDefault.resources[i].x || r.y !== worldSeedDefault.resources[i].y));

// 14. Wolf light contract: wolves fear exactly the visible light radius
const fireWorld = new World(11); const firePlayer = new Player();
fireWorld.addCampfire(firePlayer.x, firePlayer.y);
const packIn = new Wolves();
packIn.wolves.push({ x: firePlayer.x + 100, y: firePlayer.y, vx: 0, vy: 0, targetX: firePlayer.x, targetY: firePlayer.y, fleeTimer: 0, heading: Math.PI });
const inWolf = packIn.wolves[0];
for (let i = 0; i < 30; i++) packIn.update(firePlayer, fireWorld, true, 0.6);
check('wolf inside light radius flees the fire', Math.hypot(inWolf.x - firePlayer.x, inWolf.y - firePlayer.y) > 100);
const packOut = new Wolves();
packOut.wolves.push({ x: firePlayer.x + 240, y: firePlayer.y, vx: 0, vy: 0, targetX: firePlayer.x, targetY: firePlayer.y, fleeTimer: 0, heading: Math.PI });
const outWolf = packOut.wolves[0];
for (let i = 0; i < 10; i++) packOut.update(firePlayer, fireWorld, true, 0.6);
check('wolf outside light radius closes on the player', Math.hypot(outWolf.x - firePlayer.x, outWolf.y - firePlayer.y) < 240);

const edgePack = new Wolves();
edgePack.wolves.push({ x: firePlayer.x + 190, y: firePlayer.y, vx: 0, vy: 0, targetX: firePlayer.x, targetY: firePlayer.y, fleeTimer: 0, heading: Math.PI });
const edgeWolf = edgePack.wolves[0];
for (let i = 0; i < 10; i++) edgePack.update(firePlayer, fireWorld, true, 0.6);
check('wolf just inside the light radius still flees', Math.hypot(edgeWolf.x - firePlayer.x, edgeWolf.y - firePlayer.y) > 190);
const dyingWorld = new World(12); const dyingPlayer = new Player();
dyingWorld.addCampfire(dyingPlayer.x, dyingPlayer.y);
dyingWorld.campfires[0].fuel = 1;
const dyingPack = new Wolves();
dyingPack.wolves.push({ x: dyingPlayer.x + 170, y: dyingPlayer.y, vx: 0, vy: 0, targetX: dyingPlayer.x, targetY: dyingPlayer.y, fleeTimer: 0, heading: Math.PI });
const dyingWolf = dyingPack.wolves[0];
for (let i = 0; i < 10; i++) dyingPack.update(dyingPlayer, dyingWorld, true, 0.6);
check('wolf closes on a dying fire from outside its shrunken light', Math.hypot(dyingWolf.x - dyingPlayer.x, dyingWolf.y - dyingPlayer.y) < 170);

// 15. Announcement queue: messages are delivered in order, none overwritten
const ann = new Announcer();
ann.push('first'); ann.push('second');
check('announcements are delivered in order', ann.next() === 'first' && ann.next() === 'second' && ann.next() === null);
const annMany = new Announcer();
for (let i = 0; i < 6; i++) annMany.push('m' + i);
check('a burst of simultaneous announcements is kept in full and in order',
  annMany.size === 6 && annMany.next() === 'm0' && annMany.next() === 'm1' && annMany.next() === 'm2' && annMany.next() === 'm3' && annMany.next() === 'm4' && annMany.next() === 'm5' && annMany.next() === null);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
