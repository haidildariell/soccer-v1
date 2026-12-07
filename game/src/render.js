// render.js — semua yang terlihat: stadion senja, tribun + crowd, lapangan bermarkah,
// gawang, pemain berkostum, bola, scoreboard, banner, dan layar title / akhir.
import { CANVAS_W, CANVAS_H, PITCH, GOAL_MOUTH, GOAL_DEPTH, PLAYER_R, BALL_R, HOME, AWAY } from './config.js';
import { displayClock } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawStadium(ctx, world, t) {
  // Langit senja di atas tribun.
  const sky = ctx.createLinearGradient(0, 0, 0, PITCH.y);
  sky.addColorStop(0, '#2b1a4d');
  sky.addColorStop(0.55, '#c94b6d');
  sky.addColorStop(1, '#f2a65a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, PITCH.y);
  // Matahari senja.
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(CANVAS_W - 150, 42, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,217,138,0.25)';
  ctx.beginPath();
  ctx.arc(CANVAS_W - 150, 42, 40, 0, Math.PI * 2);
  ctx.fill();
  // Tribun bawah (di bawah lapangan).
  ctx.fillStyle = '#1c2340';
  ctx.fillRect(0, PITCH.y + PITCH.h, CANVAS_W, CANVAS_H - (PITCH.y + PITCH.h));
  drawCrowd(ctx, world, 0, 8, CANVAS_W, PITCH.y - 14, t);
  drawCrowd(ctx, world, 0, PITCH.y + PITCH.h + 10, CANVAS_W, CANVAS_H - (PITCH.y + PITCH.h) - 12, t);
}

function drawCrowd(ctx, world, x0, y0, w, h, t) {
  // Crowd = titik-titik warna-warni; saat gol mereka "melompat" (offset y berdenyut).
  const jump = world.crowdExcite > 0 ? 1 : 0;
  const cols = ['#f4f1de', '#e07a5f', '#81b29a', '#f2cc8f', '#3d405b', '#e63946', '#457b9d'];
  const stepX = 14, stepY = 13;
  let i = 0;
  for (let y = y0; y < y0 + h - 4; y += stepY) {
    for (let x = x0 + 8; x < x0 + w - 8; x += stepX) {
      const c = cols[(i * 7 + Math.floor(y / stepY) * 3) % cols.length];
      const jy = jump ? Math.abs(Math.sin(t * 6 + i * 0.9)) * -5 * world.crowdExcite : 0;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x, y + jy, 3.4, 0, Math.PI * 2);
      ctx.fill();
      i++;
    }
  }
}

export function drawPitch(ctx) {
  // Rumput belang senja.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3f9e4d' : '#378f45';
    ctx.fillRect(PITCH.x + (i * PITCH.w) / 10, PITCH.y, PITCH.w / 10, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  // Garis tepi.
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Garis tengah + lingkaran tengah + titik tengah.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Kotak penalti + kotak gawang + titik penalti + busur, kiri dan kanan.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 168), PITCH.y + PITCH.h / 2 - 190, 168, 380);
    ctx.strokeRect(Math.min(x0, x0 + dir * 64), PITCH.y + PITCH.h / 2 - 110, 64, 220);
    ctx.beginPath();
    ctx.arc(x0 + dir * 116, PITCH.y + PITCH.h / 2, 5, 0, Math.PI * 2);
    ctx.fill();
    // Busur penalti.
    ctx.beginPath();
    ctx.arc(x0 + dir * 116, PITCH.y + PITCH.h / 2, 88, side === 0 ? -0.9 : Math.PI - 0.9, side === 0 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
    // Busur sudut: seperempat lingkaran di dalam lapangan.
    const cyTop = PITCH.y, cyBot = PITCH.y + PITCH.h;
    ctx.beginPath();
    ctx.arc(x0, cyTop, 16, side === 0 ? 0 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x0, cyBot, 16, side === 0 ? -Math.PI / 2 : Math.PI, side === 0 ? 0 : Math.PI * 1.5);
    ctx.stroke();
  }
}

export function drawGoals(ctx) {
  const cy = PITCH.y + PITCH.h / 2;
  for (const side of ['left', 'right']) {
    const x = side === 'left' ? PITCH.x - GOAL_DEPTH : PITCH.x + PITCH.w;
    // Jaring: kotak putih bergaris.
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(x, cy - GOAL_MOUTH / 2, GOAL_DEPTH, GOAL_MOUTH);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    for (let gy = cy - GOAL_MOUTH / 2 + 10; gy < cy + GOAL_MOUTH / 2; gy += 12) {
      ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + GOAL_DEPTH, gy); ctx.stroke();
    }
    for (let gx = x + 8; gx < x + GOAL_DEPTH; gx += 9) {
      ctx.beginPath(); ctx.moveTo(gx, cy - GOAL_MOUTH / 2); ctx.lineTo(gx, cy + GOAL_MOUTH / 2); ctx.stroke();
    }
    // Tiang gawang.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 2, cy - GOAL_MOUTH / 2 - 4, 5, 8);
    ctx.fillRect(x - 2, cy + GOAL_MOUTH / 2 - 4, 5, 8);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, cy - GOAL_MOUTH / 2);
    ctx.lineTo(x, cy + GOAL_MOUTH / 2);
    ctx.stroke();
  }
}

