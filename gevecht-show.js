/* De speciale aanvallen in beeld, één show per vechter. De regels (schade enzovoort) staan in gevecht-regels.js.
   Elke show krijgt z mee: g en P (tekenen), K (maat van de vechters), hw (halve breedte), RH (hoogte), V (de vloer), p (wie aanvalt), q (wie het krijgt),
   r (1 = naar rechts, -1 = naar links), t (tijd), u (0 tot 1, op 1 valt de klap) en v (0 tot 1, de nasleep).
   cue = geluidjes onderweg, pose = hoe de vechters bewegen, achter/voor = tekenen achter of voor de vechters, na/naPose/naAchter = hetzelfde maar dan na de klap */
const stuk = (u, a, b) => Math.max(0, Math.min(1, (u - a) / (b - a))), glij = q => q < .5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2, meng = (a, b, q) => a + (b - a) * q;
// een lijn langs losse punten, met zwarte rand
function draad(g, l, kleur, dik) { if (l.length < 2) return; g.lineCap = g.lineJoin = "round"; for (const [c, w] of [[INK, dik + 4], [kleur, dik]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); l.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); } }
// dingen die na de klap alle kanten op vliegen en vallen
function strooi(z, n, x, y, ver, teken) { for (let i = 0; i < n; i++) { const a = i * 2.4 + 1, k = .5 + i * .37 % .5; z.g.save(); z.g.globalAlpha *= Math.min(1, (1 - z.v) * 2.5); z.g.translate(x + Math.cos(a) * ver * k * z.v, y - Math.abs(Math.sin(a)) * ver * k * z.v * 1.2 + z.v * z.v * 190 * z.K); z.g.rotate(i + z.v * 5); teken(i); z.g.restore(); } }
const veer = P => { P.o(0, 0, 11, 4, "#fff", 1.8); P.l("M-14 0H8", INK, 1.2); };

