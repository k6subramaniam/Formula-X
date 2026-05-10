const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d');

if (!ctx) {
  throw new Error('2D canvas context not available');
}

type InputState = {
  accelerate: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
};

type Car = {
  x: number;
  y: number;
  angle: number;
  speed: number;
  width: number;
  length: number;
};

const input: InputState = {
  accelerate: false,
  brake: false,
  left: false,
  right: false,
};

const car: Car = {
  x: canvas.width / 2,
  y: canvas.height - 120,
  angle: -Math.PI / 2,
  speed: 0,
  width: 20,
  length: 38,
};

const physics = {
  acceleration: 0.22,
  braking: 0.3,
  maxForwardSpeed: 7,
  maxReverseSpeed: -3,
  friction: 0.96,
  turnSpeed: 0.05,
};

const outerTrack = { x: 60, y: 60, w: 780, h: 480 };
const innerTrack = { x: 230, y: 170, w: 440, h: 260 };

const keyMap: Record<string, keyof InputState> = {
  ArrowUp: 'accelerate',
  ArrowDown: 'brake',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

window.addEventListener('keydown', (event: KeyboardEvent) => {
  const mapped = keyMap[event.key];
  if (!mapped) return;
  input[mapped] = true;
  event.preventDefault();
});

window.addEventListener('keyup', (event: KeyboardEvent) => {
  const mapped = keyMap[event.key];
  if (!mapped) return;
  input[mapped] = false;
  event.preventDefault();
});

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function pointInRect(px: number, py: number, rect: { x: number; y: number; w: number; h: number }): boolean {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

function isInsideDriveableArea(px: number, py: number): boolean {
  const inOuter = pointInRect(px, py, outerTrack);
  const inInner = pointInRect(px, py, innerTrack);
  return inOuter && !inInner;
}

function updateCar(): void {
  if (input.accelerate) {
    car.speed += physics.acceleration;
  }
  if (input.brake) {
    car.speed -= physics.braking;
  }

  car.speed = clamp(car.speed, physics.maxReverseSpeed, physics.maxForwardSpeed);
  car.speed *= physics.friction;

  if (Math.abs(car.speed) < 0.01) {
    car.speed = 0;
  }

  const turnDirection = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (turnDirection !== 0 && car.speed !== 0) {
    const speedFactor = clamp(Math.abs(car.speed) / physics.maxForwardSpeed, 0.2, 1);
    const reverseFactor = car.speed < 0 ? -1 : 1;
    car.angle += turnDirection * physics.turnSpeed * speedFactor * reverseFactor;
  }

  const prevX = car.x;
  const prevY = car.y;

  car.x += Math.cos(car.angle) * car.speed;
  car.y += Math.sin(car.angle) * car.speed;

  if (!isInsideDriveableArea(car.x, car.y)) {
    car.x = prevX;
    car.y = prevY;
    car.speed *= -0.25;
  }
}

function drawTrack(): void {
  ctx.fillStyle = '#2f2f2f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#4f8f45';
  ctx.fillRect(outerTrack.x, outerTrack.y, outerTrack.w, outerTrack.h);

  ctx.fillStyle = '#2f2f2f';
  ctx.fillRect(innerTrack.x, innerTrack.y, innerTrack.w, innerTrack.h);

  ctx.strokeStyle = '#f8f8f8';
  ctx.lineWidth = 4;
  ctx.strokeRect(outerTrack.x, outerTrack.y, outerTrack.w, outerTrack.h);
  ctx.strokeRect(innerTrack.x, innerTrack.y, innerTrack.w, innerTrack.h);

  ctx.setLineDash([14, 12]);
  ctx.strokeStyle = '#ffef5c';
  ctx.lineWidth = 3;
  ctx.strokeRect(145, 115, 610, 370);
  ctx.setLineDash([]);
}

function drawCar(): void {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);

  ctx.fillStyle = '#f94144';
  ctx.fillRect(-car.length / 2, -car.width / 2, car.length, car.width);

  ctx.fillStyle = '#101010';
  ctx.fillRect(-car.length / 2 + 5, -car.width / 2 - 2, 8, 4);
  ctx.fillRect(-car.length / 2 + 5, car.width / 2 - 2, 8, 4);
  ctx.fillRect(car.length / 2 - 13, -car.width / 2 - 2, 8, 4);
  ctx.fillRect(car.length / 2 - 13, car.width / 2 - 2, 8, 4);

  ctx.fillStyle = '#d9ed92';
  ctx.fillRect(car.length / 2 - 8, -4, 6, 8);

  ctx.restore();
}

function render(): void {
  drawTrack();
  drawCar();
}

function gameLoop(): void {
  updateCar();
  render();
  requestAnimationFrame(gameLoop);
}

gameLoop();
