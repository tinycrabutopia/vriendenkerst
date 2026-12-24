/* Het gevecht in beeld: animaties, geluid, knoppen en de ranglijst. De regels staan in gevecht-regels.js.
   Deze pagina LEEST je vechter en je vrienden uit de opslag van het spel en de outfits van iedereen uit de Pronkkast, maar schrijft daar nooit in.
   De ranglijst en je instellingen staan onder een eigen sleutel. Over internet gaan een gevecht op twee telefoons en de ranglijst, zie gevecht-live.js. */
{
const $ = s => document.querySelector(s), esc = t => String(t).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const paneel = $("#paneel"), vel = $("#vel"), stand = $("#stand"), kalm = matchMedia("(prefers-reduced-motion: reduce)").matches, klem = klem1;

/* ---------- wie doen er mee ---------- */
const ZELF = 15, TOM = PERSONEN.findIndex(p => p.gast), LEEG = { hoofd: null, gezicht: null, lijf: null, hand: null, maatje: null };
let S = {}, spelTekst; // de stand van het spel
function leesSpel() { let t = null; try { t = localStorage.getItem("niet-inkakken-2"); } catch { } if (t === spelTekst) return false; spelTekst = t; try { S = JSON.parse(t) || {}; } catch { S = {}; } return true; }
leesSpel();
const EIGEN = "vriendenkerst-gevecht-1";
let G = { geluid: S.geluid !== false }; try { Object.assign(G, JSON.parse(localStorage.getItem(EIGEN))); } catch { } G.stand = schoneStand(G.stand); for (const k of ["wacht", "gemeld"]) if (!Array.isArray(G[k])) G[k] = []; // stand = van internet, wacht = uitslagen die nog verstuurd moeten worden, gemeld = al geteld
const bewaar = () => { try { localStorage.setItem(EIGEN, JSON.stringify(G)); } catch { } };
// alleen spullen die bestaan en op de goede plek zitten
const netjes = l => { const o = { wie: l.wie, eigen: Array.isArray(l.eigen) ? l.eigen : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ...LEEG }; for (const s in LEEG) if (ITEM[l[s]]?.s == s) o[s] = l[s]; return o; };
const speler = (v, ik) => ({ id: v.id, sleutel: v.look.wie == ZELF ? "eigen " + v.id : "kaart " + v.look.wie, wie: v.look.wie, look: netjes(v.look), naam: PERSONEN[v.look.wie]?.n || v.naam || "Onbekend", bling: blingVanSpeler(v), ik });
// een code uit de Pronkkast: wie, welke spullen aan en hoeveel BLING. Zelfde opbouw als leesCode in spel.js; verandert die, dan deze ook
function leesKast(t) {
  const b = []; let v = 0, n = 0; for (const c of String(t)) { const k = "abcdefghijklmnopqrstuvwxyz234567".indexOf(c); if (k < 0) return null; v = (v << 5 | k) & 0xffff; n += 5; if (n > 7) b.push(v >> (n -= 8) & 255); }
  const [som, ...c] = b, nieuw = c[15] > 127, rijk = nieuw && c[15] & 64, heb = nieuw ? 12 : 8, eind = 16 + heb * (rijk ? 2 : 1), wie = c[2]; if (c.length < eind || c.reduce((a, x) => (a * 31 + x) & 255, 11) != som || !(PERSONEN[wie] || wie === ZELF)) return null;
  const look = { wie, eigen: wie == ZELF ? c.slice(3, 8).flatMap(x => [x >> 4, x & 15]).map((x, k) => Math.min(x, OPTIES[SLEUTELS[k]].length - 1)) : null }; SLOTS.forEach(([s], k) => { const x = ITEMS[(c[8 + k] & 127) - 1]; if (x) look[s] = (c[8 + k] > 127 ? "g-" : "") + x.id; });
  const bezit = (van, bij) => ITEMS.filter((_, i) => i < heb * 8 && c[van + (i >> 3)] >> (i & 7) & 1).map(x => bij + x.id).filter(id => ITEM[id]);
  return { id: c[0] << 8 | c[1], look, p: c[13] << 8 | c[14], bezit: [...bezit(16, ""), ...(rijk ? bezit(16 + heb, "g-") : [])], naam: new TextDecoder().decode(new Uint8Array(c.slice(eind))).replace(/[\u0000-\u001f\ufffd]/g, "").trim().slice(0, 14) };
}
// Wie er meedoen: eerst jij zoals je in deze browser staat, dan de Pronkkast, dan vrienden die het spel hier al kende, en de rest in hun gewone kleren.
// Tegen de computer is iemand zo sterk als zijn punten. Heeft die nog niet gevochten, dan telt de BLING, met Tom Sjalom als sterkste. Als hij komt.
let mijzelf, allen, scherm = null; // scherm = tekent het keuzescherm dat open staat opnieuw
function stelOp() {
  mijzelf = S.look && (PERSONEN[S.look.wie] || S.look.wie === ZELF) ? speler({ id: S.id, naam: S.naam, look: S.look, bezit: S.bezit, p: S.best?.p }, true) : null;
  const l = mijzelf ? [mijzelf] : []; for (const v of Array.isArray(G.kast) ? G.kast.map(leesKast) : []) if (v) { const s = speler(v); if (!l.some(x => x.sleutel == s.sleutel)) l.push({ ...s, kast: true }); }
  for (const v of S.vrienden || []) if (v?.look && (PERSONEN[v.look.wie] || v.look.wie === ZELF)) { const s = speler(v), k = l.findIndex(x => x.sleutel == s.sleutel); if (k < 0) l.push(s); else if (!l[k].ik && !l[k].kast && s.bling > l[k].bling) l[k] = s; }
  PERSONEN.forEach((_, wie) => { if (!l.some(x => x.wie == wie)) l.push(speler({ look: { wie }, bezit: [] })); });
  allen = l.sort((a, b) => (a.wie == ZELF) - (b.wie == ZELF) || a.wie - b.wie);
  const st = nuStand(); for (const k in st) if (k[0] == "e" && !allen.some(s => s.sleutel == k)) allen.push(speler({ id: +k.slice(6), naam: st[k][3], look: { wie: ZELF }, bezit: [] })); // wel gevochten, maar niet (meer) in de Pronkkast
  const op = allen.filter(s => s.wie != TOM).sort((a, b) => a.bling - b.bling || a.wie - b.wie); allen.forEach(s => s.kracht = s.wie == TOM ? 1250 : 800 + Math.round(350 * op.indexOf(s) / Math.max(1, op.length - 1)));
}
// de stand met jouw nog niet verstuurde gevechten er alvast bij
function nuStand() { const s = JSON.parse(JSON.stringify(G.stand)); G.wacht.forEach(u => verreken(s, u)); return s; }
const plek = (st, k) => st[k] ? 1 + Object.keys(st).filter(x => st[x][0] > st[k][0]).length : 0, zwaarte = (s, st) => st[s.sleutel]?.[0] ?? s.kracht;
stelOp();
const opnieuw = () => { stelOp(); if (scherm) { const y = vel.scrollTop; scherm(); vel.scrollTop = y; } };
// haalt de codes op en onthoudt ze voor de volgende keer. We vragen het met een losse sleutel: dan geeft het script alleen de lijst en verandert er niets
let kastTijd = 0;
async function haalKast() {
  if (!/^https?:/.test(SCORE_URL) || Date.now() - kastTijd < 60000) return; kastTijd = Date.now(); const stop = new AbortController(), klok = setTimeout(() => stop.abort(), 15000);
  try { const a = await (await fetch(SCORE_URL, { method: "POST", body: JSON.stringify({ actie: "haal", sleutel: "s" + nieuwToken() }), signal: stop.signal })).json(); if (a.ok && Array.isArray(a.lijst) && JSON.stringify(a.lijst) != JSON.stringify(G.kast)) { G.kast = a.lijst.slice(0, 60); bewaar(); opnieuw(); } } catch { kastTijd = 0; } finally { clearTimeout(klok); }
}
// kom je terug uit het spel, dan trekken we meteen je nieuwe spullen aan
const terugHier = () => { if (document.hidden) return; if (leesSpel()) opnieuw(); haalKast(); haalStand(); };
document.addEventListener("visibilitychange", terugHier); addEventListener("pageshow", e => { if (e.persisted) terugHier(); }); addEventListener("storage", e => { if (e.key == "niet-inkakken-2") terugHier(); });
const kundeVan = punten => klem(.5 + (punten - 1000) / 1000, .2, .9);
// Stuurt uitslagen die nog wachten en haalt de stand op. Kent het script de ranglijst nog niet, of is er geen internet, dan blijft alles hier staan tot het wel kan
let standBezig = false;
async function haalStand() {
  if (!LIVE_URL || standBezig) return; standBezig = true; const was = JSON.stringify(nuStand());
  try {
    for (let n = 0; n < 200; n++) { const u = G.wacht[0], a = await liveRoep(u ? { actie: "uitslag", ...u } : { actie: "stand" }); if (u && (a.ok || a.fout == "uitslag")) G.wacht = G.wacht.filter(x => x.id != u.id); if (a.ok) G.stand = schoneStand(a.stand); bewaar(); if (!u || !a.ok && a.fout != "uitslag") break; }
  } catch { } finally { standBezig = false; } if (JSON.stringify(nuStand()) != was) opnieuw();
}
// telt een gevecht één keer mee, ook als je tussendoor herlaadt. Geeft wat jij erbij kreeg en op welke plek je nu staat
function meldUitslag(u, kant = 0) {
  const al = G.gemeld.find(x => x[0] == u.id); if (al) return al; const st = nuStand(), d = verreken(st, u), uit = [u.id, kant ? -d : d, plek(st, kant ? u.b : u.a)];
  G.gemeld = [...G.gemeld.slice(-19), uit]; if (!kant) G.wacht.push(u); while (G.wacht.length > 100) verreken(G.stand, G.wacht.shift()); bewaar(); setTimeout(haalStand, kant ? 5000 : 0); return uit; // live meldt de uitdager het voor allebei
}
const puntenTekst = u => u ? `<em class="punt">${u[1] > 0 ? "+" + u[1] : "−" + -u[1]} ${Math.abs(u[1]) == 1 ? "punt" : "punten"}, je staat op plek ${u[2]}</em>` : "";

/* ---------- geluid, net als in het spel ---------- */
let ac, uit, dim, bron, muziekbuf;
function toon(f, t, d, v = .08, type = "square", naar) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (naar) o.frequency.exponentialRampToValueAtTime(naar, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(uit); o.start(t); o.stop(t + d); }
let ruisBron; function ruis(t, d, v, f, naar) { if (!ruisBron) { ruisBron = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const b = ruisBron.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; } const o = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); o.buffer = ruisBron; o.loop = true; q.type = "lowpass"; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(naar, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(q).connect(g).connect(uit); o.start(t); o.stop(t + d); }
const fx = {
  klik: t => toon(660, t, .06, .06), tik: t => toon(1200, t, .03, .05), raak: t => { ruis(t, .16, .4, 2400, 200); toon(150, t, .2, .28, "triangle", 45); }, hard: t => { ruis(t, .3, .6, 4200, 160); toon(190, t, .34, .34, "triangle", 34); toon(95, t, .3, .1, "sawtooth", 40); },
  groot: t => { ruis(t, .35, .35, 500, 6000); [196, 294, 392, 587].forEach((f, i) => toon(f, t + .1 + i * .07, .3, .07, "sawtooth")); }, lamp: t => toon(1319, t, .14, .05, "triangle", 1760), vol: t => [784, 988, 1319, 1568].forEach((f, i) => toon(f, t + i * .05, .16, .06, "triangle")), bek: t => [220, 330, 262, 392].forEach((f, i) => toon(f, t + i * .09, .1, .08, "sawtooth", f * .8)), terug: t => { ruis(t, .1, .35, 5000, 500); toon(520, t, .16, .16, "triangle", 90); },
  blok: t => { toon(880, t, .12, .1, "triangle", 440); ruis(t, .07, .25, 5000, 900); }, mis: t => toon(520, t, .32, .07, "triangle", 130), gooi: t => toon(320, t, .22, .09, "sine", 1000), hop: t => toon(240, t, .08, .06, "triangle", 420),
  slok: t => [0, .16, .32].forEach(d => toon(300, t + d, .1, .12, "triangle", 620)), brand: t => ruis(t, .4, .3, 900, 3200), buit: t => [784, 988, 1175, 1568, 1976].forEach((f, i) => toon(f, t + i * .06, .22, .06)), slaap: t => [392, 330, 262, 196].forEach((f, i) => toon(f, t + i * .28, .5, .09, "triangle")), start: t => [523, 659, 784, 1047].forEach((f, i) => toon(f, t + i * .08, .18, .08))
};
const sfx = n => { if (!spoed && ac && G.geluid && ac.state == "running") fx[n](ac.currentTime); };
window.muziekBinnen = (_, data) => { try { ac.decodeAudioData(Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer, b => { muziekbuf = b; speelMuziek(); }, () => { })?.catch?.(() => { }); } catch { } };
function speelMuziek() { if (bron || !muziekbuf) return; const van = .2 + (muziekbuf.duration > 32.54 ? 2112 / 44100 : 0); bron = ac.createBufferSource(); bron.buffer = muziekbuf; bron.loop = true; bron.loopStart = van; bron.loopEnd = van + 32; bron.connect(dim); bron.start(0, van); }
function startGeluid() {
  if (!G.geluid || document.hidden) return;
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A(); } catch { return; } uit = ac.createGain(); uit.gain.value = .55; uit.connect(ac.destination); dim = ac.createGain(); dim.gain.value = .12; dim.connect(uit); const s = document.createElement("script"); s.src = "muziek/klein/03-kerstswing.js"; document.head.append(s); }
  if (ac.state != "running") ac.resume().catch(() => { });
}
const geluidsknop = () => { $("#geluid").classList.toggle("stil", !G.geluid); $("#geluid").setAttribute("aria-pressed", G.geluid); };
$("#geluid").onclick = () => { G.geluid = !G.geluid; bewaar(); geluidsknop(); if (G.geluid) startGeluid(); else ac?.suspend(); }; geluidsknop();
for (const e of ["pointerup", "click", "keydown"]) addEventListener(e, startGeluid);
document.addEventListener("visibilitychange", () => { if (document.hidden) ac?.suspend().catch(() => { }); else if (ac) startGeluid(); });