const SHOW = {
  // Spice Vader: een pak kokende melk leeggieten
  lava: {
    cue: [[.12, "gooi"], [.58, "brand"]],
    voor(z) {
      const { K, V, p, q, r, u, t } = z, a = glij(stuk(u, .12, .5)), x = meng(p.x + r * 80 * K, q.x - r * 80 * K, a), y = V + meng(-190 * K, -Math.min(440 * K, z.RH - 95), a), giet = stuk(u, .6, 1);
      if (giet) { const x0 = x + r * 42 * K, y0 = y + 26 * K, y1 = meng(y0, V - 290 * K, Math.min(1, giet * 1.25)); const l = [...Array(9).keys()].map(i => { const s = i / 8; return [meng(x0, q.x, Math.sqrt(s)) + Math.sin(t / 60 + i) * 2, meng(y0, y1, s * s)]; }); draad(z.g, l, "#ff7a00", 26 * K); draad(z.g, l.slice(0, 8), "#ff7a00", 22 * K); z.g.strokeStyle = "#ffd000"; z.g.lineWidth = 9 * K; z.g.beginPath(); l.forEach(([a, b], i) => i ? z.g.lineTo(a, b) : z.g.moveTo(a, b)); z.g.stroke(); }
      z.beeld("melk", x, y, 1.5 * K, r * 2.05 * glij(stuk(u, .45, .64)) + Math.sin(t / 40) * .04, 100);
      for (let i = 0; i < 3; i++) z.P.gr(x + (i - 1) * 26 * K, y - 52 * K, K * (1.3 + Math.sin(t / 60 + i * 2) * .2), () => vlam(z.P, 0, 0, 1));
    },
    na(z) { const { K, V, q, v, t } = z, k = Math.sin(Math.min(1, v * 1.15) * Math.PI); z.P.o(q.x, V, 120 * K * Math.min(1, v * 5), 15 * K, "#ff7a00", 3); z.P.o(q.x, V, 84 * K * Math.min(1, v * 5), 8 * K, "#ffd000", 0); for (let i = 0; i < 9; i++) z.P.gr(q.x + (i - 4) * 27 * K, V - 8 * K - (4 - Math.abs(i - 4)) * 3 * K, .05 + K * k * (2.1 + i * 1.7 % 1.6 + Math.sin(t / 55 + i) * .25), () => vlam(z.P, 0, -10, 1)); }
  },
  // Woeschloe: een kom koude soep, ondersteboven op je hoofd
  soep: {
    cue: [[.15, "gooi"]],
    voor(z) {
      const { K, V, p, q, r, u } = z, plek = s => { const a = stuk(s, .15, 1); return [meng(p.x + r * 80 * K, q.x, a), V + meng(-190, -345, a) * K - Math.sin(a * Math.PI) * 120 * K]; };
      for (let i = 7; i > 0; i--) if (u > .2 + i * .03) { const [x, y] = plek(u - i * .045); z.P.o(x, y + i * i * 2 * K, (13 - i) * K, (13 - i) * K, "#e3170a", 2); }
      const [x, y] = plek(u); z.beeld("soep", x, y, 1.75 * K, r * stuk(u, .15, 1) * Math.PI * 3);
    },
    na(z) {
      const { K, V, q, v } = z, af = stuk(v, .72, 1);
      for (let i = 0; i < 7; i++) { const x = q.x + (i - 3) * 17 * K, l = Math.min(1, v * 2.2) * (60 + i * 47 % 95) * K; draad(z.g, [[x, V - 318 * K], [x, V - 318 * K + l]], "#e3170a", 9 * K); }
      z.g.save(); z.g.globalAlpha *= 1 - af; z.beeld("soep", q.x + z.r * af * 90 * K, V - (332 - af * 60) * K, 1.75 * K, Math.PI + Math.sin(v * 22) * .12 * (1 - v) + af * 1.5); z.g.restore();
      strooi(z, 8, q.x, V - 300 * K, 150 * K, i => z.P.o(0, 0, 8 * K, 8 * K, i % 3 ? "#e3170a" : "#5fbf5a", 2));
    }
  },
  // Michelle: een bol wol die je helemaal inpakt
  wol: {
    cue: [[.08, "gooi"], [.55, "hop"], [.7, "hop"], [.85, "hop"]],
    plek(z, s) { const { K, V, p, q, r } = z; if (s < .5) return [meng(p.x + r * 78 * K, q.x - r * 62 * K, stuk(s, .08, .5)), V - 24 * K - Math.abs(Math.sin(s * 19)) * 16 * K, 1]; const e = stuk(s, .5, 1), a = Math.PI + e * Math.PI * 7; return [q.x + r * Math.cos(a) * 66 * K, V - (26 + e * 190) * K + Math.sin(a) * 15 * K, Math.sin(a) > -.05 ? 1 : 0]; },
    lijn(z, voor, tot) { let l = []; const klaar = () => { draad(z.g, l, "#a55fe0", 6 * z.K); l = []; }; for (let s = .08; s <= tot; s += .006) { const [x, y, v] = this.plek(z, s); if (!!v == voor) l.push([x, y]); else klaar(); } klaar(); },
    achter(z) { this.lijn(z, false, z.u); },
    voor(z) { const { K, p, r, V, u } = z; draad(z.g, [[p.x + r * 70 * K, V - 120 * K], [p.x + r * 78 * K, V - 24 * K]], "#a55fe0", 6 * K); this.lijn(z, true, u); const [x, y] = this.plek(z, u); z.beeld("wol", x, y, K * 1.25, r * u * 26); },
    naAchter(z) { z.g.save(); z.g.globalAlpha = 1 - stuk(z.v, .5, 1); this.lijn(z, false, 1); z.g.restore(); },
    na(z) { z.g.save(); z.g.globalAlpha = 1 - stuk(z.v, .5, 1); this.lijn(z, true, 1); z.g.restore(); }
  },
  // Lélé: twee sneeuwballen, en dan de echte
  sneeuw: {
    cue: [[.06, "gooi"], [.22, "gooi"], [.36, "raak"], [.5, "raak"], [.55, "brand"]],
    bal: z => { const e = stuk(z.u, .52, 1), k = (34 + e * 78) * z.K; return [meng(-z.r * (z.hw + 120 * z.K), z.q.x - z.r * 45 * z.K, e), k, e]; },
    pose(z) { const { p, K } = z, [x, , e] = this.bal(z), d = Math.abs(x - p.x) / (190 * K); p.y = e && d < 1 ? -(1 - d * d) * 190 * K : 0; p.rot = p.y ? 0 : z.u < .5 ? Math.sin(z.u * 38) * .16 : 0; if (z.u > .36 && z.u < .42 || z.u > .5 && z.u < .56) z.q.flits = z.t + 40; },
    voor(z) {
      const { K, V, p, q, r, u } = z; for (const [a, b] of [[.06, .36], [.22, .5]]) if (u > a && u < b) { const e = stuk(u, a, b); z.beeld("sneeuw", meng(p.x + r * 80 * K, q.x, e), V - 210 * K - Math.sin(e * Math.PI) * 80 * K, 1.3 * K, e * 6); }
      const [x, k, e] = this.bal(z); if (e) { z.P.o(x, V - k, k, k, "#fff", 4); z.g.save(); z.g.translate(x, V - k); z.g.rotate(r * e * 9); for (const [a, b, c] of [[.4, -.3, .2], [-.5, .2, .26], [.1, .6, .15], [-.2, -.6, .12]]) z.P.o(a * k, b * k, c * k, c * k * .7, "#cfe3f5", 0); z.g.restore(); }
    },
    na(z) { const { K, V, q } = z; strooi(z, 16, q.x, V - 120 * K, 230 * K, i => z.P.o(0, 0, (12 + i % 4 * 7) * K, (12 + i % 4 * 7) * K, i % 3 ? "#fff" : "#dcebf8", 2.5)); z.g.save(); z.g.globalAlpha = 1 - stuk(z.v, .6, 1); z.P.gr(q.x, V + 4, K * 1.1, () => z.P.s("M-120 6Q-100 -40 -58 -34Q-30 -74 6 -50Q48 -72 66 -34Q108 -36 120 6Z", "#fff", 4)); z.g.restore(); } // een hoop sneeuw om de voeten
  },
  // Joekoepoekoe: een parelhoen zo groot als een auto
  hoen: {
    cue: [[.1, "start"], [.5, "gooi"]],
    pose(z) { z.p.rot = -.16 * stuk(z.u, .05, .3); z.p.y = z.u < .4 ? -Math.abs(Math.sin(z.u * 24)) * 12 : 0; },
    achter(z) { const e = stuk(z.u, .25, 1); z.g.fillStyle = "#0006"; z.g.beginPath(); z.g.ellipse(z.q.x, z.V + 2, 150 * z.K * e, 20 * z.K * e, 0, 0, 7); z.g.fill(); },
    voor(z) { const e = stuk(z.u, .5, 1), { K, V, q, t } = z; if (e) z.kip(q.x + Math.sin(t / 30) * 2, V + meng(-z.RH - 60, -300 * K, e * e), 2.7 * K, z.t / 60 & 1); },
    naPose(z) { const v = z.v; z.q.plat = v < .5 ? .42 + Math.sin(v * 30) * .03 * (1 - v * 2) : v < .72 ? meng(.42, 1.12, stuk(v, .5, .72)) : meng(1.12, 1, stuk(v, .72, .9)); },
    na(z) { const { K, V, q, v } = z, w = stuk(v, .48, 1); if (w < 1) z.kip(q.x + z.r * w * 160 * K, V - (142 + w * w * 700 + Math.sin(w * 3) * 80) * K, 2.7 * K, v * 14 & 1); strooi(z, 12, q.x, V - 190 * K, 240 * K, () => veer(z.P)); }
  },
  // Meierood: drie keer steeds harder vloeken
  vloek: {
    cue: [[.04, "mis"], [.36, "raak"], [.3, "mis"], [.64, "raak"], [.55, "hard"]],
    pose(z) { z.p.mood = "heet"; z.p.sx = 1 + .07 * Math.sin(z.u * 40); z.p.rot = Math.sin(z.t / 22) * .05; if (z.u > .36 && z.u < .42 || z.u > .64 && z.u < .7) z.q.flits = z.t + 40; },
    voor(z) {
      const { K, V, p, q, r, u, t } = z; [["!#@", .04, .36, .8], ["*%&!", .3, .64, 1.15], ["!#@%&!!", .55, 1, 1.9]].forEach(([s, a, b, k], i) => { const e = stuk(u, a, b); if (!e || e == 1 && b < 1) return; z.P.gr(meng(p.x + r * 60 * K, q.x, e * e), V - (225 + Math.sin(e * 3) * 24) * K, K * k * (.35 + e * .85), () => { const l = s.length * 17 + 24; z.P.b(-l / 2, -31, l, 62, 24, i == 2 ? "#e3170a" : "#fff", 4); z.P.t(s, 0, 3, 40, i == 2 ? "#fff" : "#e3170a", 0); }, Math.sin(t / 26 + i) * .09); });
    },
    na(z) { strooi(z, 9, z.q.x, z.V - 210 * z.K, 260 * z.K, i => z.P.t("!#@%&*?!$"[i], 0, 0, 44 * z.K, i % 2 ? "#e3170a" : "#fff", 6)); }
  },
  // Obier-Wan: het zwaard van bier
  bier: {
    cue: [[.1, "brand"], [.4, "hop"], [.55, "hop"], [.86, "gooi"]],
    pose(z) { const { p, q, r, u, K } = z, x0 = z.x0, loop = stuk(u, .4, .72); p.x = meng(x0, q.x - r * 150 * K, glij(loop)); p.y = loop && loop < 1 ? -Math.sin(loop * Math.PI) * 90 * K : 0; p.rot = u < .72 ? -.1 * stuk(u, .1, .3) : u < .86 ? -.1 - .24 * stuk(u, .72, .86) : meng(-.34, .36, stuk(u, .86, 1) ** 2); },
    zwaard(z, hoek, lang) { const { g, P, K, V, p, r, t } = z; if (lang < .02) return; g.save(); g.translate(p.x + r * 66 * K, V + p.y - 118 * K); g.scale(r, 1); g.rotate(hoek); const l = 245 * K * lang; g.globalAlpha *= .35; g.fillStyle = "#ffe14a"; g.beginPath(); g.roundRect(-25 * K, -l - 20 * K, 50 * K, l + 24 * K, 25 * K); g.fill(); g.globalAlpha /= .35; P.b(-13 * K, -l, 26 * K, l, 12 * K, "#ffb400", 3.5); P.b(-5 * K, -l + 8 * K, 7 * K, Math.max(1, l - 20 * K), 3 * K, "#fff3a8", 0); for (let i = 0; i < 4; i++) { const b = (t / 700 + i / 4) % 1; P.o((i % 2 ? 4 : -3) * K, -l * b, 3 * K, 3 * K, "#fff", 0); } for (const [x, y, k] of [[-11, 0, 13], [11, -2, 13], [0, -10, 15]]) P.o(x * K, -l + y * K, k * K, k * K, "#fff", 3); P.b(-15 * K, -6 * K, 30 * K, 30 * K, 5 * K, "#8a5a2a", 3); g.restore(); },
    voor(z) { const u = z.u; this.zwaard(z, u < .86 ? meng(.15, -.75, stuk(u, .3, .84)) : meng(-.75, 1.75, stuk(u, .86, 1) ** 2), stuk(u, .1, .32)); },
    na(z) { const { g, K, V, q, r, v } = z; this.zwaard(z, 1.75, 1 - stuk(v, .15, .5)); if (v < .4) { g.save(); g.globalAlpha = 1 - v / .4; g.translate(q.x, V - 190 * K); g.scale(r, 1); g.rotate(-.5); g.fillStyle = "#fff3a8"; g.beginPath(); g.moveTo(-190 * K, 0); g.quadraticCurveTo(0, -30 * K, 190 * K, 0); g.quadraticCurveTo(0, 30 * K * (1 - v), -190 * K, 0); g.fill(); g.restore(); } strooi(z, 14, q.x, V - 200 * K, 200 * K, i => z.P.o(0, 0, (6 + i % 3 * 5) * K, (6 + i % 3 * 5) * K, i % 3 ? "#fff" : "#ffb400", 2)); }
  },
  // Ĵesus: even opstijgen, en dan regent het bier
  wonder: {
    cue: [[.05, "buit"], [.62, "gooi"], [.72, "gooi"], [.82, "gooi"]],
    pose(z) { const { p, u, K, t } = z; p.y = -(70 * glij(stuk(u, .05, .4)) * (1 - glij(stuk(u, .82, 1))) + Math.sin(t / 160) * 4 * stuk(u, .1, .2) * (1 - stuk(u, .82, 1))) * K; p.mood = "dicht"; },
    achter(z) { const { g, K, V, p, u, t } = z, a = stuk(u, 0, .18) * (1 - stuk(u, .85, 1)); g.save(); g.globalAlpha = a * .75; g.fillStyle = "#fff3a8"; g.beginPath(); g.moveTo(p.x - 40 * K, V - z.RH - 30); g.lineTo(p.x + 40 * K, V - z.RH - 30); g.lineTo(p.x + 130 * K, V + 6); g.lineTo(p.x - 130 * K, V + 6); g.fill(); g.globalAlpha = a * .5; straal(g, p.x, V - 200 * K, 330 * K, 12, "#ffffff", t / 1400); g.restore(); },
    voor(z) { const { K, V, p, q, r, u, t } = z; for (let i = 0; i < 6; i++) { const w = i * Math.PI / 3 + t / 420, x0 = p.x + Math.cos(w) * 112 * K, y0 = V + p.y - 330 * K + Math.sin(w) * 34 * K, e = stuk(u, .56 + i * .05, .75 + i * .05), k = stuk(u, .14 + i * .05, .24 + i * .05); if (k && e < 1) z.beeld("bier", meng(x0, q.x, e), meng(y0, V - 210 * K, e * e) - Math.sin(e * Math.PI) * 60 * K, k * .95 * K, r * e * 7); } z.P.o(p.x, V + p.y - 372 * K, 44 * K, 12 * K, null, 9 * K); z.P.o(p.x, V + p.y - 372 * K, 44 * K, 12 * K, null, 5 * K, "#ffd000"); },
    na(z) { const { K, V, p, q, v } = z; strooi(z, 16, q.x, V - 220 * K, 210 * K, i => z.P.o(0, 0, (5 + i % 3 * 5) * K, (5 + i % 3 * 5) * K, i % 2 ? "#ffb400" : "#fff", 2)); for (let i = 0; i < 6; i++) { const e = (v * 1.3 + i / 6) % 1; z.g.save(); z.g.globalAlpha = (1 - e) * (1 - v); z.P.t("+", p.x + (i - 2.5) * 34 * K, V - (40 + e * 260) * K, 40 * K, "#5fd12a", 5); z.g.restore(); } }
  },
  // Charlotte: licht uit, en een kussen dat groter is dan jij
  kussen: {
    cue: [[.05, "slaap"], [.55, "gooi"]],
    nacht(z, a) { const { g, hw, V, RH, t } = z; g.save(); g.globalAlpha = a * .8; g.fillStyle = "#0b1540"; g.fillRect(-hw - 30, V - RH - 60, hw * 2 + 60, RH + 120); g.globalAlpha = a; z.P.o(hw * .1, V - RH + 105, 30, 30, "#fff1b0", 3); z.P.o(hw * .1 + 13, V - RH + 98, 25, 25, "#101b48", 0); for (let i = 0; i < 9; i++) ster(z.P, -hw * .85 + i * hw * .21, V - RH + 80 + i * 53 % 90, .4 + Math.sin(t / 200 + i) * .12, "#fff"); g.restore(); },
    achter(z) { this.nacht(z, stuk(z.u, 0, .22)); },
    pose(z) { z.p.rot = z.u < .55 ? -.22 * stuk(z.u, .2, .5) : meng(-.22, .25, stuk(z.u, .55, .8)); },
    voor(z) { const { K, V, p, q, r, u } = z, k = stuk(u, .2, .5), e = stuk(u, .55, 1), a = e * e; if (k) z.beeld("kussen", meng(p.x - r * 20 * K, q.x, a), V - (400 - Math.sin(a * Math.PI) * 30 - a * 190) * K, K * (.3 + k * 2.6), r * (-.5 + e * 2.1) + Math.sin(u * 60) * .02); },
    naAchter(z) { this.nacht(z, 1 - stuk(z.v, .55, 1)); },
    na(z) { const { K, V, q, v } = z; if (v < .3) z.beeld("kussen", q.x, V - 205 * K, K * 2.9 * (1 - v), z.r * 1.6); for (let i = 0; i < 18; i++) { z.g.save(); z.g.globalAlpha = Math.min(1, (1 - v) * 3); z.g.translate(q.x + Math.cos(i * 2.4) * (30 + v * 150 + i * 5) * K, V - (300 - v * (170 + i * 37 % 130) + i * 29 % 60) * K); z.g.rotate(Math.sin(v * 9 + i) * .7); z.g.scale(1.3, 1.3); veer(z.P); z.g.restore(); } }
  },
  // Tom Sjalom: staat er dubbel
  yoghurt: {
    cue: [[.12, "mis"], [.34, "start"], [.82, "gooi"]],
    wolk(z, x, a) { if (a > 0 && a < 1) for (let i = 0; i < 7; i++) { z.g.save(); z.g.globalAlpha = 1 - a; z.P.o(x + Math.cos(i * .9) * (20 + a * 90) * z.K, z.V - (150 + Math.sin(i * .9) * (50 + a * 110)) * z.K, (34 + a * 22) * z.K, (34 + a * 22) * z.K, "#fff", 2.5); z.g.restore(); } },
    start(z) { const { p, q, r, K, hw } = z; z.xa = q.x - r * 135 * K; z.xb = r * Math.min(hw - 58 * K, Math.abs(q.x) + 125 * K); z.dub = { ...p, look: { ...p.look, maatje: null }, kant: -r, x: z.xb, zicht: 0, bezig: true }; },
    pose(z) { const { p, u, r } = z, zw = u < .8 ? -.2 * stuk(u, .5, .8) : meng(-.2, .36, stuk(u, .8, 1) ** 2); p.zicht = u < .2 ? 1 - stuk(u, .1, .2) : stuk(u, .36, .44); p.x = u < .28 ? z.x0 : z.xa; p.rot = u < .28 ? 0 : zw; if (z.dub) { z.dub.zicht = stuk(u, .36, .44); z.dub.rot = zw; } },
    voor(z) { const { K, V, q, r, u, p } = z; if (z.dub) z.tekenPop(z.dub); this.wolk(z, z.x0, stuk(u, .1, .34)); this.wolk(z, z.xa, stuk(u, .34, .56)); this.wolk(z, z.xb, stuk(u, .34, .56)); const e = stuk(u, .84, 1); if (e && e < 1) for (const x of [z.xa, z.xb]) z.beeld("yoghurt", meng(x, q.x, e), V - (190 + Math.sin(e * Math.PI) * 70) * K, 1.1 * K, r * e * 5); },
    na(z) { const { K, V, q, v } = z; if (z.dub) { z.dub.rot = 0; z.dub.zicht = 1 - stuk(v, .3, .5); z.tekenPop(z.dub); this.wolk(z, z.xb, stuk(v, .3, .8)); } strooi(z, 14, q.x, V - 210 * K, 210 * K, i => z.P.o(0, 0, (7 + i % 3 * 6) * K, (7 + i % 3 * 6) * K, i % 3 ? "#fff" : "#ff9fce", 2)); }
  },
  // een eigen vechter: de kerstbal als sloopkogel
  bal: {
    cue: [[.1, "slaap"], [.55, "gooi"]],
    plek(z, w) { const l = z.RH + 120 - 150 * z.K, x = z.q.x - z.r * 20 * z.K; return [x - z.r * Math.sin(w) * l, z.V - z.RH - 120 + Math.cos(w) * l, x, z.V - z.RH - 120]; },
    teken(z, w) { const { K, t } = z, [x, y, x0, y0] = this.plek(z, w), k = 78 * K; draad(z.g, [[x0, y0], [x, y - k]], "#ffd000", 6 * K); z.P.b(x - 17 * K, y - k - 16 * K, 34 * K, 24 * K, 5 * K, "#ffd000", 3.5); z.P.o(x, y, k, k, "#e3170a", 4.5); z.P.o(x - k * .35, y - k * .4, k * .24, k * .16, "#fff", 0); ster(z.P, x, y + k * .1, 2.6 * K + Math.sin(t / 90) * .05); },
    pose(z) { const d = stuk(z.u, .5, .62) * (1 - stuk(z.u, .85, 1)); z.p.sy = 1 - .3 * d; z.p.sx = 1 + .12 * d; },
    voor(z) { const e = stuk(z.u, .35, 1); this.teken(z, 1.15 * (1 - e * e) + Math.sin(z.t / 200) * .015 * (1 - e)); },
    na(z) { this.teken(z, -.55 * Math.sin(Math.min(1, z.v * 1.4) * Math.PI) - stuk(z.v, .7, 1) * 1.4); strooi(z, 12, z.q.x, z.V - 180 * z.K, 220 * z.K, i => ster(z.P, 0, 0, 1.1 * z.K + .2, i % 2 ? "#ffd000" : "#fff")); }
  }
};
