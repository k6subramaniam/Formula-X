const { randomUUID } = require('node:crypto');
const TICK_RATE = 20;
const MAX_PLAYERS_PER_ROOM = 2;
const MAX_THRUST = 1;
const MAX_STEER = 1;
const MAX_SPEED = 40;
const ACCELERATION = 24;
const FRICTION = 10;
const TURN_RATE = 2.7;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function createInitialCarState(playerId, spawnX) {
  return {
    playerId,
    x: spawnX,
    y: 0,
    angle: 0,
    speed: 0,
    input: {
      thrust: 0,
      steer: 0
    }
  };
}

class RoomManager {
  constructor() {
    this.rooms = new Map();
    this.playerToRoom = new Map();
  }

  allocateRoomForPlayer(playerId) {
    const openRoom = [...this.rooms.values()].find(
      (room) => room.players.size < MAX_PLAYERS_PER_ROOM
    );

    const room = openRoom ?? this._createRoom();
    room.players.add(playerId);
    this.playerToRoom.set(playerId, room.id);

    const spawnX = room.players.size === 1 ? -2 : 2;
    room.cars.set(playerId, createInitialCarState(playerId, spawnX));

    if (room.players.size === MAX_PLAYERS_PER_ROOM) {
      room.started = true;
    }

    return room;
  }

  removePlayer(playerId) {
    const roomId = this.playerToRoom.get(playerId);
    if (!roomId) return null;

    const room = this.rooms.get(roomId);
    if (!room) return null;

    room.players.delete(playerId);
    room.cars.delete(playerId);
    this.playerToRoom.delete(playerId);

    if (room.players.size === 0) {
      this.rooms.delete(roomId);
    }

    return room;
  }

  setInput(playerId, input) {
    const room = this.getRoomByPlayer(playerId);
    if (!room) return null;

    const car = room.cars.get(playerId);
    if (!car) return null;

    const thrustValue = Number(input?.thrust ?? 0);
    const steerValue = Number(input?.steer ?? 0);

    car.input.thrust = clamp(Number.isFinite(thrustValue) ? thrustValue : 0, -MAX_THRUST, MAX_THRUST);
    car.input.steer = clamp(Number.isFinite(steerValue) ? steerValue : 0, -MAX_STEER, MAX_STEER);

    return room;
  }

  getRoomByPlayer(playerId) {
    const roomId = this.playerToRoom.get(playerId);
    return roomId ? this.rooms.get(roomId) : null;
  }

  step(dt) {
    for (const room of this.rooms.values()) {
      if (!room.started) continue;

      for (const car of room.cars.values()) {
        const accel = car.input.thrust * ACCELERATION;
        const drag = Math.sign(car.speed) * FRICTION;
        car.speed += (accel - drag) * dt;

        if (Math.abs(car.speed) < 0.25 && car.input.thrust === 0) {
          car.speed = 0;
        }

        car.speed = clamp(car.speed, -MAX_SPEED, MAX_SPEED);

        car.angle += car.input.steer * TURN_RATE * dt;
        car.x += Math.cos(car.angle) * car.speed * dt;
        car.y += Math.sin(car.angle) * car.speed * dt;
      }
    }
  }

  snapshotRoom(room) {
    return {
      roomId: room.id,
      started: room.started,
      players: [...room.players],
      cars: [...room.cars.values()].map((car) => ({
        playerId: car.playerId,
        x: car.x,
        y: car.y,
        angle: car.angle,
        speed: car.speed
      }))
    };
  }

  _createRoom() {
    const room = {
      id: `room-${randomUUID()}`,
      started: false,
      players: new Set(),
      cars: new Map()
    };
    this.rooms.set(room.id, room);
    return room;
  }
}

module.exports = {
  RoomManager,
  TICK_RATE
};
