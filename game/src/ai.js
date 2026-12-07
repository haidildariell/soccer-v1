// ai.js — otak non-pemain: rekan menjaga formasi, lawan pressing, kiper menjaga gawang.
// Juga autopilot untuk mode ?shot=: pemain bergerak dari aturan game sendiri.
import { PITCH, SPEEDS, FORMATION } from './config.js';
import { dist, movePlayer, passBall, shootAtGoal, tryTakeBall } from './physics.js';
import { attackGoalCenter, goalCenter } from './world.js';

function seek(p, tx, ty, speed, dt) {
  const d = dist(p.x, p.y, tx, ty);
  if (d < 2) { movePlayer(p, 0, 0, dt); return; }
  const s = Math.min(speed, d / Math.max(dt, 0.01));
  movePlayer(p, ((tx - p.x) / d) * s, ((ty - p.y) / d) * s, dt);
}

// Posisi formasi yang bergeser mengikuti bola (tim menjaga bentuk, bukan berkerumun).
export function formationTarget(p, ball, team) {
  const fx = team.attackDir > 0 ? p.homeX : 1 - p.homeX;
  const shiftX = (ball.x - (PITCH.x + PITCH.w / 2)) * 0.28;
  const shiftY = (ball.y - (PITCH.y + PITCH.h / 2)) * 0.22;
  let tx = PITCH.x + fx * PITCH.w + shiftX;
  let ty = PITCH.y + p.homeY * PITCH.h + shiftY;
  // Penyerang mendorong ke depan saat timnya menguasai bola.
  if (ball.owner && ball.owner.team === team && p.role === 'FW') {
    tx += team.attackDir * 70;
  }
  return { tx, ty };
}

export function nearestToBall(players, ball) {
  let best = null, bd = Infinity;
  for (const p of players) {
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

// Rekan satu tim (bukan pemain kontrol): jaga posisi, dukung serangan, sambut operan.
export function stepTeammate(p, world, dt, controlled) {
  if (p === controlled) return;
  const b = world.ball;
  if (p.role === 'GK') { stepGoalkeeper(p, world, dt); return; }
  if (b.owner === p) {
    // Bawa bola maju ke gawang lawan.
    const g = attackGoalCenter(p.team);
    seek(p, g.x, g.y, SPEEDS.ai, dt);
    return;
  }
  // Dekati bola bila paling dekat di timnya dan bola bebas / milik lawan.
  const mates = p.team === world.home[0].team ? world.home : world.away;
  const closest = nearestToBall(mates, b);
  if (closest === p && (!b.owner || b.owner.team !== p.team)) {
    seek(p, b.x, b.y, SPEEDS.ai * 1.05, dt);
    tryTakeBall(world, p);
    return;
  }
  const t = formationTarget(p, b, p.team);
  seek(p, t.tx, t.ty, SPEEDS.ai * 0.85, dt);
}

// Lawan: pressing ke pembawa bola, dua pemain terdekat menutup, sisanya jaga zona.
export function stepOpponent(p, world, dt) {
  const b = world.ball;
  if (p.role === 'GK') { stepGoalkeeper(p, world, dt); return; }
  if (b.owner === p) {
    const g = attackGoalCenter(p.team);
    seek(p, g.x, g.y, SPEEDS.ai, dt);
    return;
  }
  const foes = p.team === world.home[0].team ? world.home : world.away;
  const sorted = [...foes].sort((a, c) => dist(a.x, a.y, b.x, b.y) - dist(c.x, c.y, b.x, b.y));
  const pressers = sorted.slice(0, 2);
  if (pressers.includes(p)) {
    // Pressing: kejar bola, potong jalur ke gawang sendiri.
    const own = goalCenter(p.team);
    const tx = b.x + (b.x - own.x) * 0.12;
    const ty = b.y + (b.y - own.y) * 0.12;
    seek(p, tx, ty, SPEEDS.ai * 1.12, dt);
    tryTakeBall(world, p);
    return;
  }
  const t = formationTarget(p, b, p.team);
  seek(p, t.tx, t.ty, SPEEDS.ai * 0.85, dt);
}

// Kiper: berdiri di garis gawang, condong ke tengah (sudut gawang tetap terbuka),
// bergeser mengikuti bola dengan lag, baru menerjang saat tembakan sudah dekat.
export function stepGoalkeeper(p, world, dt) {
  const b = world.ball;
  const own = goalCenter(p.team);
  const cy = PITCH.y + PITCH.h / 2;
  const ballSpeed = Math.hypot(b.vx, b.vy);
  const ballComing = !b.owner && ballSpeed > 7 &&
    ((p.team.attackDir > 0 && b.vx < 0) || (p.team.attackDir < 0 && b.vx > 0));
  // Terjang hanya bila bola sudah dekat: reaksi kiper terbatas, tembakan sudut lolos.
  if (ballComing && dist(p.x, p.y, b.x, b.y) < 140) {
    seek(p, b.x, b.y, SPEEDS.gk * 1.35, dt);
    if (tryTakeBall(world, p)) return;
    // Menepis: bola mental ke samping bila kiper menyentuh bola cepat.
    if (dist(p.x, p.y, b.x, b.y) < 26) {
      b.vx = -b.vx * 0.5 + p.team.attackDir * 3;
      b.vy = (b.y > cy ? 1 : -1) * 4;
    }
    return;
  }
  // Jaga garis: condong ke tengah (setengah jarak ke bola), bukan menempel bola.
  const gx = own.x + (p.team.attackDir > 0 ? 14 : -14);
  const gy = Math.max(cy - 70, Math.min(cy + 70, cy + (b.y - cy) * 0.5));
  seek(p, gx, gy, SPEEDS.gk, dt);
  tryTakeBall(world, p);
}

// Keputusan AI saat menguasai bola: oper ke rekan terbuka atau tembak bila dekat gawang.
export function aiDecideWithBall(p, world, rng, dt, cooldown) {
  if (cooldown > 0) return cooldown - dt;
  const g = attackGoalCenter(p.team);
  const dGoal = dist(p.x, p.y, g.x, g.y);
  const mates = (p.team === world.home[0].team ? world.home : world.away)
    .filter((m) => m !== p && m.role !== 'GK');
  if (dGoal < 260) {
    shootAtGoal(world, p, rng);
    return 1.2;
  }
  // Oper ke rekan yang paling maju + paling terbuka.
  let best = null, bestScore = -Infinity;
  for (const m of mates) {
    const forward = (m.x - p.x) * p.team.attackDir;
    const foes = p.team === world.home[0].team ? world.away : world.home;
    const nearestFoe = Math.min(...foes.map((f) => dist(m.x, m.y, f.x, f.y)));
    const score = forward * 0.6 + nearestFoe * 1.4 - dist(p.x, p.y, m.x, m.y) * 0.2;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  if (best && bestScore > 40) {
    passBall(world, p, best.x, best.y);
    return 1.0;
  }
  return 0;
}

export { FORMATION };
