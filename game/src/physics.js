// physics.js — gerak bola: gesekan, dribble, operan, tembakan, pantulan, dan deteksi gol.
import { PITCH, BALL, BALL_R, GOAL_MOUTH, GOAL_DEPTH, PLAYER_R } from './config.js';
import { attackGoalCenter } from './world.js';

export function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }

export function clampToPitch(p, margin = 0) {
  p.x = Math.max(PITCH.x + margin, Math.min(PITCH.x + PITCH.w - margin, p.x));
  p.y = Math.max(PITCH.y + margin, Math.min(PITCH.y + PITCH.h - margin, p.y));
}

// Bola mengikuti kaki pemiliknya saat dribble.
export function dribbleBall(world, dt) {
  const b = world.ball;
  const owner = b.owner;
  if (!owner) return;
  const tx = owner.x - owner.vx * 0 + (owner.team.attackDir * BALL.dribbleGap);
  // Bola di depan arah gerak pemilik; diam di kaki bila pemilik diam.
  const moving = Math.hypot(owner.vx, owner.vy) > 0.2;
  const fx = moving ? owner.vx / Math.hypot(owner.vx, owner.vy) : owner.team.attackDir;
  const fy = moving ? owner.vy / Math.hypot(owner.vx, owner.vy) : 0;
  b.x = owner.x + fx * BALL.dribbleGap;
  b.y = owner.y + fy * BALL.dribbleGap;
  b.vx = 0; b.vy = 0;
  void tx; void dt;
}

export function releaseBall(world) {
  if (world.ball.owner) world.ball.owner.hasBall = false;
  world.ball.owner = null;
}

export function passBall(world, from, targetX, targetY, speed = BALL.passSpeed) {
  releaseBall(world);
  const b = world.ball;
  const d = Math.max(1, dist(b.x, b.y, targetX, targetY));
  b.vx = ((targetX - b.x) / d) * speed;
  b.vy = ((targetY - b.y) / d) * speed;
  b.z = 0; b.vz = 0;
  void from;
}

export function shootBall(world, shooter, targetX, targetY) {
  releaseBall(world);
  const b = world.ball;
  const d = Math.max(1, dist(b.x, b.y, targetX, targetY));
  // Tembakan melambung: vz positif memberi bayangan terpisah saat dirender.
  b.vx = ((targetX - b.x) / d) * BALL.shootSpeed;
  b.vy = ((targetY - b.y) / d) * BALL.shootSpeed;
  b.z = 0; b.vz = 2.6;
}

// Arah tembakan ke gawang lawan dengan sedikit variasi vertikal (pojok atas/bawah).
export function shootAtGoal(world, shooter, rng) {
  const g = attackGoalCenter(shooter.team);
  const spread = (rng ? rng() - 0.5 : 0) * GOAL_MOUTH * 0.55;
  shootBall(world, shooter, g.x, g.y + spread);
}

// Pergerakan bola bebas + pantulan tepi lapangan + gravitasi lambung.
export function stepBall(world, dt) {
  const b = world.ball;
  if (b.owner) { dribbleBall(world, dt); return; }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.vx *= Math.pow(BALL.friction, dt);
  b.vy *= Math.pow(BALL.friction, dt);
  if (Math.hypot(b.vx, b.vy) < 0.05) { b.vx = 0; b.vy = 0; }
  // Lambung: naik lalu jatuh kembali ke tanah.
  if (b.z > 0 || b.vz > 0) {
    b.z += b.vz * dt;
    b.vz -= 0.22 * dt;
    if (b.z <= 0) { b.z = 0; b.vz = 0; }
  }
  // Pantul di garis atas/bawah dan di belakang gawang (kecuali mulut gawang).
  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(b.y - cy) < GOAL_MOUTH / 2;
  if (b.y < PITCH.y + BALL_R) { b.y = PITCH.y + BALL_R; b.vy = Math.abs(b.vy) * 0.6; }
  if (b.y > PITCH.y + PITCH.h - BALL_R) { b.y = PITCH.y + PITCH.h - BALL_R; b.vy = -Math.abs(b.vy) * 0.6; }
  if (!inMouth) {
    if (b.x < PITCH.x + BALL_R) { b.x = PITCH.x + BALL_R; b.vx = Math.abs(b.vx) * 0.6; }
    if (b.x > PITCH.x + PITCH.w - BALL_R) { b.x = PITCH.x + PITCH.w - BALL_R; b.vx = -Math.abs(b.vx) * 0.6; }
  }
}

// Cek gol: bola melewati garis gawang di dalam mulut gawang.
export function checkGoal(world) {
  const b = world.ball;
  const cy = PITCH.y + PITCH.h / 2;
  if (Math.abs(b.y - cy) > GOAL_MOUTH / 2 - 4) return null;
  if (b.x < PITCH.x - GOAL_DEPTH) return 'away'; // masuk gawang kiri = gol tim tamu
  if (b.x > PITCH.x + PITCH.w + GOAL_DEPTH) return 'home';
  return null;
}

// Rebut bola: pemain terdekat yang menyentuh bola bebas jadi pemiliknya.
export function tryTakeBall(world, player) {
  const b = world.ball;
  if (b.owner) return false;
  if (dist(player.x, player.y, b.x, b.y) < PLAYER_R + BALL_R + 6) {
    b.owner = player;
    player.hasBall = true;
    b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0;
    return true;
  }
  return false;
}

// Gerak pemain dengan batas lapangan.
export function movePlayer(p, vx, vy, dt) {
  p.vx = vx; p.vy = vy;
  p.x += vx * dt;
  p.y += vy * dt;
  clampToPitch(p, PLAYER_R);
}
