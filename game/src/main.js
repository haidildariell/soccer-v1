// main.js — loop game Derbi Senja: state machine, kontrol pemain, stamina, gol, peluit akhir.
import { CANVAS_W, CANVAS_H, MATCH_SECONDS, SPEEDS, STAMINA, HOME, AWAY } from './config.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stepBall, checkGoal, releaseBall, passBall, shootAtGoal, tryTakeBall, movePlayer, dist } from './physics.js';
import { stepTeammate, stepOpponent, nearestToBall, aiDecideWithBall } from './ai.js';
import { parseShot, applyShot } from './shots.js';
import {
  drawStadium, drawPitch, drawGoals, drawBall, drawScoreboard,
  drawBanner, drawTitle, drawEndScreen, drawHint, drawPlayer,
} from './render.js';
import { mulberry32 } from './config.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const world = createWorld();
const input = createInput(canvas);
const audio = createAudio();
const rng = mulberry32(20261207);
let aiCooldown = 0;
let controlled = null;
let shotMode = parseShot(window.location.search);

function pickControlled() {
  const b = world.ball;
  const mates = world.home;
  controlled = nearestToBall(mates, b);
  return controlled;
}

function startMatch() {
  world.scoreHome = 0;
  world.scoreAway = 0;
  world.clock = 0;
  world.kickoff(HOME);
  audio.unlock();
  audio.crowdStart();
  audio.whistle(1);
  pickControlled();
}

function onGoal(scoringTeam) {
  if (scoringTeam === 'home') { world.scoreHome++; world.lastScorer = world.ball.owner; }
  else world.scoreAway++;
  world.phase = 'goal';
  world.phaseT = 0;
  world.crowdExcite = 1;
  audio.goalCheer();
  audio.crowdExcite(1);
  for (const p of (scoringTeam === 'home' ? world.home : world.away)) p.celebrate = 1;
  releaseBall(world);
}

function endMatch() {
  world.phase = 'end';
  world.phaseT = 0;
  audio.whistle(3);
  audio.crowdExcite(0.3);
}

function stepPlay(dt) {
  const dts = dt / 60; // dt frame -> detik, untuk jam laga dan timer fase
  world.clock += dts;
  world.phaseT += dts;
  if (world.crowdExcite > 0) world.crowdExcite = Math.max(0, world.crowdExcite - dts * 0.25);
  for (const p of world.allPlayers()) if (p.celebrate > 0) p.celebrate = Math.max(0, p.celebrate - dts);

  // --- Kontrol pemain: yang terdekat bola di tim kandang.
  if (!controlled || controlled.team !== HOME) pickControlled();
  else if (world.ball.owner && world.ball.owner.team === HOME) {
    // Saat tim menguasai bola, kontrol pindah ke pembawa bola.
    controlled = world.ball.owner;
  } else {
    const near = nearestToBall(world.home, world.ball);
    if (near && dist(near.x, near.y, world.ball.x, world.ball.y) < 220) controlled = near;
  }

  const mv = input.moveVector();
  const sprinting = input.sprinting() && (mv.x !== 0 || mv.y !== 0);
  // Stamina: sprint menguras, jalan/pelan memulihkan.
  if (sprinting && controlled.stamina > 0) {
    controlled.stamina = Math.max(0, controlled.stamina - STAMINA.sprintDrain);
  } else {
    controlled.stamina = Math.min(STAMINA.max, controlled.stamina + (mv.x || mv.y ? STAMINA.walkRegen : STAMINA.idleRegen));
  }
  const speed = sprinting && controlled.stamina > 0 ? SPEEDS.sprint : SPEEDS.walk;
  movePlayer(controlled, mv.x * speed, mv.y * speed, dt);
  tryTakeBall(world, controlled);

  // Operan: klik mouse mengoper ke arah klik (rekan terdekat titik klik).
  const click = input.consumeClick();
  if (click && world.ball.owner === controlled) {
    const mates = world.home.filter((m) => m !== controlled && m.role !== 'GK');
    let best = null, bd = Infinity;
    for (const m of mates) {
      const d = dist(m.x, m.y, click.x, click.y);
      if (d < bd) { bd = d; best = m; }
    }
    if (best) {
      passBall(world, controlled, best.x, best.y);
      audio.kick(0.5);
      pickControlled();
    }
  }
  // Tembakan: Spasi menembak ke gawang lawan.
  if (input.shootPressed()) {
    input.consumeShoot();
    if (world.ball.owner === controlled) {
      shootAtGoal(world, controlled, rng);
      audio.kick(1);
      pickControlled();
    }
  }

  // AI: rekan + lawan + kiper.
  for (const p of world.home) stepTeammate(p, world, dt, controlled);
  for (const p of world.away) stepOpponent(p, world, dt);

  // AI lawan yang menguasai bola memutuskan operan/tembakan.
  if (world.ball.owner && world.ball.owner.team === AWAY) {
    aiCooldown = aiDecideWithBall(world.ball.owner, world, rng, dts, aiCooldown);
  } else if (aiCooldown > 0) aiCooldown -= dts;

  stepBall(world, dt);

  const goal = checkGoal(world);
  if (goal) { onGoal(goal); return; }
  if (world.clock >= MATCH_SECONDS) { endMatch(); }
}