/* ---------- het toneel: x 0 is het midden, y 0 is de vloer onder de voeten ---------- */
const KAMERS = [9, 17, 3, 21, 18, 19, 4, 12, 11, 5], KAMER_EIGEN = 10; // in wiens kamer je vecht, op volgorde van PERSONEN
const cv = $("#beeld"); let g = cv.getContext("2d"), P = pen(g, 1);
let w, h, d, schaal, hw, BK, k3, kamer = null, kamerNr = 10, KF, poppen = [], vliegt = [], deeltjes = [], getallen = [], knalt = null, schud = 0, show = null, nasleep = null, groot = null, ring = null, stoot = 0;
const beelden = new Map();
function maat() {
  w = innerWidth; h = innerHeight; const plat = w > h && h < 520; d = Math.min(3, devicePixelRatio || 1, Math.max(1.5, Math.sqrt(3.6e6 / (w * h))));
  const laag = plat ? 84 : h < 640 ? 150 : 166; BK = 76; document.documentElement.style.setProperty("--laag", laag + "px");
  const hoog = h - BK - laag - 18; schaal = klem(Math.min(w / 390, hoog / 380), .4, 1.5); hw = Math.min(w / schaal / 2 - 11, 330); zetHoogte(Math.round(hoog / schaal)); k3 = schaal * d; KF = klem(Math.min(hw / 288, RH / 570), .45, .85);
  cv.width = w * d; cv.height = h * d; cv.style.width = w + "px"; cv.style.height = h + "px"; kamer = null; beelden.clear(); for (const p of poppen) if (!p.bezig) zetNeer(p);
}
const thuis = kant => kant ? -kant * hw * .47 : 0;
function zetNeer(p) { p.x = thuis(p.kant); p.y = 0; p.bx = p.kant ? -p.kant * hw * .82 : hw * .55; p.by = 0; }
// kant: 1 = links en kijkt naar rechts, -1 = rechts en gespiegeld, 0 = alleen in het midden
const pop = (look, kant) => { const p = { look, kant, rot: 0, sx: 1, sy: 1, brot: 0, mood: "", flits: 0, zicht: 1, slaapt: false }; zetNeer(p); return p; };
// Bij een gespiegelde vechter draai ik tekst op kleding terug, zodat je hem gewoon kunt lezen.
function leesbaar(p) { const t = p.t; p.t = (s, x, y, ...r) => { p.g.save(); p.g.translate(x, 0); p.g.scale(-1, 1); t(s, 0, y, ...r); p.g.restore(); }; return p; }
function vechterBeeld(l, f, mood, spiegel) {
  const s = [JSON.stringify(l), f, mood, spiegel].join(); let c = beelden.get(s); if (c) return c; if (beelden.size > 60) beelden.clear();
  const k = KF * k3; c = mk(VAK.w * k, VAK.h * k); const q = c.getContext("2d"); q.scale(k, k); q.translate(-VAK.x, -VAK.y); const p = pen(q, 1.3); figuur(spiegel ? leesbaar(p) : p, { ...l, maatje: null }, f, mood); beelden.set(s, c); return c;
}
const plaatjes = {}, plaatje = id => { if (!plaatjes[id]) { plaatjes[id] = new Image(); plaatjes[id].src = icon(id); } return plaatjes[id].complete && plaatjes[id].width ? plaatjes[id] : null; };
const spul = (id, m) => { const b = plaatje(id); if (b) { const k = m / Math.max(b.width, b.height); g.drawImage(b, -b.width * k / 2, -b.height * k / 2, b.width * k, b.height * k); } };
["melk", "bier", "tomyoghurt", "gbal", "mok"].forEach(plaatje); // alvast klaarzetten
const BEELD = { // wat er door de lucht vliegt en op de knoppen staat, rond 0,0
  klap: () => { P.s("M-24 -6Q-26 -24 -10 -24H16Q28 -22 28 -6V10Q26 26 8 26H-8Q-24 24 -24 8Z", "#fbd3b0", 4); P.l("M-10 -23V-4M3 -24V-4M16 -23V-4M-23 4H-2Q8 6 4 14", INK, 3.5); },
  combo: () => { [[-20, 14, .62], [2, -2, .8], [26, -20, 1]].forEach(([x, y, k], i) => P.gr(x, y, k * .42, () => P.s(KNALVORM, ["#ff7a00", "#ffd000", "#e3170a"][i], 9))); },
  bek: () => { P.s("M-34 -28H34V18H4L-14 34V18H-34Z", "#fff", 4); P.t("BLA!", 0, -3, 27, "#e3170a", 0); },
  lava: t => { P.gr(-14, 6, 1.1, () => vlam(P, 0, 0, 1), .3); P.gr(14, 8, .9, () => vlam(P, 0, 0, 1), -.3); spul("melk", 62); P.gr(0, -30, .9 + Math.sin(t / 60) * .1, () => vlam(P, 0, 0, 1)); },
  soep: () => { P.s("M-36 -8H36Q32 24 0 24T-36 -8Z", "#fff"); P.o(0, -8, 36, 11, "#e3170a"); P.o(-10, -9, 6, 3, "#5fbf5a", 1.5); P.o(12, -7, 5, 3, "#5fbf5a", 1.5); },
  wol: () => { bol(P, 0, 0, 30, "#a55fe0", 3.5); P.l("M-26 -8Q0 -30 26 -6M-28 6Q0 -14 28 8M-22 18Q0 2 22 18", INK, 2.5); P.l("M-28 10Q-60 26 -84 4", INK, 6); P.l("M-28 10Q-60 26 -84 4", "#a55fe0", 3); },
  sneeuw: () => { P.o(0, 0, 21, 21, "#fff", 3.5); P.o(-6, -7, 5, 4, "#cfe3f5", 0); },
  hoen: (t) => { g.translate(0, 70); g.scale(1.7, 1.7); ITEM.kip.d(P, t / 90 & 1); },
  vloek: () => { P.b(-74, -30, 148, 58, 22, "#fff", 4); P.t("!#@%&!", 0, 2, 37, "#e3170a", 0); },
  bier: () => spul("bier", 72), wonder: () => { P.o(0, -44, 26, 8, null, 7); P.o(0, -44, 26, 8, null, 4, "#ffd000"); spul("bier", 66); },
  kussen: () => { P.s("M-42 -26Q0 -34 42 -26Q50 0 42 26Q0 34 -42 26Q-50 0 -42 -26Z", "#fff", 3.5); P.l("M-26 -8Q0 -14 26 -8M-20 8Q0 2 20 8", "#8fb4ff", 5); },
  yoghurt: () => spul("tomyoghurt", 78), bal: () => spul("gbal", 72), kop: () => spul("mok", 52),
  sok: () => { P.s("M-12 -32H14V2Q32 6 32 18Q30 28 14 27H-4Q-14 26 -12 8Z", "#8fbf5a", 3.5); P.l("M-10 -22H13M-10 -12H13", "#fff", 4); P.o(-2, 14, 5, 5, "#fbd3b0", 2); }
};
// een plaatje van zo'n beeld, voor op een knop. id = een item uit het spel, anders een naam uit BEELD
function icoon(naam, id, z = 88) {
  const c = mk(z, z), oud = [g, P]; g = c.getContext("2d"); P = pen(g, 1); g.translate(z / 2, z / 2);
  if (id) { const b = plaatje(id), zet = () => { const k = z * .94 / Math.max(b.width, b.height), q = c.getContext("2d"); q.drawImage(b, -b.width * k / 2, -b.height * k / 2, b.width * k, b.height * k); }; if (b) zet(); else { const i = plaatjes[id]; i.addEventListener("load", () => { const k = z * .94 / Math.max(i.width, i.height); c.getContext("2d").drawImage(i, -i.width * k / 2, -i.height * k / 2, i.width * k, i.height * k); }, { once: true }); } }
  else { const k = z / ({ vloek: 160, wonder: 130, hoen: 150, wol: 116, kussen: 104, lava: 104, sneeuw: 58, kop: 58 }[naam] || 84); g.scale(k, k); if (naam == "wol") g.translate(14, 0); if (naam == "wonder") g.translate(0, 8); if (naam == "hoen") g.translate(0, -8); BEELD[naam](0); }
  [g, P] = oud; return c;
}
// lampjes, kaarsen en vuur uit de kamers, zoals in spel.js
function animeer(a, t) {
  const x = a.x, y = a.y, f = t / 1000;
  if (a.t == "lamp") { const c = LAMP[Math.abs(Math.round(a.n)) % 4], aan = ((f * 1.6 + a.n * .37) % 2) > .7; if (aan) P.o(x, y + 4, 9, 10, c + "55", 0); P.o(x, y + 4, 4, 6, aan ? c : "#6b4a3a", 1.8); }
  if (a.t == "bal") P.o(x, y, 7, 7, LAMP[(a.n + (f * 1.4 | 0)) % 4], 2.2), P.o(x - 2, y - 2, 1.8, 1.8, "#fff", 0);
  if (a.t == "stoom") for (let i = 0; i < 3; i++) { const q = (f * .5 + i / 3) % 1; g.globalAlpha = .8 * (1 - q); P.o(x + Math.sin(q * 7 + i) * 6, y - q * 40, 4 + q * 7, 4 + q * 7, "#fff", 0); g.globalAlpha = 1; }
  if (a.t == "kaars") P.gr(x, y - 9, .5 + Math.sin(f * 11 + x) * .04, () => vlam(P, 0, 0, 1), Math.sin(f * 5 + x) * .1);
  if (a.t == "vuur") for (const [e, k, n] of [[-9, .7, 1], [9, .75, 2.4], [0, 1, 0]]) P.gr(x + e * a.k * .8, y - 13 * a.k * k, a.k * k * (1 + Math.sin(f * 9 + n) * .07), () => vlam(P, 0, 0, 1), Math.sin(f * 6 + n) * .09);
  if (a.t == "sneeuw") { g.fillStyle = "#fff"; g.beginPath(); for (let i = 0; i < 7; i++) { const X = x + (i * 23 + Math.sin(f + i) * 4 + 40) % a.w, Y = y + (f * (10 + i % 3 * 5) + i * 23) % a.h; g.moveTo(X + 1.8, Y); g.arc(X, Y, 1.8, 0, 7); } g.fill(); }
  if (a.t == "disco") { for (let i = 0; i < 5; i++) { const j = f * .5 + i * 1.256; g.fillStyle = LAMP[i % 4] + "3c"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(j) * 330, y + FL - 62); g.lineTo(x + Math.cos(j + .16) * 330, y + FL - 62); g.fill(); } g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - 54); g.lineTo(x, y - 24); g.stroke(); P.o(x, y, 25, 25, "#cfd8e0", 3.5); for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) if (i * i + j * j < 6) P.b(x + i * 9 - 4, y + j * 9 - 4, 8, 8, 1, (i * 3 + j * 5 + (f * 4 | 0) + 40) % 4 ? "#eef2f7" : LAMP[(i + j + 8) % 4], 1.2); }
}
const KNALVORM = "M" + [...Array(24).keys()].map(i => { const r = i % 2 ? 40 : 62 + i % 3 * 7, a = i * .2618; return (Math.cos(a) * r * 1.1).toFixed(0) + " " + (Math.sin(a) * r * .8).toFixed(0); }).join("L") + "Z";
const knal = (t, x = 0, f = "#ffd000") => { if (spoed) return; knalt = { t, x, f, s: performance.now() }; $("#spreek").textContent = t; };
const spat = (x, y, n, kl, kracht = 1) => { if (!kalm && !spoed) for (let i = 0; i < n; i++) deeltjes.push({ x, y, vx: (Math.random() - .5) * 9 * kracht, vy: -Math.random() * 7 * kracht - 1, t: 30 + Math.random() * 18, r: 3 + Math.random() * 4.5, c: kl[i % kl.length] }); };
const getal = (t, p, f) => spoed || getallen.push({ t, x: klem(p.x - p.kant * 62 * KF, -hw + 40, hw - 40), y: -205 * KF, f, s: performance.now() }); // aan de buitenkant, naast de knal

