// config.js — semua konstanta Derbi Senja: ukuran lapangan, tim, warna, aturan laga.
export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// Lapangan (pitch) di dalam canvas; tribun mengelilinginya.
export const PITCH = { x: 60, y: 96, w: 1160, h: 632 };
export const GOAL_MOUTH = 150; // tinggi mulut gawang
export const GOAL_DEPTH = 26;
export const PLAYER_R = 13;
export const BALL_R = 9;

// Durasi laga nyata (detik) yang dipetakan ke 90 menit di jam pertandingan.
export const MATCH_SECONDS = 150;
export const DISPLAY_MINUTES = 90;

// Tim: kandang menyerang ke kanan, tamu menyerang ke kiri.
export const HOME = {
  name: 'Garuda Senja',
  short: 'GRD',
  shirt: '#d7263d',
  shirtTrim: '#f4c542',
  shorts: '#ffffff',
  socks: '#d7263d',
  attackDir: 1,
};
export const AWAY = {
  name: 'Komodo Biru',
  short: 'KMD',
  shirt: '#1d4ed8',
  shirtTrim: '#ffffff',
  shorts: '#0f2a6b',
  socks: '#1d4ed8',
  attackDir: -1,
};

// Formasi 5v5 + kiper (posisi relatif: 0..1 sepanjang lapangan, 0..1 lebar).
// x diukur dari gawang sendiri menuju gawang lawan.
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.5 },
  { role: 'DF', x: 0.22, y: 0.22 },
  { role: 'DF', x: 0.22, y: 0.78 },
  { role: 'MF', x: 0.45, y: 0.32 },
  { role: 'MF', x: 0.45, y: 0.68 },
  { role: 'FW', x: 0.68, y: 0.5 },
];

export const SPEEDS = { walk: 2.6, sprint: 4.1, ai: 2.4, gk: 2.8 };
export const STAMINA = { max: 100, sprintDrain: 0.55, walkRegen: 0.22, idleRegen: 0.35 };
export const BALL = { friction: 0.985, maxSpeed: 15, passSpeed: 9.5, shootSpeed: 13.5, dribbleGap: 20 };

// RNG deterministik (mulberry32) agar ?shot= selalu me-render frame yang sama.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const SHOT_SEED = 20261207;
