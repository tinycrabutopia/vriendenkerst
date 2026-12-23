/* Het kersthuis: vijfentwintig kamers als strippanelen, plus het dak. Getekend met dezelfde pen als de personages. */

// hoogte van een kamer, achterrand van de vloer, waar je staat. De hoogte past zich aan het scherm aan
let RH = 340, FL = 292, VOET = 312; const zetHoogte = h => { RH = h; FL = h - 48; VOET = h - 28; };
const LUCHT = { ochtend: ["#8fdcff", "#fff1d0"], dag: ["#5cc8f0", "#e8fbff"], middag: ["#ffb84a", "#fff1d0"], avond: ["#7a2bd9", "#ff7a00"], nacht: ["#140a33", "#2f3f86"], schemer: ["#6a4fd0", "#ffa06a"] };

/* m = muurkleuren (midden, half, rand), v = vloer, l = licht buiten, gast = wie er op een smal scherm staat (kant),
   d = meubels: r tekent, b is waar op brede schermen */
const KAMER = [
  { m: ["#ffe38a", "#ffb400", "#d96a00"], v: "#a8541c", l: "ochtend", d: (r, b) => { r.raam(-.58, 92); r.kast(-.6, 130, "#e3170a"); r.koffie(-.6); r.plank(.6, 96, "mok"); if (b) { r.kast(.72, 130, "#e3170a"); r.pan(.72); } } },
  { m: ["#c9f5b0", "#5fbf5a", "#17633a"], v: "#8a4a1e", l: "dag", d: (r, b) => { r.boom(-.58); r.raam(.6, 92); if (b) r.cadeaus(.74); } },
  { m: ["#fff4b0", "#ffc233", "#e06a00"], v: "#7d8594", l: "dag", d: (r, b) => { r.oven(-.6); r.plank(-.6, 92, "pan"); r.raam(.6, 92); if (b) r.kast(.74, 130, "#2f7de0"); } },
  { m: ["#e8fbff", "#7fd3f2", "#2272a8"], v: "#a8541c", l: "dag", d: (r, b) => { r.kast(-.58, 136, "#ff7a00"); r.groente(-.58); r.raam(-.58, 88); r.klok(.6, 92, 13); if (b) r.koelkast(.74); } },
  { m: ["#ffb35c", "#d9480f", "#6e1206"], v: "#5a2a12", l: "middag", d: (r, b) => { r.plank(-.6, 78, "fles"); r.bar(-.58); r.bordje(.6, 88, "PROOST"); if (b) { r.plank(.74, 128, "fles"); r.kruk(.62); r.kruk(.84); } } },
  { m: ["#ff9fce", "#e02a8a", "#5b0a5e"], v: "#7a2b4a", l: "middag", d: (r, b) => { r.disco(0); r.muziek(-.6); r.bordje(b ? .32 : .6, 92, "MARIAH"); if (b) r.boom(.72); } },
  { m: ["#d8c8ff", "#7d5fe0", "#2a1670"], v: "#8a4a1e", l: "avond", d: (r, b) => { r.raam(-.62, 88); r.raam(.62, 88); r.tafel("leeg"); } },
  { m: ["#c4f7ef", "#2bb7a5", "#0a5560"], v: "#8a4a1e", l: "avond", d: (r, b) => { r.briefje(-.6, 96); r.raam(.62, 88); r.tafel("voor"); } },
  { m: ["#ffb0a0", "#e3170a", "#6e0508"], v: "#6b3216", l: "nacht", d: (r, b) => { r.raam(.62, 88); r.schilderij(-.6, 92); r.tafel("kip"); } },
  { m: ["#ffd000", "#ff4a00", "#5a0505"], v: "#3a0f0a", l: "nacht", d: (r, b) => { r.vuurkorf(-.68); r.pepers(-.36, 78); r.bordje(.62, 92, "HEET!"); if (b) { r.vuurkorf(.76); r.melkfles(-.5); r.pepers(.32, 78); } } },
  { m: ["#ffe0a0", "#c9742a", "#4d2110"], v: "#6b3216", l: "nacht", d: (r, b) => { r.haard(-.6); r.schilderij(.6, 92); if (b) r.bank(.72, "#128a4a"); } },
  { m: ["#a8c4ff", "#4667d9", "#17206b"], v: "#4a3f8a", l: "nacht", ster: 1, d: (r, b) => { r.stapelbed(-.6); r.raam(.62, 88); if (b) r.speelgoed(.76); } },
  { m: ["#b99aff", "#5b35b0", "#1c0c4a"], v: "#3a2418", l: "nacht", d: (r, b) => { r.bank(-.58, "#e3170a"); r.klok(.62, 88, 22); r.lamp(-.92); if (b) r.flessen(.78); } },
  { m: ["#ffd9a0", "#a8693a", "#3a1c10"], v: "#4a2a1a", l: "nacht", d: (r, b) => { r.kapstok(-.58, 80); r.schoenen(-.58); r.deur(.64); } },
  { m: ["#ff5fd2", "#5b2bd9", "#0c0a3a"], v: "#2b1a6b", l: "nacht", ster: 1, d: r => { r.klok(0, 74, 24); r.droom(); } },
  { m: ["#2a2350", "#120c2a", "#05030f"], v: "#0d0a1c", l: "nacht", d: () => { } }, // de ogen in het donker tekent spel.js, zie verstopt()
  { m: ["#ffc2e8", "#f0389a", "#6e0a5a"], v: "#4a2a5a", l: "nacht", d: (r, b) => { r.disco(0); r.kapstok(-.58, 92); r.deur(.64); if (b) r.schoenen(-.58); } },
  { m: ["#9ff0ff", "#3a5bff", "#1a0a5e"], v: "#2b1a8b", l: "nacht", ster: 1, d: (r, b) => { r.disco(0); r.muziek(-.62); r.bordje(.6, 92, "DANS!"); if (b) r.muziek(.74); } },
  { m: ["#e8fbff", "#4fb8e8", "#12406e"], v: "#7d8594", l: "nacht", d: (r, b) => { r.koelkast(-.66); r.plank(.6, 92, "pan"); if (b) { r.kast(.72, 130, "#ff7a00"); r.pan(.72); } } },
  { m: ["#fff08a", "#ff7a1a", "#8a0f3a"], v: "#5a1238", l: "nacht", d: (r, b) => { r.disco(0); r.bordje(-.6, 92, "ZING!"); r.muziek(b ? -.6 : -.64); if (b) r.bank(.74, "#2663d9"); } },
  { m: ["#ffe0c0", "#ff9a6a", "#7a3a8a"], v: "#8a4a1e", l: "schemer", d: (r, b) => { r.raam(-.6, 92); r.raam(.6, 92); r.bank(-.6, "#e3170a"); if (b) r.lamp(.86); } },
  { m: ["#ffffff", "#bfe6ff", "#5cb0e8"], v: "#f2faff", l: "ochtend", d: (r, b) => { r.boom(-.64); if (b) r.boom(.76); } },
  { m: ["#fff8d8", "#ffd45a", "#f08a1a"], v: "#a8541c", l: "ochtend", d: r => { r.raam(-.62, 88); r.raam(.62, 88); r.tafel("leeg"); } },
  { m: ["#eaffd0", "#8fd65a", "#2f8a4a"], v: "#a8541c", l: "ochtend", d: (r, b) => { r.raam(-.6, 92); r.schilderij(.6, 92); r.flessen(-.66); if (b) r.cadeaus(.76); } },
  { m: ["#fffbe8", "#ffe08a", "#ffab3a"], v: "#c9813c", l: "ochtend", d: (r, b) => { r.raam(.6, 92); r.stapelbed(-.66); if (b) r.speelgoed(.78); r.matras(); } }
];
const DROOM = ["poot", "spruit", "bier", "kip", "zuurstok", "peper"]; // wat er om middernacht rondzweeft
// 01:00 zodra het licht weer aan is
const LICHTAAN = { m: ["#fff4b0", "#ffb01f", "#b3205a"], v: "#5a1238", l: "nacht", ster: 1, d: r => { r.disco(0); r.plank(-.62, 104, ""); r.plank(.62, 104, ""); } };
// achtergrond buiten het huis, van dak tot kelder
const BUITEN = ["#e3170a", "#e3170a", "#f04a00", "#ff7a00", "#f28a1e", "#e85a10", "#c92a5a", "#a02a9a", "#7a2bd9", "#c8190f", "#6a1f9e", "#3f2aa0", "#2a2290", "#1f1a70", "#2a1670", "#0a0618", "#c2187a", "#3a2be0", "#1a6fc4", "#d4245a", "#e8703a", "#4aa8e8", "#ffae2a", "#6ab840", "#ffbe3a"];
const mengHex = (a, b, t) => { const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), p = h(a), q = h(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t))})`; };

// binnenkant van het kader: hierbuiten tekent een kamer niets
const venster = (g, hw, y = 0) => { g.beginPath(); g.roundRect(-hw, y + 3, hw * 2, RH - 14, 11); };
function bouwKamer(i, hw, k, aan) {
  const RAND = 16, c = mk((hw + RAND) * 2 * k, RH * k), g = c.getContext("2d"), K = aan ? LICHTAAN : KAMER[i], zwart = i == 15 && !aan, anim = [], breed = hw > 250; g.scale(k, k); g.translate(hw + RAND, 0); let p = pen(g, 1), voor = null;
  // kaartrand om het huis
  g.fillStyle = "#ffd000"; g.fillRect(-hw - 11, 0, hw * 2 + 22, RH + 2); g.fillStyle = INK; g.beginPath(); g.roundRect(-hw - 3, 0, hw * 2 + 6, RH - 8, 14); g.fill();
  g.save(); venster(g, hw); g.clip();
  // muur met stralen
  const q = g.createRadialGradient(0, RH * .56, 10, 0, RH * .56, Math.max(230, hw * 1.15)); K.m.forEach((m, j) => q.addColorStop(j / 2, m)); g.fillStyle = q; g.fillRect(-hw, 0, hw * 2, FL); straal(g, 0, RH * .56, hw * 2 + 80, 20, zwart ? "#ffffff08" : "#ffffff22");
  if (K.ster) for (let n = 0; n < 26; n++) ster(p, Math.sin(n * 7.3) * hw, 30 + (n * 61) % 200, .35 + n % 3 * .2, "#ffe34d", 0);
  // plint en vloer
  if (i != 14 && !zwart && i != 21) { p.b(-hw - 9, FL - 15, hw * 2 + 18, 15, 0, "#fff1d0", 2.5); }
  g.fillStyle = K.v; g.fillRect(-hw, FL, hw * 2, 40); p.l(`M${-hw} ${FL}H${hw}`, INK, 4); for (let n = -8; n <= 8; n++) p.l(`M${n * 42} ${FL + 3}L${n * 52} ${RH - 6}`, "#0003", 3); p.l(`M${-hw} ${FL + 4}H${hw}`, "#ffffff44", 2);

  const X = f => f * hw, zet = (x, y, fn, s = 1) => p.gr(X(x), y, s, fn);
  const gloed = (x, y, r, kl) => { const w = g.createRadialGradient(x, y, 1, x, y, r); w.addColorStop(0, kl); w.addColorStop(1, kl.slice(0, 7) + "00"); g.fillStyle = w; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const r = {
    raam(x, y) {
      const [a, b] = LUCHT[K.l]; zet(x, y, () => {
        const w = g.createLinearGradient(0, -48, 0, 48); w.addColorStop(0, a); w.addColorStop(1, b); p.b(-46, -52, 92, 106, 6, "#fff1d0", 3.5); p.b(-38, -44, 76, 88, 2, w, 3);
        p.in("M-38 -44H38V44H-38Z", () => { if (K.l == "nacht") { p.o(18, -22, 12, 12, "#fff4b0", 2); for (const [s, t] of [[-24, -30], [-8, -12], [-28, -4], [4, -34]]) p.o(s, t, 1.8, 1.8, "#fff", 0); } else p.o(18, K.l == "avond" ? 4 : -20, 13, 13, "#ffe34d", 2); p.s("M-50 24Q-20 6 10 20T50 16V60H-50Z", "#fff", 2.5); for (const s of [-24, -4]) p.s(`M${s} -8L${s + 12} 20H${s - 12}Z`, "#128a4a", 2); });
        p.l("M0 -44V44M-38 0H38", INK, 9); p.l("M0 -44V44M-38 0H38", "#fff1d0", 4.5);
        for (const m of [1, -1]) p.gr(0, 0, m, () => p.s("M-60 -58H-22C-26 -30 -34 -14 -54 8L-52 58H-62Z", "#e3170a")); p.b(-66, -64, 132, 9, 4, "#ffb400"); p.b(-52, 50, 104, 11, 3, "#fff", 3);
      }, .82); anim.push({ t: "sneeuw", x: X(x) - 30, y: y - 34, w: 60, h: 60 });
    },
    kast(x, w, kl) { zet(x, FL + 6, () => { p.b(-w / 2, -74, w, 74, 3, kl, 3.5); const n = Math.round(w / 44), b = (w - 10) / n; for (let j = 0; j < n; j++) { p.b(-w / 2 + 8 + j * b, -56, b - 6, 48, 4, "#ffffff33", 2.5); p.o(-w / 2 + b - 2 + j * b, -32, 3.5, 3.5, "#ffd000", 2); } p.b(-w / 2 - 7, -80, w + 14, 13, 4, "#fff1d0", 3); }); },
    koffie(x) { zet(x, FL - 74, () => { p.b(-46, -62, 58, 62, 6, "#8f9cab", 3.5); p.b(-46, -62, 58, 17, 6, "#e3170a", 3); p.b(-38, -40, 42, 34, 3, "#2b2b33", 2.5); p.b(-27, -46, 20, 9, 2, "#cfd8e0", 2); p.b(-28, -23, 22, 17, 3, "#fff", 2.5); p.o(0, -53, 4, 4, "#5fd12a", 1.5); p.b(24, -34, 28, 34, 5, "#ffd000", 3); p.b(22, -42, 32, 10, 4, "#128a4a", 2.5); p.t("KOEK", 38, -16, 11, INK); }); anim.push({ t: "stoom", x: X(x) - 17, y: FL - 100 }); },
    pan(x) { zet(x, FL - 74, () => { p.l("M-38 -28H38", INK, 13); p.l("M-38 -28H38", "#8f9cab", 7); p.b(-28, -36, 56, 36, 7, "#e3170a", 3.5); p.b(-32, -42, 64, 10, 5, "#ff7a6a", 3); p.o(0, -46, 6, 5, "#ffd000", 2.5); }); anim.push({ t: "stoom", x: X(x), y: FL - 128 }); },
    plank(x, y, wat) { zet(x, y, () => { p.b(-58, 0, 116, 11, 3, "#8a4a1e", 3); for (let j = 0; j < 4; j++) { const s = -42 + j * 28, kl = ["#e3170a", "#fff1d0", "#2f7de0", "#ffd000"][j]; if (wat == "mok") { p.l(`M${s + 8} -17c10-3 10 13 0 12`, INK, 6); p.b(s - 9, -23, 19, 23, 4, kl, 2.5); } if (wat == "pan") { p.b(s - 11, -20 - j % 2 * 6, 23, 20 + j % 2 * 6, 4, j % 2 ? "#8f9cab" : "#ff7a00", 2.5); p.b(s - 13, -25 - j % 2 * 6, 27, 7, 3, "#fff1d0", 2.5); } if (wat == "fles") { const f = ["#128a4a", "#8a4a1e", "#5cc8f0", "#ffb400"][j]; p.s(`M${s - 9} 0V-26Q${s - 9} -34 ${s - 4} -37V-50H${s + 5}V-37Q${s + 10} -34 ${s + 10} -26V0Z`, f, 2.5); p.b(s - 9, -24, 19, 14, 1, "#fff1d0", 2); } } }); },
    boom(x) {
      zet(x, FL + 8, () => {
        p.b(-24, -28, 48, 28, 5, "#e3170a", 3.5); p.b(-28, -34, 56, 11, 4, "#ffd000", 3); p.b(-7, -50, 14, 18, 0, "#6b3216", 3);
        p.s("M0 -222L34 -172H20L48 -128H32L62 -84H46L74 -40Q0 -58 -74 -40L-46 -84H-62L-32 -128H-48L-20 -172H-34Z", "#1f9a48", 3.5); p.z("M0 -214L30 -174H15L43 -130H27L57 -86H41L68 -44Q44 -51 22 -51C40 -100 24 -160 0 -214Z", "#0f6b30");
        p.l("M-40 -88Q0 -76 40 -104M-26 -132Q4 -122 28 -146M-54 -56Q0 -56 52 -72", "#ffd000", 5); ster(p, 0, -226, 2.1, "#ffd000", 3);
      }); [[-22, -150], [14, -166], [-34, -106], [6, -120], [34, -122], [-50, -66], [-14, -72], [24, -80], [50, -58]].forEach(([a, b], n) => anim.push({ t: "bal", x: X(x) + a, y: FL + 8 + b, n })); },
    cadeaus(x) { zet(x, FL + 8, () => { for (const [a, b, w, h, k1, k2] of [[-52, -58, 62, 58, "#2f7de0", "#ffd000"], [4, -42, 54, 42, "#e3170a", "#fff1d0"], [-30, -96, 46, 38, "#128a4a", "#ffb0d5"]]) { p.b(a, b, w, h, 3, k1, 3.5); p.b(a + w / 2 - 6, b, 12, h, 0, k2, 2.5); p.s(`M${a + w / 2} ${b}c-18-18-26 0 0 0c26 0 18-18 0 0Z`, k2, 2.5); } }); },
    oven(x) { zet(x, FL + 6, () => { p.b(-58, -118, 116, 118, 7, "#fff1d0", 3.5); p.b(-58, -118, 116, 25, 7, "#8f9cab", 3); for (let j = 0; j < 4; j++) { p.o(-38 + j * 25, -105, 7, 7, j == 2 ? "#e3170a" : "#2b2b33", 2); } p.b(-46, -80, 92, 62, 6, "#2b2b33", 3); const w = g.createLinearGradient(0, -74, 0, -24); w.addColorStop(0, "#ffd000"); w.addColorStop(1, "#ff4a00"); p.b(-38, -73, 76, 48, 4, w, 2.5); p.s("M-26 -30C-28 -52 -10 -62 6 -60C26 -58 30 -40 26 -30Z", "#c9702b", 2.5); p.l("M24 -48L36 -58", INK, 7); p.l("M24 -48L36 -58", "#fff1d0", 3.5); p.l("M-34 -28H34", INK, 3); p.l("M-34 -86H34", INK, 9); p.l("M-34 -86H34", "#fff", 4); }); gloed(X(x), FL - 44, 90, "#ff7a0055"); anim.push({ t: "stoom", x: X(x) + 10, y: FL - 118 }); },
    koelkast(x) { zet(x, FL + 6, () => { p.b(-42, -178, 84, 178, 10, "#e3170a", 3.5); p.z("M26 -174H34Q40 -174 40 -166V-10Q40 -3 32 -3H26Z", "#a80d03"); p.l("M-42 -118H42", INK, 3.5); p.l("M-28 -142V-128M-28 -106V-76", INK, 9); p.l("M-28 -142V-128M-28 -106V-76", "#fff", 4); p.b(-10, -98, 34, 40, 1, "#fff", 2.5); p.l("M-3 -88H17M-3 -79H17M-3 -70H9", "#8f9cab", 3); ster(p, 8, -148, 1.1); }); },
    groente(x) { zet(x, FL - 74, () => { p.b(-60, -8, 74, 8, 2, "#c9813c", 3); for (const s of [-46, -28]) { p.o(s, -18, 11, 11, "#7cc142", 2.5); p.l(`M${s - 4} -26q6 6 4 16`, "#4f8f27", 2.5); } p.s("M-14 -14L14 -20Q18 -12 12 -7Z", "#ff7a00", 2.5); p.l("M14 -16l9-8M14 -13l12-1", "#128a4a", 4); p.s("M34 0C22 -14 26 -36 44 -36S68 -14 54 0Z", "#c9307a", 3); p.s("M44 -34C34 -50 40 -58 46 -58S60 -48 48 -34Z", "#ffb0d5", 2.5); }); },
    klok(x, y, u) { zet(x, y, () => { p.o(0, 0, 38, 38, "#e3170a", 4); p.o(0, 0, 29, 29, "#fff1d0", 3); for (let j = 0; j < 12; j++) p.o(Math.sin(j * .5236) * 23, -Math.cos(j * .5236) * 23, 2, 2, INK, 0); const h = u % 12 * .5236; p.l("M0 0V-21", INK, 4.5); p.l(`M0 0L${(Math.sin(h) * 14).toFixed(1)} ${(-Math.cos(h) * 14).toFixed(1)}`, "#e3170a", 6); p.o(0, 0, 4, 4, INK, 0); p.s("M-14 -46C-30 -58 -34 -38 -8 -42Q0 -44 8 -42C34 -38 30 -58 14 -46Q0 -38 -14 -46Z", "#128a4a", 2.5); bol(p, 0, -43, 6, "#ffd000"); }); },
    bar(x) { zet(x, FL + 6, () => { p.b(-68, -88, 136, 88, 3, "#8a3a12", 3.5); for (let j = 0; j < 3; j++) p.b(-58 + j * 41, -68, 34, 58, 3, "#a8541c", 2.5); p.b(-76, -98, 152, 14, 4, "#ffb400", 3.5); p.b(0, -152, 13, 54, 3, "#ffd000", 3); p.b(-20, -152, 54, 13, 6, "#ffd000", 3); p.b(1, -172, 11, 22, 4, "#e3170a", 2.5); p.b(-17, -139, 8, 11, 1, "#e0a800", 2.5); p.b(-56, -124, 21, 26, 3, "#ffb400", 3); p.s("M-59 -121C-66 -133 -54 -139 -50 -134C-46 -142 -34 -138 -36 -131C-28 -130 -30 -119 -36 -120Z", "#fff", 2.5); }); },
    kruk(x) { zet(x, FL + 10, () => { p.l("M-12 -52L-18 0M12 -52L18 0M-15 -22H15", INK, 8); p.l("M-12 -52L-18 0M12 -52L18 0M-15 -22H15", "#c9813c", 3.5); p.b(-22, -64, 44, 14, 6, "#e3170a", 3); }); },
    disco(x) { anim.push({ t: "disco", x: X(x), y: 54 }); },
    muziek(x) { zet(x, FL + 6, () => { p.b(-62, -44, 124, 44, 3, "#8a3a12", 3.5); p.l("M-34 -118Q0 -140 34 -118", INK, 10); p.l("M-34 -118Q0 -140 34 -118", "#ffd000", 4); p.b(-60, -120, 120, 76, 9, "#2b2b33", 3.5); for (const s of [-34, 34]) { p.o(s, -76, 20, 20, "#8f9cab", 3); p.o(s, -76, 11, 11, "#2b2b33", 2.5); p.o(s, -76, 4, 4, "#ffd000", 0); } p.b(-12, -96, 24, 17, 2, "#5cc8f0", 2.5); for (let j = 0; j < 3; j++) p.o(-8 + j * 8, -66, 2.6, 2.6, ["#e3170a", "#ffd000", "#5fd12a"][j], 0); p.b(-48, -114, 96, 9, 3, "#ff5fd2", 2); }); for (let n = 0; n < 3; n++) anim.push({ t: "noot", x: X(x) + 20, y: FL - 118, n }); },
    tafel(wat) {
      const w = Math.min(hw * 1.86, 480), oud = p; voor = mk(c.width, c.height); const g2 = voor.getContext("2d"); g2.scale(k, k); g2.translate(hw + RAND, 0); p = pen(g2, 1); zet(0, FL + 8, () => {
        p.l(`M${-w / 2 + 24} -50V0M${w / 2 - 24} -50V0`, INK, 13); p.l(`M${-w / 2 + 24} -50V0M${w / 2 - 24} -50V0`, "#8a4a1e", 7); let d = `M${-w / 2} -84H${w / 2}V-40`; const n = Math.round(w / 34), b = w / n; for (let j = 0; j < n; j++) d += `q${-b / 2} 18 ${-b} 0`; p.s(d + "Z", "#fff", 3.5); p.b(-w / 2, -86, w, 11, 3, "#e3170a", 3); for (let j = 0; j < n; j++) p.o(-w / 2 + b * (j + .5), -55, 5, 5, j % 2 ? "#128a4a" : "#e3170a", 0);
        for (const m of [-1, 1]) { const s = m * w * .33; p.b(s + m * 44 - 5, -122, 10, 36, 2, "#fff1d0", 2.5); p.o(s + m * 44, -86, 12, 4, "#ffb400", 2.5); }
        const s = -w * .33; if (wat == "leeg") for (const m of [-1, 1]) { p.o(m * w * .33, -90, 26, 6, "#e8fbff", 3); p.s(`M${m * w * .33 - 11} -94L${m * w * .33} -114L${m * w * .33 + 11} -94Z`, "#e3170a", 2.5); }
        if (wat == "voor") for (const m of [-1, 1]) p.gr(m * w * .33, -88, 1, () => { p.o(0, 0, 33, 6, "#cfd8e0", 3); p.s("M-27 -3C-26 -42 26 -42 27 -3Z", "#8f9cab", 3); p.l("M-18 -12Q-16 -28 -4 -31", "#fff", 5); p.o(0, -37, 5, 5, "#ffd000", 2.5); p.t("?", 4, -17, 24, "#fff1d0", 5); });
        if (wat == "kip") { p.gr(s, -88, 1, () => { p.o(0, 0, 40, 7, "#e8fbff", 3); p.s("M-30 -3C-34 -34 -12 -46 4 -44C28 -42 34 -20 28 -3Z", "#e8893a", 3); p.z("M16 -39C30 -32 30 -14 24 -6L8 -5C20 -16 22 -28 16 -39Z", "#b05417"); for (const m of [-1, 1]) { p.l(`M${m * 26} -18L${m * 40} -32`, INK, 9); p.l(`M${m * 26} -18L${m * 40} -32`, "#fff1d0", 4.5); } }); p.gr(-s, -88, 1, () => { for (const [a, b] of [[-15, -20], [0, -22], [14, -19], [-7, -31], [8, -31]]) p.o(a, b, 9, 9, "#7cc142", 2.5); p.s("M-29 -18H29Q26 2 0 2T-29 -18Z", "#2f7de0", 3); }); }
      }); p = oud; for (const m of [-1, 1]) anim.push({ t: "kaars", x: m * (w * .33 + 44), y: FL - 114 }); },
    briefje(x, y) { zet(x, y, () => { g.rotate(-.07); p.b(-54, -36, 108, 74, 2, "#fff4b0", 3); p.o(0, -36, 7, 7, "#e3170a", 2.5); p.t("BEN ZO", 0, -9, 25, "#a80d03"); p.t("TERUG", 0, 16, 25, "#a80d03"); }); },
    bordje(x, y, t) { zet(x, y, () => { p.l("M-34 -52L0 -70L34 -52", INK, 3); g.rotate(.05); p.b(-56, -52, 112, 46, 5, "#ffd000", 3.5); p.t(t, 0, -27, t.length > 5 ? 28 : 34, "#e3170a", 0); }); },
    vuurkorf(x) { zet(x, FL + 12, () => { p.l("M-22 -20L-28 0M22 -20L28 0", INK, 7); p.s("M-38 -48H38L28 -16H-28Z", "#3b3b42", 3.5); p.l("M-30 -38H30", "#8f9cab", 3); }); gloed(X(x), FL - 60, 110, "#ffd00055"); anim.push({ t: "vuur", x: X(x), y: FL - 34, k: 2.7 }); },
    pepers(x, y) { zet(x, y, () => { p.l("M0 -36V54", "#8a4a1e", 4); for (let j = 0; j < 5; j++) p.gr(0, -22 + j * 17, j % 2 ? 1 : -1, () => { p.s("M2 -6C16 -10 24 2 28 16C14 16 2 8 2 -6Z", "#e3170a", 2.5); p.o(3, -6, 4, 4, "#128a4a", 1.5); }); }); },
    melkfles(x) { zet(x, FL + 8, () => { p.s("M-18 0V-44Q-18 -56 -10 -60V-78H10V-60Q18 -56 18 -44V0Z", "#fff", 3.5); p.b(-13, -86, 26, 12, 3, "#2f7de0", 3); p.t("MELK", 0, -26, 15, "#2f7de0"); }); },
    haard(x) { zet(x, FL + 6, () => { p.b(-66, -138, 132, 138, 3, "#c9502a", 3.5); for (let y = -124; y < -4; y += 18) for (let j = 0; j < 4; j++) { const s = -62 + j * 34 + (y / 18 & 1) * 14; if (s < 44) p.b(s, y, 26, 11, 2, "#e07048", 1.5); } p.s("M-40 0V-62Q-40 -88 0 -88T40 -62V0Z", "#1d0604", 3.5); p.b(-78, -154, 156, 20, 4, "#fff1d0", 3.5); for (let j = 0; j < 3; j++) p.gr(-42 + j * 42, -134, 1, () => { p.s("M-9 0V22Q-9 34 4 34H16Q22 34 20 26T9 18V0Z", ["#e3170a", "#128a4a", "#2f7de0"][j], 2.5); p.b(-12, -4, 24, 10, 4, "#fff", 2.5); }); p.l("M-26 -8L22 -16M-22 -16L26 -8", INK, 13); p.l("M-26 -8L22 -16M-22 -16L26 -8", "#8a4a1e", 7); }); gloed(X(x), FL - 30, 110, "#ff7a0055"); anim.push({ t: "vuur", x: X(x), y: FL - 4, k: 1.9 }); for (const s of [-54, 54]) { zet(x, FL - 148, () => p.b(s - 5, -24, 10, 24, 2, "#fff1d0", 2.5)); anim.push({ t: "kaars", x: X(x) + s, y: FL - 172 }); } },
    schilderij(x, y) { zet(x, y, () => { p.l("M-26 -44L0 -58L26 -44", INK, 3); p.b(-56, -44, 112, 84, 4, "#ffb400", 3.5); p.b(-45, -33, 90, 62, 1, "#8fdcff", 3); p.in("M-45 -33H45V29H-45Z", () => { p.s("M-60 14Q0 0 60 14V50H-60Z", "#fff", 2.5); p.gr(0, 28, .52, () => ITEM.kat.d(p, 0)); }); }); },
    bank(x, kl) { zet(x, FL + 10, () => { p.b(-68, -84, 136, 62, 14, kl, 3.5); p.l("M0 -82V-44", INK, 3); p.b(-60, -46, 120, 28, 7, kl, 3); p.z("M-56 -28H56V-22H-56Z", "#000", .2); for (const m of [-1, 1]) { p.b(m * 68 - 13, -62, 26, 52, 11, kl, 3.5); p.l(`M${m * 60} -8V0`, INK, 8); } p.gr(-32, -52, 1, () => { p.b(-16, -16, 32, 30, 6, "#ffd000", 3); ster(p, 0, -1, .9, "#e3170a"); }, -.2); }); },
    lamp(x) { zet(x, FL + 8, () => { p.b(-4, -150, 8, 146, 2, "#ffb400", 3); p.o(0, -3, 22, 6, "#ffb400", 3); p.s("M-18 -190H18L34 -142H-34Z", "#ffe34d", 3.5); }); gloed(X(x), FL - 150, 120, "#ffe34d66"); },
    stapelbed(x) { zet(x, FL + 8, () => { for (const [y, kl, hr] of [[-116, "#2f7de0", "#f2c14e"], [-34, "#ff5fa7", "#5a321c"]]) { p.b(-60, y - 30, 40, 19, 8, "#fff", 3); p.o(-38, y - 29, 15, 14, "#f2b98a", 3); p.s(`M-54 ${y - 31}Q-52 ${y - 48} -36 ${y - 46}T-22 ${y - 33}Q-38 ${y - 38} -54 ${y - 31}Z`, hr, 2.5); p.l(`M-46 ${y - 29}q4 4 8 0M-34 ${y - 29}q4 4 8 0`, INK, 2.5); p.b(-24, y - 28, 84, 28, 8, kl, 3); p.b(-64, y - 5, 128, 14, 3, "#ffb400", 3.5); } for (const s of [-64, 54]) p.b(s, -172, 11, 172, 3, "#c9813c", 3); for (let y = -92; y < -30; y += 20) p.l(`M30 ${y}H52`, INK, 7); }); },
    speelgoed(x) { zet(x, FL + 8, () => { p.o(-26, -24, 24, 24, "#a8541c", 3); p.o(-42, -72, 8, 8, "#a8541c", 2.5); p.o(-10, -72, 8, 8, "#a8541c", 2.5); p.o(-26, -58, 20, 18, "#c9813c", 3); p.o(-33, -61, 2.5, 3, INK, 0); p.o(-19, -61, 2.5, 3, INK, 0); p.o(-26, -53, 5, 4, INK, 0); p.b(10, -28, 28, 28, 3, "#e3170a", 3); p.b(38, -28, 28, 28, 3, "#2f7de0", 3); p.b(24, -56, 28, 28, 3, "#ffd000", 3); p.t("A", 24, -13, 20, "#fff"); p.t("B", 52, -13, 20, "#fff"); p.t("Z", 38, -41, 20, INK); }); },
    flessen(x) { zet(x, FL + 10, () => { [["#128a4a", -34], ["#8a4a1e", -10], ["#128a4a", 14]].forEach(([f, s]) => { p.s(`M${s - 11} 0V-36Q${s - 11} -46 ${s - 5} -50V-70H${s + 5}V-50Q${s + 11} -46 ${s + 11} -36V0Z`, f, 3); p.b(s - 11, -34, 22, 17, 1, "#fff1d0", 2); }); p.gr(48, -9, 1, () => p.s("M-20 -9H10Q16 -9 19 -5H34V5H19Q16 9 10 9H-20Z", "#5cc8f0", 3)); }); },
    kapstok(x, y) { zet(x, y, () => { p.b(-72, -14, 144, 14, 4, "#c9813c", 3.5);["#e3170a", "#2f7de0", "#ffb400", "#128a4a"].forEach((kl, j) => { const s = -51 + j * 34, h = 104 + j % 2 * 18; p.o(s, -4, 4, 4, "#ffd000", 2); p.s(`M${s - 9} 4H${s + 9}L${s + 21} 26V${h}H${s - 21}V26Z`, kl, 3); p.z(`M${s + 8} 10L${s + 19} 28V${h - 2}H${s + 8}Z`, "#000", .2); p.l(`M${s} 8V${h}`, INK, 2.5); }); }); },
    schoenen(x) { zet(x, FL + 14, () => { for (let j = 0; j < 3; j++) p.gr(-46 + j * 44, 0, 1, () => { p.s("M-16 0V-22H-2C0 -12 18 -14 20 0Z", ["#e3170a", "#8a4a1e", "#2f7de0"][j], 3); p.l("M-14 -2H18", "#fff1d0", 3.5); }); }); },
    deur(x) { zet(x, FL + 6, () => { p.b(-52, -206, 104, 206, 4, "#fff1d0", 3.5); p.b(-41, -194, 82, 194, 2, "#128a4a", 3.5); for (const [a, b, h] of [[-32, -70, 56], [5, -70, 56]]) p.b(a, b, 28, h, 2, "#0f6b30", 2.5); for (let j = 0; j < 12; j++) { const a = j * .5236; p.o(Math.cos(a) * 24, -138 + Math.sin(a) * 24, 10, 10, j % 2 ? "#5fbf5a" : "#1f9a48", 2.5); if (j % 3 == 0) bol(p, Math.cos(a) * 24, -138 + Math.sin(a) * 24, 5, "#e3170a", 1.5); } p.s("M0 -108L-18 -118V-98ZM0 -108L18 -118V-98Z", "#e3170a", 2.5); p.o(30, -92, 6, 6, "#ffd000", 2.5); }); },
    droom() { DROOM.forEach((id, n) => anim.push({ t: "zweef", x: X([-.62, -.8, .64, .82, .5, -.42][n]), y: [110, 200, 120, 210, 60, 58][n] * RH / 340, id, n })); },
    matras() { zet(0, VOET + 6, () => { p.b(-104, -20, 208, 22, 8, "#fff", 3.5); p.b(-40, -22, 146, 24, 8, "#e3170a", 3.5); p.l("M-20 -10H90", "#ff7a6a", 4); p.b(-104, -32, 58, 22, 10, "#d9f4ff", 3); }); }
  };
  const af = (RH - 340) * .4; for (const n of ["raam", "plank", "klok", "bordje", "schilderij", "briefje", "kapstok", "pepers"]) { const f = r[n]; r[n] = (x, y, ...a) => f(x, y + af, ...a); }
  // brede meubels schuiven op een smal scherm iets naar binnen, zodat het kader ze niet afsnijdt
  for (const [n, m] of [["stapelbed", 78], ["bank", 88], ["muziek", 80], ["lamp", 42]]) { const f = r[n]; r[n] = (x, ...a) => f(klem1(x, m / hw - 1, 1 - m / hw), ...a); }
  K.d(r, breed);
  // slinger met lampjes
  if (!zwart) { const n = Math.round(hw / 46) * 2, b = hw * 2 / n; let d = `M${-hw} 6`; for (let j = 0; j < n; j++) d += `q${b / 2} 34 ${b} 0`; p.l(d, INK, 7); p.l(d, "#1f9a48", 3.5); for (let j = 0; j < n; j++) for (const [a, y] of [[.25, 21], [.5, 25], [.75, 21]]) anim.push({ t: "lamp", x: -hw + (j + a) * b, y, n: j * 3 + a * 4 }); }
  g.restore();
  return { c, anim, voor };
}

function bouwDak(hw, k, top, nok, mid) { // top = hoogte van de nok (onder nul), nok = halve breedte ervan, mid = het midden van de nok
  const c = mk((hw + 60) * 2 * k, (186 - top) * k), g = c.getContext("2d"); g.scale(k, k); g.translate(hw + 60, 96 - top); const p = pen(g, 1), b = hw + 40; // y 0 = bovenkant van de eerste kamer
  if (mid + nok + 52 < hw - 8) p.gr(mid + nok - 70, top + 104, 1, () => { p.b(62, -176, 54, 96, 2, "#c9502a", 3.5); for (let y = -160; y < -90; y += 16) p.b(y % 32 ? 68 : 84, y, 24, 9, 1, "#e07048", 1.5); p.s("M54 -164C48 -186 64 -192 76 -186C86 -196 104 -194 108 -186C126 -190 130 -170 122 -164Q88 -152 54 -164Z", "#fff", 3.5); });
  const dak = `M${mid - nok} ${top}H${mid + nok}L${b} 8H${-b}Z`; p.s(dak, "#a80d03", 3.5); p.in(dak, () => { for (let y = 0; y * 20 < 20 - top; y++) for (let x = -Math.ceil(b / 36); x <= b / 36; x++) p.gr(x * 36 + (y % 2 ? 18 : 0), top + 4 + y * 20, 1, () => p.s("M-18 0V8Q0 26 18 8V0Z", (x + y) % 3 ? "#e3170a" : "#f0453a", 2.5)); });
  p.l(dak, INK, 3.5);
  // sneeuw op de nok: bobbels erboven, druipers eronder
  const n0 = Math.max(4, Math.round((nok + 14) / 26)), z = (nok + 14) * 2 / n0; let sn = `M${mid - nok - 14} ${top + 6}q-10 -20 6 -24`; for (let x = 0; x < n0; x++) sn += `q${z / 2 - (x ? 0 : 6) / 2} ${-13 - x % 3 * 4} ${z - (x ? 0 : 6) - (x == n0 - 1 ? 6 : 0)} 0`; sn += "q16 4 6 24"; for (let x = 0; x < n0; x++) sn += `q${-z * .1} ${x % 2 ? 26 : 14} ${-z / 2} ${x % 2 ? 24 : 13}t${-z / 2} ${x % 2 ? -24 : -13}`;
  p.s(sn + "Z", "#fff", 3.5);
  let d = `M${-b - 10} 2Q${-b - 14} -14 ${-b + 8} -14H${b - 8}Q${b + 14} -14 ${b + 10} 2`; const n = Math.round(b / 22) * 2, s = (b * 2 + 20) / n; for (let j = 0; j < n; j++) d += `q${-s / 2} ${j % 3 ? 26 : 44} ${-s} 0`; p.s(d + "Z", "#fff", 3.5);
  return c;
}
