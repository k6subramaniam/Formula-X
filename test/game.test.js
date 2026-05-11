const test = require('node:test');
const assert = require('node:assert/strict');
const { RoomManager } = require('../src/game');

test('allocates two players per room and starts room', () => {
  const manager = new RoomManager();
  const roomA = manager.allocateRoomForPlayer('p1');
  const roomB = manager.allocateRoomForPlayer('p2');

  assert.equal(roomA.id, roomB.id);
  assert.equal(roomB.players.size, 2);
  assert.equal(roomB.started, true);
});

test('third player gets a different room', () => {
  const manager = new RoomManager();
  const room1 = manager.allocateRoomForPlayer('p1');
  manager.allocateRoomForPlayer('p2');
  const room2 = manager.allocateRoomForPlayer('p3');

  assert.notEqual(room1.id, room2.id);
  assert.equal(room2.players.size, 1);
});

test('server authoritative step updates movement from sanitized input', () => {
  const manager = new RoomManager();
  manager.allocateRoomForPlayer('p1');
  manager.allocateRoomForPlayer('p2');

  manager.setInput('p1', { thrust: 999, steer: 999 });
  manager.step(0.1);

  const room = manager.getRoomByPlayer('p1');
  const car = room.cars.get('p1');
  assert.ok(car.speed > 0);
  assert.ok(car.angle > 0);

  const oldAngle = car.angle;
  manager.setInput('p1', { thrust: -999, steer: -999 });
  manager.step(0.1);

  assert.ok(car.angle < oldAngle);
});


test('non-numeric input values are sanitized to zero to avoid NaN state', () => {
  const manager = new RoomManager();
  manager.allocateRoomForPlayer('p1');
  manager.allocateRoomForPlayer('p2');

  manager.setInput('p1', { thrust: 'abc', steer: {} });
  manager.step(0.1);

  const room = manager.getRoomByPlayer('p1');
  const car = room.cars.get('p1');

  assert.equal(car.input.thrust, 0);
  assert.equal(car.input.steer, 0);
  assert.ok(Number.isFinite(car.speed));
  assert.ok(Number.isFinite(car.x));
  assert.ok(Number.isFinite(car.y));
  assert.ok(Number.isFinite(car.angle));
});

test('disconnect removes players and empty rooms', () => {
  const manager = new RoomManager();
  const room = manager.allocateRoomForPlayer('p1');
  manager.removePlayer('p1');

  assert.equal(manager.rooms.has(room.id), false);
});