const witte = new WeakMap(), wit = c => { let o = witte.get(c); if (!o) { o = mk(c.width, c.height); const q = o.getContext("2d"); q.drawImage(c, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = "#fff"; q.fillRect(0, 0, c.width, c.height); witte.set(c, o); } return o; };
const gloed = (x, y, r, kleur, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, kleur); q.addColorStop(1, kleur + "00"); g.save(); g.globalAlpha *= a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
function tekenPop(p, t) {
  const n = p.kant < 0 ? 1 : 0, f = p.slaapt ? 0 : (t / 460 + n * .5 | 0) % 2, k = KF, rust = p.slaapt ? 1 + Math.sin(t / 700) * .02 : 1 + Math.sin(t / 330 + n * 2) * .012, ri = p.kant < 0 ? -1 : 1;
  if (p.look.maatje) { g.save(); g.fillStyle = "#0003"; g.beginPath(); g.ellipse(p.bx, VOET - 14, 38 * k, 7, 0, 0, 7); g.fill(); g.translate(p.bx, VOET - 14 + p.by); g.scale(ri * k * .95, k * .95); g.rotate(p.brot); ITEM[p.look.maatje].d(ri < 0 ? leesbaar(pen(g, 1)) : P, f); g.restore(); }
  g.globalAlpha = p.zicht; g.fillStyle = "#0004"; g.beginPath(); g.ellipse(p.x - (p.slaapt ? ri * 170 * k : 0), VOET + 2, (p.slaapt ? 190 : 78) * k, 10, 0, 0, 7); g.fill();
  const vuur = p.slaapt ? 0 : Math.max(p.laad || 0, p.fel ? .55 : 0); if (vuur) { gloed(p.x, VOET + p.y - 170 * k, (190 + vuur * 110 + Math.sin(t / 70) * 12) * k, "#ffb400", .35 + vuur * .5); for (let i = 0; i < 7; i++) { const q = (t / 620 + i * .37) % 1; P.gr(p.x + (i - 3) * 34 * k, VOET + p.y - q * 230 * k * (.5 + vuur), k * (1 - q) * (.7 + vuur * 1.6) + .01, () => vlam(P, 0, 0, 1)); } }
  g.save(); g.translate(p.x + (p.laad ? Math.sin(t / 18) * 3 * p.laad : 0), VOET + p.y); g.scale(ri, 1); g.rotate(p.rot); g.scale(p.sx, p.sy * rust * (p.plat || 1));
  const c = vechterBeeld(p.look, f, p.mood, ri < 0); g.drawImage(c, -VAK.mx * k, -VAK.my * k, VAK.w * k, VAK.h * k); if (p.flits > t) { g.globalAlpha *= .75; g.drawImage(wit(c), -VAK.mx * k, -VAK.my * k, VAK.w * k, VAK.h * k); }
  if (p.veeg > 0 && p.veeg < 1) { g.globalAlpha = 1 - p.veeg; g.fillStyle = "#fff"; g.beginPath(); g.arc(20 * k, -150 * k, 190 * k, -1.5 + p.veeg * .7, -.2 + p.veeg); g.arc(-14 * k, -140 * k, 180 * k, -.2 + p.veeg, -1.5 + p.veeg * .7, true); g.fill(); } // de haal van een klap
  g.restore(); g.globalAlpha = 1;
  if (p.fel && !p.slaapt) for (const s of [-1, 1]) { const x = p.x + s * 74 * k, y = VOET + p.y - (330 + Math.sin(t / 110 + s) * 8) * k; g.strokeStyle = "#e3170a"; g.lineWidth = 6 * k + 1; g.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(x + a * 5 * k, y + b * 17 * k); g.quadraticCurveTo(x + a * 5 * k, y + b * 5 * k, x + a * 17 * k, y + b * 5 * k); } g.stroke(); }
  if (p.brandt && !p.slaapt) for (const [x, y] of [[-34, -60], [30, -120], [-20, -190]]) P.gr(p.x + x * k * 1.4, VOET + p.y + y * k * 1.4, .8 + Math.sin(t / 70 + x) * .12, () => vlam(P, 0, 0, 1), Math.sin(t / 130 + y) * .2);
  if (p.duizelt && !p.slaapt) for (let i = 0; i < 3; i++) { const a = t / 260 + i * 2.094; ster(P, p.x + Math.cos(a) * 46 * k * 1.4, VOET + p.y - 350 * k + Math.sin(a) * 10, .9); }
  if (p.vast && !p.slaapt) P.gr(p.x, VOET + p.y - 95 * k, k * 1.5, () => { const s = "M-56 -26Q0 -6 56 -26M-58 -8Q0 14 58 -8M-54 12Q0 32 54 12"; P.l(s, INK, 9); P.l(s, "#a55fe0", 5); });
  if (p.slaapt) for (let i = 0; i < 3; i++) { const q = (t / 2400 + i / 3) % 1; g.globalAlpha = 1 - q; P.t("Z", p.x - ri * 250 * k + Math.sin(q * 6) * 6, VOET - 110 * k - q * 70, 18 + q * 20, "#fff", 5); g.globalAlpha = 1; }
}
// de aankondiging van een speciale aanval: een strook met een kop en de naam
function tekenGroot(t) {
  const q = (t - groot.s) / groot.ms; if (q >= 1) { groot = null; return; }
  const ri = groot.kant, op = 1 - (1 - klem(q / .17, 0, 1)) ** 3, af = klem((q - .84) / .16, 0, 1) ** 2, H = Math.min(210, RH * .56), y = VOET - RH * .5 + 6, B = hw + 60, s = 30 * ri;
  g.save(); g.globalAlpha = .72 * (op - af); g.fillStyle = "#140404"; g.fillRect(-hw - 30, VOET - RH - 60, hw * 2 + 60, RH + 130); g.globalAlpha = 1; g.translate(ri * B * 2 * (kalm ? 0 : af + op - 1), 0); if (kalm) g.globalAlpha = op - af;
  const vorm = () => { g.beginPath(); g.moveTo(-B, y - H / 2 + s); g.lineTo(B, y - H / 2 - s); g.lineTo(B, y + H / 2 - s); g.lineTo(-B, y + H / 2 + s); g.closePath(); };
  const kl = g.createLinearGradient(-ri * hw, 0, ri * hw, 0); groot.kleur.forEach((c, i) => kl.addColorStop(i / 2, c)); vorm(); g.fillStyle = kl; g.fill(); g.save(); g.clip();
  g.strokeStyle = "#ffffff66"; g.beginPath(); for (let i = 0; i < 16; i++) { const l = 90 + i * 37 % 120, x = ri * (((t * (1.1 + i % 3 * .4) + i * 131) % (B * 2 + 300)) - B - 150), Y = y - H / 2 + (i + .5) * H / 16 - x / B * s; g.moveTo(x, Y); g.lineTo(x - ri * l, Y + ri * l / B * s); } g.lineWidth = 3.5; g.stroke();
  const m = H * 1.22, x = -ri * (hw * .56 - q * 16); g.translate(x, y + H * .04 - x / B * s); g.scale(ri, 1); g.drawImage(groot.kop, -m / 2, -m / 2, m, m); g.restore();
  vorm(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
  g.translate(ri * hw * .36, y - ri * .36 * hw / B * s); g.rotate(-Math.atan2(s, B)); const z = klem(hw * 1.18 / (Math.max(...groot.regels.map(r => r.length)) * .47), 24, 62), k = 1 + .5 * (1 - klem((q - .1) / .1, 0, 1)); g.scale(k, k);
  groot.regels.forEach((r, i) => { const Y = (i - (groot.regels.length - 1) / 2) * z * .98; P.t(r, 0, Y, z, "#ffd000", 9); P.t(r, 0, Y, z, "#ffd000"); }); g.restore();
}
async function kondigAan(x) {
  if (spoed) return; const l = x.v.look, naam = x.v.speciaal.n, d = naam.split(" "), b = Math.round(230 * k3), c = mk(b, b), q = c.getContext("2d"), k = b / 250;
  let regels = [naam]; if (naam.length > 9 && d.length > 1) { let beste = 99; for (let i = 1; i < d.length; i++) { const r = [d.slice(0, i).join(" "), d.slice(i).join(" ")], m = Math.max(r[0].length, r[1].length); if (m < beste) { beste = m; regels = r; } } }
  q.scale(k, k); q.translate(12, 34); q.translate(112, 220); q.scale(.86, .86); q.translate(-112, -220); const p = pen(q, 1.2); figuur(x.p.kant < 0 ? leesbaar(p) : p, { ...l, maatje: null }, 0, "", true);
  groot = { kop: c, regels, kant: x.p.kant, kleur: DECOR[uiterlijk(l)[8]] || DECOR[0], s: performance.now(), ms: 1050 }; $("#spreek").textContent = naam; sfx("groot"); await rust(980);
}
const lopend = [];
function teken(t) {
  requestAnimationFrame(teken); t = performance.now();
  for (let i = lopend.length - 1; i >= 0; i--) { const a = lopend[i]; let q = Math.min(1, (t - a.s) / a.ms); if (a.houd && !a.houd.los && q > a.houd.q) { a.s = t - a.houd.q * a.ms; q = a.houd.q + Math.sin(t / 38) * .012; } a.fn(q); if (q >= 1) { const j = lopend.indexOf(a); if (j >= 0) lopend.splice(j, 1); a.klaar(); } }
  g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = "#c8190f"; g.fillRect(0, 0, w, h); straal(g, w / 2, h / 2, Math.max(w, h), 22, "#e3170a");
  if (!kamer) kamer = bouwKamer(kamerNr, hw, k3, false);
  const sx = schud > t && !kalm ? Math.sin(t / 14) * 7 * (schud - t) / 260 : 0;
  g.translate(w / 2 + sx, BK + Math.abs(sx) * .4); g.scale(schaal, schaal);
  if (stoot > t && !kalm) { const k = 1 + .055 * (stoot - t) / 260; g.translate(0, VOET * .6); g.scale(k, k); g.translate(0, -VOET * .6); } // even dichterbij bij een harde klap
  const sh = show || nasleep; if (sh) { sh.t = t; if (sh == nasleep) { sh.v = (t - sh.s) / sh.ms; if (sh.v >= 1) { sh.q.plat = 1; nasleep = null; } else sh.S.naPose?.(sh); } }
  const leg = c => g.drawImage(c, -hw - 16, 0, c.width / k3, c.height / k3); leg(kamer.c);
  g.save(); venster(g, hw); g.clip();
  for (const a of kamer.anim) if (a.t != "kaars" || !kamer.voor) animeer(a, t); if (kamer.voor) { leg(kamer.voor); for (const a of kamer.anim) if (a.t == "kaars") animeer(a, t); }
  if (show) show.S.achter?.(show); else if (nasleep) nasleep.S.naAchter?.(nasleep);
  for (const p of [...poppen].sort((a, b) => (a.voor || 0) - (b.voor || 0))) tekenPop(p, t);
  if (show) show.S.voor?.(show); else if (nasleep) nasleep.S.na?.(nasleep);
  if (ring) { const q = (t - ring.s) / 300; if (q >= 1) ring = null; else { g.save(); g.globalAlpha = 1 - q; g.strokeStyle = "#fff"; g.lineWidth = 9 * (1 - q) + 1; g.beginPath(); g.arc(ring.x, VOET + ring.y, ring.r * (.25 + q), 0, 7); for (let i = 0; i < 10; i++) { const a = i * .628 + .3, b = ring.r * (.7 + q * .8); g.moveTo(ring.x + Math.cos(a) * b, VOET + ring.y + Math.sin(a) * b); g.lineTo(ring.x + Math.cos(a) * b * 1.35, VOET + ring.y + Math.sin(a) * b * 1.35); } g.stroke(); g.restore(); } }
  for (const v of vliegt) { g.save(); g.translate(v.x, VOET + v.y); g.rotate(v.rot || 0); g.scale(v.k || 1, v.k || 1); BEELD[v.beeld](t); g.restore(); }
  for (let i = deeltjes.length - 1; i >= 0; i--) { const e = deeltjes[i]; e.x += e.vx; e.y += e.vy; e.vy += .45; if (--e.t < 0) { deeltjes.splice(i, 1); continue; } g.globalAlpha = Math.min(1, e.t / 12); P.o(e.x, VOET + e.y, e.r, e.r, e.c, 1.5); g.globalAlpha = 1; }
  if (groot) tekenGroot(t);
  g.restore();
  if (knalt) { const q = (t - knalt.s) / 900; if (q > 1) knalt = null; else { const z = kalm ? 1 : q < .12 ? q / .12 * 1.15 : 1.15 - Math.min(.15, (q - .12) * 1.5), l = knalt.t.length, m = klem(300 / (l * 17), .8, 1.35); g.globalAlpha = q > .8 ? (1 - q) * 5 : 1; P.gr(klem(knalt.x, -hw + 105, hw - 105), VOET - 340 * KF - 62, z * m, () => { g.save(); g.scale(Math.max(1, l / 6.5), 1); P.s(KNALVORM, knalt.f, 4); g.restore(); const s = l > 6 ? 27 : 33; P.t(knalt.t, 0, 2, s, "#e3170a", 6); P.t(knalt.t, 0, 2, s, "#e3170a"); }, -.08); g.globalAlpha = 1; } }
  for (let i = getallen.length - 1; i >= 0; i--) { const e = getallen[i], q = (t - e.s) / 1100; if (q > 1) { getallen.splice(i, 1); continue; } g.globalAlpha = q > .7 ? (1 - q) / .3 : 1; P.t(e.t, e.x, VOET + e.y - q * 60, 42, e.f, 9); P.t(e.t, e.x, VOET + e.y - q * 60, 42, e.f); g.globalAlpha = 1; }
}
/* tijd: alles wacht op deze twee. Stop je een gevecht, dan gooien we ze weg en gebeurt er niets meer */
let spoed = false; // na herladen halen we een live gevecht zonder animaties in
// houd = { q, los }: blijf op deel q hangen tot los waar is
const tw = (ms, fn = () => { }, houd) => spoed ? (fn(1), Promise.resolve()) : new Promise(klaar => lopend.push({ s: performance.now(), ms, fn, klaar, houd })), rust = ms => tw(ms);
const zacht = q => q < .5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2, tussen = (a, b, q) => a + (b - a) * q;
let klaarMetMikken = null;
function stop() { lopend.length = 0; klaarMetMikken?.(); poppen = []; vliegt = []; deeltjes = []; getallen = []; knalt = show = nasleep = groot = ring = null; spoed = false; scherm = null; paneel.className = ""; }

/* ---------- op tijd tikken ---------- */
const tril = ms => { try { if (!kalm) navigator.vibrate?.(ms); } catch { } };
const stempel = (baan, n, tekst) => { baan.classList.add("r" + n); const e = document.createElement("span"); e.className = "stempel"; e.textContent = tekst; baan.append(e); $("#spreek").textContent = tekst; };
// vangt tikken en de spatiebalk op tot je op() roept. fn krijgt het moment in ms na het begin
function luister(fn) {
  const begin = performance.now();
  const tik = e => { if (e.target.closest?.("#weg,#geluid")) return; const t = (e.timeStamp > begin && e.timeStamp <= performance.now() ? e.timeStamp : performance.now()) - begin; if (t >= 130) fn(t); };
  const toets = e => { if (e.key == " " || e.key == "Enter") { e.preventDefault(); if (!e.repeat) tik(e); } };
  addEventListener("pointerdown", tik, true); addEventListener("keydown", toets, true);
  const op = () => { removeEventListener("pointerdown", tik, true); removeEventListener("keydown", toets, true); if (klaarMetMikken == op) klaarMetMikken = null; };
  return klaarMetMikken = op;
}
/* ms = hoelang het streepje erover doet, raak = wanneer het goed is, ruim/strak = speling in ms. Bij blokken is raak het moment waarop de klap aankomt.
   raak mag ook een lijst zijn (combo): dan tik je voor elk vak één keer en krijg je terug hoeveel er raak waren. beeld = het icoontje boven het streepje */
function mik({ tekst, blok, ms, raak, ruim, strak, beeld }) {
  klaarMetMikken?.(); paneel.className = ""; const reeks = Array.isArray(raak);
  const pc = x => klem(x / ms * 100, 0, 100), vak = (n, m, r, t = "") => `<i class="${n}" style="left:${pc(m - r)}%;width:${pc(m + r) - pc(m - r)}%">${t}</i>`;
  paneel.innerHTML = `<p class="zeg">${esc(tekst)}</p><div class="baan${blok ? " blok" : ""}${reeks ? " reeks" : ""}"><div class="spoor">${reeks ? raak.map((m, i) => vak("top", m, ruim, i + 1)).join("") : vak("goed", raak, ruim) + vak("top", raak, strak)}</div><b><span></span></b></div>`;
  const baan = paneel.querySelector(".baan"), naald = baan.querySelector("b"), vakken = baan.querySelectorAll(".top"); let uitslag = null, nr = 0, goed = 0; if (beeld) naald.firstChild.append(beeld);
  return new Promise(klaar => {
    const oordeel = ok => { if (nr >= raak.length) return; vakken[nr++].classList.add(ok ? "ja" : "nee"); if (ok) { goed++; sfx("tik"); tril(12); } else sfx("mis"); };
    const rond = () => { op(); while (reeks && nr < raak.length) oordeel(false); if (reeks) { uitslag = goed; stempel(baan, goed == 3 ? 2 : goed ? 1 : 0, ["Mis!", "1 raak", "2 raak!", "3 raak!!!"][goed]); } rust(reeks ? 420 : 330).then(() => klaar(uitslag)); };
    const einde = () => { op(); klaar(uitslag || 0); };
    const op = luister(t => {
      if (reeks) { oordeel(Math.abs(t - raak[nr]) <= ruim); if (nr == raak.length) rond(); return; }
      if (uitslag != null) return; const mis = Math.abs(t - raak); uitslag = mis <= strak ? 2 : mis <= ruim ? 1 : 0; naald.style.left = pc(t) + "%"; stempel(baan, uitslag, ["Mis!", "Goed!", "Perfect!"][uitslag]); sfx(uitslag == 2 ? "vol" : uitslag ? "tik" : "mis"); tril([0, 12, 35][uitslag]);
      if (!blok) rond(); else if (t >= raak) einde();
    });
    if (blok) tw(raak).then(() => { if (uitslag != null) einde(); }); // al getikt? Dan valt de klap meteen als hij aankomt
    tw(ms, q => { if (uitslag != null) return; naald.style.left = q * 100 + "%"; if (reeks && nr < raak.length && q * ms > raak[nr] + ruim) { oordeel(false); if (nr == raak.length) rond(); } }).then(() => { if (blok) einde(); else if (!reeks && uitslag == null) { uitslag = 0; stempel(baan, 0, "Te laat!"); sfx("mis"); rond(); } });
  });
}
// Opladen voor je speciale aanval: zo vaak tikken als je kan. grens = hoe vaak voor goed en voor perfect
function laadOp(x, grens) {
  klaarMetMikken?.(); paneel.className = ""; const top = grens[1], ms = 2400;
  paneel.innerHTML = `<p class="zeg">Tik zo snel als je kan!</p><div class="baan stamp"><div class="spoor"><u></u><i class="grens" style="left:${grens[0] / top * 100}%"></i><em>Tik tik tik!</em></div></div>`;
  const baan = paneel.querySelector(".baan"), vol = baan.querySelector("u"), tekst = baan.querySelector("em"); let n = 0, loopt = false, af = false;
  return new Promise(klaar => {
    const einde = () => { if (af) return; af = true; op(); const r = n >= top ? 2 : n >= grens[0] ? 1 : 0; tekst.textContent = ""; stempel(baan, r, ["Lauw...", "Warm!", "Gloeiend heet!"][r]); sfx(r == 2 ? "vol" : r ? "tik" : "mis"); tril([0, 15, 60][r]); rust(420).then(() => { x.p.laad = 0; klaar(r); }); };
    const start = () => { if (loopt) return; loopt = true; tw(ms).then(einde); };
    const op = luister(() => { if (af) return; start(); n++; const q = Math.min(1, n / top); vol.style.width = q * 100 + "%"; x.p.laad = q; tekst.textContent = n; if (ac && G.geluid && ac.state == "running") toon(300 + n * 45, ac.currentTime, .06, .06); if (!kalm) baan.animate?.([{ transform: `translate(${n % 2 ? 4 : -4}px,2px) rotate(${n % 2 ? .6 : -.6}deg)` }, { transform: "none" }], 90); tril(8); if (n >= top) einde(); });
    tw(1500).then(start); // wie niets doet, begint vanzelf
  });
}

/* ---------- het gevecht ---------- */
const zeg = (t, klein) => { paneel.className = ""; paneel.innerHTML = `<p class="zeg${klein ? " klein" : ""}">${esc(t)}</p>`; };
const MIS = ["Oeps!", "Hik!", "Net niet!"], KLAP = ["Knak!", "Boem!", "Pats!", "Beng!"], een = l => l[Math.random() * l.length | 0];
function werkBij(A, B, wie) {
  [[".l", A], [".r", B]].forEach(([s, x]) => {
    const e = stand.querySelector(s), v = x.v, q = v.hp / v.max; e.classList.toggle("beurt", x == wie); e.querySelector("b").textContent = v.naam; e.querySelector("em").textContent = v.hp;
    const i = e.querySelector(".balk i"); i.style.width = e.querySelector(".balk s").style.width = q * 100 + "%"; i.className = q < .25 ? "laag" : q < .5 ? "half" : "";
    const l = e.querySelector(".lampjes"); if (!l.children.length) l.innerHTML = "<i></i>".repeat(LAMPJES); const was = l.querySelectorAll(".aan").length; [...l.children].forEach((o, k) => o.classList.toggle("aan", k < v.lamp)); l.classList.toggle("vol", v.lamp >= LAMPJES); if (v.lamp > was && x.lampjes) sfx(v.lamp >= LAMPJES ? "vol" : "lamp"); x.lampjes = 1;
    e.querySelector(".st").innerHTML = v.hp ? Object.keys(v.st).map(k => `<span>${STATUS[k]}</span>`).join("") : "";
    const p = x.p; p.brandt = !!v.st.brand; p.duizelt = !!v.st.duizelig; p.vast = !!v.st.vast; p.fel = !!v.st.fel; p.zicht = v.st.weg ? .3 : 1; if (!p.slaapt) p.mood = v.st.slaperig ? "dicht" : q < .3 ? "sip" : "";
  });
}
const kies = x => new Promise(klaar => {
  const v = x.v, plaat = { klap: () => icoon("klap", v.look.hand), speciaal: () => icoon(v.speciaal.beeld), combo: () => icoon("combo"), bek: () => icoon("bek"), buddy: () => icoon("sok", v.buddy.id), slok: () => icoon("kop") };
  paneel.className = "zes"; paneel.innerHTML = zetten(v).map((z, k) => `<button class="knop ${k < 2 ? "breed" : "klein"}${k ? "" : " geel"}${z.id == "speciaal" ? z.kan ? " vol" : " laadt" : ""}" data-z="${z.id}" ${z.kan ? "" : "disabled"} ${z.id == "buddy" && v.buddy.id ? `aria-label="${esc(v.buddy.n)}: ${esc(z.sub)}"` : ""}><span class="ic"></span><span class="tx">${esc(z.n)}<small>${esc(z.sub)}</small></span></button>`).join("");
  paneel.querySelector("[data-z=speciaal]").style.setProperty("--vol", v.lamp / LAMPJES * 100 + "%");
  paneel.querySelectorAll("button").forEach(b => { b.firstChild.append(plaat[b.dataset.z]()); b.onclick = () => { sfx("klik"); klaar(b.dataset.z); }; });
  paneel.querySelectorAll(".breed").forEach(b => { const tx = b.lastChild; for (let z = 21; z >= 12; z--) { tx.style.fontSize = z + "px"; if (tx.offsetHeight <= b.clientHeight - 6 && tx.scrollWidth <= tx.clientWidth) break; } }); // lange namen passen altijd
});
// hoe de aanvaller beweegt. Op ms valt de klap.
function aanloop(a, b, zet, ms, houd, tik = 1) {
  const p = a.p, q = b.p, r = p.kant, x0 = thuis(r), sp = a.v.speciaal; p.voor = 1; q.voor = 0; p.bezig = q.bezig = true;
  const hopje = n => -Math.abs(Math.sin(n * Math.PI)) * 16;
  if (zet == "klap") { const x1 = q.x - r * 128 * KF - r * 14; let hop = 0; return tw(ms, t => { if (t < .55) { const u = t / .55; p.x = tussen(x0, x1, zacht(u)); p.y = hopje(u * 3); p.rot = Math.sin(u * 9.4) * .1; if (u * 3 > hop) { hop++; sfx("hop"); } } else if (t < .84) { const u = zacht((t - .55) / .29); p.x = x1; p.y = 0; p.rot = -.34 * u; p.sy = 1 - .06 * u; } else { const u = (t - .84) / .16; p.rot = tussen(-.34, .4, u * u); p.sy = 1; p.veeg = u; } }, houd); }
  if (zet == "combo") { // drie klappen: op .6, .8 en op 1
    const x1 = q.x - r * 124 * KF - r * 10; let hop = 0, nr = 0; return tw(ms, t => {
      if (t < .46) { const u = t / .46; p.x = tussen(x0, x1, zacht(u)); p.y = hopje(u * 3); p.rot = Math.sin(u * 9.4) * .1; if (u * 3 > hop) { hop++; sfx("hop"); } return; }
      const k = t < .6 ? 0 : t < .8 ? 1 : 2, [van, tot] = [[.46, .6], [.6, .8], [.8, 1]][k], u = klem((t - van) / (tot - van), 0, 1), s = k % 2 ? -1 : 1; p.x = x1 + r * k * 5; p.y = k == 1 ? -Math.sin(u * Math.PI) * 26 * KF : 0; p.rot = u < .55 ? -.26 * zacht(u / .55) : tussen(-.26, .34, ((u - .55) / .45) ** 2); p.sx = 1 + .05 * s * u; p.veeg = klem((u - .55) / .45, 0, 1);
      if (k > nr) { nr = k; const ok = tik > (k == 1 ? 1 : 2); sfx(ok ? "raak" : "mis"); if (ok) { q.flits = performance.now() + 80; q.rot = -.09; ring = { x: q.x, y: -190 * KF, r: 60 * KF, s: performance.now() }; spat(q.x, -190 * KF, 5, SPETTER[a.v.soort]); } }
    }, houd);
  }
  if (zet == "speciaal") { // een eigen show per vechter
    const S = SHOW[sp.beeld], z = { S, K: KF, hw, RH, V: VOET, p, q, r, x0, u: 0, v: 0, t: performance.now(), tekenPop: o => tekenPop(o, z.t), get g() { return g; }, get P() { return P; },
      beeld: (n, x, y, k, rot = 0) => { if (k < .02) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); n == "melk" ? spul("melk", 92) : BEELD[n](z.t); g.restore(); }, kip: (x, y, k, f) => { g.save(); g.translate(x, y); g.scale(r * k, k); ITEM.kip.d(P, f ? 1 : 0); g.restore(); } };
    let nr = 0; S.start?.(z); q.mood = "schrik"; if (!spoed) show = z; const cue = [...(S.cue || [])].sort((a, b) => a[0] - b[0]);
    return tw(ms, t => { z.u = t; z.t = performance.now(); while (nr < cue.length && t >= cue[nr][0]) sfx(cue[nr++][1]); S.pose?.(z); }, houd).then(() => { show = null; if (!spoed) { z.s = performance.now(); z.ms = 1000; nasleep = z; } });
  }
  if (zet == "buddy" && a.v.buddy.id) { const bx = p.bx, x1 = q.x - r * 40; let hop = 0; return tw(ms, t => { p.bx = tussen(bx, x1, zacht(t)); p.by = -Math.abs(Math.sin(t * Math.PI * 3)) * 40 - (t > .66 ? Math.sin((t - .66) * 3 * Math.PI) * 60 : 0); p.brot = Math.sin(t * 19) * .15; if (t * 3 > hop) { hop++; sfx("hop"); } }, houd); }
  // de vieze sok
  sfx("gooi"); tw(ms * .5, t => { p.rot = t < .5 ? -.25 * t * 2 : tussen(-.25, .22, (t - .5) * 2); });
  const y1 = -190 * KF, v = { beeld: "sok", x: p.x, y: y1, rot: 0, k: .01 }; vliegt.push(v);
  return tw(ms, t => { const u = klem((t - .22) / .78, 0, 1); v.k = u ? Math.min(1.2, .5 + u * 2) : .01; v.x = tussen(p.x + r * 80 * KF, q.x, u); v.y = y1 - Math.sin(u * Math.PI) * 90; v.rot = r * u * 7; }, houd).then(() => { vliegt = vliegt.filter(o => o != v); });
}
async function terug(a, zet) {
  const p = a.p, x = p.x, x1 = thuis(p.kant), y = p.y, sx = p.sx, bx = p.bx, bx1 = p.kant ? -p.kant * hw * .82 : 0, rot = p.rot, brot = p.brot, ver = Math.abs(x - x1) > 4 || Math.abs(bx - bx1) > 4;
  await tw(ver ? 420 : 160, t => { p.x = tussen(x, x1, zacht(t)); p.y = y * (1 - t) - (ver && zet != "buddy" ? Math.abs(Math.sin(t * Math.PI * 2)) * 14 : 0); p.sx = tussen(sx, 1, t); p.veeg = 0; p.rot = rot * (1 - t); p.bx = tussen(bx, bx1, zacht(t)); p.by = ver && zet == "buddy" ? -Math.abs(Math.sin(t * Math.PI * 2)) * 24 : 0; p.brot = brot * (1 - t); }); p.sx = p.sy = 1; p.y = 0; p.bezig = false;
}
async function auw(p, hard, blok) { // de ander incasseert
  const x1 = thuis(p.kant), kracht = blok ? 8 : hard ? 34 : 20; p.flits = performance.now() + (kalm ? 0 : 90);
  await tw(hard ? 430 : 330, t => { const u = Math.sin(t * Math.PI); p.x = x1 - p.kant * kracht * u; p.rot = -(blok ? .06 : hard ? .3 : .18) * u; p.sy = 1 - (blok ? .1 : .04) * u; p.y = hard && !blok ? -26 * u : 0; }); p.x = x1; p.rot = 0; p.sy = 1; p.y = 0; p.bezig = false;
}
const PRAAT = ["Is dat alles?", "Mijn oma slaat harder.", "Ik ben nog niet eens wakker.", "Kom maar. Ik sta toch al.", "Jij gaat zo liggen.", "Ik heb nog plek voor toetje.", "Zal ik een kussen halen?", "Met één hand. In mijn zak.", "Jij ruimt straks af.", "Ik gaap harder dan jij slaat."];
const SPETTER = { heet: ["#ff7a00", "#ffd000", "#e3170a"], drank: ["#ffd000", "#fff", "#ffb400"], zoet: ["#fff", "#ff9fce", "#fff1d0"], hard: ["#fff", "#ffd000"] };
// Het antwoord van de andere telefoon duurt een paar tellen. Dan hangt de klap in de lucht.
function traagheid(naam, houd) {
  zeg(`${naam} ziet hem aankomen...`); const e = paneel.firstChild, t0 = e.textContent;
  [[2600, "Dit is slow motion."], [5600, "Heel slow motion."]].forEach(([ms, t]) => setTimeout(() => { if (!houd.los && e.isConnected && (e.textContent == t0 || e.textContent == "Dit is slow motion.")) e.textContent = t; }, ms));
}
async function beurt(a, b, A, B, duo) {
  werkBij(A, B, a); const af = beginBeurt(a.v);
  if (af) { werkBij(A, B, a); sfx("brand"); getal("-" + af, a.p, "#ff7a00"); spat(a.p.x, -180 * KF, 12, SPETTER.heet); zeg(`${a.v.naam} brandt nog na`); await rust(800); a.p.brandt = !!a.v.st.brand; }
  // wat de aanvaller kiest en hoe goed die tikt. zaad = het toeval van deze beurt, zodat twee telefoons hetzelfde uitrekenen
  const duizelig = !!a.v.st.duizelig, wegNu = !!b.v.st.weg;
  const vraagZet = async () => {
    if (duo) { zeg(`${a.v.naam}, jij bent!`); await rust(650); } const zet = await kies(a); let tik = 1;
    const s = a.v.truc == "koel" ? 1.35 : 1, rood = duizelig ? "Je bent duizelig. Tik in het rood!" : "Tik in het rood!";
    if (zet == "klap") { const ms = duizelig ? 720 : 1150, raak = ms * (.55 + Math.random() * .25); tik = await mik({ tekst: rood, ms, raak, ruim: 105 * s, strak: 42 * s, beeld: icoon("klap", a.v.look.hand) }); }
    if (zet == "combo") { const ms = duizelig ? 1250 : 1800, w = () => (Math.random() - .5) * .1; tik = await mik({ tekst: duizelig ? "Duizelig! 3x tikken in het rood!" : "3x tikken in het rood!", ms, raak: [.3 + w(), .56 + w(), .82 + w()].map(x => x * ms), ruim: 82 * s, beeld: icoon("combo") }); }
    if (zet == "speciaal") tik = await laadOp(a, duizelig ? [8, 14] : s > 1 ? [5, 10] : [6, 12]);
    return { zet, tik, zaad: nieuwZaad() };
  };
  if (!a.mens) { zeg(`${a.v.naam} denkt na...`); if (!L) await rust(650); }
  let m; if (L) m = await L.volgende(kantVan(a), vraagZet); else if (a.mens) m = await vraagZet(); else { const zet = kiesZet(a.v, b.v, a.kunde); m = { zet, tik: mikt(zet) ? tikVan(a.kunde, duizelig, undefined, zet) : 1, zaad: nieuwZaad() }; }
  if (L) bijgewerkt(); const { zet, tik } = m, gekozen = zetten(a.v).find(z => z.id == zet), kans = toeval(m.zaad); if (L && (!gekozen?.kan || !(Number.isInteger(tik) && tik >= 0 && tik <= maxTik(zet)))) return L.over("kwijt");
  const naam = zet == "buddy" ? a.v.buddy.n : gekozen.n; let blok = 0;

  if (zet == "bek") { // je blaast jezelf op en roept iets
    const p = a.p, tekst = PRAAT[toeval(m.zaad ^ 77)() * PRAAT.length | 0]; zeg(`${a.v.naam}: "${tekst}"`); sfx("bek"); doeZet(a.v, b.v, zet, 1, 0, kans); const v = { beeld: "bek", x: p.x + p.kant * 105 * KF, y: -300 * KF, rot: 0, k: .01 }; vliegt.push(v); b.p.mood = "schrik";
    await tw(950, t => { const u = Math.min(1, t * 5); p.sx = 1 + .16 * u * (1 + .25 * Math.sin(t * 40)); p.sy = 1 + .1 * u; p.rot = Math.sin(t * 44) * .04; v.k = u * (1.25 + Math.sin(t * 40) * .12); v.rot = Math.sin(t * 34) * .1; });
    vliegt = vliegt.filter(o => o != v); werkBij(A, B, a); knal("Op scherp!", p.x); spat(p.x, -200 * KF, 14, SPETTER.heet); await rust(650); await terug(a, zet); return;
  }

  if (zet == "slok" || zet == "buddy" && a.v.buddy.doet == "knuffel") {
    zeg(`${a.v.naam}: ${naam}`); const p = a.p, van = p.bx;
    if (zet == "slok") { const v = { beeld: "kop", x: p.x + p.kant * 70 * KF, y: -150 * KF, rot: 0 }; vliegt.push(v); await tw(420, t => { v.y = tussen(-150, -225, zacht(t)) * KF; v.x = p.x + p.kant * tussen(76, 26, zacht(t)) * KF; v.rot = -p.kant * t * .9; }); sfx("slok"); await tw(480, t => { p.rot = -.14 * Math.sin(t * Math.PI); }); vliegt = vliegt.filter(o => o != v); }
    else await tw(620, t => { p.bx = tussen(van, p.x - p.kant * 60 * KF, zacht(t)); p.by = -Math.abs(Math.sin(t * Math.PI * 2)) * 30; });
    const r = doeZet(a.v, b.v, zet, 1, 0, kans); werkBij(A, B, a); a.p.mood = "blij"; sfx("start"); getal("+" + r.heel, p, "#5fd12a"); spat(p.x, -200 * KF, 14, ["#5fd12a", "#fff", "#ffd000"]); knal(zet == "slok" ? "Aaah!" : "Knuffel!", p.x); await rust(750); await terug(a, zet); return;
  }
  const vb = zet == "speciaal" || zet == "buddy"; if (vb || !a.mens) { zeg(`${a.v.naam}: ${naam}!`); if (zet == "speciaal") await kondigAan(a); else await rust(L ? 300 : a.mens ? 350 : 800); }
  const kanBlok = b.mens && !wegNu, ms = zet == "speciaal" ? 1700 : zet == "combo" ? kanBlok ? 1500 : 1050 : kanBlok ? vb ? 1250 : 1150 : vb ? 850 : 640;
  const vraagBlok = async () => { const s = b.v.truc == "zien" ? 1.35 : 1, k = mik({ tekst: duo ? `${b.v.naam}, blok!` : zet == "combo" ? "Blok de laatste klap!" : "Blok! Tik in het blauw", blok: true, ms: ms + 125 * s, raak: ms, ruim: 125 * s, strak: 50 * s, beeld: zet == "speciaal" ? icoon(a.v.speciaal.beeld) : zet == "combo" ? icoon("combo") : zet == "buddy" ? icoon("sok", a.v.buddy.id) : icoon("klap", a.v.look.hand) }); await aanloop(a, b, zet, ms, null, tik); return { blok: await k }; };
  if (wegNu) await aanloop(a, b, zet, ms, null, tik);
  else if (L) {
    let u; if (b.mens) u = await L.volgende(kantVan(b), vraagBlok);
    else { const houd = { q: .8 }, p = L.volgende(kantVan(b)); traagheid(b.v.naam, houd); [u] = await Promise.all([p.then(x => { houd.los = true; return x; }), aanloop(a, b, zet, ms, houd, tik)]); } // de klap blijft hangen tot we weten of de ander blokt
    bijgewerkt(); blok = [0, 1, 2].includes(u.blok) ? u.blok : 0;
  } else if (b.mens) blok = (await vraagBlok()).blok; else { blok = blokVan(b.kunde); await aanloop(a, b, zet, ms, null, tik); }

  const r = doeZet(a.v, b.v, zet, tik, blok, kans), hard = r.vol || r.schade >= 21, x = b.p.x, kl = zet == "klap" ? SPETTER[a.v.soort] : SPETTER.hard; a.p.bezig = b.p.bezig = true; werkBij(A, B, a);
  if (r.weg) { knal("Ik was er niet bij!", x, "#fff"); sfx("mis"); }
  else {
    knal(blok == 2 ? "Geblokt!" : r.vol ? "Voltreffer!" : zet == "speciaal" ? a.v.speciaal.roep : blok ? "Half geblokt" : tik ? een(KLAP) : een(MIS), x, blok ? "#8fdcff" : r.vol ? "#ff9fce" : "#ffd000");
    sfx(blok == 2 ? "blok" : hard ? "hard" : "raak"); if (!spoed && blok < 2 && r.schade > 6) { ring = { x, y: -190 * KF, r: (hard ? 130 : 80) * KF, s: performance.now() }; if (hard) { stoot = performance.now() + 260; tril(40); } } if (!blok) schud = performance.now() + (hard ? 380 : 220);
    getal("-" + r.schade, b.p, blok ? "#8fdcff" : "#fff"); spat(x, -190 * KF, hard ? 26 : 14, zet == "speciaal" ? ["#ffd000", "#fff", "#ff7a00", "#5cc8f0"] : kl, hard ? 1.3 : 1); if (!blok) b.p.mood = "schrik";
  }
  if (r.heel) getal("+" + r.heel, a.p, "#5fd12a");
  await Promise.all([r.weg ? rust(300) : auw(b.p, hard, blok), rust(180).then(async () => {
    if (r.terug) { await rust(330); a.p.flits = performance.now() + 90; knal("Pak aan!", a.p.x, "#8fdcff"); sfx("terug"); getal("-" + r.terug, a.p, "#8fdcff"); spat(a.p.x, -190 * KF, 10, ["#8fdcff", "#fff"]); const x0 = b.p.x, x1 = x0 + b.p.kant * 40 * KF; await tw(200, t => { b.p.x = tussen(x0, x1, Math.sin(t * Math.PI)); b.p.rot = .3 * Math.sin(t * Math.PI); }); b.p.x = x0; b.p.rot = 0; } // perfect geblokt: meteen een terug
    if (zet == "speciaal") await rust(420); await terug(a, zet);
  })]); a.p.bezig = b.p.bezig = false; werkBij(A, B, a); await rust(320);
}
// Live: links sta altijd jijzelf, op allebei de telefoons.
const kantVan = x => x.mens ? L.kant : 1 - L.kant;
// zijn we na herladen weer bij, dan mogen de animaties weer aan
function bijgewerkt() { if (spoed && L.nr >= L.log.length) spoed = false; }
async function vecht(sa, sb, kunde, live, zwaar) { // kunde leeg = samen op één telefoon, live = het bericht dat dit gevecht begint
  if (!live) sluitLijn(); stop(); if (live) spoed = L.log.length > L.nr; const duo = kunde == null && !live, maak = (s, kant, mens) => ({ v: maakVechter(s), p: pop(s.look, kant), mens, kunde, zwaar, s }), A = maak(sa, 1, true), B = maak(sb, -1, duo);
  vel.hidden = true; $("#titel").hidden = $("#geluid").hidden = true; stand.hidden = false; kamerNr = KAMERS[(live && !L.kant || !live ? sb : sa).wie] ?? KAMER_EIGEN; kamer = null; wakker(duo || live); poppen = [A.p, B.p]; for (const x of [A, B]) x.p.bezig = true;
  werkBij(A, B); zeg(`${A.v.naam} tegen ${B.v.naam}`); sfx("start");
  await Promise.all([A, B].map(x => { const p = x.p, x1 = p.x, b1 = p.bx; return tw(700, t => { p.x = tussen(x1 - p.kant * hw, x1, zacht(t)); p.bx = tussen(b1 - p.kant * hw, b1, zacht(t)); p.y = -Math.abs(Math.sin(t * Math.PI * 4)) * 16; p.rot = Math.sin(t * 12.5) * .09 * (1 - t); }); }));
  for (const x of [A, B]) x.p.bezig = false; if (!duo && !live && B.s.wie == TOM) { zeg("Hij is er toch!"); await rust(1100); } knal("Vecht!"); await rust(850);
  let [a, b] = live ? (toeval(live.zaad)() < .5 ? 0 : 1) == L.kant ? [A, B] : [B, A] : duo && Math.random() < .5 ? [B, A] : [A, B];
  while (true) { await beurt(a, b, A, B, duo); if (b.v.hp <= 0) break; [a, b] = [b, a]; }
  if (spoed && L.log[L.nr] && L.log[L.nr + 1]) return revanche(A, B); // na herladen: deze ronde was al voorbij
  spoed = false;
  // ingekakt
  werkBij(A, B); const p = b.p, x0 = p.x; p.slaapt = true; p.mood = "slaap"; p.zicht = 1; p.bezig = true; paneel.innerHTML = ""; p.voor = 0; a.p.voor = 1;
  sfx("slaap"); await tw(650, t => { const u = t * t; p.rot = -Math.PI / 2 * u; p.x = tussen(x0, x0 * .7 + p.kant * 165 * KF, u); p.y = -62 * KF * u; }); schud = performance.now() + 220; sfx("raak"); knal("Ingekakt!"); await rust(500);
  a.p.mood = "blij"; sfx("buit"); spat(a.p.x, -300 * KF, 40, ["#ffd000", "#e3170a", "#5fd12a", "#5cc8f0", "#fff"], 1.4); (function dans() { tw(420, t => { a.p.y = -Math.sin(t * Math.PI) * 26; a.p.rot = Math.sin(t * Math.PI * 2) * .1; }).then(dans); })(); a.p.bezig = true;
  await rust(700); if (live) eindeLive(a, b, A, B); else einde(a, b, A, B, duo);
}
function einde(a, b, A, B, duo) {
  const knop = (id, t, kl = "") => `<button class="knop ${kl}" id="${id}">${t}</button>`; paneel.className = "";
  if (duo) { paneel.innerHTML = `<p class="zeg">${esc(a.v.naam)} wint. ${esc(b.v.naam)} is ingekakt.</p><div class="vier">${knop("e-weer", "Revanche!", "geel")}${knop("e-kies", "Anderen")}</div>`; $("#e-weer").onclick = () => vecht(A.s, B.s); $("#e-kies").onclick = () => kiesTwee(); return; }
  const won = a == A, u = A.s.ik && SLEUTEL_OK.test(A.s.sleutel) ? meldUitslag({ id: nieuwToken(), a: A.s.sleutel, an: A.s.naam, b: B.s.sleutel, zwaar: B.zwaar, won, live: false }) : null;
  paneel.innerHTML = `<p class="zeg">${won ? `${esc(b.v.naam)} is ingekakt. Jij niet.` : `Je bent ingekakt. ${esc(a.v.naam)} niet.`}${puntenTekst(u)}</p><div class="vier">${knop("e-weer", won ? "Nog een keer" : "Revanche!", won ? "" : "geel")}${knop("e-lijst", "Iemand anders", won ? "geel" : "")}</div>`;
  $("#e-weer").onclick = () => tegen(A.s, B.s); $("#e-lijst").onclick = () => toonRang(A.s);
}

