/* De personages en alle items, in stripstijl. Alles wordt met code getekend, er zijn geen plaatjes.
   De poppetjes volgen de vechterskaarten van de Heat Challenge. */

const INK = "#2a0d08";
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const PADEN = new Map(), pad = d => { let q = PADEN.get(d); if (!q) PADEN.set(d, q = new Path2D(d)); return q; };

/* tekenpen: s = vlak met inktlijn, z = vlak zonder lijn, l = lijn, o = ovaal, b = blok, gr = groep, t = tekst */
function pen(g, dik = 1) {
  g.lineJoin = g.lineCap = "round";
  const lijn = (c, w) => { g.strokeStyle = c; g.lineWidth = c == INK ? w + (dik - 1) * Math.min(w, 3) : w; };
  const p = {
    g, kleur: c => c, s(d, f, w = 3) { const q = pad(d); if (f) { g.fillStyle = f; g.fill(q); } if (w) { lijn(INK, w); g.stroke(q); } },
    z(d, f, a = 1) { const o = g.globalAlpha; g.globalAlpha = o * a; g.fillStyle = f; g.fill(pad(d)); g.globalAlpha = o; },
    l(d, c = INK, w = 3) { lijn(c, w); g.stroke(pad(d)); },
    o(x, y, rx, ry, f, w = 3, c = INK) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); if (f) { g.fillStyle = f; g.fill(); } if (w) { lijn(c, w); g.stroke(); } },
    b(x, y, w, h, r, f, k = 2.5) { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } if (k) { lijn(INK, k); g.stroke(); } },
    gr(x, y, k, fn, rot = 0) { g.save(); g.translate(x, y); rot && g.rotate(rot); g.scale(k, Math.abs(k)); fn(p); g.restore(); },
    in(d, fn) { g.save(); g.clip(pad(d)); fn(p); g.restore(); },
    t(s, x, y, z, f = "#ffd000", k = 0, font = "Bangers,Impact,sans-serif") { g.font = `${z}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; if (k) { lijn(INK, k); g.strokeText(s, x, y); } g.fillStyle = f; g.fillText(s, x, y); }
  }; return p;
}
// de gouden pen: tekent hetzelfde, maar zet elke kleur om naar een goudtint die net zo licht of donker is
const GOUDTINT = [[0, 158, 90, 0], [.25, 218, 138, 0], [.5, 248, 176, 0], [.75, 255, 200, 20], [1, 255, 233, 110]], goudKleur = {};
const goud = c => {
  if (typeof c != "string" || c[0] != "#" || c == INK) return c; if (goudKleur[c]) return goudKleur[c];
  const x = c.length < 6 ? [...c.slice(1)].map(k => k + k) : c.slice(1).match(/../g), [R, G, B] = x.map(k => parseInt(k, 16)), l = (R * .3 + G * .59 + B * .11) / 255; if (l < .06) return goudKleur[c] = c; // pupillen en lijnen blijven donker
  const i = Math.min(3, Math.floor(l * 4)), a = GOUDTINT[i], b = GOUDTINT[i + 1], q = (l - a[0]) * 4;
  return goudKleur[c] = "#" + [1, 2, 3].map(k => Math.round(a[k] + (b[k] - a[k]) * q).toString(16).padStart(2, "0")).join("") + (x[3] || "");
};
const goudpen = p => { const q = { ...p, kleur: goud, s: (d, f, w) => p.s(d, goud(f), w), z: (d, f, a) => p.z(d, goud(f), a), l: (d, c, w) => p.l(d, goud(c), w), o: (x, y, rx, ry, f, w, c) => p.o(x, y, rx, ry, goud(f), w, goud(c)), b: (x, y, w, h, r, f, k) => p.b(x, y, w, h, r, goud(f), k), gr: (x, y, k, fn, rot) => p.gr(x, y, k, () => fn(q), rot), in: (d, fn) => p.in(d, () => fn(q)), t: (t, x, y, z, f, k, font) => p.t(t, x, y, z, goud(f), k, font) }; return q; };
const vlam = (p, x, y, k = 1, f = 0) => p.gr(x, y, k, () => { if (f) p.g.scale(.88, 1.14); p.s("M0 -18C10 -6 16 2 12 12C8 22 -8 22 -12 12C-15 3 -8 -2 -6 -8C-3 -2 0 -2 1 -4C2 -8 0 -12 0 -18Z", "#ff7a00", 2); p.z("M0 0C6 6 8 14 0 17C-8 14 -5 6 0 0Z", "#ffd000"); });
const STER = "M0 -10L2.9 -3.6L9.7 -3L4.6 1.6L6 8.3L0 4.8L-6 8.3L-4.6 1.6L-9.7 -3L-2.9 -3.6Z";
const ster = (p, x, y, k = 1, f = "#ffd000", w = 2) => p.gr(x, y, k, () => p.s(STER, f, w / k));
const bol = (p, x, y, r, f, w = 2) => { p.o(x, y, r, r, f, w); p.o(x - r * .35, y - r * .35, r * .22, r * .22, "#fff", 0); };

// haakwerk: rijen steken in een vlak
const steken = (x0, y0, x1, y1, s = 9) => { let d = ""; for (let y = y0, k = 0; y <= y1; y += s * .8, k++) for (let x = x0 + (k % 2 ? s / 2 : 0); x <= x1; x += s) d += `M${(x - s * .32).toFixed(1)} ${(y - s * .2).toFixed(1)}L${x.toFixed(1)} ${(y + s * .22).toFixed(1)}L${(x + s * .32).toFixed(1)} ${(y - s * .2).toFixed(1)}`; return d; };
const haakvlak = (p, vorm, banen, x0, y0, x1, y1, w = 3) => { const h = (y1 - y0) / banen.length; p.z(vorm, banen[0]); p.in(vorm, () => { banen.forEach((c, i) => p.z(`M${x0} ${y0 + i * h}H${x1}V${y0 + (i + 1) * h + 1}H${x0}Z`, c)); p.l(steken(x0, y0 + 4, x1, y1), "#2a0d0855", 1.7); }); p.l(vorm, INK, w); };

/* ---------- basis van een poppetje ---------- */
const OPTIES = {
  versie: ["Man", "Vrouw"], huid: ["Licht", "Warm", "Getint", "Donker"], haar: ["Klassiek", "Krullen", "Hanenkam", "Knot", "Kaal", "Kalend met plukje"], kleur: ["Bruin", "Zwart", "Blond", "Rood", "Roze", "Blauw"],
  gezicht: ["Stoer", "Nerveus", "Gek", "Huilend", "Vuurspuwer", "Cool", "Gele bril"], outfit: ["Brandweer", "Chef", "Superheld", "Astronaut", "Piraat", "Gifpak", "Smoking", "Hip shirt"],
  hoofd: ["Bij outfit", "Geen", "Brandweerhelm", "Koksmuts", "Duivelshoorns", "Kroon", "Cowboyhoed", "Sombrero", "Aureool"], attribuut: ["Melkspuit", "Blusser", "Ventilator", "Reuzenpeper", "IJsje", "Melkpak", "Beker", "Drietand", "Pak yoghurt"],
  decor: ["Vuur", "Lava", "IJskoud", "Gifgroen", "Nachtclub"], spreuk: ["Ik voel niks.", "Breng maar op!", "Mama, help.", "Ik proef alleen.", "Winnen of huilen.", "Melk is voor watjes.", "Ik ben hier voor de prijs.", "Dit was niet mijn idee."]
};
const SLEUTELS = Object.keys(OPTIES);
const HUID = [["#fbd3b0", "#e3a782"], ["#f2b98a", "#d18f64"], ["#c98a58", "#a5683d"], ["#8a5434", "#663a22"]];
const HAAR = [["#5a321c", "#8a5434"], ["#231a1c", "#4d3b42"], ["#f2c14e", "#ffe39a"], ["#b8431c", "#e0702f"], ["#ef5fa7", "#ff9fce"], ["#2f7de0", "#7ab6ff"]];
const DECOR = [["#ffd000", "#ff7a00", "#a80d03"], ["#ff7a00", "#c8190f", "#2a0303"], ["#e8fbff", "#5cc8f0", "#123a78"], ["#f2ff8a", "#5fd12a", "#0d3b12"], ["#ff5fd2", "#7a2bd9", "#140a33"]];

// eigen outfits: c stof, d schaduw, br broek, t details op de borst
const OUTFIT = [
  { c: "#d9a441", d: "#a8761f", br: "#7a4f12", t: p => { p.s("M88 172L112 194L136 172L146 186L120 212L112 200L104 212L78 186Z", "#7a4f12"); p.l("M112 202V290", INK, 3); p.s("M30 228Q112 244 194 228L194 246Q112 262 30 246Z", "#e8ff3a", 2.5); p.l("M30 237Q112 253 194 237", "#dfe6ee", 5); } },
  { c: "#fdfaf4", d: "#d8d2c8", br: "#3b3b42", t: p => { p.l("M112 196L140 290", INK, 2.5); for (const [x, y] of [[92, 218], [96, 240], [132, 218], [140, 240]]) p.o(x, y, 4.5, 4.5, INK, 0); p.s("M90 170Q112 186 134 170L140 182L118 196L126 218L112 206L100 220L106 196L84 182Z", "#e3170a"); } },
  { c: "#2663d9", d: "#17429a", br: "#17429a", cape: 1, t: p => { p.s("M112 198L142 214L112 258L82 214Z", "#ffd000"); vlam(p, 112, 224, .9); p.l("M70 186Q112 214 154 186", "#ffd000", 5); } },
  { c: "#eef2f7", d: "#b9c4d4", br: "#b9c4d4", t: p => { p.s("M76 172Q112 206 148 172L158 184Q112 226 66 184Z", "#8d9bb0"); p.b(86, 218, 52, 34, 6, "#3b4658"); p.o(98, 230, 5, 5, "#ff3b30", 0); p.o(112, 230, 5, 5, "#ffd000", 0); p.o(126, 230, 5, 5, "#5fd12a", 0); p.b(94, 240, 36, 6, 3, "#8fdcff", 0); } },
  { c: "#7a1f2b", d: "#4e0f18", br: "#2b2b33", t: p => { p.s("M94 176L112 232L130 176Q112 190 94 176Z", "#fdfaf4"); p.l("M94 176L112 232L130 176", INK, 3); p.l("M58 200L170 268", INK, 14); p.l("M58 200L170 268", "#c99a2e", 7); p.b(100, 228, 22, 20, 4, "#ffd000"); for (const y of [212, 230]) p.o(150, y, 4, 4, "#ffd000", 1.5); } },
  { c: "#ffd500", d: "#cfa400", br: "#cfa400", t: p => { p.l("M112 192V290", INK, 4); p.l("M112 192V290", "#9a9aa0", 2); p.o(82, 228, 15, 15, INK, 0); p.o(82, 228, 4.5, 4.5, "#ffd500", 0); for (let i = 0; i < 3; i++) p.gr(82, 228, .88, () => p.z("M0 -7L-8 -15Q0 -19 8 -15Z", "#ffd500"), i * 2.094); } },
  { c: "#2b2b33", d: "#15151b", br: "#15151b", t: p => { p.s("M90 172L112 236L134 172Q112 188 90 172Z", "#fff"); p.s("M90 172L112 236L76 204L86 198L76 186ZM134 172L112 236L148 204L138 198L148 186Z", "#15151b", 2); p.s("M112 190L92 180V200ZM112 190L132 180V200Z", "#e3170a", 2.5); p.o(112, 190, 5, 6, "#e3170a", 2); vlam(p, 146, 226, .6); } },
  { c: "#12a5a0", d: "#0b7a78", br: "#34508c", kort: 1, t: p => { for (const [x, y, a] of [[70, 208, -.5], [88, 250, .4], [140, 268, -.3], [154, 214, .6], [64, 280, .9]]) p.gr(x, y, 1, () => { p.z("M0 14C-14 6 -14 -8 0 -16C14 -8 14 6 0 14Z", "#ffd000"); p.l("M0 12V-10M0 2L-6 -4M0 2L6 -4", "#0b7a78", 1.8); }, a); for (const [x, y] of [[92, 222], [66, 238], [138, 236], [160, 246], [108, 274], [92, 284]]) { p.o(x, y, 6, 6, "#ff5fa7", 0); p.o(x, y, 2.2, 2.2, "#fff1d0", 0); } p.s("M92 172L113 214L132 172Q112 190 92 172Z", "#fff"); p.l("M113 214V292", INK, 2.5); for (const y of [230, 250, 270]) p.o(119, y, 2.6, 2.6, "#fff1d0", 1.2); p.s("M92 170L76 184L90 206L113 214Z", "#19bdb7", 2.5); p.s("M132 170L148 184L136 206L113 214Z", "#19bdb7", 2.5); } }
];
// eigen hoofddeksels, zelfde volgorde als OPTIES.hoofd
const HOED = [null, null,
  p => { p.s("M58 70C58 28 82 10 112 10S166 28 166 70Z", "#e3170a"); p.z("M140 18C158 30 163 50 163 68H146C148 46 146 30 140 18Z", "#9c0b06"); p.l("M74 52C76 32 88 22 102 18", "#ff7a6a", 7); p.s("M46 68Q112 52 178 68Q184 80 170 82Q112 68 54 82Q40 80 46 68Z", "#b80f08"); p.s("M112 24L128 34V50Q122 60 112 64Q102 60 96 50V34Z", "#ffd000", 2.5); vlam(p, 112, 45, .55); },
  p => { p.s("M76 44C50 44 46 8 72 2C74 -20 100 -26 112 -12C124 -26 150 -20 152 2C178 8 174 44 148 44Z", "#fff"); p.z("M148 6C166 12 164 36 146 40L142 40C152 30 154 18 148 6Z", "#d8d2c8"); p.s("M74 40Q112 32 150 40V66Q112 56 74 66Z", "#fff"); p.l("M94 40V55M112 38V53M130 40V55", "#d8d2c8", 3); p.l("M88 8Q92 20 90 32M136 8Q132 20 134 32", "#d8d2c8", 3); },
  p => { p.s("M78 58C54 50 48 24 58 6C62 28 78 36 98 42ZM146 58C170 50 176 24 166 6C162 28 146 36 126 42Z", "#e3170a"); p.l("M62 24Q68 36 80 42M162 24Q156 36 144 42", "#ff7a6a", 4); },
  p => { p.s("M70 58L64 14L90 34L112 6L134 34L160 14L154 58Q112 46 70 58Z", "#ffd000"); p.o(112, 42, 6, 7, "#e3170a", 2); p.o(88, 46, 4, 5, "#2663d9", 2); p.o(136, 46, 4, 5, "#2663d9", 2); for (const [x, y] of [[64, 14], [112, 6], [160, 14]]) p.o(x, y, 5, 5, "#fff1d0", 2); },
  p => { p.s("M76 60C74 22 86 8 98 16Q112 24 126 16C138 8 150 22 148 60Z", "#9a5a2a"); p.s("M76 50Q112 40 148 50V60Q112 50 76 60Z", "#4a2410", 2); p.s("M34 46C44 72 80 72 112 58C144 72 180 72 190 46C188 68 162 80 112 72C62 80 36 68 34 46Z", "#b06d36"); },
  p => { p.s("M82 50C86 8 98 -8 112 -8S138 8 142 50Z", "#f2b632"); p.l("M88 30l8 8 8-8 8 8 8-8 8 8 8-8", "#e3170a", 5); p.s("M14 54C36 78 188 78 210 54C206 40 160 46 112 46S18 40 14 54Z", "#f2b632"); p.l("M24 56Q112 76 200 56", "#2b8a3e", 5); for (const x of [48, 80, 112, 144, 176]) p.o(x, 62, 4, 4, "#e3170a", 0); },
  p => { p.o(112, 10, 44, 11, null, 11); p.o(112, 10, 44, 11, null, 6, "#ffe34d"); }
];
// eigen attributen in de hand, met hoe breed de vuist eromheen zit
const ATTR = [
  [30, p => { p.b(188, 110, 30, 126, 6, "#e9f7ff", 3); p.z("M190 140H216V232H190Z", "#fff"); p.l("M190 140H216M193 154h10M193 168h10M193 182h10", INK, 2); p.b(197, 96, 12, 15, 2, "#cfd8e0"); p.l("M203 96V80", INK, 4); p.b(180, 106, 46, 9, 3, "#cfd8e0"); p.b(196, 236, 14, 18, 2, "#cfd8e0"); p.b(184, 252, 38, 10, 4, "#e3170a"); p.s("M198 50c8 12 10 20 2 22c-8 0-9-9-2-22Z", "#fff", 2); }],
  [40, p => { p.b(183, 136, 40, 112, 16, "#e3170a", 3); p.z("M208 142Q220 148 220 160V232Q218 244 208 246Z", "#9c0b06"); p.l("M191 156V230", "#ff8a7a", 4); p.b(196, 120, 14, 18, 2, "#3b3b42"); p.s("M190 122L220 108L223 116L212 124H192Z", "#3b3b42"); p.l("M197 125C170 122 170 160 180 180", INK, 8); p.b(190, 158, 28, 26, 3, "#fff1d0"); vlam(p, 204, 171, .5); }],
  [18, (p, f) => { p.b(195, 156, 16, 86, 8, "#2663d9"); p.o(203, 124, 35, 35, "#fff1d0", 3.5); for (let i = 0; i < 3; i++) p.gr(203, 124, 1, () => p.s("M0 0C-17 -10 -15 -30 1 -30C15 -28 11 -10 0 0Z", "#21b7c9", 2), .35 + i * 2.094 + f); p.o(203, 124, 7, 7, "#ffd000", 2.5); p.l("M160 104q-10 20 0 40", "#fff", 3); }],
  [16, (p, f) => { p.s("M198 250C186 214 168 190 176 150C180 126 214 120 228 138C240 180 222 230 198 250Z", "#e3170a"); p.l("M184 148C180 172 190 196 196 214", "#ff8a7a", 6); p.s("M182 136Q190 118 204 122Q206 104 222 98L228 106Q216 110 216 124Q230 128 228 142Q206 130 182 136Z", "#2b8a3e"); vlam(p, 176, 108, .7, f); }],
  [26, p => { p.s("M188 172L204 250L220 172Z", "#e0a456"); p.l("M193 186L212 206M214 186L197 208", "#9a5a2a", 2); p.o(204, 156, 25, 22, "#ff9fce"); p.o(204, 132, 21, 20, "#fff1d0"); p.o(204, 108, 17, 17, "#8fdcff"); p.o(206, 90, 7, 7, "#e3170a", 2); p.l("M196 126q4-8 12-8", "#fff", 4); }],
  [44, p => { p.s("M182 148L194 128H214L226 148V250H182Z", "#fdfaf4"); p.z("M214 130L225 148V248H214Z", "#d8d2c8"); p.s("M182 164H226V200H182Z", "#2663d9", 2); p.t("MELK", 204, 183, 18, "#fff"); p.b(194, 120, 20, 9, 2, "#e3170a"); }],
  [18, (p, f) => { p.s("M176 120H232C232 156 220 172 204 172S176 156 176 120Z", "#ffd000"); for (const [c, w] of [[INK, 9], ["#ffd000", 4]]) p.l("M177 130C160 130 164 156 186 156M231 130C248 130 244 156 222 156", c, w); p.b(198, 170, 12, 66, 3, "#e0a800"); p.b(184, 234, 40, 16, 3, "#7a4f12"); p.l("M188 130Q188 150 196 160", "#fff", 5); vlam(p, 207, 142, .6, f); }],
  [12, p => { p.b(198, 96, 10, 164, 4, "#8d1a1a", 3); p.s("M172 62L184 80V100Q184 108 196 108V72L203 52L210 72V108Q222 108 222 100V80L234 62V104Q232 122 210 122H196Q174 122 172 104Z", "#e3170a"); p.l("M203 66V108", "#ff8a7a", 3); }],
  [48, p => { p.b(186, 96, 36, 13, 2, "#ff9fce"); p.s("M179 134L187 108H221L229 134Z", "#fff"); p.l("M188 130L204 112L220 130", "#d8d2c8", 2.5); p.b(179, 134, 50, 116, 2, "#fff"); p.z("M219 136H227.500V248H219Z", "#d8d2c8"); p.s("M179 140H229V164Q216 172 204 164T179 166Z", "#ff5fa7", 2); p.t("YOGHURT", 204, 153, 13.5, "#fff"); p.s("M204 197C193 191 190 181 196 177Q204 172 212 177C218 181 215 191 204 197Z", "#e3170a", 2); p.z("M196 177L204 180L212 177L206 173L204 169L202 173Z", "#2b8a3e"); }]
];

// de gele bril van Tom Sjalom: je kijkt zo door de glazen heen
const GELEBRIL = p => { const glas = "M72 91H107Q109 118 90 118T72 91ZM117 91H152Q153 118 134 118T117 91Z"; p.z(glas, "#ffd800", .3); p.l("M71 94L63 98M153 94L161 98M106 95Q112 90 118 95", INK, 7); p.l(glas, INK, 8); p.l(glas, "#ffd000", 4); p.l("M106 95Q112 90 118 95", "#ffd000", 3); p.l("M99 97L102 102M144 97L147 102", "#fff", 2.5); };

/* ---------- items om te verzamelen ----------
   s slot, n naam, q zeldzaamheid 1-3, h hoe je hem krijgt, d tekenfunctie(pen, frame)
   Hoofd: hoofd zit rond (112,102), rand van een hoed op y 60. Hand: vuist op (203,218), v = vuistbreedte.
   Lijf: c stof, sch schaduw, br broek, d details. Maatje: midden op 0, grond op 0.
   LET OP: volgorde niet veranderen, die zit in de uitdaagcodes. Nieuwe items achteraan toevoegen. */
const kraag = p => p.s("M88 172Q112 194 136 172L142 180Q112 206 82 180Z", "#ffffff33", 2.5);
const bies = (p, y, c, w = 6) => { p.l(`M30 ${y}Q112 ${y + 14} 194 ${y}`, INK, w + 5); p.l(`M30 ${y}Q112 ${y + 14} 194 ${y}`, c, w); };
const LAMP = ["#ff3b30", "#ffd000", "#5fd12a", "#5cc8f0"];
const ITEMS = [
  { id: "muts", s: "hoofd", n: "Kerstmuts", q: 1, h: "Heb je al", d: p => { p.s("M60 60C62 18 92 -14 128 -8C164 -2 184 34 186 66L166 66C162 50 154 42 146 42L162 60Z", "#e3170a"); p.z("M146 -2C168 10 180 38 183 62L169 63C164 48 156 39 143 38C152 28 152 12 146 -2Z", "#a80d03"); p.l("M78 34C86 14 100 4 114 2", "#ff7a6a", 6); p.b(50, 50, 124, 24, 12, "#fff", 3); p.l("M66 66H150", "#d8d2c8", 4); p.o(178, 74, 14, 14, "#fff"); } },
  { id: "shirt", s: "lijf", n: "Rood shirt", q: 1, h: "Heb je al", c: "#e3170a", sch: "#a80d03", br: "#17429a", d: kraag },
  { id: "mok", s: "hand", n: "Mok koffie", q: 1, v: 40, d: (p, f) => { p.l("M226 176C250 172 250 208 226 206", INK, 12); p.l("M226 176C250 172 250 208 226 206", "#fff1d0", 6); p.b(178, 160, 50, 72, 8, "#fff1d0", 3); p.o(203, 162, 25, 8, "#5a321c"); p.gr(203, 188, .8, () => p.s("M0 12C-22 -2 -14 -16 0 -6C14 -16 22 -2 0 12Z", "#e3170a", 2)); for (const x of [192, 212]) p.l(`M${x} ${146 - f * 4}q-8-10 0-20t0-18`, "#fff", 5); } },
  { id: "lees", s: "gezicht", n: "Leesbril", q: 1, bril: 1, d: p => { for (const x of [90, 134]) { p.o(x, 102, 19, 18, "#d9f0ff66", 10); p.o(x, 102, 19, 18, null, 5, "#ffb400"); p.l(`M${x - 9} 100l7-8`, "#fff", 4); } p.l("M108 99Q112 95 116 99M71 98L63 96M153 98L161 96", INK, 6); } },
  { id: "piek", s: "hoofd", n: "Piek op je kop", q: 1, d: (p, f) => { p.s("M103 6L112 -66L121 6Z", "#ffd000"); p.o(112, 4, 15, 13, "#ffe34d"); p.o(112, 28, 23, 20, "#ffb400"); p.l("M97 24Q100 14 110 13", "#fff", 5); p.s("M80 62C84 42 140 42 144 62Q112 52 80 62Z", "#e0a800"); ster(p, 146, -30, f ? 1.3 : .8, "#fff"); ster(p, 78, -8, f ? .7 : 1.1, "#fff"); } },
  { id: "boom", s: "hoofd", n: "Wandelende kerstboom", q: 2, d: (p, f) => { p.s("M112 -58L142 -22H130L156 14H140L172 62Q112 48 52 62L84 14H68L94 -22H82Z", "#2b8a3e"); p.z("M112 -52L138 -24H126L152 12H136L166 57Q146 52 128 52C140 20 130 -20 112 -52Z", "#1a5f2a"); p.l("M78 40Q112 34 140 20M94 0Q112 0 126 -8", "#ffd000", 4); [[92, 28], [136, 36], [110, 8], [122, -22], [70, 52]].forEach(([x, y], i) => bol(p, x, y, 7, LAMP[(i + f) % 4])); ster(p, 112, -64, 2); } },
  { id: "koks", s: "hoofd", n: "Koksmuts", q: 1, d: p => { HOED[3](p); p.gr(112, 52, .55, () => p.s("M0 12C-22 -2 -14 -16 0 -6C14 -16 22 -2 0 12Z", "#e3170a", 3)); } },
  { id: "kiphoed", s: "hoofd", n: "Kip op je kop", q: 3, d: p => { p.s("M48 66Q112 48 176 66Q168 80 112 70Q56 80 48 66Z", "#2b8a3e"); for (const m of [1, -1]) p.gr(112, 0, m, () => { p.b(62, -26, 10, 26, 4, "#fff1d0"); p.o(62, -28, 7, 7, "#fff1d0"); p.o(72, -28, 7, 7, "#fff1d0"); p.s("M36 36C40 4 56 -10 72 -4C86 6 78 34 52 46Z", "#d9762b"); }); p.s("M52 46C48 8 78 -16 112 -16S176 8 172 46C160 68 64 68 52 46Z", "#e8893a"); p.z("M150 -2C168 12 172 34 168 46C158 58 134 62 118 61C150 50 158 24 150 -2Z", "#b05417"); p.l("M70 26C74 8 88 -2 104 -4", "#ffc98a", 8); p.l("M108 42q8 6 16 0M88 30q6 5 12 0", "#b05417", 4); } },
  { id: "spruit", s: "maatje", n: "Spruit met ogen", q: 2, d: (p, f) => { p.l("M-14 -6V0M14 -6V0", INK, 9); p.o(0, -42 - f * 2, 38, 38, "#7cc142"); p.gr(0, -42 - f * 2, 1, () => { p.z("M18 -32C40 -14 40 20 16 34C26 10 28 -12 18 -32Z", "#4f8f27"); p.s("M0 -44C-24 -36 -34 -12 -26 10C-10 4 -2 -16 0 -44ZM0 -44C22 -38 34 -16 28 6C12 2 4 -16 0 -44Z", "#a5dc6a", 2.5); p.o(-13, 2, 11, 12, "#fff", 2.5); p.o(13, 2, 11, 12, "#fff", 2.5); p.o(-11, 4, 5, 6, "#140404", 0); p.o(11, 4, 5, 6, "#140404", 0); p.s("M-12 18Q0 24 12 18Q8 30 0 30T-12 18Z", "#5c0f0a", 2.5); }); } },
  { id: "vergiet", s: "hoofd", n: "Vergiet", q: 1, d: p => { p.l("M48 56C30 54 32 34 50 38M176 56C194 54 192 34 174 38", INK, 11); p.l("M48 56C30 54 32 34 50 38M176 56C194 54 192 34 174 38", "#cfd8e0", 5); p.s("M54 62C54 14 82 -4 112 -4S170 14 170 62Z", "#cfd8e0"); p.z("M140 4C160 18 166 40 167 60H148C152 38 150 18 140 4Z", "#8f9cab"); p.l("M70 40C74 20 86 10 100 6", "#fff", 6); for (const [x, y] of [[92, 26], [112, 20], [132, 26], [82, 42], [102, 40], [122, 40], [142, 42]]) p.o(x, y, 4, 4, INK, 0); p.b(44, 54, 136, 14, 7, "#eef2f7", 3); } },
  { id: "bier", s: "hand", n: "Biertje", q: 1, v: 40, d: (p, f) => { p.l("M226 150C252 146 252 204 226 202", INK, 13); p.l("M226 150C252 146 252 204 226 202", "#dff1ff", 7); p.b(176, 128, 52, 108, 8, "#ffb400", 3); p.z("M212 134H225V232H212Z", "#e07f00"); p.l("M186 150V222", "#ffe38a", 6); for (const [x, y] of [[200, 176], [208, 152], [196, 200]]) p.o(x, y - f * 6, 3, 3, "#fff1d0", 0); p.s("M172 134C160 116 180 104 190 112C194 98 216 98 220 112C236 106 244 124 230 134C226 146 214 140 208 138C204 152 192 148 190 138C184 142 176 142 172 134Z", "#fff"); } },
  { id: "kat", s: "maatje", n: "Kat die de boom omgooide", q: 2, d: (p, f) => { for (const [c, w] of [[INK, 16], ["#f28a2e", 10]]) p.l(f ? "M-30 -10C-62 -14 -58 -50 -44 -64" : "M-30 -10C-66 -12 -62 -44 -56 -66", c, w); p.s("M-34 0C-36 -40 -20 -54 0 -54S36 -40 34 0Z", "#f28a2e"); p.o(0, -14, 15, 16, "#fff1d0", 0); p.s("M-34 -66L-34 -104L-14 -90H14L34 -104L34 -66C34 -46 18 -38 0 -38S-34 -46 -34 -66Z", "#f28a2e"); p.l("M-6 -88V-78M6 -88V-78M0 -90V-76", "#b05417", 4); p.o(-14, -66, 8, 9, "#e8ff3a", 2.5); p.o(14, -66, 8, 9, "#e8ff3a", 2.5); p.o(-14, -66, 2.5, 7, "#140404", 0); p.o(14, -66, 2.5, 7, "#140404", 0); p.l("M-8 -48Q-4 -44 0 -48Q4 -44 8 -48", INK, 3); p.o(0, -53, 4, 3, "#ef5fa7", 1.5); p.l("M-22 -54L-44 -58M-22 -50L-42 -46M22 -54L44 -58M22 -50L42 -46", INK, 2); bol(p, 27, -4, 9, "#e3170a"); } },
  { id: "rendiertrui", s: "lijf", n: "Foute rendiertrui", q: 2, c: "#128a4a", sch: "#0a5c30", br: "#5a321c", d: p => { bies(p, 256, "#fff"); p.l("M96 212C82 208 80 196 82 188M92 208L78 206M128 212C142 208 144 196 142 188M132 208L146 206", "#5a321c", 5); p.o(112, 224, 19, 21, "#b06d36"); p.o(105, 219, 4, 5, "#fff", 1.5); p.o(119, 219, 4, 5, "#fff", 1.5); p.o(106, 220, 2, 2, "#140404", 0); p.o(118, 220, 2, 2, "#140404", 0); bol(p, 112, 233, 8, "#e3170a"); } },
  { id: "snor", s: "gezicht", n: "Plaksnor", q: 1, d: p => { p.s("M112 126C98 114 82 128 66 112C64 134 92 146 112 134C132 146 160 134 158 112C142 128 126 114 112 126Z", "#b8431c"); p.l("M80 126Q92 130 104 126M144 126Q132 130 120 126", "#e0702f", 3); } },
  { id: "kroon", s: "hoofd", n: "Papieren kroon", q: 1, d: p => { p.s("M62 64L56 20L78 38L94 8L112 34L130 8L146 38L168 20L162 64Q112 50 62 64Z", "#8a3bd1"); p.z("M146 38L168 20L162 64L146 60Z", "#5c1f96"); p.l("M66 54Q112 40 158 54", "#ffd000", 7); p.l("M94 10L88 40M130 10L136 40", "#b980ee", 3); } },
  { id: "smoking", s: "lijf", n: "Smoking met strikje", q: 2, c: "#1f2a5c", sch: "#121a3d", br: "#121a3d", d: p => { p.s("M88 172L112 244L136 172Q112 190 88 172Z", "#fff"); p.s("M88 172L112 244L74 208L86 200L74 188ZM136 172L112 244L150 208L138 200L150 188Z", "#2f3f86", 2); p.s("M112 192L88 178V206ZM112 192L136 178V206Z", "#ffd000", 2.5); p.o(112, 192, 6, 7, "#ffd000", 2); p.o(112, 256, 4, 4, "#ffd000", 1.5); p.s("M138 222l16-4 2 12-16 4Z", "#e3170a", 2); } },
  { id: "lepel", s: "hand", n: "Pollepel", q: 1, v: 12, d: p => { p.b(197, 130, 12, 128, 5, "#c9813c", 3); p.o(203, 98, 27, 36, "#e0a456"); p.o(203, 96, 17, 25, "#b06d36", 2); p.l("M184 84Q188 72 198 68", "#ffe0ae", 5); } },
  { id: "sneeuwtrui", s: "lijf", n: "Sneeuwpoptrui", q: 2, c: "#2f7de0", sch: "#1a529e", br: "#1f2a5c", d: p => { for (const [x, y] of [[66, 206], [78, 240], [154, 212], [146, 246], [84, 200], [140, 196]]) p.o(x, y, 4, 4, "#fff", 0); p.o(112, 244, 21, 18, "#fff"); p.o(112, 216, 15, 14, "#fff"); p.b(98, 200, 28, 5, 2, INK, 0); p.b(103, 186, 18, 15, 2, INK, 0); p.l("M104 198H120", "#e3170a", 3); p.o(107, 214, 2, 2, INK, 0); p.o(117, 214, 2, 2, INK, 0); p.s("M112 217L128 221L112 223Z", "#ff7a00", 1.5); } },
  { id: "poot", s: "hand", n: "Kippenpoot", q: 1, v: 16, d: p => { p.b(196, 180, 14, 64, 5, "#fff1d0", 3); p.o(196, 246, 9, 8, "#fff1d0"); p.o(210, 246, 9, 8, "#fff1d0"); p.s("M203 194C176 184 168 148 178 122C188 100 220 100 230 122C240 148 230 184 203 194Z", "#e8893a"); p.z("M222 112C238 134 234 174 206 190C220 168 226 138 222 112Z", "#b05417"); p.l("M186 150C182 134 188 120 198 116", "#ffc98a", 7); } },
  { id: "schort", s: "lijf", n: "Schort ‘Kus de kok’", q: 2, c: "#5cc8f0", sch: "#2f8fb8", br: "#17429a", d: p => { p.l("M92 176L84 206M132 176L140 206", INK, 9); p.l("M92 176L84 206M132 176L140 206", "#fff", 4); p.s("M76 202Q112 212 148 202L158 300H66Z", "#fff"); p.t("KUS", 112, 222, 21, "#e3170a"); p.t("DE KOK", 112, 243, 19, "#e3170a"); } },
  { id: "peper", s: "hand", n: "Rode peper", q: 2, v: 18, d: (p, f) => { ATTR[3][1](p, f); vlam(p, 234, 112, .55, 1 - f); } },
  { id: "vlam", s: "lijf", n: "Vlammenshirt", q: 2, c: "#1d1d24", sch: "#0d0d12", br: "#1d1d24", d: (p, f) => { p.s(f ? "M30 300V236C44 246 48 226 46 214C64 226 62 244 72 240C82 232 78 212 88 200C92 222 104 238 112 232C122 226 118 210 130 198C134 220 142 240 152 236C162 232 160 218 176 210C174 228 184 240 194 236V300Z" : "M30 300V230C46 240 52 222 48 206C66 220 64 240 74 236C86 226 80 208 94 196C96 218 106 234 114 228C126 222 122 204 134 194C136 216 144 236 154 232C164 226 164 212 178 204C176 222 186 236 194 230V300Z", "#ff7a00", 2.5); p.z("M40 300V262C54 268 60 250 62 244C72 262 84 262 90 246C98 262 108 264 114 250C122 266 136 262 138 246C146 262 158 262 164 248C168 262 178 266 184 260V300Z", "#ffd000"); } },
  { id: "bitterbal", s: "hand", n: "Bitterbal van gisteren", q: 1, v: 12, d: (p, f) => { p.b(199, 92, 8, 160, 3, "#f0d6a0"); p.o(203, 142, 36, 34, "#c9702b"); p.z("M224 116C244 134 238 168 212 175C226 156 230 136 224 116Z", "#94451a"); for (const [x, y] of [[186, 128], [206, 122], [192, 150], [214, 152], [180, 144]]) p.o(x, y, 3, 3, "#f0a95c", 0); p.l("M178 132Q184 118 196 115", "#ffc98a", 5); p.l(`M192 ${92 - f * 4}q-6-8 0-16M214 ${94 - f * 4}q-6-8 0-16`, "#fff", 4); } },
  { id: "badjas", s: "lijf", n: "Badjas", q: 2, c: "#ff9fce", sch: "#dd6aa4", br: "#f2b98a", d: p => { p.s("M96 174L112 236L128 174Q112 186 96 174Z", "#f2b98a", 2); p.s("M92 172L112 240L98 246L70 188ZM132 172L112 240L126 246L154 188Z", "#fff"); bies(p, 244, "#fff", 9); p.s("M100 246L92 296L108 294L112 252L118 290L134 292L124 246Z", "#fff"); } },
  { id: "pyjama", s: "lijf", n: "Sterrenpyjama", q: 1, c: "#4a3fb0", sch: "#2f2780", br: "#4a3fb0", d: p => { p.l("M112 192V300", INK, 3); p.s("M112 194L88 174L78 188L104 206ZM112 194L136 174L146 188L120 206Z", "#7a6fe0", 2.5); for (const y of [220, 246]) p.o(112, y, 5, 5, "#fff", 2); for (const [x, y] of [[82, 220], [142, 226], [90, 252], [138, 256], [64, 236], [160, 246]]) ster(p, x, y, .75); } },
  { id: "wekker", s: "hand", n: "Wekker", q: 1, v: 26, d: (p, f) => p.gr(203, 158, 1, () => { p.b(-7, 30, 14, 50, 4, "#8d1a1a"); p.s("M-34 -26C-44 -44 -20 -58 -8 -42ZM34 -26C44 -44 20 -58 8 -42Z", "#ffd000"); p.b(-4, -56, 8, 18, 3, "#ffd000"); p.o(0, 0, 40, 40, "#e3170a"); p.o(0, 0, 29, 29, "#fff1d0", 2.5); p.l("M0 0V-19M0 0L13 8", INK, 5); p.l("M0 -26V-24M0 26V24M-26 0H-24M26 0H24", INK, 3); }, f ? .09 : -.09) },
  { id: "lamp", s: "hoofd", n: "Lampenkap", q: 2, d: p => { p.s("M80 -26H144L182 62Q112 78 42 62Z", "#ffd000"); p.z("M124 -24H142L178 60Q160 66 142 68Z", "#f09a00"); p.l("M88 -14L66 52", "#fff4b0", 8); for (let x = 48; x < 180; x += 12) p.l(`M${x} ${66 + 6 * Math.sin((x - 48) / 42)}v12`, "#e3170a", 5); p.l("M42 62Q112 78 182 62", INK, 4); p.o(112, -30, 6, 6, "#c97a2b"); } },
  { id: "zon", s: "gezicht", n: "Zonnebril om 22:00", q: 1, bril: 1, d: p => { p.s("M60 86L108 88Q110 122 86 122T60 86ZM164 86L116 88Q114 122 138 122T164 86Z", "#ff5fd2"); p.s("M68 93L101 94Q102 115 86 115T68 93ZM156 93L123 94Q122 115 138 115T156 93Z", "#3a0a4a", 2); p.l("M76 98L84 109M130 98L138 109", "#fff", 4); p.l("M106 92Q112 88 118 92", INK, 5); } },
  { id: "ster", s: "hand", n: "Sterretje", q: 2, v: 10, d: (p, f) => { p.b(200, 110, 6, 140, 2, "#8f9cab"); p.gr(203, 104, 1, () => { for (let i = 0; i < 12; i++) { const a = i * .5236 + f * .26, r = i % 2 ? 48 : 34; p.l(`M${(Math.cos(a) * 14).toFixed(0)} ${(Math.sin(a) * 14).toFixed(0)}L${(Math.cos(a) * r).toFixed(0)} ${(Math.sin(a) * r).toFixed(0)}`, i % 2 ? "#ffd000" : "#fff", 4); } ster(p, 0, 0, 2.2, "#fff"); }); } },
  { id: "wijn", s: "hand", n: "Laatste wijntje", q: 1, v: 12, d: p => { p.b(199, 160, 8, 86, 2, "#eaf6ff"); p.o(203, 250, 24, 6, "#eaf6ff"); p.s("M174 92H232C238 130 226 164 203 164S168 130 174 92Z", "#eaf6ffcc"); p.z("M173 120Q203 128 233 120C232 146 222 161 203 161S174 146 173 120Z", "#9a0f3a"); p.l("M182 100Q180 130 190 146", "#fff", 5); } },
  { id: "lichtjes", s: "lijf", n: "Trui met échte lampjes", q: 3, c: "#5c1f96", sch: "#3b1064", br: "#1d1d24", d: (p, f) => { p.l("M30 206Q70 236 112 212T194 206M30 246Q70 276 112 252T194 246", INK, 4); [[54, 220], [78, 224], [102, 216], [126, 210], [150, 214], [54, 260], [78, 264], [102, 256], [126, 250], [150, 254]].forEach(([x, y], i) => { const c = LAMP[(i + f) % 4]; p.o(x, y + 6, 11, 12, c + "55", 0); p.o(x, y + 6, 6, 8, c, 2); }); } },
  { id: "halo", s: "hoofd", n: "Aureool (onverdiend)", q: 3, d: (p, f) => { p.gr(0, f * 3, 1, () => HOED[8](p)); ster(p, 60, 2, f ? 1 : .6, "#fff"); ster(p, 166, 24, f ? .6 : 1, "#fff"); p.l("M94 14L104 4", "#fff", 4); } },
  { id: "slaap", s: "hoofd", n: "Slaapmuts der legenden", q: 3, d: p => { p.s("M60 60C62 14 96 -20 136 -8C172 4 194 50 192 96L176 98C174 72 162 50 146 42L162 60Z", "#2663d9"); p.z("M152 0C176 16 190 54 189 92L178 94C176 70 164 46 143 38C156 28 158 14 152 0Z", "#17429a"); ster(p, 96, 28, 1.1); ster(p, 126, 14, .8); ster(p, 176, 56, .7); p.b(50, 50, 124, 22, 11, "#fff1d0", 3); p.o(184, 106, 13, 13, "#ffd000"); } },
  { id: "rendier", s: "maatje", n: "Eigen rendier", q: 3, d: (p, f) => { for (const x of [-44, -28, 6, 22]) p.b(x, -34, 11, 34, 4, "#9a5a2a"); p.s("M-54 -40C-56 -72 -30 -76 0 -74S36 -60 34 -34C10 -24 -36 -24 -54 -40Z", "#b06d36"); p.o(-55, -58, 8, 7, "#fff1d0"); p.gr(0, f * 2, 1, () => { for (const [c, w] of [[INK, 11], ["#e0a456", 6]]) p.l("M8 -124C-6 -138 -6 -154 -2 -166M4 -142L-14 -150M36 -124C50 -138 50 -154 46 -166M40 -142L58 -150", c, w); p.s("M-8 -108L-28 -116L-12 -96ZM52 -108L72 -116L56 -96Z", "#b06d36"); p.s("M2 -70C-14 -92 -10 -126 22 -126S58 -92 42 -70C36 -56 8 -56 2 -70Z", "#b06d36"); p.o(12, -100, 7, 9, "#fff", 2.5); p.o(32, -100, 7, 9, "#fff", 2.5); p.o(14, -98, 3, 4, "#140404", 0); p.o(31, -98, 3, 4, "#140404", 0); bol(p, 22, -76, 12, "#ff3b30", 3); }); p.l("M0 -54Q20 -44 42 -54", INK, 12); p.l("M0 -54Q20 -44 42 -54", "#e3170a", 7); bol(p, 21, -44, 7, "#ffd000"); } },
  { id: "neus", s: "gezicht", n: "Rode neus", q: 1, h: "Verdien drie keer 150 BLING in één ronde", d: p => { p.o(111, 113, 17, 16, "#a80d03", 0); p.o(109, 110.5, 14.5, 13, "#e3170a", 0); p.o(111, 113, 17, 16, null, 2.6); p.o(104, 106, 4.5, 3.6, "#fff", 0); } },
  { id: "doos", s: "lijf", n: "Ingepakt als cadeau", q: 3, h: "Verdien zes keer 150 BLING in één ronde", c: "#e3170a", sch: "#a80d03", br: "#2b2b33", doos: 1, d: p => { p.b(98, 160, 28, 140, 0, "#ffd000"); p.b(20, 218, 190, 24, 0, "#ffd000"); p.s("M112 230C84 206 70 216 78 230S96 246 112 230C140 206 154 216 146 230S128 246 112 230Z", "#ffe34d"); p.o(112, 230, 9, 9, "#ffb400"); } },
  { id: "baard", s: "gezicht", n: "Kerstmanbaard", q: 2, h: "Verdien flink wat BLING in één ronde", d: p => { p.s("M62 100C54 140 62 158 70 164C70 184 88 190 94 192C100 208 124 208 130 192C138 190 154 184 154 164C162 158 170 140 162 100C158 122 142 126 112 126S66 122 62 100Z", "#fff"); p.l("M86 158Q88 172 98 176M138 158Q136 172 126 176M112 164V186", "#cfd8e0", 4); p.s("M94 142Q112 152 130 142Q126 158 112 158T94 142Z", "#5c0f0a", 2.5); p.s("M112 126C98 116 82 128 72 124C76 144 100 146 112 136C124 146 148 144 152 124C142 128 126 116 112 126Z", "#fff"); } },
  { id: "ski", s: "gezicht", n: "Après-skibril", q: 2, h: "Verdien een berg BLING in één ronde", bril: 1, d: p => { p.l("M58 94H166", INK, 20); p.l("M58 94H166", "#e3170a", 13); p.s("M66 88C66 76 158 76 158 88C162 124 138 122 126 118Q112 106 98 118C86 122 62 124 66 88Z", "#fff"); const glas = "M73 90C74 83 150 83 151 90C152 116 136 115 127 111Q112 99 97 111C88 115 72 116 73 90Z"; p.z(glas, "#ff7a00"); p.in(glas, () => { p.z("M66 78H158V91Q112 97 66 91Z", "#ffc400"); p.z("M66 104Q112 98 158 104V124H66Z", "#ef5fa7"); }); p.l(glas, INK, 2); p.l("M82 93L90 104M92 91L97 98", "#fff", 4.5); } },
  { id: "drie", s: "gezicht", n: "3D-bril", q: 1, h: "Speel drie rondes", bril: 1, d: p => { p.s("M58 82H166V118H126L112 106L98 118H58Z", "#fff"); p.s("M66 90H102V110H66Z", "#ff3b30", 2); p.s("M122 90H158V110H122Z", "#2f9de0", 2); p.l("M72 104L82 94M128 104L138 94", "#ffffffaa", 4); } },
  { id: "melk", s: "hand", n: "Troostglas melk", q: 1, h: "Brand je aan de peper", v: 38, d: p => { p.s("M178 124H228L222 240H184Z", "#eaf6ff"); p.z("M181 144H225L220 237H186Z", "#fff"); p.z("M212 144H225L220 237H210Z", "#d5e2f0"); p.o(203, 144, 22, 5, "#fff", 2); p.l("M190 156L193 218", "#d5e2f0", 4); } },
  { id: "vuur", s: "hoofd", n: "Hoofd in brand", q: 3, h: "Win de heat challenge", d: (p, f) => { p.s(f ? "M56 74C40 44 62 26 60 0C78 10 80 20 84 30C92 8 86 -14 104 -46C120 -22 118 -8 130 14C136 0 134 -10 146 -22C152 2 146 14 156 28C160 18 160 10 170 6C172 30 184 50 168 74Q112 46 56 74Z" : "M56 74C38 50 52 30 48 8C70 14 76 26 82 34C88 14 80 -6 92 -34C114 -18 112 -4 124 10C132 -6 128 -22 142 -38C154 -10 146 8 154 26C162 14 164 4 178 -2C174 26 186 50 168 74Q112 46 56 74Z", "#ff7a00"); p.z("M66 66C60 46 72 38 70 24C84 32 86 42 92 44C100 30 96 12 106 -6C116 14 118 30 126 40C134 30 134 16 142 4C150 26 146 38 152 44C158 38 160 32 164 28C164 46 168 56 160 66Q112 44 66 66Z", "#ffd000"); p.z("M92 56C94 46 104 42 106 26C116 38 122 46 132 54Q112 48 92 56Z", "#fff4b0"); } },
  { id: "sterbril", s: "gezicht", n: "Sterrenbril", q: 3, h: "Geef een antwoord van 200 BLING", bril: 1, d: p => { p.l("M104 98H120M70 96L62 98M154 96L162 98", INK, 6); for (const x of [88, 136]) { ster(p, x, 101, 3.1, "#ffd000", 3); ster(p, x, 101, 1.75, "#3a0a4a", 1.5); p.l(`M${x - 7} 98l5-5`, "#fff", 3); } } },
  { id: "kip", s: "maatje", n: "Ontsnapte kip", q: 3, h: "Perfect gegaarde kip", d: (p, f) => { p.l("M-10 -22V-2M10 -22V-2M-20 0H-4M2 0H18", "#ff7a00", 6); p.s("M-34 -40L-62 -70L-50 -40L-64 -44L-44 -24Z", "#fff"); p.s("M-44 -46C-40 -10 34 -8 38 -46C40 -66 30 -104 12 -104S-6 -80 -10 -66C-22 -58 -44 -66 -44 -46Z", "#fff"); p.s("M-26 -48C-20 -26 6 -28 12 -46C0 -40 -14 -40 -26 -48Z", "#d8e2ee"); p.gr(0, f * 3, 1, () => { p.s("M2 -102C-4 -118 8 -122 12 -114C18 -124 30 -118 26 -104Z", "#e3170a"); p.s("M32 -92L56 -84L32 -76Z", "#ffb400"); p.s("M30 -76C38 -70 36 -58 28 -60Z", "#e3170a", 2.5); p.o(20, -90, 8, 9, "#fff", 2.5); p.o(22, -89, 3.5, 4, "#140404", 0); }); } },
  { id: "kabouter", s: "maatje", n: "Kerstkabouter", q: 2, h: "Haal een vriend in de Pronkkast", d: (p, f) => { p.o(-15, -4, 15, 8, "#5a321c"); p.o(15, -4, 15, 8, "#5a321c"); p.s("M-32 -8C-34 -48 -20 -62 0 -62S34 -48 32 -8Z", "#128a4a"); p.s("M-34 -70C-34 -36 -12 -14 0 -8C12 -14 34 -36 34 -70Z", "#fff"); p.l("M-10 -46Q-8 -30 0 -24M12 -46Q10 -34 6 -28", "#cfd8e0", 3); p.s(f ? "M-42 -70C-34 -100 -14 -142 16 -156C14 -128 32 -96 42 -70Q0 -84 -42 -70Z" : "M-42 -70C-34 -100 -20 -142 -2 -160C10 -132 32 -96 42 -70Q0 -84 -42 -70Z", "#e3170a"); p.o(0, -66, 11, 10, "#f2b98a"); } },
  { id: "sneeuwpop", s: "maatje", n: "Sneeuwpopje", q: 1, h: "18:00", d: (p, f) => { p.l(f ? "M-30 -44L-58 -66M-50 -60L-60 -54M30 -44L56 -56" : "M-30 -44L-58 -56M-50 -52L-58 -44M30 -44L56 -66", "#5a321c", 6); p.o(0, -30, 34, 30, "#fff"); p.o(0, -78, 25, 24, "#fff"); p.z("M18 -52C36 -40 34 -14 16 -4C24 -20 26 -38 18 -52Z", "#cfe3f5"); p.b(-30, -102, 60, 8, 4, "#1d1d24"); p.b(-19, -134, 38, 34, 4, "#1d1d24"); p.l("M-17 -108H17", "#e3170a", 7); p.o(-9, -82, 3.5, 4, "#140404", 0); p.o(9, -82, 3.5, 4, "#140404", 0); p.s("M0 -77L30 -71L0 -67Z", "#ff7a00", 2.5); p.l("M-22 -58Q0 -46 22 -58", INK, 12); p.l("M-22 -58Q0 -46 22 -58", "#e3170a", 7); p.o(0, -36, 3.5, 3.5, INK, 0); p.o(0, -20, 3.5, 3.5, INK, 0); } },
  { id: "elf", s: "lijf", n: "Elfenpak", q: 2, h: "Verzamel twintig items", c: "#5fd12a", sch: "#3a8f14", br: "#e3170a", d: (p, f) => { p.s("M70 184Q112 196 154 184L164 206L146 222L132 206L112 226L92 206L78 222L60 206Z", "#e3170a"); for (const [x, y] of [[78, 224], [112, 229], [146, 224]]) bol(p, x, y + f * 2, 6, "#ffd000"); p.l("M30 256Q112 270 194 256", INK, 15); p.b(100, 252, 24, 20, 3, "#ffd000"); } },
  { id: "zuurstok", s: "hand", n: "Troostzuurstok", q: 1, h: "Verdien een keer minder dan 150 BLING", v: 16, d: p => { const d = "M203 252V120C203 84 160 84 160 118"; p.l(d, INK, 21); p.l(d, "#fff", 15); p.g.save(); p.g.setLineDash([12, 14]); p.g.lineCap = "butt"; p.g.strokeStyle = p.kleur("#e3170a"); p.g.lineWidth = 15; p.g.stroke(pad(d)); p.g.restore(); p.g.lineCap = "round"; } },
  { id: "afstand", s: "hand", n: "Afstandsbediening", q: 1, h: "Zet het spel een keer op pauze", v: 34, d: (p, f) => { p.b(184, 122, 38, 118, 9, "#2b2b33", 3); p.o(203, 138, 7, 7, f ? "#ff3b30" : "#a80d03", 2); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) p.o(193 + x * 10, 158 + y * 12, 3.4, 3.4, ["#ffd000", "#fff1d0", "#5cc8f0"][y], 0); } },
  // speciale items (q 4): te vinden met lastige dingen of een bijzonder antwoord
  { id: "bierhelm", s: "hoofd", n: "Gouden bierhelm", q: 4, h: "Tap een biertje op de millimeter", d: (p, f) => { for (const m of [1, -1]) p.gr(112, 0, m, () => { p.l("M58 4C84 30 74 92 30 128", INK, 10); p.l("M58 4C84 30 74 92 30 128", f ? "#ffb400" : "#fff1d0", 5); p.b(42, -14, 30, 50, 5, "#ffb400", 3); p.b(39, -26, 36, 17, 8, "#fff", 3); }); p.s("M60 64C58 20 84 4 112 4S166 20 164 64Q112 50 60 64Z", "#ffd000"); p.z("M142 14C158 26 162 44 161 60L146 56C150 40 148 26 142 14Z", "#e0a000"); p.l("M74 46C76 28 88 18 102 14", "#fff4b0", 6); p.b(48, 54, 128, 13, 6, "#e0a000", 3); ster(p, 112, 30, 1.3, "#fff"); } },
  { id: "borden", s: "hoofd", n: "Toren van borden", q: 4, h: "Stapel negen borden bij het tafel dekken", d: (p, f) => { [[0, 58, 52], [5, 42, 48], [-4, 26, 45], [6, 10, 42], [-3, -6, 39], [7, -22, 36], [0, -38, 32]].forEach(([x, y, w], i) => { const X = 112 + x * (f ? 1.5 : 1); p.o(X, y, w, 11, i % 2 ? "#5cc8f0" : "#fff", 3); p.o(X, y - 3, w * .66, 5, i % 2 ? "#d9f4ff" : "#ffd9d4", 1.5); }); p.o(114, -54, 14, 12, "#e3170a"); p.l("M114 -64q2-10 10-12", "#2b8a3e", 5); } },
  { id: "gewei", s: "hoofd", n: "Gouden gewei", q: 4, h: "Speel een ronde vol BLING", d: (p, f) => { for (const m of [1, -1]) p.gr(112, 0, m, () => { for (const [c, w] of [[INK, 17], ["#ffd000", 10]]) p.l("M26 54C40 30 46 6 78 -4C94 -10 100 -28 98 -48M54 14C50 -6 52 -24 60 -38M76 -3C82 -16 82 -30 78 -42M36 36C54 36 70 32 84 20", c, w); p.l("M34 38C46 18 54 2 78 -8", "#fff4b0", 3); bol(p, 84, 28, 7, LAMP[(f + (m > 0)) % 4]); bol(p, 98, -46, 7, LAMP[(f + 2 + (m > 0)) % 4]); }); p.s("M66 64C78 42 146 42 158 64Q112 50 66 64Z", "#e3170a"); ster(p, 112, 44, 1.6, "#fff"); } },
  { id: "nachtkijker", s: "gezicht", n: "Nachtkijker", q: 4, h: "Vind de schakelaar in drie keer voelen", bril: 1, d: (p, f) => { p.l("M58 92H166", INK, 17); p.l("M58 92H166", "#3b4658", 10); for (const x of [89, 135]) { p.o(x, 102, 24, 24, "#2b2b33", 3.5); p.o(x, 102, 17, 17, f ? "#8dff4d" : "#5fd12a", 2.5); p.o(x, 102, 9, 9, "#d6ffb8", 0); p.l(`M${x - 10} 96l8-8`, "#fff", 4); } p.b(104, 92, 16, 14, 4, "#3b4658"); } },
  { id: "monocle", s: "gezicht", n: "Monocle van de recensent", q: 4, h: "Zit verstopt in een antwoord om 17:00", d: (p, f) => { p.l("M153 112C172 140 170 170 150 200", INK, 6); p.l("M153 112C172 140 170 170 150 200", "#ffd000", 3); p.o(134, 101, 21, 21, "#d9f4ff77", 9); p.o(134, 101, 21, 21, null, 4.5, "#ffd000"); p.l("M124 98l9-10M130 104l12-13", "#fff", 4); p.s("M112 127C100 120 88 128 80 116C80 132 98 138 112 132C126 138 144 132 144 116C136 128 124 120 112 127Z", INK, 2); if (f) ster(p, 152, 84, .9, "#fff"); } },
  { id: "laser", s: "gezicht", n: "Laserogen", q: 4, h: "Zit verstopt in een antwoord om 00:00", d: (p, f) => { for (const x of [90, 134]) { const m = x < 112 ? -1 : 1; for (const [c, w] of [[INK, 15], ["#e3170a", 10], ["#fff4b0", 4]]) p.l(`M${x} 101L${x + m * (f ? 96 : 84)} ${f ? 142 : 150}`, c, w); p.o(x, 101, 14, 13, "#ff3b30", 3); p.o(x, 101, 7, 6, "#fff4b0", 0); } p.l("M74 80L106 92M150 80L118 92", INK, 7); } },
  { id: "disco", s: "lijf", n: "Discopak", q: 4, h: "Zit verstopt in een antwoord om 15:00", c: "#cfd8e0", sch: "#8f9cab", br: "#ef5fa7", d: (p, f) => { for (let y = 0; y < 9; y++) for (let x = 0; x < 13; x++) { const q = (x * 5 + y * 3 + f * 2) % 7; p.b(30 + x * 13, 176 + y * 13, 11, 11, 2, q == 0 ? "#fff" : q == 2 ? "#ef5fa7" : q == 4 ? "#5cc8f0" : q == 5 ? "#ffd000" : "#b9c4d4", 0); } p.s("M92 172L112 232L132 172Q112 190 92 172Z", "#f2b98a", 2.5); p.s("M92 172L112 236L88 222L70 190ZM132 172L112 236L136 222L154 190Z", "#ef5fa7"); ster(p, 112, 214, .9); } },
  { id: "kerstpak", s: "lijf", n: "Echt kerstmanpak", q: 4, h: "Zit verstopt in een antwoord om 23:00", c: "#e3170a", sch: "#a80d03", br: "#e3170a", d: p => { p.s("M100 178H124V300H100Z", "#fff"); p.s("M84 172Q112 198 140 172L150 186Q112 218 74 186Z", "#fff"); p.l("M30 244Q112 258 194 244", INK, 24); p.l("M30 244Q112 258 194 244", "#1d1d24", 18); p.b(92, 236, 40, 28, 5, "#ffd000", 3.5); p.b(103, 244, 18, 12, 2, "#1d1d24", 2); p.s("M30 280Q112 294 194 280V300H30Z", "#fff"); } },
  { id: "dekbed", s: "lijf", n: "Dekbedburrito", q: 4, h: "Zit verstopt in een antwoord om 22:00", c: "#5cc8f0", sch: "#2f8fb8", br: "#5cc8f0", d: p => { p.s("M30 170Q112 230 194 170V204Q112 262 30 204Z", "#fff"); p.l("M52 208L170 300M172 208L54 300M112 226V300", "#2f8fb8", 4); for (const [x, y] of [[84, 246], [140, 246], [66, 276], [158, 276], [112, 272]]) ster(p, x, y, .95, "#ffd000"); p.l("M60 194Q112 230 164 194", "#cfe3f5", 5); } },
  { id: "harnas", s: "lijf", n: "Gouden harnas", q: 4, h: "Speel een bijna perfecte ronde", c: "#ffd000", sch: "#e09a00", br: "#e0a800", d: (p, f) => { p.s("M66 186Q112 206 158 186L152 244Q112 262 72 244Z", "#ffe34d"); p.l("M112 200V252", "#b57500", 4); p.l("M80 198L78 236", "#fff", 7); for (const y of [256, 270, 284]) p.l(`M56 ${y}Q112 ${y + 14} 168 ${y}`, "#b57500", 5); p.s("M112 208L128 216Q128 236 112 244Q96 236 96 216Z", "#e3170a"); vlam(p, 112, 226, .75, f); for (const x of [60, 164]) p.o(x, 200, 5, 5, "#fff4b0", 2); } },
  { id: "mes", s: "hand", n: "Gouden koksmes", q: 4, h: "Snijd achttien groenten en geen vinger", v: 16, d: (p, f) => { p.b(195, 188, 17, 66, 6, "#7a1f2b", 3); p.o(203, 204, 2.5, 2.5, "#ffd000", 0); p.o(203, 240, 2.5, 2.5, "#ffd000", 0); p.s("M190 190V74C214 84 230 120 228 190Z", "#ffd000", 3.5); p.z("M216 188V112C225 134 227 160 226 188Z", "#e09a00"); p.l("M197 178V96", "#fff4b0", 6); p.b(186, 184, 46, 10, 4, "#e09a00", 3); ster(p, f ? 226 : 192, f ? 84 : 72, f ? 1.4 : .9, "#fff"); } },
  { id: "microfoon", s: "hand", n: "Microfoon van Mariah", q: 4, h: "Zit verstopt in een antwoord om 15:00", v: 16, d: (p, f) => { p.s("M193 146H213L209 252H197Z", "#ffd000", 3); p.b(189, 138, 28, 14, 5, "#ef5fa7", 3); p.o(203, 110, 28, 30, "#eef2f7", 3.5); p.l("M182 96L224 124M178 110L214 138M192 84L230 110M224 96L182 124M228 110L192 138M214 84L176 110", "#8f9cab", 2.5); p.l("M188 98q4-9 12-11", "#fff", 5); for (const [x, y, k] of [[242, 92, 1], [164, 84, .8]]) p.gr(x, y - f * 8, k, () => { p.l("M5 0V-22L18 -26V-5", INK, 5); p.o(0, 0, 7, 5, "#ef5fa7", 2.5); p.o(13, -4, 7, 5, "#ef5fa7", 2.5); }); } },
  { id: "staf", s: "hand", n: "Toverstaf", q: 4, h: "Zit verstopt in een antwoord om 00:00", v: 12, d: (p, f) => { p.b(198, 116, 10, 146, 5, "#5c1f96", 3); p.l("M199 150L207 142M199 180L207 172M199 246L207 238", "#ffd000", 4); p.o(203, 92, 40, 40, f ? "#b980ee77" : "#b980ee44", 0); ster(p, 203, 92, 3.5, "#ffd000", 3.5); ster(p, 203, 92, 1.5, "#fff", 0); ster(p, f ? 246 : 164, f ? 60 : 66, 1, "#fff"); ster(p, f ? 160 : 244, f ? 112 : 118, .8, "#5cc8f0"); } },
  { id: "gbal", s: "hand", n: "Gouden kerstbal", q: 4, h: "Hangt elke ronde ergens. Tik erop", v: 10, d: (p, f) => { p.l("M203 218V150", INK, 5); p.o(203, 116, 40, 40, "#ffd000", 3.5); p.z("M222 82C244 100 246 136 218 154C232 130 234 106 222 82Z", "#e09a00"); p.l("M170 122Q203 140 236 122", "#e3170a", 7); p.b(194, 66, 18, 13, 3, "#e09a00"); p.o(203, 60, 7, 7, null, 4); p.l("M176 108Q180 92 194 87", "#fff", 7); ster(p, f ? 236 : 172, f ? 84 : 78, f ? 1.4 : 1, "#fff"); } },
  { id: "draak", s: "maatje", n: "Babydraak", q: 4, h: "Blijf koel in de heat challenge", d: (p, f) => { p.l("M-26 -10C-58 -4 -66 -28 -56 -42", INK, 17); p.l("M-26 -10C-58 -4 -66 -28 -56 -42", "#e3170a", 11); p.s("M-56 -62L-42 -40L-68 -38Z", "#ffd000"); p.s(f ? "M-18 -52C-44 -96 -70 -84 -76 -62C-62 -66 -58 -54 -50 -54C-44 -58 -34 -50 -18 -36Z" : "M-18 -52C-34 -104 -62 -104 -74 -88C-60 -84 -58 -72 -50 -68C-44 -66 -34 -56 -18 -36Z", "#ff7a00"); p.s("M-34 -2C-38 -46 -20 -58 2 -58S38 -42 32 -2Z", "#e3170a"); p.s("M-8 -2C-10 -34 0 -44 12 -44S30 -30 28 -2Z", "#ffd000", 2.5); p.s("M-16 -118L-22 -138L-4 -124ZM22 -122L36 -138L36 -116Z", "#ffd000"); p.s("M-24 -88C-24 -122 0 -128 14 -126C36 -124 44 -104 42 -90C40 -68 26 -58 8 -58S-24 -66 -24 -88Z", "#e3170a"); p.o(0, -96, 9, 11, "#fff", 2.5); p.o(26, -96, 9, 11, "#fff", 2.5); p.o(2, -94, 4, 5, "#140404", 0); p.o(27, -94, 4, 5, "#140404", 0); p.o(10, -78, 2, 2, INK, 0); p.o(20, -78, 2, 2, INK, 0); p.l("M4 -70Q15 -64 28 -70", INK, 3); vlam(p, 54, -72 - f * 3, f ? .9 : .65, f); p.o(-12, -2, 12, 7, "#a80d03"); p.o(18, -2, 12, 7, "#a80d03"); } },
  { id: "teddy", s: "maatje", n: "Teddybeer met medaille", q: 4, h: "Stop zestien keer een kind terug in bed", d: (p, f) => { p.o(-20, -10, 18, 13, "#b06d36"); p.o(20, -10, 18, 13, "#b06d36"); p.o(-21, -9, 8, 6, "#f2cf9a", 0); p.o(21, -9, 8, 6, "#f2cf9a", 0); p.o(0, -40, 33, 32, "#b06d36"); p.o(0, -34, 20, 20, "#f2cf9a", 0); p.o(-34, -48 - f * 4, 12, 16, "#b06d36"); p.o(34, -48 + f * 4, 12, 16, "#b06d36"); p.o(-24, -118, 13, 13, "#b06d36"); p.o(24, -118, 13, 13, "#b06d36"); p.o(0, -92, 34, 31, "#b06d36"); p.o(0, -82, 16, 13, "#f2cf9a", 2); p.o(-13, -98, 4, 5, "#140404", 0); p.o(13, -98, 4, 5, "#140404", 0); p.o(0, -88, 6, 4.5, "#140404", 0); p.l("M-6 -78Q0 -73 6 -78", INK, 2.5); p.l("M-14 -64L0 -44L14 -64", "#2663d9", 7); p.o(0, -36, 13, 13, "#ffd000", 3); ster(p, 0, -36, .8, "#fff", 1.5); } },
  // de nacht: altijd achteraan toevoegen, de volgorde zit in de uitdaagcodes
  { id: "boa", s: "lijf", n: "Slinger om je nek", q: 2, c: "#ff5fa7", sch: "#c92a7a", br: "#5b0a5e", d: (p, f) => { const d = "M62 178Q112 232 162 178M66 184V270M158 184V262"; p.l(d, INK, 21); p.l(d, "#1f9a48", 14); p.l(d, "#5fd12a", 4); [[74, 192], [94, 206], [112, 210], [131, 206], [150, 192], [66, 220], [66, 246], [158, 218], [158, 242]].forEach(([x, y], i) => p.o(x, y, 5, 6, ["#ffd000", "#e3170a", "#5cc8f0"][(i + f) % 3], 2)); } },
  { id: "glow", s: "hand", n: "Glowstick", q: 1, v: 10, d: (p, f) => p.gr(203, 160, 1, () => { p.o(0, -30, 40, 66, f ? "#8dff4d44" : "#8dff4d28", 0); p.b(-8, -92, 16, 150, 8, f ? "#b6ff7a" : "#8dff4d", 3.5); p.l("M-2 -80V20", "#fff", 4); p.o(0, 62, 6, 6, null, 3); }, f ? .16 : -.1) },
  { id: "pannetje", s: "hoofd", n: "Pan op je kop", q: 1, d: p => { p.l("M166 34H222", INK, 17); p.l("M168 34H220", "#2b2b33", 9); p.s("M56 58V14Q56 2 68 2H156Q168 2 168 14V58Q112 74 56 58Z", "#8f9cab"); p.z("M146 4H156Q166 4 166 14V56L148 61Z", "#5d6a7a"); p.l("M52 57Q112 76 172 57", INK, 12); p.l("M52 57Q112 76 172 57", "#cfd8e0", 6); p.l("M70 16V42", "#fff", 6); } },
  { id: "hartbril", s: "gezicht", n: "Hartjesbril", q: 2, bril: 1, d: p => { p.l("M106 98H118M68 96L60 98M156 96L164 98", INK, 6); for (const x of [88, 136]) p.gr(x, 100, 1, () => { p.s("M0 22C-34 0 -20 -26 0 -10C20 -26 34 0 0 22Z", "#ff3b6b"); p.s("M0 13C-20 -1 -13 -15 0 -4C13 -15 20 -1 0 13Z", "#7a0a2e", 2); p.l("M-10 -4L-4 -8", "#fff", 3.5); }); } },
  { id: "vogel", s: "maatje", n: "Vroege vogel", q: 2, d: (p, f) => { p.l("M-9 -20V0M9 -20V0M-18 0H-2M2 0H18", "#ff7a00", 5); p.s("M26 -40L60 -54L54 -34Z", "#2663d9"); p.o(0, -44, 34, 30, "#5cc8f0"); p.o(-6, -34, 20, 17, "#fff1d0", 0); p.s(f ? "M6 -50C22 -84 44 -84 46 -70C40 -52 26 -42 8 -40Z" : "M6 -50C26 -58 42 -46 40 -30C26 -24 12 -30 6 -40Z", "#2663d9"); p.o(-14, -78, 23, 21, "#5cc8f0"); p.o(-20, -80, 5, 6, "#140404", 0); p.o(-22, -82, 1.8, 2, "#fff", 0); p.s(f ? "M-34 -80L-54 -84L-36 -72ZM-34 -72L-50 -66L-32 -66Z" : "M-34 -80L-56 -73L-33 -68Z", "#ffb400", 2.5); if (f) { p.o(-66, -92, 6, 5, "#ffd000", 2); p.l("M-61 -92V-108", INK, 3); } } },
  { id: "oorwarm", s: "hoofd", n: "Oorwarmers", q: 1, d: p => { p.l("M48 96C46 20 178 20 176 96", INK, 15); p.l("M48 96C46 20 178 20 176 96", "#fff1d0", 8); for (const x of [46, 178]) { p.o(x, 104, 21, 24, "#e3170a", 3.5); p.o(x, 104, 12, 14, "#ff7a6a", 2); p.l(`M${x - 9} 94l6-6`, "#fff", 4); } } },
  { id: "croissant", s: "hand", n: "Croissant", q: 1, v: 20, d: p => { p.s("M160 160C156 108 188 84 214 92C246 100 258 138 246 166C238 150 226 134 206 134C186 134 170 146 160 160Z", "#e8a24a"); p.l("M176 112L190 138M200 92L204 132M228 100L220 134M244 124L230 144", "#94551b", 4); p.l("M178 106Q190 96 200 97", "#ffe0ae", 5); } },
  { id: "zwabber", s: "hand", n: "Zwabber", q: 2, v: 10, d: (p, f) => { p.b(198, 70, 10, 190, 4, "#c9813c", 3); p.b(182, 58, 42, 16, 5, "#2f7de0", 3); for (let j = 0; j < 6; j++) p.l(`M${184 + j * 8} 60Q${176 + j * 11 + (f ? 6 : -6)} 34 ${172 + j * 13} ${14 + j % 2 * 8}`, INK, 12); for (let j = 0; j < 6; j++) p.l(`M${184 + j * 8} 60Q${176 + j * 11 + (f ? 6 : -6)} 34 ${172 + j * 13} ${14 + j % 2 * 8}`, j % 2 ? "#fff" : "#d5e2f0", 7); } },
  { id: "doorzet", s: "hoofd", n: "Kroon van de doorzetter", q: 4, h: "Hou het vol tot 10 uur 's ochtends", d: (p, f) => { p.o(112, 10, 74, 62, f ? "#ffd00044" : "#ffd00022", 0); for (let j = 0; j < 7; j++) { const a = -Math.PI * (j + .5) / 7; p.l(`M${(112 + Math.cos(a) * 62).toFixed(0)} ${(20 + Math.sin(a) * 60).toFixed(0)}L${(112 + Math.cos(a) * (f ? 88 : 80)).toFixed(0)} ${(20 + Math.sin(a) * (f ? 86 : 78)).toFixed(0)}`, "#ff7a00", 7); } p.s("M58 64L50 4L78 30L96 -22L112 20L128 -22L146 30L174 4L166 64Q112 46 58 64Z", "#ffd000", 3.5); p.z("M146 30L174 4L166 64L148 59Z", "#e09a00"); p.l("M62 52Q112 34 162 52", "#e3170a", 7); for (const [x, y, k] of [[50, 2, "#5cc8f0"], [96, -24, "#ef5fa7"], [128, -24, "#5fd12a"], [174, 2, "#5cc8f0"]]) p.o(x, y, 7, 7, k); p.o(112, 40, 11, 11, "#fff1d0", 2.5); p.l("M112 40V33M112 40L117 43", INK, 2.5); } },
  { id: "cactus", s: "maatje", n: "Dansende cactus", q: 4, h: "Haal twintig danspassen", d: (p, f) => p.gr(0, 0, 1, () => { p.s("M-24 -26H24L18 0H-18Z", "#c9502a"); p.b(-29, -36, 58, 13, 4, "#ff7a00", 3); const m = f ? 1 : -1; p.gr(0, -36, 1, () => { for (const [d, w, k] of [["M-22 -34H-40V-58M22 -26H40V-54", 23, INK], ["M-22 -34H-40V-58M22 -26H40V-54", 16, "#3fae49"]]) p.l(d, k, w); p.b(-23, -92, 46, 94, 22, "#5fc95a", 3.5); p.l("M-11 -78V-66M11 -30V-20M-12 -24V-14M12 -82V-74", "#1f7a34", 3); p.o(-8, -56, 4, 5, "#140404", 0); p.o(8, -56, 4, 5, "#140404", 0); p.s("M-8 -46Q0 -34 8 -46Z", "#7a0a1e", 2); p.s("M-25 -84C-22 -112 6 -122 28 -110L22 -98Q24 -92 25 -84Z", "#e3170a"); p.b(-28, -90, 56, 12, 6, "#fff", 3); p.o(30, -106, 8, 8, "#fff"); }, m * .16); }) },
  { id: "pinguin", s: "maatje", n: "Pinguïn uit de tuin", q: 4, h: "Gooi vijftien sneeuwballen raak", d: (p, f) => { p.o(-15, -3, 15, 7, "#ff7a00"); p.o(15, -3, 15, 7, "#ff7a00"); p.s(f ? "M-30 -66L-60 -84L-32 -40ZM30 -66L60 -84L32 -40Z" : "M-30 -66L-52 -30L-28 -36ZM30 -66L52 -30L28 -36Z", "#1f2a5c"); p.o(0, -50, 36, 46, "#1f2a5c"); p.o(0, -42, 24, 35, "#fff", 0); p.o(0, -98, 28, 26, "#1f2a5c"); p.o(-10, -96, 11, 12, "#fff", 0); p.o(10, -96, 11, 12, "#fff", 0); p.o(-8, -97, 4, 5, "#140404", 0); p.o(8, -97, 4, 5, "#140404", 0); p.s("M-9 -89H9L0 -78Z", "#ffb400", 2.5); p.l("M-26 -76Q0 -62 26 -76M16 -70V-44", "#e3170a", 10); } },
  // gehaakt door Michelle: te vinden met de rollende bol wol
  { id: "theemuts", s: "hoofd", n: "Gehaakte theemuts", q: 4, haak: 1, d: p => {
    for (const [c, w] of [[INK, 19], ["#3cc3b2", 12]]) p.l("M164 24C202 14 206 62 166 58", c, w); p.s("M62 60C38 58 40 36 20 30L30 14C54 20 52 34 66 34Z", "#3cc3b2");
    haakvlak(p, "M54 70C48 14 82 -10 112 -10S176 14 170 70Q112 52 54 70Z", ["#ef5fa7", "#fff1d0", "#3cc3b2", "#ffd000", "#ef5fa7"], 46, -12, 178, 74);
    for (let i = 0; i < 8; i++) p.o(56 + i * 16, 67 - Math.sin((i + .5) / 8 * Math.PI) * 8, 9, 8, i % 2 ? "#ffd000" : "#fff1d0", 2.5);
    for (let i = 0; i < 6; i++) p.gr(112, -16, 1, () => p.o(0, -11, 8, 10, "#ff9fce", 2.5), i * 1.0472); p.o(112, -16, 7, 7, "#ffd000", 2.5); } },
  { id: "haakbaard", s: "gezicht", n: "Gehaakte baard", q: 4, haak: 1, d: p => {
    haakvlak(p, "M62 98C54 138 60 164 72 176C82 194 98 198 112 214C126 198 142 194 152 176C164 164 170 138 162 98C158 122 142 126 112 126S66 122 62 98Z", ["#ff7a00", "#ff7a00", "#ffd000", "#3cc3b2", "#ff7a00", "#ef5fa7"], 52, 96, 172, 216);
    p.s("M94 142Q112 152 130 142Q126 158 112 158T94 142Z", "#5c0f0a", 2.5); haakvlak(p, "M112 125C98 114 80 126 66 116C68 142 98 148 112 136C126 148 156 142 158 116C144 126 126 114 112 125Z", ["#fff1d0"], 62, 112, 162, 148, 2.5); } },
  { id: "granny", s: "lijf", n: "Gehaakte lappentrui", q: 4, haak: 1, c: "#3cc3b2", sch: "#23877b", br: "#5c1f96", d: p => {
    const K = ["#ef5fa7", "#ffd000", "#5cc8f0", "#ff7a00", "#5fd12a"]; p.z("M20 160H204V300H20Z", "#5c1f96");
    for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) p.gr(37 + x * 30, 180 + y * 29, 1, () => { const a = K[(x * 2 + y) % 5], b = K[(x + y * 3 + 2) % 5]; p.b(-13.5, -13, 27, 26, 5, "#fff1d0", 0); p.b(-10, -9.5, 20, 19, 4, a, 0); for (const [u, v] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) p.o(u, v, 4, 4, b, 0); p.o(0, 0, 2.8, 2.8, "#fff1d0", 0); p.l("M-12 -7V7M12 -7V7M-7 -11.500H7M-7 11.500H7", "#2a0d0855", 1.4); });
    p.l("M88 174Q112 200 136 174", INK, 15); p.l("M88 174Q112 200 136 174", "#ffd000", 9); } },
  { id: "haakbier", s: "hand", n: "Gehaakt biertje", q: 4, haak: 1, v: 44, d: p => {
    for (const [c, w] of [[INK, 17], ["#fff1d0", 10]]) p.l("M226 146C256 140 256 194 226 190", c, w);
    haakvlak(p, "M176 126H230L226 244Q203 252 180 244Z", ["#ffc400", "#ffb400", "#ffa000"], 172, 124, 234, 250); 
    for (const [x, y, q] of [[180, 122, 13], [198, 116, 15], [217, 118, 14], [230, 126, 10], [206, 128, 12], [188, 132, 10]]) p.o(x, y, q, q * .92, "#fff", 3); p.l(steken(178, 114, 226, 130, 10), "#cfd8e0", 2); p.o(188, 146, 5, 8, "#fff", 2.5); } },
  { id: "octopus", s: "maatje", n: "Gehaakte octopus", q: 4, haak: 1, d: (p, f) => {
    const arm = [[-26, -58], [-15, -30], [-2, -4], [12, 22], [24, 52]]; for (const [c, w] of [[INK, 17], ["#b980ee", 11]]) for (const [i, [a, b]] of arm.entries()) { const z = (i + f) % 2 ? 5 : -5; p.l(`M${a} -44C${a + z} -24 ${b - z} -26 ${b} -10Q${b + (b < 0 ? -10 : 10)} -2 ${b + (b < 0 ? -12 : 12)} -14`, c, w); }
    p.gr(0, f * 2, 1, () => { haakvlak(p, "M-40 -76C-42 -112 -22 -126 0 -126S42 -112 40 -76C38 -46 20 -36 0 -36S-38 -46 -40 -76Z", ["#d3a6ff", "#b980ee", "#b980ee", "#a066dc"], -44, -128, 44, -34, 3.5);
      p.o(-14, -80, 10, 12, "#fff", 2.5); p.o(14, -80, 10, 12, "#fff", 2.5); p.o(-12, -78, 5, 6, "#140404", 0); p.o(12, -78, 5, 6, "#140404", 0); p.o(-26, -64, 6, 4, "#ff5fa7", 0); p.o(26, -64, 6, 4, "#ff5fa7", 0); p.l("M-7 -62Q0 -54 7 -62", INK, 3);
      p.s("M-26 -114C-20 -146 12 -156 34 -142L28 -130Q28 -122 26 -114Q0 -126 -26 -114Z", "#e3170a"); p.b(-30, -120, 60, 13, 6, "#fff", 3); p.o(36, -138, 9, 9, "#fff"); }); } },
  // uniek: alleen te winnen in de bonusgame met Tom Sjalom, zie BONUS in inhoud.js. Hier bestaat geen gouden versie van
  { id: "tomyoghurt", s: "hand", n: "Toms pak yoghurt", q: 2, uniek: 1, h: "Gooi Tom Sjalom raak om 16:55", v: ATTR[8][0], d: ATTR[8][1] },
  { id: "tombril", s: "gezicht", n: "Toms gele bril", q: 3, uniek: 1, h: "Gooi Tom Sjalom raak om 16:55", bril: 1, d: GELEBRIL },
  { id: "tomoutfit", s: "lijf", n: "Toms legendarische outfit", q: 4, uniek: 1, h: "Gooi Tom Sjalom raak om 16:55", c: OUTFIT[7].c, sch: OUTFIT[7].d, br: OUTFIT[7].br, kort: 1, d: OUTFIT[7].t },
  // geheim: staat nergens en telt nergens mee tot je hem hebt. Alleen te krijgen met de prijslink, zie PRIJS in spel.js
  { id: "h83", s: "lijf", n: atob("R2VoYWFrdCBrZXJzdGdpbGV0"), q: 4, geheim: 1, h: "Geheim", c: "#fff1d0", sch: "#dcc79a", br: "#7a1f2b", d: (p, f) => {
    const lap = (x, y, a, b, k, fn) => p.gr(x, y, k, () => { p.b(-13, -13, 26, 26, 3.5, b, 2.2); p.b(-9.5, -9.5, 19, 19, 2, a, 0); p.l("M-13 -6H-10M-13 0H-10M-13 6H-10M10 -6H13M10 0H13M10 6H13M-6 -13V-10M0 -13V-10M6 -13V-10M-6 10V13M0 10V13M6 10V13", "#2a0d0855", 1.3); fn(); });
    const S = "#a9d99a", R = "#e3170a", G = "#1f8a4c", W = "#fff1d0", O = "#ffd000";
    const boom = () => { p.z("M0 -9L7 5H-7Z", G); p.z("M-1.500 5H1.500V8H-1.500Z", "#5a321c"); p.o(0, -8, 2.2, 2.2, O, 0); p.o(-2, 1, 1.3, 1.3, R, 0); p.o(2.5, 3, 1.3, 1.3, O, 0); }, pop = () => { p.o(0, 4, 5.5, 5, "#fff", 1.2); p.o(0, -4, 4, 4, "#fff", 1.2); p.b(-3.500, -10, 7, 4, .5, "#2a0d08", 0); p.l("M-3.500 0H3.500", G, 2); }, bel = () => { p.o(0, 1, 6.5, 6.5, O, 1.4); p.l("M-6 1H6M0 3V6", "#2a0d08", 1.3); p.o(-2.5, -7, 2.4, 1.8, R, .8); p.o(2.5, -7, 2.4, 1.8, R, .8); };
    const hert = () => { p.l("M-3 -4L-6 -9M3 -4L6 -9", "#5a321c", 1.8); p.o(0, 1, 5.5, 6.5, "#b06d36", 1.2); p.o(0, 4, 2.3, 2.1, "#ff3b30", .8); p.o(-2, -1, .9, .9, "#140404", 0); p.o(2, -1, .9, .9, "#140404", 0); }, st = () => ster(p, 0, 0, f ? .88 : .78, O, 1.2), hulst = () => { p.z("M0 3C-9 5 -10 -4 -8 -6C-3 -7 0 -2 0 3ZM0 3C9 5 10 -4 8 -6C3 -7 0 -2 0 3Z", G); for (const [x, y] of [[-2, 4], [2, 4], [0, 7]]) p.o(x, y, 2, 2, R, .6); };
    for (const m of [-1, 1]) p.gr(112, 0, m, () => {
      const v = "M21 160L56 160Q49 200 53 232Q58 240 90 238V304H4L6 286Z"; p.s(v, "#7db56d", 3.5); p.in(v, () => { p.l(steken(0, 172, 80, 262, 8), "#2a0d0833", 1.4); p.z("M0 270H90V304H0Z", "#5f9a52"); p.l("M10 273V300M17 273V300M24 273V300M31 273V300M38 273V300M45 273V300M52 273V300M59 273V300M66 273V300", "#a9d99a", 3); p.l("M0 269H90", INK, 2.5); }); p.l("M21 160L5 300", INK, 8); p.l("M21 160L5 300", "#0b4a28", 5); });
    [[-1, [[S, R, boom], [W, G, hert], [G, O, st]], [R, W, pop]], [1, [[G, W, bel], [S, R, pop], [W, G, hulst]], [G, O, st]]].forEach(([m, l, zij]) => { l.forEach(([a, b, fn], i) => lap(112 + m * (36.5 - i * 3.200), 194 + i * 27.500, a, b, 1, fn)); lap(112 + m * 58, 253, zij[0], zij[1], 1, zij[2]); }); } },
  // de rest van de gehaakte set: de muts en de sokken van de vorige kersten
  { id: "h84", s: "hoofd", n: "Gehaakte kerstmuts", q: 3, geheim: 1, h: "Geheim", d: p => p.gr(97.5, 8, -.86, () => {
    const v = "M-72 40C-80 -14 -56 -76 0 -84C54 -90 92 -44 94 58L62 62C62 26 56 0 46 -10C40 4 40 22 40 40Z", R = "#d8202c", W = "#fffaf0";
    p.s(v, W, 4); p.in(v, () => { p.z("M-90 24H47V42H-90ZM-90 -10H47V7H-90Z", R); p.z("M46 -10L-161.2 -109.7L-95.3 -191.5ZM46 -10L-5.3 -234.2L99.7 -233.6ZM46 -10L189.2 -190.0L254.3 -107.6Z", W); p.z("M46 -10L-184.0 -10.0L-160.0 -112.3ZM46 -10L-97.5 -189.7L-2.6 -234.8ZM46 -10L97.0 -234.3L191.4 -188.2ZM46 -10L253.1 -110.1L276.0 -7.6Z", R); p.z("M46 5H106V20H46ZM46 35H106V50H46Z", R); p.l("M-62 34V-10M-73 34V-10M-51 34V-10A97 97 0 0 1 143 -10M-30 34V-10A76 76 0 0 1 122 -10V60M-9 34V-10A55 55 0 0 1 101 -10V60M12 34V-10A34 34 0 0 1 80 -10V60", "#7a101844", 2.4); p.z("M94 58C92 -44 54 -90 0 -84C60 -70 78 -20 80 60Z", "#5a101026"); });
    p.l(v, INK, 4); p.b(-84, 32, 134, 42, 14, "#7da23c", 4); p.l("M-69 42V64M-55 42V64M-41 42V64M-27 42V64M-13 42V64M1 42V64M15 42V64M29 42V64", "#4d6f1e", 4.5);
    p.gr(80, 84, 1.35, () => { p.s("M-21 -13Q-29 1 -19 9Q-21 21 -7 19Q1 27 9 18Q22 19 20 6Q29 -3 19 -11Q18 -23 6 -19Q-3 -27 -9 -19Q-21 -23 -21 -13Z", "#fff", 3); p.l("M-13 -9q5 -6 11 -4M3 -13q6 0 9 5M-11 5q7 5 13 0M7 3q5 1 8 -4", "#c9c4bd", 2.2); });
  }) },
  { id: "h85", s: "hand", n: "Gehaakte kerstsokken", q: 3, geheim: 1, h: "Geheim", v: 48, d: p => {
    const v = "M-34 -62H30V0C34 20 84 16 90 46C92 68 74 74 54 74H-4C-36 74 -42 46 -36 18Z", R = "#c2183a", B = "#37595a", G = "#58b368";
    const sok = () => { p.s(v, G, 4); p.in(v, () => { p.z("M-60 -62H60V-39H-60Z", R); p.z("M-60 -39H60V-16H-60Z", B); p.z("M30 6L-110.0 6.0L-90.0 78.1Z", R); p.z("M30 6L-40.0 127.2L32.4 146.0Z", B); p.z("M44 6H58V96H44ZM72 6H120V96H72Z", R); p.g.setLineDash([.1, 10]); p.l("M-60 -39H60M-60 -16H60M-60 6H30M30 12V96M44 12V96M58 12V96M72 12V96M30 6L-100.0 6.0M30 6L-82.6 71.0M30 6L-35.0 118.6", "#fff0cf", 5); p.g.setLineDash([]); p.z("M90 46C92 68 74 74 54 74H-4C30 64 70 64 90 40Z", "#2008083a"); }); p.l(v, INK, 4); p.b(-42, -92, 80, 32, 9, G, 4); p.l("M-31 -84V-68M-19 -84V-68M-7 -84V-68M5 -84V-68M17 -84V-68M29 -84V-68", "#2f7a40", 4.5); };
    p.gr(212, 226, .74, sok, -.34); p.gr(200, 240, .78, sok, .06);
  } }
];
const BEZIT_START = ["muts", "shirt"];
const UURBUIT = { "10:00": ["mok", "lees"], "11:00": ["piek", "boom"], "12:00": ["koks", "kiphoed"], "13:00": ["vergiet", "spruit"], "14:00": ["bier", "kat"], "15:00": ["rendiertrui", "snor"], "16:00": ["kroon", "smoking"], "17:00": ["lepel", "sneeuwtrui"], "18:00": ["poot", "schort"], "19:00": ["peper", "vlam"], "20:00": ["bitterbal", "badjas"], "21:00": ["pyjama", "wekker"], "22:00": ["zon", "lamp"], "23:00": ["ster", "wijn"], "00:00": ["lichtjes", "halo"], "01:00": ["slaap", "rendier"], "02:00": ["boa"], "03:00": ["glow"], "04:00": ["pannetje"], "05:00": ["hartbril"], "06:00": ["vogel"], "07:00": ["oorwarm"], "08:00": ["croissant"], "09:00": ["zwabber"], slot: ["doorzet"] };
const ITEM = Object.fromEntries(ITEMS.map((x, i) => [x.id, Object.assign(x, { i })]));
for (const [u, l] of Object.entries(UURBUIT)) l.forEach((id, k) => ITEM[id].h ||= k ? `Doe het goed om ${u}` : u);
ITEMS.forEach(x => { if (x.haak) x.h = "Vang de bol wol van Michelle"; });
/* Gouden uitvoeringen: zijn de gewone items op, dan krijg je ze in goud. Ze staan wel in ITEM, maar niet in ITEMS,
   dus je verzameling wordt er niet groter van. De code is "g-" plus die van het gewone item */
const GOUDNAAM = { shirt: "Gouden shirt", peper: "Gouden peper", neus: "Gouden neus", doos: "Ingepakt in goud", vuur: "Gouden vlammen op je hoofd", kerstpak: "Gouden kerstmanpak", rendier: "Gouden rendier", h83: atob("R291ZGVuIGtlcnN0Z2lsZXQ="), h84: "Gouden haakmuts", h85: "Gouden haaksokken", drie: "Gouden 3D-bril", halo: "Gouden aureool (onverdiend)" };
for (const x of ITEMS) if (!x.uniek && !/^Gouden|^Kroon van/.test(x.n)) ITEM["g-" + x.id] = { ...x, id: "g-" + x.id, goud: 1, n: GOUDNAAM[x.id] || (x.haak ? x.n + " van gouddraad" : "Gouden " + x.n[0].toLowerCase() + x.n.slice(1)), c: x.c && goud(x.c), sch: x.sch && goud(x.sch), br: x.br && goud(x.br), d: (p, f) => x.d(goudpen(p), f) };
const gewoon = id => id?.replace(/^g-/, ""), aantalGoud = l => (l || []).filter(id => ITEM[id]?.goud).length, aantalItems = l => (l || []).length - aantalGoud(l);
const SLOTS = [["hoofd", "Hoofd"], ["gezicht", "Gezicht"], ["lijf", "Outfit"], ["hand", "Attribuut"], ["maatje", "Buddy"]];

/* ---------- BLING: je verzameling (zeldzaam telt zwaarder) plus wat je in je beste ronde verdiende ---------- */
const WAARDE = [0, 10, 20, 40, 80];
const LEVELS = [[0, "Binnenkomer"], [1000, "Borrelgast"], [3000, "Smaakmaker"], [6000, "Feestbeest"], [9000, "Kerstkanon"], [12000, "Kerstlegende"]];
const stijl = l => (l || []).reduce((a, id) => a + WAARDE[ITEM[id]?.q || 0], 0);
const blingVanSpeler = v => stijl(v.bezit) * 4 + (v.p || 0); // v = { bezit, p }
const level = v => { const s = blingVanSpeler(v); let n = 0; while (LEVELS[n + 1] && s >= LEVELS[n + 1][0]) n++; return n + 1; };
/* BLING-meter: zes kerststerren, één per level. De berekening zelf staat hierboven.
   Een dikke gele ster met zwarte rand, elke ster een beetje scheef. Wat je nog mist is alleen een vage vorm */
const BLING = "M" + [...Array(10).keys()].map(i => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5.3 : 10; return (Math.cos(a) * r).toFixed(1) + " " + (Math.sin(a) * r + .6).toFixed(1); }).join("L") + "Z";
const BLING_GLANS = "M-3.4 -1.9L-1.6 -5.2", BLING_SCHEEF = [-9, 6, -5, 8, -7, 5], TWINKEL = "M0 -9Q1 -1 9 0Q1 1 0 9Q-1 1 -9 0Q-1 -1 0 -9Z";
function blingRij(p, x, y, stap, aantal, t = 0, leeg = "#14040433") { // zes sterren op een canvas, gecentreerd op x; met t twinkelen ze als alles vol is
  for (let i = 0; i < 6; i++) p.gr(x + (i - 2.5) * stap, y, stap / 26, () => {
    if (i >= aantal) return p.z(BLING, leeg);
    p.l(BLING, "#140404", 6.4); p.z(BLING, "#ffd000"); p.l(BLING, "#ffd000", 1.6); p.l(BLING_GLANS, "#fff", 2);
    const u = (t / 4200 + i / 6) % 1, q = aantal > 5 && t && u > .69 ? Math.sin((u - .7) * 10.5) : 0; if (q > .1) p.gr(0, 0, q * .6, () => p.z(TWINKEL, "#fff"));
  }, BLING_SCHEEF[i] * Math.PI / 180);
}
// gloed achter een poppetje; voeten op 0, zelfde maat als het poppetje. Elk level komt er iets kleins bij:
// sterretjes, een zachte gloed, een vlammetje en pas op het hoogste level heel lichte stralen. De achtergrond blijft zichtbaar
function aura(g, lv, t = 0) {
  if (lv < 2) return; const p = pen(g, 1), f = t / 1000, n = [3, 4, 4, 5, 6][lv - 2], vuur = Math.max(0, lv - 3); g.save(); g.translate(0, -190);
  if (lv > 2) { const q = g.createRadialGradient(0, 0, 30, 0, 0, 230); q.addColorStop(0, "#fff4b066"); q.addColorStop(.6, "#ffd75a26"); q.addColorStop(1, "#ffd75a00"); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 230, 0, 7); g.fill(); }
  if (lv > 5) { const q = g.createRadialGradient(0, 0, 90, 0, 0, 280); q.addColorStop(0, "#fff1d040"); q.addColorStop(1, "#fff1d000"); g.fillStyle = q; g.beginPath(); for (let i = 0; i < 12; i++) { const a = f * .06 + i * .5236; g.moveTo(0, 0); g.lineTo(Math.cos(a - .11) * 280, Math.sin(a - .11) * 280); g.lineTo(Math.cos(a + .11) * 280, Math.sin(a + .11) * 280); } g.fill(); }
  for (let i = 0; i < n + vuur; i++) { // vlammetjes zweven tussen de sterren mee
    const a = f * .18 + i * 6.283 / (n + vuur), x = Math.cos(a) * 176, y = Math.sin(a) * 200, k = 1.1 + Math.sin(f * 3 + i * 1.9) * .45;
    if (i % 2 && i < vuur * 2) vlam(p, x, y, 1.15 + Math.sin(f * 7 + i * 2) * .12); else ster(p, x, y, k, i % 2 ? "#fff" : "#ffd000", 3);
  }
  g.restore();
}

/* ---------- een poppetje tekenen ----------
   l = { wie, eigen, hoofd, gezicht, lijf, hand, maatje }; een leeg slot betekent: de eigen spullen van dit personage */
const uiterlijk = l => PERSONEN[l.wie]?.u || l.eigen || [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
// De gekozen achtergrond (look.decor): 1 tot en met 25 is een kamer uit het spel, vanaf 31 een kleur uit DECOR, anders je eigen kleur.
const KLEUR0 = 31, isDecor = d => d >= 1 && d <= KAMER.length || d >= KLEUR0 && d < KLEUR0 + DECOR.length;
const kamerVan = l => l.decor >= 1 && l.decor <= KAMER.length ? l.decor - 1 : -1, kleurVan = l => DECOR[l.decor - KLEUR0] || DECOR[uiterlijk(l)[8]];
const TORSO = "M34 262C36 214 52 184 92 172Q112 190 132 172C172 184 188 214 190 262Z";
const LIJF = "M56 284C60 250 54 236 46 218C52 194 70 180 92 172Q112 190 132 172C154 180 172 194 178 218C170 236 164 250 168 284Q112 296 56 284Z";
const DOOS = "M44 190L92 176Q112 190 132 176L180 190V286H44Z";

const FONKEL = [["hoofd", 146, 6, 2], ["gezicht", 156, 92, 1.4], ["lijf", 76, 206, 1.8], ["lijf", 136, 262, 1.2], ["hand", 226, 128, 1.9]];
function figuur(p, l, f = 0, mood = "", buste = false) {
  const [ver, hd, st, kl, gz, ou, ho, at] = uiterlijk(l), vrouw = ver == 1, it = s => ITEM[l[s]], heet = mood == "heet";
  const [skin, shade] = heet ? ["#f4694f", "#c23a2c"] : HUID[hd], [hair, shine] = HAAR[kl], bril = it("gezicht")?.bril, hoed = it("hoofd");
  const pak = it("lijf") ? { c: it("lijf").c, d: it("lijf").sch, br: it("lijf").br, t: it("lijf").d, doos: it("lijf").doos, kort: it("lijf").kort } : OUTFIT[ou];
  const eigenHoed = ho || [2, 3, 0, 0, 6, 0, 0][ou], wapper = f * 6;

  // achter het lijf: cape en lang haar
  if (pak.cape) { p.s(buste ? "M58 176C30 196 20 232 12 262H212C204 228 190 192 166 176Z" : f ? "M58 176C26 200 6 250 -8 306Q30 292 60 306Q112 290 166 306Q196 290 226 300C214 250 196 198 166 176Z" : "M58 176C28 200 14 250 4 312Q36 296 62 310Q112 294 164 310Q192 296 220 308C210 250 194 198 166 176Z", "#d7141a"); p.z("M58 184C42 208 30 240 26 262L58 262Z", "#8f0a12"); }
  if (vrouw && st == 0) { p.s("M112 34C62 34 46 76 50 116C53 146 38 164 46 190C58 204 82 196 88 176H138C146 198 172 202 182 186C166 170 176 142 174 112C176 68 156 34 112 34Z", hair); p.l("M58 110C58 138 50 156 54 178", shine, 5); p.l("M168 112C166 138 174 158 172 176", shine, 5); }
  if (st == 1) for (const [x, y] of [[62, 70], [52, 96], [56, 124], [162, 70], [172, 96], [168, 124], [80, 48], [144, 48]].concat(vrouw ? [[54, 150], [170, 150], [68, 170], [156, 170]] : [])) p.o(x, y, 19, 19, hair);
  if (st == 3 && !hoed) { p.o(112, 28, 25, 22, hair); p.l("M98 22Q110 10 126 18", shine, 5); }
  if (st == 3 && vrouw) p.s("M66 80C52 110 58 140 70 150L80 100ZM158 80C172 110 166 140 154 150L144 100Z", hair);

  // benen en linkerarm (alleen ten voeten uit)
  if (!buste) {
    p.s("M66 270V324H106V288H118V324H158V270Z", pak.br); p.z("M146 288H156V322H146ZM96 288H104V322H96Z", "#000", .22);
    p.s("M52 340C48 320 66 314 82 314H108V340Z", "#3a1a12"); p.s("M116 340V314H142C158 314 176 320 172 340Z", "#3a1a12"); p.l("M58 334H104M120 334H166", "#fff1d0", 4);
  }
  // nek en lijf
  p.s("M94 140V178Q112 192 130 178V140Z", skin); p.z("M95.5 150Q112 172 128.5 150V163Q112 182 95.5 163Z", shade);
  const vorm = pak.doos ? DOOS : buste ? TORSO : LIJF;
  if (!buste) { p.s("M66 184C38 196 24 230 24 262L52 268C54 246 62 230 78 216Z", pak.kort ? skin : pak.c); p.o(38, 272, 15, 14, skin); if (pak.kort) { p.z("M27 249L51.500 252L50 273L27 273Z", skin); p.s("M66 184C46 192 32 212 26 236L58 244C62 232 68 224 78 216Z", pak.c); } }
  if (buste && pak.doos) p.s(TORSO, pak.c);
  p.s(vorm, pak.c);
  p.in(vorm, () => { p.z("M30 296V190H70C62 214 60 240 64 296Z", pak.d); p.z("M196 296V190H154C162 214 164 240 160 296Z", pak.d); pak.t(p, f); });
  p.l(vorm, INK, 3);

  // hoofd
  p.o(62, 108, 9, 13, skin); p.o(162, 108, 9, 13, skin); p.l("M60 104q7 4 3 12", shade, 2.5); p.l("M164 104q-7 4-3 12", shade, 2.5);
  if (vrouw) { p.o(61, 126, 4, 4, "#ffd000", 1.5); p.o(163, 126, 4, 4, "#ffd000", 1.5); }
  p.s(vrouw ? "M64 92C64 58 84 44 112 44S160 58 160 92C160 126 138 160 112 160S64 126 64 92Z" : "M63 92C63 56 84 42 112 42S161 56 161 92L158 122C152 146 134 162 112 162S72 146 66 122Z", skin);
  p.z(vrouw ? "M156 88C158 124 138 156 112 158C134 150 148 122 148 90Z" : "M158 88L155 121C149 143 132 158 112 160C132 148 147 130 148 92Z", shade, .6);
  if (!vrouw) p.z("M70 122C74 146 92 160 112 160S150 146 154 122C146 134 132 130 112 130S78 134 70 122Z", hair, .28);
  gelaat(p, { gz, mood, bril, skin, shade, hair, vrouw, f, mond: ["baard", "haakbaard"].includes(gewoon(l.gezicht)) });

  // haar aan de voorkant
  if (st == 0 || st == 3) { p.s(st == 3 && !vrouw ? "M63 92C60 52 86 38 112 38S164 52 161 92C150 68 132 60 112 60S74 68 63 92Z" : vrouw ? "M62 98C56 56 82 34 114 36C150 38 168 62 163 100C152 90 146 76 144 64C128 80 98 88 76 82C70 86 66 92 62 98Z" : "M63 96C54 64 66 40 88 36C88 28 100 22 108 26C118 14 146 18 148 32C166 36 172 62 161 96C156 82 154 70 146 62C126 72 96 70 80 62C70 70 66 82 63 96Z", hair); p.l("M84 52Q108 42 136 50", shine, 6); }
  if (st == 1) for (const [x, y] of [[72, 66], [88, 48], [110, 42], [132, 46], [152, 64], [96, 62], [124, 60]]) { p.o(x, y, 17, 16, hair, 2.5); p.l(`M${x - 7} ${y - 4}q7-8 14 0`, shine, 3); }
  if (st == 2) { p.z("M66 88C64 58 84 44 112 44S160 58 158 88C146 64 130 58 112 58S78 64 66 88Z", hair, .35); if (!hoed) { p.s("M92 62L84 30L100 36L100 4L114 24L130 0L130 32L148 24L134 62Q114 50 92 62Z", hair); p.l("M104 48L106 24M120 46L126 18", shine, 4); } }
  if (st == 4) p.l("M84 62Q94 50 110 48", "#fff", 6);
  if (st == 5) { // kaal bovenop, nog wat haar boven de oren en een mooi plukje aan de voorkant
    p.s("M64 102C54 88 57 70 70 60C75 72 74 86 69 100Z", hair, 2.5); p.s("M160 102C170 88 167 70 154 60C149 72 150 86 155 100Z", hair, 2.5); p.l("M78 62Q83 54 91 50", "#fff", 5);
    if (!hoed) { p.s("M96 62C86 46 94 28 110 27C120 13 145 17 146 34C140 29 133 31 132 36C142 38 142 52 130 60C128 53 122 51 117 60C113 52 104 52 96 62Z", hair); p.l("M102 46C104 36 114 34 122 30M118 46C122 42 126 42 130 44", shine, 4); }
  }

  it("gezicht")?.d(p, f);
  if (hoed) hoed.d(p, f); else HOED[eigenHoed]?.(p, f);

  // rechterarm, attribuut en de vuist eromheen
  const arm = buste ? "M146 238C160 246 176 240 188 214L220 226C212 256 190 274 150 266Z" : "M150 184C176 192 184 208 184 222L188 214L220 226C214 256 190 276 164 266C150 258 156 232 150 206Z"; p.s(arm, pak.kort ? skin : pak.c);
  if (!pak.kort) p.l("M187 217L218 229", pak.d, 9); else if (!buste) { p.in(arm, () => p.s("M140 170H196L190 214L148 246Z", pak.c)); p.l(arm, INK, 3); }
  const [grip, teken] = l.leeg ? [12, () => { }] : l.hand && ITEM[l.hand] ? [ITEM[l.hand].v || 18, ITEM[l.hand].d] : ATTR[at];
  teken(p, f);
  const links = 203 - grip / 2 - 6, br = grip + 12;
  for (let i = 0; i < 4; i++) p.b(links + (i == 3 ? 3 : 0), 200 + i * 9.5, br - (i == 3 ? 6 : 0), 10.5, 5.2, skin, 2.2);
  p.s(`M${links + br - 4} 204c10 2 14 14 8 24l-10 8c-6-8-8-22 2-32Z`, skin, 2.2);

  // draag je iets van goud, dan fonkelt het
  for (const [s, x, y, z] of FONKEL) if (it(s)?.goud) p.gr(x, y, (f ? .6 : 1) * z, () => { p.l(TWINKEL, INK, 2.5); p.z(TWINKEL, "#fff"); });
  const m = it("maatje"); if (m) buste ? p.gr(30, 262, .8, () => m.d(p, f)) : p.gr(-40, 340, 1, () => m.d(p, f));
}

function gelaat(p, { gz, mood, bril, skin, shade, hair, vrouw, f, mond }) {
  const cool = gz == 5 && !bril, geel = gz == 6 && !bril, slaap = mood == "slaap", dicht = slaap || mood == "dicht";
  const oog = (x, y, rx, ry, k, lid) => { p.o(x, y, rx, ry, "#fff", 2.5); p.o(x + 1, y + 1, k, k, "#4a2a16", 0); p.o(x + 1, y + 1, k * .55, k * .55, "#140404", 0); p.o(x + k * .55 + 1, y - k * .45, 1.8, 1.8, "#fff", 0); if (lid) p.s(`M${x - rx - 1} ${y - 1}Q${x} ${y - ry - 7} ${x + rx + 1} ${y - 1}Q${x} ${y - ry + 3} ${x - rx - 1} ${y - 1}Z`, skin, 2.5); };
  const traan = (x, y) => p.s(`M${x} ${y}c8 12 10 22 2 24c-8 0-9-10-2-24Z`, "#8fdcff", 2);
  const g = mood == "heet" ? 4 : mood == "sip" || mood == "schrik" ? 1 : mood == "blij" || dicht ? -1 : gz == 5 ? bril ? 0 : 5 : gz;
  if ([1, 2, 3, 4].includes(g) || mood == "blij") { p.g.globalAlpha *= .5; p.o(78, 121, 11, 7, "#f0403a", 0); p.o(146, 121, 11, 7, "#f0403a", 0); p.g.globalAlpha *= 2; }
  // wenkbrauwen en ogen
  if (cool) {
    p.s("M70 90H108Q108 116 90 116T70 90ZM116 90H154Q154 116 134 116T116 90Z", "#15151b", 3); p.l("M106 94Q112 90 118 94M70 92L62 98M154 92L162 98", INK, 4); p.l("M78 97L86 108M124 97L132 108", "#fff", 3);
  } else if (mood == "blij") { p.l("M78 82Q90 70 104 78M120 78Q134 70 146 82", hair, 6); p.l("M79 106Q91 88 103 106M121 106Q133 88 145 106", INK, 5); }
  else if (dicht) { p.l("M78 86Q90 80 104 84M120 84Q134 80 146 86", hair, 6); p.l("M79 100Q91 112 103 100M121 100Q133 112 145 100", INK, 5); }
  else if (g == 0) { oog(91, 101, 11, 9, 6, true); oog(133, 101, 11, 9, 6, true); p.s("M76 85Q92 80 106 90L104 95Q90 88 77 91Z", hair, 2); p.s("M118 87Q132 73 149 79L148 85Q134 82 120 93Z", hair, 2); }
  else if (g == 1) { oog(91, 100, 13, 13, 3.5); oog(133, 100, 13, 13, 3.5); p.l("M77 85Q90 82 103 73M121 73Q134 82 147 85", hair, 6); traan(157, 62); }
  else if (g == 2) { oog(90, 99, 14, 15, 7); oog(134, 103, 9, 9, 3); p.l("M74 76Q90 68 106 79M122 89Q134 86 147 91", hair, 6); traan(76, 110); traan(148, 112); }
  else if (g == 3) { p.l("M80 112Q70 140 76 172M144 112Q154 140 148 172", "#8fdcff", 9); p.l("M80 96L100 104L80 110M144 96L124 104L144 110", INK, 5); p.l("M76 88Q90 86 102 78M122 78Q134 86 148 88", hair, 6); }
  else if (g == 4) { oog(91, 100, 12, 13, 4); oog(133, 100, 12, 13, 4); p.l("M78 78Q92 74 104 82M120 82Q132 74 146 78", hair, 6); }
  else if (g == 6) { oog(91, 103, 9.5, 9.5, 5); oog(131, 103, 9.5, 9.5, 5); p.l("M76 82Q90 74 104 81M120 79Q134 70 148 79", hair, 6); }
  if (geel) GELEBRIL(p);
  if (vrouw && !cool && g != 3 && !dicht && mood != "blij") p.l("M79 96l-7-5M145 96l7-5", INK, 3);
  // mond
  const mw = mood == "dicht" ? (gz == 5 && !cool ? 0 : gz) : g;
  if (!mond) {
    if (mood == "blij") { p.s("M84 124Q112 136 140 124Q138 156 112 156T84 124Z", "#5c0f0a"); p.z("M89 128Q112 138 135 128L134 135Q112 144 90 135Z", "#fff"); p.z("M98 148Q112 138 126 148Q120 155 112 155T98 148Z", "#ff5d7d"); }
    else if (mood == "schrik") { p.o(112, 142, 16, 17, "#5c0f0a"); p.z("M101 150Q112 142 123 150Q119 157 112 157T101 150Z", "#ff5d7d"); p.z("M101 131Q112 126 123 131L121 136Q112 132 103 136Z", "#fff"); }
    else if (slaap) { p.o(114, 140, 10, 12, "#5c0f0a"); p.s("M124 146q8 12 2 18c-8 2-8-10-2-18Z", "#8fdcff", 2); }
    else if (mw == 0) { p.s("M92 134Q114 140 136 127Q132 150 114 150Q98 149 92 134Z", "#fff"); p.l("M96 139Q114 146 133 133", "#c9c0b8", 1.5); if (vrouw) p.l("M96 135Q114 141 133 129", "#d9304f", 4); }
    else if (mw == 1) { p.s("M90 138Q112 126 134 138Q136 152 124 150Q112 143 100 150Q88 152 90 138Z", "#fff"); p.l("M92 141H132M101 134V147M112 132V143M123 134V147", INK, 1.5); }
    else if (mw == 2) { p.s("M87 129Q112 138 138 127Q136 159 112 159Q90 158 87 129Z", "#5c0f0a"); p.s("M97 146Q112 136 128 146L126 168Q112 182 99 168Z", "#ff5d7d", 2.5); p.l("M112 150V166", "#c93456", 2.5); }
    else if (mw == 3) p.s("M92 152Q96 126 112 126T132 152Q112 142 92 152Z", "#5c0f0a");
    else if (mw == 4) { p.o(112, 140, 14, 16, "#5c0f0a"); p.g.save(); if (f) { p.g.translate(110, 154); p.g.scale(1.1, 1.06); p.g.translate(-110, -154); } p.s("M108 142C130 128 140 142 158 134C154 148 166 150 178 146C168 160 178 168 188 170C170 174 164 188 146 180C140 190 122 182 118 170C108 164 104 152 108 142Z", "#ff7a00", 2.5); p.z("M114 144C130 140 138 150 150 148C148 156 156 162 164 164C150 166 146 176 136 170C124 172 116 156 114 144Z", "#ffd000"); p.g.restore(); }
    else if (mw == 6) { p.s("M91 133Q113 141 137 128Q134 153 114 153Q97 152 91 133Z", "#5c0f0a"); p.z("M94 136Q113 143 134 132L132 139Q114 148 97 142Z", "#fff"); }
    else if (mw == 5) { p.l("M94 136Q114 148 134 132", INK, 4); p.l("M128 134L150 150", INK, 7); p.l("M128 134L150 150", "#c99a2e", 3); vlam(p, 152, 148, .35, f); }
  }
  if (mood == "heet") { traan(66, 74); traan(156, 66); }
  p.l("M113 106Q119 119 108 121", shade, 3.5);
}

/* ---------- plaatjes in voorraad: ten voeten uit (midden VAK.mx, voeten VAK.my) en buste ---------- */
const VAK = { x: -160, y: -110, w: 510, h: 480, mx: 272, my: 450 }, voorraad = new Map();
function drawChar(l, f = 0, mood = "", k = .5, dik = 1.5) {
  const key = [l.wie, l.wie < PERSONEN.length ? "" : l.eigen, l.hoofd, l.gezicht, l.lijf, l.hand, l.maatje, f, mood, k.toFixed(3)].join(); let c = voorraad.get(key); if (c) return c;
  if (voorraad.size > 90) voorraad.clear();
  c = mk(VAK.w * k, VAK.h * k); const g = c.getContext("2d"); g.scale(k, k); g.translate(-VAK.x, -VAK.y); figuur(pen(g, dik), l, f, mood); voorraad.set(key, c); return c;
}
const straal = (g, x, y, r, n, kleur, draai = 0) => { g.fillStyle = kleur; g.beginPath(); for (let i = 0; i < n; i++) { const a = draai + i * 2 * Math.PI / n, b = a + Math.PI / n; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); } g.fill(); };
// portret zoals op de kaart: decor, stralen, rasterpunten en buste
function portret(l, w = 300, mood = "", punten = false) {
  const h = Math.round(w * 1.158), c = mk(w, h), g = c.getContext("2d"), k = w / 252, [a, b, d] = kleurVan(l), kam = kamerVan(l), q = g.createRadialGradient(w / 2, h * .55, 0, w / 2, h * .55, h * .72);
  q.addColorStop(0, a); q.addColorStop(.5, b); q.addColorStop(1, d); g.fillStyle = q; if (kam < 0) { g.fillRect(0, 0, w, h); straal(g, w / 2, h * .55, h, 20, "#ffffff22"); } else g.drawImage(kamerBeeld(kam, w, h, h * .97), 0, 0);
  g.save(); g.scale(k, k); g.translate(6, 30); if (l.hoofd && ["boom", "piek", "lamp", "vuur", "kiphoed", "borden", "gewei", "bierhelm", "h84"].includes(gewoon(l.hoofd))) { g.translate(112, 262); g.scale(.84, .84); g.translate(-112, -262); } figuur(pen(g, 1.15), l, 0, mood, true); g.restore(); if (!punten) return c;
  g.fillStyle = "#0002"; const s = w / 50; g.beginPath(); for (let y = s / 2; y < h; y += s) for (let x = s / 2; x < w; x += s) { g.moveTo(x + s * .2, y); g.arc(x, y, s * .2, 0, 7); } g.fill(); return c;
}
// Zichtbare randen voor losse voorwerpen en het pronkstuk met alle accessoires.
function tekenGrenzen(g) {
  const { width: w, height: h } = g.canvas, d = g.getImageData(0, 0, w, h).data;
  let links = w, boven = h, rechts = 0, onder = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) {
    if (x < links) links = x; if (x > rechts) rechts = x;
    if (y < boven) boven = y; if (y > onder) onder = y;
  }
  return { links, boven, breedte: rechts - links + 1, hoogte: onder - boven + 1 };
}
// los item-icoon, uitgesneden
/* De geheime dieren: je wachtwoord als je een vechter vastzet. Getekend in een vak van 100 bij 100.
   In de Google Sheet staat het nummer van het dier bij Pincode: varken = 0001, koe = 0002, enzovoort. De volgorde dus niet veranderen. */
const OOG = (p, x, y, r = 5) => { p.o(x, y, r, r * 1.2, "#140404", 0); p.o(x + r * .3, y - r * .45, r * .35, r * .35, "#fff", 0); };
const GEHEIM = [
  ["Varken", p => { p.s("M18 40L14 10L44 22ZM82 40L86 10L56 22Z", "#f58ab5"); p.o(50, 56, 38, 35, "#ffb9d3"); p.o(50, 66, 17, 13, "#f58ab5"); p.o(44, 66, 3, 5, INK, 0); p.o(56, 66, 3, 5, INK, 0); OOG(p, 32, 48); OOG(p, 68, 48); }],
  ["Koe", p => { p.s("M26 26C14 22 12 12 16 4C22 12 28 14 38 16ZM74 26C86 22 88 12 84 4C78 12 72 14 62 16Z", "#ffe39a"); p.o(13, 40, 11, 8, "#fff"); p.o(87, 40, 11, 8, "#2b2b33"); p.s("M22 40C22 20 34 12 50 12S78 20 78 40L74 74H26Z", "#fff"); p.z("M52 14C70 14 77 24 77 40L75 56C62 58 52 44 52 14Z", "#2b2b33"); p.l("M22 40C22 20 34 12 50 12S78 20 78 40L74 74H26Z"); p.o(50, 76, 30, 18, "#ffb9d3"); p.o(39, 74, 4, 5, INK, 0); p.o(61, 74, 4, 5, INK, 0); OOG(p, 36, 42); p.o(65, 42, 8, 9, "#fff", 0); OOG(p, 65, 42); }],
  ["Kikker", p => { p.o(27, 28, 18, 18, "#5fd12a"); p.o(73, 28, 18, 18, "#5fd12a"); p.s("M8 60C8 38 26 32 50 32S92 38 92 60S74 92 50 92S8 82 8 60Z", "#5fd12a"); p.z("M20 66C30 84 70 84 80 66C78 84 66 89 50 89S22 84 20 66Z", "#c9f59a"); p.o(27, 27, 11, 11, "#fff", 2.5); p.o(73, 27, 11, 11, "#fff", 2.5); OOG(p, 28, 28); OOG(p, 72, 28); p.l("M20 62Q50 86 80 62"); p.o(44, 50, 2, 2.5, INK, 0); p.o(56, 50, 2, 2.5, INK, 0); }],
  ["Vos", p => { p.s("M12 46L12 6L42 26ZM88 46L88 6L58 26Z", "#f07a22"); p.z("M19 34L19 18L32 27ZM81 34L81 18L68 27Z", INK); p.s("M10 46C18 26 34 22 50 22S82 26 90 46C82 66 66 84 50 94C34 84 18 66 10 46Z", "#f07a22"); p.z("M14 51C28 50 42 58 50 72C58 58 72 50 86 51C78 67 64 82 50 91C36 82 22 67 14 51Z", "#fff"); p.l("M10 46C18 26 34 22 50 22S82 26 90 46C82 66 66 84 50 94C34 84 18 66 10 46Z"); p.o(50, 88, 7, 6, INK, 0); OOG(p, 34, 48); OOG(p, 66, 48); }],
  ["Uil", p => { p.s("M14 8L40 20H60L86 8C90 34 92 50 88 66C82 86 66 94 50 94S18 86 12 66C8 50 10 34 14 8Z", "#a5672f"); p.z("M28 68C34 62 66 62 72 68C70 84 60 91 50 91S30 84 28 68Z", "#f2cf9a"); p.l("M38 76L43 81L48 76M52 76L57 81L62 76", "#a5672f", 3); p.o(32, 44, 18, 18, "#ffd000"); p.o(68, 44, 18, 18, "#ffd000"); OOG(p, 33, 44, 8); OOG(p, 67, 44, 8); p.s("M43 54H57L50 68Z", "#ff7a00", 2.5); }],
  ["Schaap", p => { p.o(17, 50, 13, 8, "#4b3a44"); p.o(83, 50, 13, 8, "#4b3a44"); p.s("M28 40C28 60 32 92 50 92S72 60 72 40Z", "#4b3a44"); p.s("M24 46C10 44 12 26 26 26C24 10 42 6 50 14C58 6 76 10 74 26C88 26 90 44 76 46C70 54 60 50 58 46C54 52 46 52 42 46C40 50 30 54 24 46Z", "#fff"); p.o(40, 62, 6.5, 7.5, "#fff", 0); p.o(60, 62, 6.5, 7.5, "#fff", 0); OOG(p, 41, 63, 3.8); OOG(p, 59, 63, 3.8); p.l("M45 80Q50 84 55 80", "#ffb9d3", 3); }],
  ["Panda", p => { p.o(20, 22, 14, 14, "#2b2b33"); p.o(80, 22, 14, 14, "#2b2b33"); p.o(50, 54, 41, 38, "#fff"); p.gr(32, 52, 1, () => p.o(0, 0, 10, 14, "#2b2b33", 0), .45); p.gr(68, 52, 1, () => p.o(0, 0, 10, 14, "#2b2b33", 0), -.45); p.o(34, 50, 4, 4.5, "#fff", 0); p.o(66, 50, 4, 4.5, "#fff", 0); p.o(50, 67, 7, 5, INK, 0); p.l("M50 71V76M40 76Q45 82 50 76Q55 82 60 76"); }],
  ["Olifant", p => { p.o(18, 42, 17, 26, "#8aa0b8"); p.o(82, 42, 17, 26, "#8aa0b8"); p.o(18, 43, 9, 16, "#ffb9d3", 0); p.o(82, 43, 9, 16, "#ffb9d3", 0); p.s("M22 42C22 20 34 12 50 12S78 20 78 42C78 56 70 64 62 66V80C62 92 72 90 74 82L82 85C80 98 66 100 58 96C46 92 42 84 40 66C30 64 22 56 22 42Z", "#a9bdd2"); p.l("M43 76H61M46 85L62 83", "#7186a0", 2.5); OOG(p, 36, 42); OOG(p, 64, 42); }]
];
const dierBeeld = [];
const dier = i => { if (!dierBeeld[i]) { const o = mk(208, 208), g = o.getContext("2d"); g.scale(2, 2); g.translate(2, 2); GEHEIM[i][1](pen(g)); dierBeeld[i] = o.toDataURL(); } return dierBeeld[i]; };

const iconen = {}, klem1 = (v, a, b) => Math.max(a, Math.min(b, v));
function icon(id, donker) {
  const k = id + (donker ? 1 : 0); if (iconen[k]) return iconen[k];
  const x = ITEM[id], teken = (g, dx, dy, z = 1) => {
    g.scale(z, z); g.translate(dx, dy); const p = pen(g, 1.5);
    if (x.s == "lijf") { const v = x.doos ? DOOS : LIJF; if (!x.doos) p.s(x.kort ? "M66 184C46 190 34 206 28 226L58 238C62 228 68 222 78 216ZM158 184C178 190 190 206 196 226L166 238C162 228 156 222 146 216Z" : "M66 184C38 196 30 216 26 240L52 250C54 236 62 224 78 216ZM158 184C186 196 194 216 198 240L172 250C170 236 162 224 146 216Z", x.c); p.s(v, x.c); p.in(v, () => { p.z("M30 296V190H70C62 214 60 240 64 296Z", x.sch); p.z("M196 296V190H154C162 214 164 240 160 296Z", x.sch); x.d(p, 0); }); p.l(v, INK, 3); }
    else if (x.s == "maatje") p.gr(100, 230, 1, () => x.d(p, 0)); else x.d(p, 0);
  };
  // eerst meten, dan op ware grootte opnieuw tekenen: zo blijven ook kleine items scherp
  const proef = mk(420, 420).getContext("2d", { willReadFrequently: true }); teken(proef, 110, 110);
  const { links, boven, breedte, hoogte } = tekenGrenzen(proef), z = klem1(260 / Math.max(breedte, hoogte), 1, 6), o = mk((breedte + 2) * z, (hoogte + 2) * z), g = o.getContext("2d");
  teken(g, 111 - links, 111 - boven, z);
  if (x.goud && !donker) { // een schuine baan licht over het metaal
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-atop"; const w = o.width, h = o.height, q = g.createLinearGradient(0, 0, w, h); for (const [p, a] of [[0, .34], [.18, 0], [.36, 0], [.42, .5], [.5, .5], [.53, 0], [.58, .3], [.61, 0], [1, 0]]) q.addColorStop(p, `rgba(255,255,235,${a})`); g.fillStyle = q; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "source-over";
  }
  if (donker) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#5c0b04"; g.fillRect(0, 0, o.width, o.height); }
  return iconen[k] = o.toDataURL();
}