function drawPlayer(ctx, p, isControlled) {
  const team = p.team;
  // Bayangan.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_R + 2, PLAYER_R, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Badan (kostum) + trim.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.shirtTrim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R - 1, 0, Math.PI * 2);
  ctx.stroke();
  // Nomor punggung.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.idx + 1), p.x, p.y + 0.5);
  // Kiper: sarung tangan kuning (lingkaran kecil di samping).
  if (p.role === 'GK') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(p.x - PLAYER_R - 2, p.y, 4, 0, Math.PI * 2);
    ctx.arc(p.x + PLAYER_R + 2, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ring kontrol: pemain yang dikendalikan user.
  if (isControlled) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Bar stamina kecil di atas pemain kontrol / saat sprint.
  if (isControlled) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(p.x - 16, p.y - PLAYER_R - 12, 32, 5);
    ctx.fillStyle = p.stamina > 30 ? '#4ade80' : '#f87171';
    ctx.fillRect(p.x - 15, p.y - PLAYER_R - 11, 30 * (p.stamina / 100), 3);
  }
  // Perayaan gol: lengan ke atas (dua garis).
  if (p.celebrate > 0) {
    ctx.strokeStyle = team.shirtTrim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x - 8, p.y - 8); ctx.lineTo(p.x - 14, p.y - 22);
    ctx.moveTo(p.x + 8, p.y - 8); ctx.lineTo(p.x + 14, p.y - 22);
    ctx.stroke();
  }
}

export function drawBall(ctx, ball) {
  // Bayangan di tanah (terpisah saat bola melambung).
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL_R + 2, BALL_R, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - (ball.z || 0) * 3;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL_R, 0, Math.PI * 2);
  ctx.stroke();
  // Panel hitam bola.
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(ball.x - 2, by - 2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 4, by + 3, 2, 0, Math.PI * 2);
  ctx.fill();
}

export function drawScoreboard(ctx, world) {
  const w = 460, h = 56, x = (CANVAS_W - w) / 2, y = 10;
  ctx.fillStyle = 'rgba(10,12,28,0.88)';
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillStyle = '#f4c542';
  ctx.fillText('GRD', x + 52, y + h / 2);
  ctx.fillStyle = '#7db4ff';
  ctx.fillText('KMD', x + w - 52, y + h / 2);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`${world.scoreHome} - ${world.scoreAway}`, x + w / 2, y + h / 2 - 2);
  // Jam pertandingan di bawah skor.
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#facc15';
  ctx.fillText(displayClock(world.clock), x + w / 2, y + h - 12);
  // Nama tim kecil di bawah board.
  ctx.font = '12px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.textAlign = 'left';
  ctx.fillText('Garuda Senja', x + 8, y + h + 16);
  ctx.textAlign = 'right';
  ctx.fillText('Komodo Biru', x + w - 8, y + h + 16);
  // Indikator fase.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e5e7eb';
  const label = world.phase === 'goal' ? 'GOL!' : world.phase === 'end' ? 'FULL TIME' : world.phase === 'title' ? 'DERBI SENJA' : 'BABAK BERJALAN';
  ctx.fillText(label, x + w / 2, y + h + 16);
}

export function drawBanner(ctx, text, sub, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = color;
  rr(ctx, CANVAS_W / 2 - 330, CANVAS_H / 2 - 90, 660, 150, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  rr(ctx, CANVAS_W / 2 - 330, CANVAS_H / 2 - 90, 660, 150, 16);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText(text, CANVAS_W / 2, CANVAS_H / 2 - 18);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(sub, CANVAS_W / 2, CANVAS_H / 2 + 42);
}

export function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(10,8,32,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('DERBI SENJA', CANVAS_W / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('Garuda Senja  vs  Komodo Biru', CANVAS_W / 2, 360);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#e5e7eb';
  ctx.fillText('WASD / Panah gerak  •  Shift sprint  •  Klik mouse operan  •  Spasi tembak', CANVAS_W / 2, 430);
  ctx.fillText('Laga 90 menit  •  5 lawan 5 + kiper  •  Gol terbanyak menang', CANVAS_W / 2, 462);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Tekan ENTER atau klik untuk kickoff', CANVAS_W / 2, 530);
}

export function drawEndScreen(ctx, world) {
  ctx.fillStyle = 'rgba(10,8,32,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('PELUIT AKHIR', CANVAS_W / 2, 250);
  const winner = world.scoreHome > world.scoreAway ? 'Garuda Senja' : world.scoreAway > world.scoreHome ? 'Komodo Biru' : 'Seri';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(`${world.scoreHome}  -  ${world.scoreAway}`, CANVAS_W / 2, 340);
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(winner === 'Seri' ? 'Hasil imbang di Derbi Senja' : `${winner} memenangkan derbi!`, CANVAS_W / 2, 400);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#e5e7eb';
  ctx.fillText('Garuda Senja vs Komodo Biru  •  Stadion Senja', CANVAS_W / 2, 448);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Tekan R untuk main lagi', CANVAS_W / 2, 520);
}

export function drawHint(ctx, text) {
  ctx.font = '15px sans-serif';
  const w = ctx.measureText(text).width + 24;
  ctx.fillStyle = 'rgba(10,12,28,0.75)';
  rr(ctx, 12, CANVAS_H - 30, w, 22, 11);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fillText(text, 24, CANVAS_H - 19);
}

export { HOME, AWAY, drawPlayer };