/* ---------- op twee telefoons ---------- */
let L = null, wachtslot = null; // L = de lijn met de andere telefoon
const opLink = LIVE_URL && /^[a-z]{5}$/.test(new URLSearchParams(location.search).get("k") || "") ? new URLSearchParams(location.search).get("k") : null;
const kaal = location.href.split(/[?#]/)[0], adres = k => { try { history.replaceState(null, "", k ? kaal + "?k=" + k : kaal); } catch { } };
// het scherm blijft aan tijdens een gevecht met zijn tweeën
async function wakker(aan) { try { if (aan) wachtslot ??= await navigator.wakeLock?.request("screen"); else { wachtslot?.release(); wachtslot = null; } } catch { } }
document.addEventListener("visibilitychange", () => { if (!document.hidden && wachtslot) { wachtslot = null; wakker(true); } }); // de telefoon laat het slot los zodra je even weggaat
function sluitLijn(zeg) { if (L) { L.sluit(zeg); L = null; delete G.live; bewaar(); adres(); } }
let zeiNet = null; // wat er stond voordat de verbinding haperde
const zegKlein = t => { const e = paneel.querySelector(".zeg"); if (e && !paneel.querySelector(".baan,[data-z]")) { zeiNet ??= e.textContent; e.textContent = t; } };
const ander = () => L?.log[1 - L.kant]?.naam || "De ander";
function lijn(o) {
  sluitLijn(); L = maakLijn(o, { stil: s => { if (L.log[1] && s > 24) zegKlein(`${ander()} denkt wel heel lang na...`); }, storing: () => zegKlein("Even geen verbinding..."), hersteld: () => { if (zeiNet) { const e = paneel.querySelector(".zeg"); if (e?.textContent == "Even geen verbinding...") e.textContent = zeiNet; zeiNet = null; } }, over: reden => klaarLive(reden == "weg" ? `${ander()} is ervandoor.` : "De verbinding is kwijt.") });
  G.live = { kamer: o.kamer, token: o.token, kant: o.kant }; bewaar(); adres(o.kamer); return L;
}
// een bericht op een leeg toneel, met één of twee knoppen
function bericht(t, knoppen, poppetjes) {
  stop(); vel.hidden = stand.hidden = true; $("#titel").hidden = $("#geluid").hidden = false; kamerNr = KAMER_EIGEN; kamer = null; poppen = poppetjes || (mijzelf ? [pop(mijzelf.look, 0)] : []);
  paneel.innerHTML = `<p class="zeg">${esc(t)}</p><div class="vier">${knoppen.map(([n, , kl], k) => `<button class="knop ${kl || ""}" data-b="${k}">${n}</button>`).join("")}</div>`; paneel.querySelectorAll("[data-b]").forEach(e => e.onclick = () => { sfx("klik"); knoppen[e.dataset.b][1](e); });
}
const klaarLive = t => { sluitLijn(); bericht(t, [["Verder", begin, "geel"]]); };
// wat er van een andere telefoon komt, controleren we voordat we het gebruiken
function uitBericht(m) {
  const wie = m?.look?.wie; if (!m || m.v !== LIVE_VERSIE || !(PERSONEN[wie] || wie === ZELF)) return null;
  const e = Array.isArray(m.look.eigen) ? m.look.eigen : [], eigen = SLEUTELS.map((s, k) => klem(e[k] | 0, 0, OPTIES[s].length - 1));
  return { sleutel: wie === ZELF ? "eigen " + (m.id | 0) : "kaart " + wie, telt: m.ik === 1, wie, look: netjes({ ...m.look, eigen }), naam: PERSONEN[wie]?.n || String(m.naam || "Onbekend").slice(0, 14) };
}
const hallo = s => ({ v: LIVE_VERSIE, naam: s.naam, look: s.look, id: s.id, ik: s.ik ? 1 : 0, zaad: nieuwZaad() });
async function daagUit(s) {
  bericht("Ring klaarzetten...", [["Terug", begin]], [pop(s.look, 0)]); const token = nieuwToken(), m = hallo(s), hier = paneel.firstChild;
  const a = await probeer({ actie: "maak", token, bericht: m }); if (!hier.isConnected) return; // je bent al ergens anders heen
  if (!a?.ok) return bericht("Dat lukte niet. Heb je internet?", [["Nog eens", () => daagUit(s), "geel"], ["Terug", begin]], [pop(s.look, 0)]);
  lijn({ kamer: a.kamer, token, kant: 0 }).log[0] = m; wachtkamer(s);
}
async function wachtkamer(s) {
  const l = L, link = kaal + "?k=" + l.kamer, tekst = `${s.naam} daagt je uit! Wie inkakt, verliest.\n${link}`; // de link in de tekst zelf: als los veld laten sommige apps hem weg
  bericht("Stuur de link naar je tegenstander", [["Deel de link", async e => {
    if (navigator.share) { try { await navigator.share({ text: tekst }); return; } catch (f) { if (f.name == "AbortError") return; } }
    try { await navigator.clipboard.writeText(tekst); e.textContent = "Gekopieerd!"; } catch { prompt("Kopieer deze link:", link); }
  }, "geel"], ["Stoppen", begin]], [pop(s.look, 0)]);
  await l.wacht(1); if (l == L) startLive();
}
// iemand opent een link: jij was hier al, of je wordt uitgedaagd
async function open(k) {
  bericht("Even kijken wie dat is...", [["Terug", () => { adres(); begin(); }]]); const hier = paneel.firstChild, mijn = G.live?.kamer == k ? { ...G.live } : null;
  if (mijn) try {
    lijn(mijn); await L.herstel(); if (!hier.isConnected) return; const s = uitBericht(L.log[L.kant]); if (!s) throw Error("kamer"); return L.log[1] ? startLive() : wachtkamer(s);
  } catch (f) { if (!hier.isConnected) return; if (f.message != "kamer" && f.message != "gegevens") { L.dicht = true; L = null; return bericht("Dat lukte niet. Heb je internet?", [["Nog eens", () => open(k), "geel"], ["Terug", begin]]); } return klaarLive("Dit gevecht is voorbij."); }
  const a = await probeer({ actie: "kijk", kamer: k }); if (!hier.isConnected) return;
  const terug = ["Terug", () => { adres(); begin(); }]; if (!a) return bericht("Dat lukte niet. Heb je internet?", [["Nog eens", () => open(k), "geel"], terug]);
  if (!a.ok) return bericht("Dit gevecht is voorbij.", [terug]); if (a.bezet) return bericht("Dit gevecht is al bezig.", [terug]);
  const s = uitBericht(a.bericht); if (!s) return bericht("Ververs allebei even de pagina.", [["Ververs", () => location.reload(), "geel"], terug]);
  bericht(`${s.naam} daagt je uit!`, [mijzelf ? ["Kom maar op!", () => doeMee(k, mijzelf, a.bericht), "geel"] : ["Kies je vechter", () => kiesEen("Kies je vechter", x => doeMee(k, x, a.bericht), () => open(k)), "geel"], terug], [pop(s.look, 0)]);
}
async function doeMee(k, s, van) {
  bericht("Daar gaan we...", [["Terug", begin]], [pop(s.look, 0)]); const token = nieuwToken(), m = hallo(s), hier = paneel.firstChild, a = await probeer({ actie: "mee", kamer: k, token, bericht: m }); if (!hier.isConnected) return;
  if (!a?.ok) return bericht(a?.fout == "bezet" ? "Iemand was je voor." : a ? "Dit gevecht is voorbij." : "Dat lukte niet. Heb je internet?", [...(a ? [] : [["Nog eens", () => doeMee(k, s, van), "geel"]]), ["Terug", () => { adres(); begin(); }]]);
  lijn({ kamer: k, token, kant: 1 }); L.log[0] = van; L.log[1] = m; startLive();
}
function startLive() {
  const ik = uitBericht(L.log[L.kant]), jij = uitBericht(L.log[1 - L.kant]); if (!ik || !jij) return klaarLive("Ververs allebei even de pagina."); L.nr = 2; haalStand(); vecht(ik, jij, null, L.log[0]);
}
function eindeLive(a, b, A, B) {
  paneel.className = ""; const l = L, mijn = l.nr + l.kant, t = a == A ? `${b.v.naam} is ingekakt. Jij niet.` : `Je bent ingekakt. ${a.v.naam} niet.`;
  const weer = async () => { if (!l.log[mijn]) l.stuur(mijn, { weer: 1, zaad: nieuwZaad() }); zeg(`Wachten op ${B.v.naam}...`); await l.wacht(l.nr + 1 - l.kant); if (l == L) revanche(A, B); };
  const [x, y] = l.kant ? [B, A] : [A, B], u = x.s.telt && y.s.telt && x.s.sleutel != y.s.sleutel && SLEUTEL_OK.test(x.s.sleutel) && SLEUTEL_OK.test(y.s.sleutel) ? meldUitslag({ id: l.kamer + l.nr, a: x.s.sleutel, an: x.s.naam, b: y.s.sleutel, bn: y.s.naam, won: a == x, live: true }, l.kant) : null; // alleen als je allebei met je eigen vechter speelt
  if (l.log[mijn]) return weer();
  paneel.innerHTML = `<p class="zeg">${esc(t)}${puntenTekst(u)}</p><div class="vier"><button class="knop geel" id="e-weer">Revanche!</button><button class="knop" id="e-stop">Stoppen</button></div>`; $("#e-weer").onclick = () => { sfx("klik"); weer(); }; $("#e-stop").onclick = begin;
}
const revanche = (A, B) => { const m = L.log[L.nr]; L.nr += 2; vecht(A.s, B.s, null, m); };

/* ---------- schermen ---------- */
// tegen de computer, die speelt voor de ander
const tegen = (ik, s) => { const zwaar = zwaarte(s, nuStand()); haalStand(); vecht(ik, s, kundeVan(zwaar), null, zwaar); };
function kop(s, b) { // kop en schouders, voor de lijsten
  const c = mk(b, b), q = c.getContext("2d"), k = b / 250, [m, n, o] = DECOR[uiterlijk(s.look)[8]] || DECOR[0], r = q.createRadialGradient(b / 2, b / 2, 0, b / 2, b / 2, b * .7); r.addColorStop(0, m); r.addColorStop(.5, n); r.addColorStop(1, o); q.fillStyle = r; q.fillRect(0, 0, b, b); straal(q, b / 2, b / 2, b, 18, "#ffffff22");
  q.scale(k, k); q.translate(12, 34); q.translate(112, 220); q.scale(.86, .86); q.translate(-112, -220); figuur(pen(q, 1.2), { ...s.look, maatje: null }, 0, "", true); return c;
}
const lijst = (titel, inhoud) => { vel.innerHTML = `<div><header><h2>${titel}</h2><button class="knop" id="v-terug">Terug</button></header>${inhoud}</div>`; vel.hidden = false; vel.scrollTop = 0; $("#v-terug").onclick = () => { sfx("klik"); begin(); }; };
// De ranglijst is ook de plek waar je kiest tegen wie je vecht. Bovenaan staat de beste, onderaan wie nog niet gevochten heeft
function toonRang(ik) {
  if (!ik || ik.ik) ik = mijzelf || ik; scherm = () => toonRang(ik); const st = nuStand(), p = s => st[s.sleutel], mijn = p(ik)?.[0] ?? PUNTEN_START;
  const l = [...allen].sort((a, b) => !p(a) - !p(b) || (p(a) ? p(b)[0] - p(a)[0] : (b.sleutel == ik.sleutel) - (a.sleutel == ik.sleutel) || b.kracht - a.kracht));
  lijst("Wie durf je aan?", (ik.ik ? "" : `<p class="tip">Punten verdien je met <a href="index.html">je eigen vechter</a>.</p>`) + l.map((s, k) => {
    const r = p(s), n = r ? plek(st, s.sleutel) : 0, zelf = s.sleutel == ik.sleutel;
    return `<div class="trede${zelf ? " nu" : ""}"><div data-kop="${k}">${n ? `<i class="plek p${n}">${n}</i>` : ""}</div><div><b>${esc(s.naam)}</b><span>${r ? `${r[0]} punten` : s.wie == TOM ? "als hij komt" : "nog niet gevochten"}</span></div>${zelf ? `<em>${ik.ik ? "jij" : "je vechter"}</em>` : `<button class="knop${n == 1 ? " geel" : ""}" data-tegen="${k}" aria-label="Vecht tegen ${esc(s.naam)}">Vecht!${ik.ik ? `<small>+${puntenErbij(mijn, zwaarte(s, st), true)}</small>` : ""}</button>`}</div>`;
  }).join(""));
  vel.querySelectorAll("[data-kop]").forEach(e => e.prepend(kop(l[e.dataset.kop], 150))); vel.querySelectorAll("[data-tegen]").forEach(e => e.onclick = () => tegen(ik, l[e.dataset.tegen]));
}
const kaarten = een => `<div class="kaarten">${allen.map((s, k) => `<button class="kaart" data-k="${k}" ${s == een ? "disabled" : ""}><span></span>${esc(s.naam)}</button>`).join("")}</div>`;
function kiesTwee(een) {
  if (een) een = allen.find(s => s.sleutel == een.sleutel) || een; scherm = () => kiesTwee(een);
  lijst(een ? "Speler 2" : "Speler 1", kaarten(een));
  vel.querySelectorAll(".kaart").forEach(e => { const s = allen[e.dataset.k]; e.firstChild.append(kop(s, 210)); e.onclick = () => { sfx("klik"); een ? vecht(een, s) : kiesTwee(s); }; }); if (een) $("#v-terug").onclick = () => kiesTwee();
}
function kiesEen(titel, dan, terug) {
  scherm = () => kiesEen(titel, dan, terug);
  lijst(titel, kaarten()); vel.querySelectorAll(".kaart").forEach(e => { const s = allen[e.dataset.k]; e.firstChild.append(kop(s, 210)); e.onclick = () => { sfx("klik"); dan(s); }; }); if (terug) $("#v-terug").onclick = terug;
}
function begin() {
  sluitLijn(true); stop(); wakker(false); scherm = begin; vel.hidden = stand.hidden = true; $("#titel").hidden = $("#geluid").hidden = false; kamerNr = KAMER_EIGEN; kamer = null;
  poppen = mijzelf ? [pop(mijzelf.look, 0)] : [pop(allen[0].look, 1), pop(allen[6].look, -1)];
  const n = mijzelf ? plek(nuStand(), mijzelf.sleutel) : 0; paneel.className = "twee"; paneel.innerHTML = `<button class="knop geel groot" id="b-alleen">Vecht!<small>${n ? `je staat op plek ${n}` : "tegen wie je wil"}</small></button>${LIVE_URL ? `<div class="vier"><button class="knop" id="b-duo">Samen<small>op één telefoon</small></button><button class="knop" id="b-live">Uitdagen<small>ieder op een eigen telefoon</small></button></div>` : `<button class="knop groot" id="b-duo">Samen op één telefoon</button>`}`;
  $("#b-alleen").onclick = () => { sfx("klik"); mijzelf ? toonRang(mijzelf) : kiesEen("Kies je vechter", toonRang); }; $("#b-duo").onclick = () => { sfx("klik"); kiesTwee(); }; if (LIVE_URL) $("#b-live").onclick = () => { sfx("klik"); mijzelf ? daagUit(mijzelf) : kiesEen("Kies je vechter", daagUit); };
}
$("#weg").onclick = () => { if (L && !L.dicht && !confirm("Stoppen? Dan is het gevecht ook voor de ander voorbij.")) return; sfx("klik"); begin(); };
addEventListener("resize", maat); maat(); opLink ? open(opLink) : begin(); haalKast(); haalStand(); requestAnimationFrame(teken); document.fonts?.ready.then(() => beelden.clear());
}
