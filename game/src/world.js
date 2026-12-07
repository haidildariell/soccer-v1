// world.js — lapangan, tim, pemain, dan posisi kickoff.
// Satu-satunya tempat yang tahu di mana setiap pemain berdiri.
import { PITCH, FORMATION, HOME, AWAY, STAMINA, GOAL_MOUTH, GOAL_DEPTH } from './config.js';

export function goalCenter(team) {
  // Gawang yang dijaga tim ini (gawang sendiri).
  const x = team === HOME ? PITCH.x - GOAL_DEPTH : PITCH.x + PITCH.w + GOAL_DEPTH;
  return { x, y: PITCH.y + PITCH.h / 2 };
}

export function attackGoalCenter(team) {
  // Gawang yang diserang tim ini.
  const x = team === HOME ? PITCH.x + PITCH.w + GOAL_DEPTH : PITCH.x - GOAL_DEPTH;
  return { x, y: PITCH.y + PITCH.h / 2 };
}

export function makePlayer(team, idx, formation) {
  const f = formation[idx];
  return {
    team, idx, role: f.role,
    homeX: f.x, homeY: f.y,
    x: 0, y: 0, vx: 0, vy: 0,
    stamina: STAMINA.max,
    hasBall: false,
    celebrate: 0,
  };
}

export function placeFormation(players, team, kickoffSide) {
  // kickoffSide: +1 = tim ini kickoff dari kiri, -1 = dari kanan.
  for (const p of players) {
    const fx = kickoffSide > 0 ? p.homeX : 1 - p.homeX;
    p.x = PITCH.x + fx * PITCH.w;
    p.y = PITCH.y + p.homeY * PITCH.h;
    p.vx = 0; p.vy = 0; p.hasBall = false; p.celebrate = 0;
  }
}

export function createWorld() {
  const home = FORMATION.map((_, i) => makePlayer(HOME, i, FORMATION));
  const away = FORMATION.map((_, i) => makePlayer(AWAY, i, FORMATION));
  placeFormation(home, HOME, 1);
  placeFormation(away, AWAY, -1);
  return {
    home, away,
    ball: { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2, vx: 0, vy: 0, z: 0, vz: 0, owner: null },
    scoreHome: 0,
    scoreAway: 0,
    clock: 0, // detik laga nyata
    phase: 'title', // title | play | goal | end
    phaseT: 0,
    lastScorer: null,
    goalFlash: 0,
    crowdExcite: 0,
    message: '',
    allPlayers() { return [...this.home, ...this.away]; },
    kickoff(kickingTeam) {
      placeFormation(this.home, HOME, 1);
      placeFormation(this.away, AWAY, -1);
      this.ball.x = PITCH.x + PITCH.w / 2;
      this.ball.y = PITCH.y + PITCH.h / 2;
      this.ball.vx = 0; this.ball.vy = 0; this.ball.z = 0; this.ball.vz = 0;
      const fw = (kickingTeam === HOME ? this.home : this.away).find((p) => p.role === 'FW');
      // Penyerang kickoff berdiri di belakang bola, bola jadi miliknya.
      fw.x = this.ball.x - kickingTeam.attackDir * 24;
      fw.y = this.ball.y + 6;
      this.ball.owner = fw;
      fw.hasBall = true;
      this.phase = 'play';
      this.phaseT = 0;
    },
  };
}

// Jam pertandingan yang tampil: detik nyata dipetakan ke 90 menit.
export function displayClock(seconds) {
  const total = Math.min(90 * 60, Math.floor((seconds / 150) * 90 * 60));
  const m = String(Math.floor(total / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function goalMouthRect(side) {
  // side: 'left' | 'right' — mulut gawang di garis lapangan.
  const cy = PITCH.y + PITCH.h / 2;
  const x = side === 'left' ? PITCH.x : PITCH.x + PITCH.w;
  return { x, y: cy - GOAL_MOUTH / 2, w: GOAL_DEPTH, h: GOAL_MOUTH };
}
