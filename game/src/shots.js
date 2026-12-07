// shots.js — state scripted deterministik untuk ?shot=start|play|goal|end.
// Setiap shot dijalankan dari seed tetap lewat aturan game sendiri (autopilot),
// lalu di-render satu frame: screenshot adalah render asli kode game.
import { mulberry32, PITCH } from './config.js';
import { stepBall, passBall, shootAtGoal } from './physics.js';
import { stepTeammate, stepOpponent, aiDecideWithBall } from './ai.js';
import { HOME, AWAY } from './config.js';

export function parseShot(search) {
  const q = new URLSearchParams(search || '');
  const s = q.get('shot');
  return ['start', 'play', 'goal', 'end'].includes(s) ? s : null;
}

// Jalankan N langkah simulasi dengan dt tetap 1 frame memakai autopilot AI.
export function simulate(world, steps, rng, controlledTeam) {
  const dt = 1;
  for (let i = 0; i < steps; i++) {
    world.clock += dt / 60;
    stepBall(world, dt);
    for (const p of world.home) {
      if (p.team === controlledTeam) continue;
      stepTeammate(p, world, dt, null);
    }
    for (const p of world.away) stepOpponent(p, world, dt);
    // Autopilot tim kontrol: pemain terdekat bola mengejar, AI memutuskan operan/tembakan.
    const ball = world.ball;
    if (ball.owner && ball.owner.team === controlledTeam) {
      aiDecideWithBall(ball.owner, world, rng, dt / 60, 0);
    }
    if (world.crowdExcite > 0) world.crowdExcite = Math.max(0, world.crowdExcite - (dt / 60) * 0.4);
  }
}

export function applyShot(world, shot) {
  const rng = mulberry32(20261207);
  if (shot === 'start') {
    // Kickoff: formasi rapi, bola di tengah, layar title.
    world.kickoff(HOME);
    world.phase = 'title';
    world.clock = 0;
    return;
  }
  if (shot === 'play') {
    // Mid-action: operan sedang melayang ke sayap, pemain berlari, jam berjalan.
    world.kickoff(HOME);
    world.clock = 34 * 60 / 90 * 150 * 0 + 57; // ~34:12 di jam tampil
    const mf = world.home.find((p) => p.role === 'MF' && p.homeY < 0.5);
    const fw = world.home.find((p) => p.role === 'FW');
    world.ball.owner = mf; mf.hasBall = true;
    mf.x = PITCH.x + PITCH.w * 0.42; mf.y = PITCH.y + PITCH.h * 0.35;
    passBall(world, mf, PITCH.x + PITCH.w * 0.62, PITCH.y + PITCH.h * 0.3);
    fw.x = PITCH.x + PITCH.w * 0.66; fw.y = PITCH.y + PITCH.h * 0.32;
    simulate(world, 26, rng, HOME);
    world.phase = 'play';
    return;
  }
  if (shot === 'goal') {
    // Gol: bola sudah di dalam gawang kanan, banner GOL, crowd melompat, skor 1-0.
    world.kickoff(HOME);
    world.clock = 98; // ~58:40 di jam tampil
    world.scoreHome = 1; world.scoreAway = 0;
    world.ball.owner = null;
    world.ball.x = PITCH.x + PITCH.w + 14;
    world.ball.y = PITCH.y + PITCH.h / 2 - 20;
    world.ball.vx = 0; world.ball.vy = 0;
    for (const p of world.home) p.celebrate = 1;
    const scorer = world.home.find((p) => p.role === 'FW');
    scorer.x = PITCH.x + PITCH.w * 0.82; scorer.y = PITCH.y + PITCH.h / 2 - 60;
    world.phase = 'goal';
    world.phaseT = 0.6;
    world.crowdExcite = 1;
    world.lastScorer = scorer;
    return;
  }
  // end: peluit akhir, skor final 2-1, layar hasil.
  world.kickoff(HOME);
  world.clock = 150;
  world.scoreHome = 2; world.scoreAway = 1;
  world.phase = 'end';
  world.phaseT = 0;
  world.crowdExcite = 0.4;
}