function step(dt) {
  if (world.phase === 'play') stepPlay(dt);
  else if (world.phase === 'goal') {
    world.phaseT += dt / 60;
    if (world.crowdExcite > 0) world.crowdExcite = Math.max(0, world.crowdExcite - (dt / 60) * 0.2);
    if (world.phaseT > 2.6) {
      const nextKicker = world.scoreHome + world.scoreAway > 0 ? AWAY : HOME;
      world.kickoff(world.lastScorer && world.lastScorer.team === HOME ? AWAY : HOME);
      void nextKicker;
      pickControlled();
    }
  } else if (world.phase === 'end') {
    world.phaseT += dt;
  }
}

function render(t) {
  drawStadium(ctx, world, t);
  drawPitch(ctx);
  drawGoals(ctx);
  // Pemain: gambar tim tamu dulu, lalu kandang, lalu bola.
  for (const p of world.away) drawPlayer(ctx, p, false);
  for (const p of world.home) drawPlayer(ctx, p, p === controlled && world.phase === 'play');
  drawBall(ctx, world.ball);
  drawScoreboard(ctx, world);
  if (world.phase === 'title') drawTitle(ctx, world);
  else if (world.phase === 'goal') drawBanner(ctx, 'GOL!', `${world.lastScorer ? world.lastScorer.team.name : 'Garuda Senja'} mencetak gol  •  ${world.scoreHome} - ${world.scoreAway}`, '#d7263d');
  else if (world.phase === 'end') drawEndScreen(ctx, world);
  else drawHint(ctx, 'WASD gerak  •  Shift sprint (stamina)  •  Klik operan  •  Spasi tembak  •  R restart');
}

let last = performance.now();
function loop(now) {
  // Timestep tetap dalam satuan frame (60fps): semua kecepatan di fisika adalah px/frame.
  const dtf = Math.min(3, ((now - last) / 1000) * 60);
  last = now;
  step(dtf);
  render(now / 1000);
  requestAnimationFrame(loop);
}

// Input global: Enter kickoff dari title, R restart dari layar akhir.
window.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && world.phase === 'title') startMatch();
  if ((e.key === 'r' || e.key === 'R') && (world.phase === 'end' || world.phase === 'play')) startMatch();
});
canvas.addEventListener('mousedown', () => {
  if (world.phase === 'title') startMatch();
});

// Hook baca-saja untuk playtest otomatis (tidak mengubah gameplay).
window.__derbi = { world, get controlled() { return controlled; } };
if (shotMode) {
  applyShot(world, shotMode);
  if (shotMode !== 'start') pickControlled();
  render(1.2);
  document.title = `Derbi Senja — shot ${shotMode}`;
} else {
  world.kickoff(HOME);
  world.phase = 'title';
  world.clock = 0;
  requestAnimationFrame(loop);
}
