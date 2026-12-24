/* Het spel zelf: spelverloop, wereld, geluid, kledingkast, menukaart, scorebord en tafelmodus. */
{
const $ = s => document.querySelector(s), esc = t => String(t).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const paneel = $("#paneel"), vel = $("#vel"), kalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wissel = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const klem = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- opslag (blijft op dit apparaat) ---------- */
const SLEUTEL = "niet-inkakken-2", ZELF = 15;
const VERS = () => ({ naam: "", id: Math.random() * 65535 | 0, look: { wie: null, eigen: [0, 0, 0, 0, 0, 0, 1, 6, 0, 0], hoofd: null, gezicht: null, lijf: null, hand: null, maatje: null }, bezit: [...BEZIT_START], rondes: 0, best: { i: -1, p: 0 }, menu: [], vrienden: [], tafel: [], geluid: true, run: null });
let S = VERS(); try { const n = JSON.parse(localStorage.getItem(SLEUTEL)); if (n) Object.assign(S, n); else { const o = JSON.parse(localStorage.getItem("niet-inkakken-1")); if (o) for (const k of ["naam", "id", "bezit", "rondes", "best", "menu", "tafel", "geluid"]) if (o[k] != null) S[k] = o[k]; } } catch { }
let meld = () => { }; // wordt het doorsturen naar het live scorebord, zie onder
let kiest = false; // zolang je nog kunt wisselen, gaat er niets naar het live scorebord
let gewist = false; // na wisAlles() schrijft niets meer iets terug
const bewaar = () => { if (gewist) return; S.ver = Math.max(S.ver, S.best.i, S.run ? S.run.i : -1); try { localStorage.setItem(SLEUTEL, JSON.stringify(S)); } catch { } if (!kiest) meld(); };
// tot versie 3 was 01:00 het einde (toen opgeslagen als 16)
if (!S.v) { S.v = 3; S.best.i = Math.min(15, S.best.i); S.vrienden.forEach(v => v.i = Math.min(15, v.i)); }
S.ver ??= Math.max(-1, ...S.menu.map(u => UREN.findIndex(h => h.u == u))); // hoe ver je ooit kwam: die kamers mag je als achtergrond kiezen
if (!S.bling) S.bling = level({ bezit: S.bezit, p: S.best.p }); // hoeveel BLING-sterren je al hebt zien schitteren
bewaar();
const uurNaam = i => i < 0 ? "09:59" : UREN[Math.min(i, UREN.length - 1)].u;
const heet = v => PERSONEN[v.look.wie]?.n || v.naam || "Onbekend", echt = v => PERSONEN[v.look.wie]?.e || "";
const VASTE = [...PERSONEN.keys()].filter(k => !PERSONEN[k].gast); // wie er echt bij is, dus zonder de gast
const ik = () => ({ id: S.id, naam: S.naam, look: S.look, i: S.best.i, p: S.best.p, bezit: S.bezit, ik: 1 });
// geheime items tellen pas mee in "van de zoveel" als je ze hebt
const telt = l => ITEMS.filter(x => !x.geheim || (l || []).includes(x.id)).length;
const LVK = ["", "#b9c4d4", "#d98b4a", "#5cc8f0", "#ffd000", "#ff7a00", "#ef5fa7"]; // randkleur per level

/* ---------- uitdaagcode: personage, spullen, score en verzameling in één reeks letters ----------
   Een gedeelde link bevat de codes van iedereen op jouw scorebord, met jou vooraan. Zo reist de hele stand mee. */
const B32 = "abcdefghijklmnopqrstuvwxyz234567";
const pakIn = b => { let o = "", v = 0, n = 0; for (const x of b) { v = v << 8 | x; n += 8; while (n > 4) { o += B32[v >> (n -= 5) & 31]; } v &= 255; } return n ? o + B32[v << (5 - n) & 31] : o; };
const pakUit = s => { const o = []; let v = 0, n = 0; for (const c of s) { const k = B32.indexOf(c); if (k < 0) return null; v = (v << 5 | k) & 0xffff; n += 5; if (n > 7) o.push(v >> (n -= 8) & 255); } return o; };
const som = b => b.reduce((a, x) => (a * 31 + x) & 255, 11);
// HEB = bytes voor de verzameling (96 items). Codes van vóór de nacht hebben er 8 en missen de 128 bij het uur
const HEB = 12;
// heb je gouden items, dan staat de 64 bij het uur aan en volgen er nog eens HEB bytes voor het goud; een gouden item dat je draagt, telt 128 extra
function maakCode(v) {
  const l = v.look, wie = l.wie ?? ZELF, e = wie == ZELF ? l.eigen : Array(10).fill(0), decor = isDecor(l.decor) ? l.decor : 0, naam = wie == ZELF ? [...new TextEncoder().encode((v.naam || "Onbekend").slice(0, 14))].slice(0, 20) : [], heb = Array(HEB).fill(0), au = Array(HEB).fill(0), rijk = aantalGoud(v.bezit) > 0;
  for (const id of v.bezit || []) { const x = ITEM[id], i = x?.i; if (i < HEB * 8) (x.goud ? au : heb)[i >> 3] |= 1 << (i & 7); }
  const b = [v.id >> 8, v.id & 255, wie, ...[0, 2, 4, 6, 8].map(k => e[k] << 4 | e[k + 1] || (k ? 0 : decor)), ...SLOTS.map(([s]) => l[s] ? ITEM[l[s]].i + 1 | (ITEM[l[s]].goud ? 128 : 0) : 0), v.p >> 8 & 255, v.p & 255, v.i + 1 | (rijk ? 192 : 128), ...heb, ...(rijk ? au : []), ...naam];
  return pakIn([som(b), ...b]);
}
function leesCode(t) {
  const b = pakUit(t); if (!b || b.length < 25) return null; const [c, ...r] = b, nieuw = r[15] > 127, rijk = nieuw && r[15] & 64, heb = nieuw ? HEB : 8, eind = 16 + heb * (rijk ? 2 : 1), uur = r[15] & (nieuw ? 63 : 127); if (som(r) != c || (r[2] != ZELF && !PERSONEN[r[2]]) || uur > UREN.length + 1 || r.length < eind) return null;
  const look = { wie: r[2], eigen: r.slice(3, 8).flatMap(x => [x >> 4, x & 15]).map((x, k) => Math.min(x, OPTIES[SLEUTELS[k]].length - 1)) }; SLOTS.forEach(([s], k) => { const x = ITEMS[(r[8 + k] & 127) - 1], id = x && (r[8 + k] > 127 ? "g-" : "") + x.id; look[s] = x?.s == s && ITEM[id] ? id : null; });
  if (r[2] != ZELF) { look.decor = isDecor(r[3]) ? r[3] : null; look.eigen.fill(0); } // een vaste vechter heeft geen eigen uiterlijk, daar past de achtergrond
  const lijst = (van, bij) => ITEMS.filter((_, i) => i < heb * 8 && r[van + (i >> 3)] >> (i & 7) & 1).map(x => bij + x.id).filter(id => ITEM[id]);
  return { id: r[0] << 8 | r[1], look, p: r[13] << 8 | r[14], i: nieuw ? uur - 1 : Math.min(15, uur - 1), bezit: [...lijst(16, ""), ...(rijk ? lijst(16 + heb, "g-") : [])], naam: new TextDecoder().decode(new Uint8Array(r.slice(eind))).replace(/[\u0000-\u001f\ufffd]/g, "").trim().slice(0, 14) };
}
// voegt alle scores uit een link of code toe; een oudere stand overschrijft nooit een nieuwere
function voegToe(t) {
  const l = (String(t).toLowerCase().match(/[a-z2-7]{40,}/g) || []).map(leesCode).filter(Boolean); if (!l.length) return { fout: "Die link klopt niet. Plak de hele link." };
  const van = l[0].id == S.id ? null : l[0]; let n = 0;
  l.forEach((v, k) => { if (v.id == S.id) return; const j = S.vrienden.findIndex(x => x.id == v.id), o = S.vrienden[j]; if (!o) { S.vrienden.push(v); n++; } else { const m = (o.bezit || []).length; if (v.p > o.p || v.bezit.length > m) { S.vrienden[j] = v; n++; } else if (!k && v.p == o.p && v.bezit.length == m) S.vrienden[j] = v; } });
  S.vrienden = S.vrienden.slice(-30); const buit = S.vrienden.length ? geef("kabouter") : null; bewaar(); return { v: van, n, buit };
}

/* ---------- live scorebord: een Google-script bewaart van iedereen de laatste stand ----------
   Het spel wacht hier nooit op. Zonder verbinding speel je gewoon door en gaat de stand later mee. */
const LIVE = /^https?:/.test(SCORE_URL) && !/claude/.test(location.hostname);
// testen: op de Claude-pagina en op je eigen computer mag je altijd van vechter wisselen, online (GitHub) nooit
const PROEF = !LIVE && /claude|^localhost$|^127\.0\.0\.1$|^$/.test(location.hostname);
let contact = "", wacht = 0, gestuurd = "", bezig = false, laatst = 0;
const nieuweSleutel = () => "s" + [...crypto.getRandomValues(new Uint8Array(20))].map(x => B32[x & 31]).join("");
const bericht1 = (look = S.look) => ({ actie: "bewaar", sleutel: S.sleutel, id: S.id, naam: heet({ look, naam: S.naam }), punten: S.best.p, items: aantalItems(S.bezit), uur: S.best.i < 0 ? "" : S.best.i >= UREN.length ? "10:00 (klaar)" : uurNaam(S.best.i), code: maakCode({ ...ik(), look }),
  stand: JSON.stringify({ id: S.id, naam: S.naam, look, bezit: S.bezit, rondes: S.rondes, best: S.best, menu: S.menu, run: S.run, ver: S.ver, v: S.v }) });
async function roep(body) { const stop = new AbortController(), t = setTimeout(() => stop.abort(), 15000); try { const a = await fetch(SCORE_URL, { method: "POST", body: JSON.stringify(body), signal: stop.signal }); return await a.json(); } finally { clearTimeout(t); } } // platte tekst, zodat Google hem zonder omweg aanneemt
// zet de lijst van het script op het bord; wie uit de Sheet is gehaald, verdwijnt ook hier
function opBord(lijst) {
  const oud = JSON.stringify(S.vrienden), l = lijst.map(leesCode).filter(v => v && v.id != S.id); S.vrienden = [...S.vrienden.filter(v => !v.live && !l.some(x => x.id == v.id)), ...l.map(v => ({ ...v, live: 1 }))].slice(-60);
  if (l.length && S.look.wie != null) geef("kabouter"); bewaar(); contact = "ok"; if ($("#menukaart") && oud != JSON.stringify(S.vrienden)) vulMakers(); if (!$("#livebord")) return; if (oud == JSON.stringify(S.vrienden)) $("#livebord").textContent = LIVETEKST(); else ververs();
}
async function stuur() {
  if (!LIVE || bezig || kiest || !S.vast) return; const b = bericht1(), merk = b.code + b.stand; if (merk == gestuurd) return; bezig = true;
  try { const a = await roep(b); if (a.ok) { gestuurd = merk; opBord(a.lijst); } else if (a.fout == "bezet") { S.id = Math.random() * 65535 | 0; bewaar(); } else if (a.fout == "onbekend") losgelaten(); else contact = "fout"; } catch { contact = "fout"; clearTimeout(wacht); wacht = setTimeout(stuur, 30000); } bezig = false; if (contact == "ok") meld();
}
// de rij is uit de Sheet gehaald: speel gerust door, maar je mag opnieuw kiezen
function losgelaten() { S.vast = 0; S.los = 1; S.sleutel = nieuweSleutel(); gestuurd = ""; bewaar(); }
// voegt de bewaarde stand samen met wat hier staat: je raakt nooit items of punten kwijt
function samen(o, inlog) {
  S.bezit = [...new Set([...S.bezit, ...(o.bezit || [])])].filter(id => ITEM[id]); S.menu = [...new Set([...S.menu, ...(o.menu || [])])]; S.ver = Math.max(S.ver, o.ver ?? -1); if (o.best?.p > S.best.p) S.best = o.best;
  if (inlog) { S.id = o.id; S.naam = o.naam || ""; Object.assign(S.look, o.look); S.run = o.run || S.run; } else if (!S.run && !R && o.run && (o.rondes || 0) >= S.rondes) S.run = o.run; S.rondes = Math.max(S.rondes, o.rondes || 0);
}
async function haal() {
  if (!LIVE) return; laatst = Date.now(); const vast = S.vast; try { const a = await roep({ actie: "haal", sleutel: S.sleutel }); if (!a.ok) throw 0; if (a.eigen) samen(JSON.parse(a.eigen)); else if (vast) losgelaten(); opBord(a.lijst); if (!R && vel.hidden) { begin(); meldPrijs(); } } catch { contact = "fout"; if ($("#livebord")) $("#livebord").textContent = LIVETEKST(); }
}
// zet een vechter op jouw naam; geeft "" terug als het lukt, en anders wat er misging
async function zetVast(look, pin) {
  for (let n = 0; n < 4; n++) { let a; try { a = await roep({ ...bericht1(look), actie: "kies", pin }); } catch { return "lijn"; }
    if (a.fout == "bezet") { S.id = Math.random() * 65535 | 0; continue; } if (a.lijst && !a.ok) opBord(a.lijst); if (!a.ok) return a.fout || "lijn";
    S.look = look; S.vast = 1; S.los = 0; S.sleutel = a.sleutel; if (a.eigen) samen(JSON.parse(a.eigen), true); opBord(a.lijst); return ""; } return "lijn";
}
const LIVETEKST = () => contact == "ok" ? "Live: iedereen ziet dezelfde stand." : contact == "fout" ? "Geen verbinding. Dit is de laatste stand die we hebben." : "Stand ophalen...";

/* ---------- geluid: Kerstswing, voor elk deel van de dag een eigen loop (zie muziek/LEESMIJ.md) ---------- */
let ac, uit;
function toon(f, t, d, v = .08, type = "square", naar) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (naar) o.frequency.exponentialRampToValueAtTime(naar, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(uit); o.start(t); o.stop(t + d); }
// een korte ruis door een filter dat van f naar naar schuift: goed voor alles wat nat is
let ruisBron; function ruis(t, d, v, f, naar) { if (!ruisBron) { ruisBron = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const b = ruisBron.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; } const o = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); o.buffer = ruisBron; o.loop = true; q.type = "lowpass"; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(naar, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(q).connect(g).connect(uit); o.start(t); o.stop(t + d); }
// Alles loopt op 120 tellen per minuut, in maten van vier. slag0 = de eerste tel, op de klok van het geluid.
const TEL = .5, MAAT = 4 * TEL, TITEL = "00-titel", SLOT = "08-welterusten", STORING = "09-stroomstoring", MUZIEKVOL = .14;
const BAND = [[0, "01-koffie"], [4, "02-borrel"], [8, "03-kerstswing"], [12, "04-kerstdisco"], [16, "05-polonaise"], [20, "06-vroege-vogels"], [22, "07-ontbijt"]];
const bandVan = i => BAND.findLast(([u]) => i >= u)[1], lengteVan = naam => naam == TITEL || naam == STORING ? 16 : naam == SLOT ? 5 : 32;
// band = wat er nu speelt, dim = het volume van de muziek apart, klanken = wat er geladen is
let slag0 = 0, dim, stroomUit = false, spanning = null, band = null; const klanken = {}, bronnen = new Set();
const maatNu = t => ac?.state == "running" && S.geluid ? (ac.currentTime - slag0) / TEL : t / 500;
// De muziek komt binnen als script, want een los geopend bestand (file://) mag geen fetch doen.
function klank(naam) {
  const k = klanken[naam]; if (k && !(k.fout && performance.now() - k.fout > 30000)) return k.buf ? k : null;
  const n = klanken[naam] = {}, s = document.createElement("script"); s.src = `muziek/klein/${naam}.js`;
  s.onload = () => s.remove(); s.onerror = () => { s.remove(); n.fout = performance.now(); }; document.head.append(s); return null;
}
window.muziekBinnen = (naam, data) => { // de muziekbestanden roepen dit aan
  const n = klanken[naam]; if (!n || !ac) return; const mis = () => { n.fout = performance.now(); };
  // In het bestand staat 0,2 seconde aanloop voor de eerste tel. Sommige browsers laten ook de stilte van het comprimeren (2112 samples) staan.
  const klaar = buf => { n.van = Math.round((.2 + (buf.duration > lengteVan(naam) + .54 ? 2112 / 44100 : 0)) * buf.sampleRate) / buf.sampleRate; n.buf = buf; muziek(); };
  try { ac.decodeAudioData(Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer, klaar, mis)?.catch?.(() => {}); } catch { mis(); }
};
const kromme = op => Float32Array.from({ length: 33 }, (_, k) => Math.sin((op ? k : 32 - k) / 64 * Math.PI));
function maakBron(naam, k) {
  const bron = ac.createBufferSource(); bron.buffer = k.buf;
  if (naam != SLOT) { bron.loop = true; bron.loopStart = k.van; bron.loopEnd = k.van + lengteVan(naam); }
  return bron;
}
// Tijdens de stroomstoring speelt de spanningsmuziek buiten de gedempte disco om.
function stroomstoring(uitval, nu) {
  if (uitval != stroomUit) {
    stroomUit = uitval;
    dim.gain.setTargetAtTime(uitval ? 0 : MUZIEKVOL, nu, .015);
  }
  if (uitval && !spanning) {
    const k = klank(STORING); if (!k) return; // muziekBinnen probeert opnieuw zodra het stuk klaar is
    const bron = maakBron(STORING, k), volume = ac.createGain();
    volume.gain.setValueAtTime(0, nu);
    volume.gain.setTargetAtTime(MUZIEKVOL, nu, .015);
    bron.connect(volume).connect(uit);
    bron.onended = () => volume.disconnect();
    bron.start(nu, k.van);
    spanning = { bron, volume };
  } else if (!uitval && spanning) {
    const { bron, volume } = spanning;
    volume.gain.setTargetAtTime(0, nu, .012);
    bron.stop(nu + .07);
    spanning = null;
  }
}
// speel vanaf tijd t, op deze plek in de loop, en kom in de `over` seconden ervoor op
function speelBand(naam, k, t, plek, over) {
  const bron = maakBron(naam, k), g = ac.createGain(), weg = ac.createGain(), l = lengteVan(naam);
  g.gain.setValueCurveAtTime(kromme(true), t - over, over); bron.connect(g).connect(weg).connect(dim); bron.start(t - over, k.van + plek % l - over);
  band = { naam, ronde: R, bron, g, weg, t }; const b = band; bronnen.add(b); bron.onended = () => { bronnen.delete(b); weg.disconnect(); };
}
const stopBand = duur => bronnen.forEach(b => { if (b.uit) return; b.uit = true; const nu = ac.currentTime; b.weg.gain.setValueAtTime(1, nu); b.weg.gain.linearRampToValueAtTime(0, nu + duur); b.bron.stop(nu + duur); });
// Kijkt steeds wat er hoort te spelen. Wat al goed loopt, blijft lopen.
function muziek() {
  if (!ac || !S.geluid || document.hidden) return; if (opening) return void klank(TITEL); // alvast laden, spelen begint bij de knop
  const nu = ac.currentTime, loopt = ac.state == "running", wil = !R ? TITEL : ligt ? SLOT : bandVan(R.i), uitval = !ligt && donker();
  stroomstoring(uitval, nu);
  if (band?.naam != wil || band.ronde != R) {
    const k = klank(wil), vorige = band;
    if (!k) { if (klanken[wil].fout && (!R || ligt)) stopBand(.4); return; }
    if (loopt && R && !ligt && vorige?.ronde == R && !vorige.uit) { // volgend tijdvak: wissel op de maat, op dezelfde plek in het lied
      const t = slag0 + Math.ceil((Math.max(nu, vorige.t) + .2 - slag0) / MAAT) * MAAT;
      speelBand(wil, k, t, t - slag0, .15); vorige.g.gain.setValueCurveAtTime(kromme(false), t - .15, .15); vorige.bron.stop(t + .02);
    } else if (wil == SLOT) { // eerst de beloningsklank, dan op de tel de laatste buiging
      stopBand(.4); speelBand(wil, k, slag0 + Math.ceil((nu + .45 - slag0) / TEL) * TEL, 0, .01);
    } else { stopBand(loopt ? .2 : .02); slag0 = nu + .06; speelBand(wil, k, slag0, 0, .01); }
  }
  // Laad de storing alvast om middernacht of vóór hervatten in het donker.
  const straks = wil == TITEL ? bandVan(S.run?.i || 0) : wil == SLOT ? BAND[0][1] : BAND[BAND.findIndex(b => b[1] == wil) + 1]?.[1] || SLOT;
  const nodig = uitval || (R ? R.i == 14 : S.run?.i == 15);
  if (nodig) klank(STORING);
  klank(straks); for (const n in klanken) if (![TITEL, wil, straks].includes(n) && !(nodig && n == STORING)) delete klanken[n];
}
function startGeluid() {
  if (!S.geluid || document.hidden) return;
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A(); } catch { return; }
    uit = ac.createGain(); uit.gain.value = .55; uit.connect(ac.destination); dim = ac.createGain(); dim.gain.value = MUZIEKVOL; dim.connect(uit); slag0 = ac.currentTime; setInterval(muziek, 90);
  }
  muziek(); if (ac.state != "running") ac.resume().catch(() => {});
}
const fx = {
  stroom: t => { toon(950, t, .034, .04, "square", 210); toon(235, t + .025, .56, .09, "triangle", 35); },
  klik: t => toon(660, t, .06, .06), goed: t => [523, 659, 784, 1047].forEach((f, i) => toon(f, t + i * .07, .16, .08)), fout: t => { toon(220, t, .25, .1, "sawtooth", 110); toon(165, t + .16, .4, .1, "sawtooth", 70); },
  val: t => toon(900, t, .7, .05, "square", 140), plof: t => toon(120, t, .16, .2, "triangle", 45), buit: t => [784, 988, 1175, 1568, 1976].forEach((f, i) => toon(f, t + i * .06, .22, .06)), tik: t => toon(1200, t, .03, .035), slok: t => toon(300, t, .09, .1, "triangle", 620),
  // de bonusgame met Tom: een worp, een natte klap, een verende plank, een lange val en de plons
  gooi: t => toon(320, t, .16, .09, "sine", 1100), mis: t => { ruis(t, .16, .16, 1400, 300); toon(700, t + .06, .5, .07, "triangle", 130); },
  raak: t => { ruis(t, .2, .3, 2600, 250); toon(140, t, .18, .22, "triangle", 50); [240, 330, 210, 290, 190].forEach((f, i) => toon(f, t + .1 + i * .085, .1, .09, "triangle", f * 1.5)); },
  wiebel: t => [170, 230, 180, 260, 200, 320].forEach((f, i) => toon(f, t + i * .085, .09, .09, "sawtooth", f * 1.3)), vallen: t => { toon(260, t, .1, .12, "triangle", 900); toon(1500, t + .1, .72, .08, "sine", 170); },
  plons: t => { ruis(t, 1.1, .5, 3800, 160); ruis(t + .12, .8, .22, 900, 2600); toon(150, t, .5, .3, "sine", 32); [420, 610, 520, 760, 680].forEach((f, i) => toon(f, t + .45 + i * .11, .08, .06, "sine", f * 1.8)); },
  blub: t => [180, 240, 210, 320, 280, 430].forEach((f, i) => toon(f, t + i * .09, .1, .11, "sine", f * 1.9)),
  slaap: t => [392, 330, 262, 196].forEach((f, i) => toon(f, t + i * .28, .5, .08, "triangle"))
};
const sfx = n => { if (ac && S.geluid && ac.state == "running") fx[n](ac.currentTime); };
function geluidsknop() { const b = $("#geluid"); b.classList.toggle("stil", !S.geluid); b.setAttribute("aria-pressed", S.geluid); }
$("#geluid").onclick = () => { S.geluid = !S.geluid; bewaar(); geluidsknop(); if (S.geluid) startGeluid(); else ac?.suspend(); };
geluidsknop(); for (const e of ["pointerdown", "pointerup", "click", "keydown"]) addEventListener(e, startGeluid); // op een telefoon telt pas het loslaten als tik
document.addEventListener("visibilitychange", () => { if (document.hidden) ac?.suspend().catch(() => {}); else if (ac) startGeluid(); });

/* ---------- wereld: x 0 is het midden van het huis, y loopt naar beneden ---------- */
const cv = $("#world"); let g = cv.getContext("2d"), P = pen(g, 1); // kamerBeeld() leent deze twee even
const logo = $("#logo"), kastje = $("#kastje");
const logoDoek = logo.querySelector("canvas");
let W, H, hw, schaal, K1, kamers = [], dak, cam = null, R = null; // R = lopende ronde, K1 = echte pixels per eenheid
// zo scherp als het scherm van een telefoon aankan; is het toestel daar echt te traag voor, dan een stapje terug.
// Even haperen bij het laden of vallen telt niet mee: pas na drie trage metingen op rij gaat de scherpte omlaag
let scherp = 3, traag = 0, geteld = 0, opRij = 0;
let DAK = -104, nok = 70, nokX = 0, BALK = 68, KF = .58, KG = .43; // BALK = ruimte boven de kamer voor de klok en de knoppen, waar je op het dak staat, grootte van jou en van de gasten
let figY = DAK, figDoel = DAK, figV = 0, voetOp = null, mood = "", deeltjes = [], ligt = false, knalt = null, valMax = 17; // valMax = hoe hard je hoogstens valt
function maat() {
  const w = innerWidth, h = innerHeight, d = Math.min(scherp, devicePixelRatio || 1, Math.max(2, Math.sqrt(3.6e6 / (w * h)))); schaal = klem(Math.min(w / 390, h / 760), .78, 1.35); K1 = d * schaal;
  W = w / schaal; H = h / schaal; hw = Math.min(W / 2 - 11, 330);
  // de kamer vult precies de ruimte tussen de balk en het paneel
  BALK = Math.round((h < 700 ? 48 : 54) + 14 * schaal); $("#hud").style.setProperty("--strook", Math.round(BALK - 14 * schaal) + "px");
  const onder = w > 640 ? 262 : 322, top = BALK / schaal; zetHoogte(Math.round(klem(H - top - onder, 330, 480))); KF = .58 * klem(RH / 390, .95, 1.14); KG = KF * .74; for (const [k, v] of [["--laag", Math.max(0, Math.round((H - top - RH + 8) * schaal)) + "px"], ["--kamer", Math.min(w, Math.round((hw * 2 + 22) * schaal)) + "px"], ["--s", schaal + "px"]]) paneel.style.setProperty(k, v); if (R) { figY = figDoel = vloerY(Math.min(R.i, UREN.length - 1)); figV = 0; }
  cv.width = w * d; cv.height = h * d; cv.style.width = w + "px"; cv.style.height = h + "px"; kamers = []; dak = bouwDak(hw, K1, DAK, nok, nokX); cam = voetOp = null; voorraad.clear(); plaatsLogo();
}
// om 01:00 is de stroom uit, tot je de schakelaar vindt
const lichtAan = () => !!R && (R.i > 15 || !!R.licht), donker = () => R?.i == 15 && !R.licht;
const kamer = i => { const aan = i == 15 && lichtAan(); for (const k in kamers) if (Math.abs(k - i) > 3) delete kamers[k]; if (kamers[i] && kamers[i].aan != aan) delete kamers[i]; return kamers[i] || (kamers[i] = Object.assign(bouwKamer(i, hw, K1, aan), { aan })); };
const vloerY = i => i * RH + VOET;
// waar je voeten op het scherm staan: de kamer hangt strak onder de balk, en schuift alleen omhoog als het paneel hoger is
const ankerY = () => { if (schuif) return schuif.voet; const top = paneel.getBoundingClientRect().top / schaal, y = top - (R ? 20 : 22 + dakZicht(top)); return R ? klem(y, 140, Math.min(H - 14, BALK / schaal + VOET)) : y; };
// heb je een vechter, dan staat die in het hoofdmenu wat hoger, zodat je het dak ziet; op een laag scherm is daar geen plek voor
const dakZicht = top => opening || S.look.wie == null ? 0 : klem((top - 280) * .35, 0, 84);
let camBegin = 0, dakMaat = 1;
// Het openingsscherm: alleen de titel en een knop. Na de tik begint de muziek en schuift het dak met iedereen erop van onderaf in beeld.
let opening = true, schuif = null, opDak = 0; // opDak = hoe hoog degenen op het dak zijn
// zolang je nog niemand hebt gekozen, staan alle vechters samen op het dak. Van voor naar achter: hoeveel er in elke rij staan
const RIJEN = [[5, 4], [4, 3, 2]], STAP = 196, TREDE = 150; // afstand naast en achter elkaar
const PLEK = [0, 3, 5, 1, 4, 6, 2, 8, 7]; // wie waar staat, zo gekozen dat kleuren en hoeden afwisselen
let groep = RIJEN[0], groepX = 0;
const groepMaat = l => ({ hoog: 385 + (l.length - 1) * TREDE, links: (Math.max(...l) - 1) * STAP / 2 + 125, rechts: (Math.max(...l) - 1) * STAP / 2 + 150 });
// Een gewoon dak. Het paneel heeft in het hoofdmenu dezelfde plek en maat als in het spel, dus het huis eronder zie je pas als je valt.
function zetDak() {
  const alle = S.look.wie == null, top = -200, n = alle ? Math.min(hw - 6, Math.round(groepMaat(groep).links * dakMaat)) : Math.round(Math.min(hw * .6, 150)), x = alle ? Math.round(klem(groepX, n - hw - 20, hw + 20 - n)) : 0; if (top == DAK && n == nok && x == nokX) return;
  if (figDoel == DAK) figY = figDoel = top; DAK = top; nok = n; nokX = x; dak = bouwDak(hw, K1, DAK, nok, nokX);
}
function tekenGroep(y, k, t) {
  const f = Math.floor(t / 380) % 2; let n = VASTE.length;
  for (let r = groep.length - 1; r >= 0; r--) {
    const m = groep[r], Y = y - r * TREDE * k, b = ((m - 1) * STAP / 2 + 120) * k; n -= m;
    // de achterste rijen staan op een hoop sneeuw
    if (r) { const hoop = `M${groepX - b - 40 * k} ${y + 4}C${groepX - b - 20 * k} ${Y + 40 * k} ${groepX - b} ${Y - 8 * k} ${groepX - b * .7} ${Y - 8 * k}Q${groepX} ${Y - 26 * k} ${groepX + b * .7} ${Y - 8 * k}C${groepX + b} ${Y - 8 * k} ${groepX + b + 20 * k} ${Y + 40 * k} ${groepX + b + 40 * k} ${y + 4}`; P.z(hoop + "Z", r > 1 ? "#dcebf7" : "#fff"); P.l(hoop, INK, 3.5); }
    for (let i = 0; i < m; i++) { const w = PLEK[n + i] ?? n + i, x = groepX + (i - (m - 1) / 2) * STAP * k, hup = kalm ? 0 : Math.max(0, Math.sin(t / 420 + w * 2.4)) ** 6 * 14 * k; g.fillStyle = "#0003"; g.beginPath(); g.ellipse(x, Y, 62 * k, 9 * k, 0, 0, 7); g.fill(); pop({ wie: w }, x, Y - hup, k, (f + w) % 2, (t / 160 + w * 7 | 0) % 26 == 0 ? "dicht" : "", 0, 1 + (kalm ? 0 : Math.sin(t / 250 + w) * .012)); }
  }
}
// Eén tekening voor de titel op het dak en op het downloadbare pronkstuk.
function tekenLogo() {
  const c = logoDoek.getContext("2d"), p = pen(c), inkt = "#140404";
  c.setTransform(3, 0, 0, 3, 0, 0); c.clearRect(0, 0, 800, 260);
  const letters = (tekst, x, y, w, h, kleur, dik) => {
    c.save(); c.font = `400 ${h * 1.3}px Bangers, Impact, sans-serif`;
    const m = c.measureText(tekst);
    c.translate(x, y); c.scale(w / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight), h / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent));
    c.translate((m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    c.lineWidth = dik; c.strokeStyle = inkt; c.strokeText(tekst, 0, 0);
    c.fillStyle = kleur; c.fillText(tekst, 0, 0); c.restore();
  };
  const [titel, ondertitel] = logo.querySelectorAll("span");
  p.gr(400, 79, 1, () => {
    letters(titel.textContent, 8, 12, 731, 102, inkt, 19);
    letters(titel.textContent, 4, 6, 731, 102, "#ff7800", 17);
    letters(titel.textContent, 0, 0, 731, 102, "#ffda19", 9);
  }, -.042);
  // Rode uitroepballon met een inktschaduw en een staart naar de vechter.
  const ballon = "M286 157L348 151L322 119L392 139L410 113L454 135L493 109L508 134L570 111L576 134L651 104L638 132L739 107L708 138L778 131L736 164L781 183L721 193L745 222L669 207L668 231L609 210L571 234L549 212L477 235L490 210L446 216L354 250L389 212L314 226L342 194L277 186L325 172Z";
  p.gr(5, 6, 1, () => p.s(ballon, inkt, 8));
  p.s(ballon, "#ee180f", 8);
  p.gr(530, 172, 1, () => {
    letters(ondertitel.textContent, 3, 4, 353, 44, inkt, 7);
    letters(ondertitel.textContent, 0, 0, 353, 44, "#fff", 6);
  }, -.027);
  p.s("M71 23L76 45L95 49L76 54L71 76L66 54L47 49L66 45Z", "#fff", 3);
  p.s("M252 157L256 172L270 176L256 179L252 195L248 179L234 176L248 172Z", "#fff", 3);
}
// hoe ver een vechter met al zijn spullen reikt, gemeten vanaf zijn voeten
const maten = new Map();
function figuurMaat(look) {
  const s = JSON.stringify(look); if (maten.has(s)) return maten.get(s); if (maten.size > 60) maten.clear();
  const c = mk(VAK.w / 2, VAK.h / 2), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(drawChar(look, 0, "", .5), 0, 0);
  const v = tekenGrenzen(g), m = { hoog: VAK.my - v.boven * 2, links: VAK.mx - v.links * 2, rechts: (v.links + v.breedte) * 2 - VAK.mx }; maten.set(s, m); return m;
}
let popMaat = 0; // de getoonde grootte loopt soepel naar de gewenste
function plaatsLogo() {
  if (!schaal || !vel.hidden || R) return;
  const voet = ankerY() * schaal, verhouding = logoDoek.height / logoDoek.width;
  if (opening) { // titel en knop samen in het midden
    const knop = paneel.offsetHeight, tussen = Math.min(56, innerHeight * .06), naastGeluid = 2 * $("#geluid").getBoundingClientRect().left - innerWidth - 24;
    const b = Math.min(800, innerWidth < 520 ? innerWidth - 18 : naastGeluid, (innerHeight - knop - tussen - 24) / verhouding), rest = innerHeight - b * verhouding - tussen - knop;
    logo.style.left = "50%"; logo.style.width = b + "px"; logo.style.top = rest * .46 + "px"; paneel.style.setProperty("--op", rest * .54 + "px"); return;
  }
  const alle = S.look.wie == null, knopX = kastje.getBoundingClientRect().left, naast = voet < 215 && innerWidth >= 520;
  // Zet het logo onder de knoppen als het er niet tussen past.
  const vrij = 2 * knopX - innerWidth - 24;
  const eigen = !alle; // heb je een vechter, dan gaat de titel weg en krijgt die alle ruimte
  const eronder = !naast && !eigen && vrij < Math.min(800, (voet - 16) * .41 / verhouding);
  const boven = eronder || eigen && !naast && innerWidth < 700 ? 64 : 8;
  const maxBreedte = naast ? innerWidth * .38 : Math.min(800, eronder ? innerWidth - 18 : vrij);
  const ruimte = Math.max(0, voet - boven - 8);
  const voorTitel = naast || eigen ? 0 : Math.min(maxBreedte * verhouding, ruimte * .41);
  // naast de titel is er minder plek: dan staat de groep tussen de titel en de knoppen
  const links = naast ? innerWidth * .4 : 0, rechts = naast ? knopX - 8 : innerWidth, past = m => Math.min(KF * (alle ? 1.5 : 1.9), (ruimte - voorTitel) / ((m.hoog + 8) * schaal), alle ? (rechts - links - 8) / ((m.links + m.rechts) * schaal) : (innerWidth / 2 - 8) / (Math.max(m.links, m.rechts) * schaal));
  if (alle) groep = RIJEN.reduce((a, b) => past(groepMaat(b)) > past(groepMaat(a)) ? b : a);
  const fm = alle ? groepMaat(groep) : figuurMaat(S.look), hoogte = fm.hoog + 8; dakMaat = past(fm); opDak = hoogte * dakMaat; groepX = ((links + rechts - innerWidth) / 2 / schaal) - (fm.rechts - fm.links) / 2 * dakMaat; zetDak();
  const onder = naast ? voet : voet - hoogte * dakMaat * schaal;
  const breedte = Math.max(0, Math.min(maxBreedte, (onder - boven - 8) / verhouding));
  logo.style.left = naast ? "20%" : "50%";
  logo.style.width = breedte + "px";
  logo.style.top = (boven + onder - breedte * verhouding) / 2 + "px";
  if (eigen) { const b = Math.min(800, innerWidth - 18); logo.style.left = "50%"; logo.style.width = b + "px"; logo.style.top = -b * verhouding - 30 + "px"; } // schuift boven uit beeld
}
function sneeuwpluim(x, y, n = 16, kl = ["#fff", "#cfe3f5", "#ffd000"]) { if (!kalm) for (let i = 0; i < n; i++) deeltjes.push({ x, y, vx: (Math.random() - .5) * 8, vy: -Math.random() * 6 - 1, t: 26 + Math.random() * 16, r: 3 + Math.random() * 4, c: kl[i % kl.length] }); }
const knal = (t, f = "#ffd000") => { knalt = { t, f, s: performance.now() }; };
const KNALVORM = "M" + [...Array(24).keys()].map(i => { const r = i % 2 ? 40 : 62 + i % 3 * 7, a = i * .2618; return (Math.cos(a) * r * 1.1).toFixed(0) + " " + (Math.sin(a) * r * .8).toFixed(0); }).join("L") + "Z";
const knalVorm = (t, f, p) => { const z = t.length > 5 ? 26 : 33; p.s(KNALVORM, f, 4); p.t(t, 0, 2, z, "#e3170a", 6); p.t(t, 0, 2, z, "#e3170a"); };
const vlok = (x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); };
// Een kamer als stilstaand plaatje van w bij h pixels, met de vloer onder je voeten op hoogte 'voet'.
const kamerBeelden = new Map();
function kamerBeeld(i, w, h, voet) {
  w = Math.round(w); h = Math.round(h); const key = [i, w, h, Math.round(voet)].join(); if (kamerBeelden.has(key)) return kamerBeelden.get(key);
  const oud = [g, P, hw, RH], o = mk(w, h), T = 9, hoog = 400, s = voet / (hoog - 28 - T), t = 2300; let af = true;
  try {
    zetHoogte(hoog); hw = klem(w / s / 2 + 14, 126, 460); const k = bouwKamer(i, hw, s, false), b = k.c.width / s, leg = c => g.drawImage(c, 0, T * s, c.width, (hoog - T - 16) * s, -b / 2, T, b, hoog - T - 16);
    g = o.getContext("2d"); P = pen(g, 1); g.fillStyle = KAMER[i].v; g.fillRect(0, 0, w, h); g.translate(w / 2, -T * s); g.scale(s, s); leg(k.c);
    for (const a of k.anim) if (a.t != "kaars") animeer(a, 0, t); if (k.voor) leg(k.voor); for (const a of k.anim) if (a.t == "kaars") animeer(a, 0, t);
    if (i == 15) verstopt(0, t, false); af = k.anim.every(a => a.t != "zweef" || iconBeeld(a.id));
  } finally { [g, P, hw] = oud; zetHoogte(oud[3]); }
  if (af) { if (kamerBeelden.size > 30) kamerBeelden.clear(); kamerBeelden.set(key, o); } return o;
}
function animeer(a, y0, t) {
  const x = a.x, y = a.y + y0, f = t / 1000;
  if (a.t == "lamp") { const c = LAMP[Math.abs(Math.round(a.n)) % 4], aan = ((f * 1.6 + a.n * .37) % 2) > .7; if (aan) P.o(x, y + 4, 9, 10, c + "55", 0); P.o(x, y + 4, 4, 6, aan ? c : "#6b4a3a", 1.8); }
  if (a.t == "bal") P.o(x, y, 7, 7, LAMP[(a.n + (f * 1.4 | 0)) % 4], 2.2), P.o(x - 2, y - 2, 1.8, 1.8, "#fff", 0);
  if (a.t == "stoom") for (let i = 0; i < 3; i++) { const q = (f * .5 + i / 3) % 1; g.globalAlpha = .8 * (1 - q); P.o(x + Math.sin(q * 7 + i) * 6, y - q * 40, 4 + q * 7, 4 + q * 7, "#fff", 0); g.globalAlpha = 1; }
  if (a.t == "kaars") P.gr(x, y - 9, .5 + Math.sin(f * 11 + x) * .04, () => vlam(P, 0, 0, 1), Math.sin(f * 5 + x) * .1);
  if (a.t == "vuur") for (const [d, k, n] of [[-9, .7, 1], [9, .75, 2.4], [0, 1, 0]]) P.gr(x + d * a.k * .8, y - 13 * a.k * k, a.k * k * (1 + Math.sin(f * 9 + n) * .07), () => vlam(P, 0, 0, 1), Math.sin(f * 6 + n) * .09);
  if (a.t == "sneeuw") { g.fillStyle = "#fff"; g.beginPath(); for (let i = 0; i < 7; i++) vlok(x + (i * 23 + Math.sin(f + i) * 4 + 40) % a.w, y + (f * (10 + i % 3 * 5) + i * 23) % a.h, 1.8); g.fill(); }
  if (a.t == "zweef") { const m = iconBeeld(a.id); if (m) { const k = 62 / Math.max(m.width, m.height); g.save(); g.translate(x + Math.sin(f * .7 + a.n) * 10, y + Math.cos(f * .9 + a.n * 2) * 12); g.rotate(Math.sin(f * .5 + a.n) * .4); g.drawImage(m, -m.width * k / 2, -m.height * k / 2, m.width * k, m.height * k); g.restore(); } }
  if (a.t == "noot") { const q = (f * .35 + a.n / 3) % 1; g.globalAlpha = 1 - q; P.gr(x + Math.sin(q * 8 + a.n) * 16 + a.n * 10, y - q * 62, .9, () => { P.l("M5 0V-24L20 -28V-6", INK, 5); P.o(0, 0, 7, 5, "#ffd000", 2.5); P.o(15, -5, 7, 5, "#ffd000", 2.5); }); g.globalAlpha = 1; }
  if (a.t == "disco") { for (let i = 0; i < 5; i++) { const h = f * .5 + i * 1.256; g.fillStyle = LAMP[i % 4] + "3c"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(h) * 330, y + FL - 62); g.lineTo(x + Math.cos(h + .16) * 330, y + FL - 62); g.fill(); } g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - 54); g.lineTo(x, y - 24); g.stroke(); P.o(x, y, 25, 25, "#cfd8e0", 3.5); for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) if (i * i + j * j < 6) P.b(x + i * 9 - 4, y + j * 9 - 4, 8, 8, 1, (i * 3 + j * 5 + (f * 4 | 0) + 40) % 4 ? "#eef2f7" : LAMP[(i + j + 8) % 4], 1.2); }
}
const beelden = {}; function iconBeeld(id) { if (!beelden[id]) { beelden[id] = new Image(); beelden[id].src = icon(id); } return beelden[id].complete && beelden[id].width ? beelden[id] : null; }
// teken een poppetje met de voeten op (x,y); rek en strek zit in sy, liggen in plat
function pop(look, x, y, k, f, m, plat = 0, sy = 1) { const c = drawChar(look, f, m, k * K1, k > .5 ? 1.35 : 1.5); g.save(); g.translate(x, y); if (plat) g.rotate(plat); g.scale(1, sy); g.drawImage(c, -VAK.mx * k, -VAK.my * k, VAK.w * k, VAK.h * k); g.restore(); }
function zzz(x, y, t) { for (let i = 0; i < 3; i++) { const q = (t / 2400 + i / 3) % 1; g.globalAlpha = 1 - q; P.t("Z", x + Math.sin(q * 6) * 6 + q * 12, y - q * 56, 16 + q * 16, "#fff", 5); } g.globalAlpha = 1; }
function label(t, x, y) { g.font = "17px Bangers,Impact,sans-serif"; const w = g.measureText(t).width + 14, X = klem(x, -hw + w / 2 + 3, hw - w / 2 - 3); P.b(X - w / 2, y - 12, w, 23, 4, "#ffd000", 2.5); P.t(t, X, y + 1, 17, INK); }
function slaper(v, x, y, k, t) { const l = 345 * k; g.fillStyle = "#0003"; g.beginPath(); g.ellipse(x, y, l * .55, 9, 0, 0, 7); g.fill(); pop({ ...v.look, maatje: null }, x + l / 2, y - 62 * k, k, 0, "slaap", -Math.PI / 2); if (v.look.maatje) P.gr(x + l * .34, y + 5, k * .95, () => ITEM[v.look.maatje].d(P, 0)); /* je buddy ligt niet mee, maar waakt bij je voeten */ zzz(x - l * .3, y - 130 * k, t); label(heet(v), x, y + 2); }
// De andere vechters zijn ook op het feest. Wie waar staat, kies je met wie: bij UREN in inhoud.js.
const ROLLEN = UREN.map(h => (h.wie || []).map(n => PERSONEN.findIndex(p => p.n == n)).filter(k => k >= 0));
function gasten(i) {
  // jijzelf niet, en ook niet wie hier al ligt te slapen. Bij een gerecht staat altijd de maker; anders gaan vrienden die nog wakker zijn voor
  const vrij = k => k != S.look.wie && !S.vrienden.some(v => v.p && v.look.wie == k && v.i == i), moe = k => S.vrienden.some(v => v.look.wie == k && v.i < i), breed = hw > 250;
  let l = ROLLEN[i].filter(vrij); if (!UREN[i].gerecht) l.sort((a, b) => moe(a) - moe(b));
  if (!l.length) { const rest = VASTE.filter(vrij); if (!rest.length) return []; l = [rest[i * 2 % rest.length]]; }
  if (i == 15) return (breed ? [-.76, .78, -.36, .38] : [-.67, .67]).slice(0, l.length).map((x, n) => [l[n], x]);
  return l.length > 1 && (breed || UREN[i].samen) ? [[l[0], breed ? -.36 : -.67], [l[1], breed ? .4 : .67]] : [[l[0], breed ? .4 : .67]];
}
const PARA = "M-86 0C-86 -66 86 -66 86 0Q72 -13 57 0Q43 -13 29 0Q14 -13 0 0Q-14 -13 -29 0Q-43 -13 -57 0Q-72 -13 -86 0Z";
// elke ronde hangt er ergens een gouden kerstbal; wie erop tikt, krijgt punten en de eerste keer een speciaal item
const balPlek = () => [[-.8, -.28, .3, .8][R.bx] * hw, 92];
// drie keer per ronde (vroeg, 's avonds en 's nachts) stuitert er een bol wol van Michelle door de kamer, nooit tijdens een minigame. Vang hem voor iets gehaakts
const HAAKWERK = ITEMS.filter(x => x.haak).map(x => x.id), nogHaken = () => { const mis = l => l.filter(id => !S.bezit.includes(id)), l = mis(HAAKWERK); return l.length ? l : mis(HAAKWERK.map(id => "g-" + id)); }; // alles al gehaakt? Dan breit Michelle verder met gouddraad
function wolUren(van = 0) { return [[1, 5], [7, 14], [16, 23]].map(([a, b]) => { const l = UREN.map((h, i) => i).filter(i => i >= Math.max(a, van) && i <= b && !UREN[i].mini); return l[Math.random() * l.length | 0]; }).filter(i => i != null); }
let wolUur = -1, wolStart = 0; // sinds wanneer de bol in deze kamer stuitert
const wolHier = () => R && !figV && !ligt && figY >= figDoel && R.bollen?.includes(R.i) && nogHaken().length > 0;
// De bol stuitert van muur naar muur en springt steeds anders hoog, tussen de klok en het vak onderin. Alles volgt uit de tijd, dus tikken en tekenen kloppen altijd met elkaar.
const SPRONG = [1, .5, .8, .35, .95, .6];
let wolVloer = 0, wolTop = 0;
function wolRuimte() { const vak = cam + (paneel.getBoundingClientRect().top - cv.getBoundingClientRect().top) / schaal; wolVloer = Math.min(figY - 23, vak - 32); wolTop = Math.min(wolVloer - 60, Math.max(figY - VOET, cam + BALK / schaal) + 40); }
function wolPlek(t) { // [x, y, draaiing, hoe plat]
  const f = Math.max(0, t - wolStart), b = 2 * (hw - 32); if (kalm) return [hw * .7, wolVloer, 0, 1];
  const ruim = wolVloer - wolTop, duur = SPRONG.map(h => 2000 * Math.sqrt(h * ruim / 300)); let q = (f + duur[0] * .45) % duur.reduce((a, d) => a + d), n = 0; while (q > duur[n]) q -= duur[n++];
  const p = q / duur[n], a = f * (.055 + b / 6500) % (2 * b), x = hw - 32 - (a < b ? a : 2 * b - a) + Math.max(0, 1 - f / 600) * 70, plat = klem(1 - Math.min(p, 1 - p) * duur[n] / 90, 0, 1);
  return [x, wolVloer - ruim * SPRONG[n] * 4 * p * (1 - p), f / 420, 1 - plat * .24];
}
function tekenWol(t) {
  wolRuimte(); if (wolUur != R.i) { wolUur = R.i; wolStart = t + 700; setTimeout(() => { if (wolHier()) { sfx("buit"); knal("BOL WOL!", "#ff9fce"); } }, 1000); }
  if (t < wolStart) return; const [x, y, rol, plat] = wolPlek(t), puls = kalm ? .5 : .5 + Math.sin(t / 190) * .5, laag = klem((y - wolTop) / (wolVloer - wolTop), 0, 1);
  g.save(); venster(g, hw, figY - VOET); g.clip(); g.fillStyle = "#0004"; g.beginPath(); g.ellipse(x, wolVloer + 25, 12 + laag * 14, 3 + laag * 3, 0, 0, 7); g.fill();
  // de losse draad wappert achter de bol aan
  let d = `M${x} ${y}`; for (let k = 1; k < 18; k++) { const [a, b] = kalm ? [x + k * 7, y + 18] : wolPlek(t - k * 34); d += `L${(a + Math.sin(k * .9) * k * .3).toFixed(1)} ${Math.min(wolVloer + 24, b + k * k * .07 + Math.sin(k * 1.1 - t / 130) * Math.min(6, k * .7)).toFixed(1)}`; }
  g.lineJoin = g.lineCap = "round"; for (const [c, w] of [[INK, 7], ["#ff5fa7", 3.5]]) { g.strokeStyle = c; g.lineWidth = w; g.stroke(new Path2D(d)); }
  g.translate(x, y + (1 - plat) * 26); g.scale(2 - plat, plat); P.o(0, 0, 36 + puls * 7, 36 + puls * 7, "#fff4b066", 0); P.o(0, 0, 30, 30, "#fff", 0);
  P.gr(0, 0, 1, () => { P.o(0, 0, 26, 26, "#ff5fa7", 3.5); P.l("M-20 -11Q0 -23 20 -11M-23 0Q0 -12 23 0M-20 12Q0 0 20 12M-9 -21Q-20 0 -8 21M4 -23Q-6 0 8 23", "#a81f68", 2.8); P.l("M-14 -14Q-8 -19 -2 -20", "#fff", 4); }, rol); g.restore();
}
// Een tik telt ook als je net achter de bol aan zit, of net op het vak eronder tikt. Knoppen en invulvelden gaan altijd voor.
addEventListener("pointerdown", e => {
  const nu = performance.now(); if (!vel.hidden || cam == null || !wolHier() || wolUur != R.i || nu < wolStart || e.target.closest?.("button,input,label,output")) return;
  const k = cv.getBoundingClientRect(), x = (e.clientX - k.left) / schaal - W / 2, y = (e.clientY - k.top) / schaal + cam, ver = Math.max(62, 50 / schaal);
  for (let q = 0; q <= 240; q += 15) { const [a, b] = wolPlek(nu - q); if (Math.hypot(x - a, y - b) < ver) return vangWol(); }
}, true);
function vangWol() {
  const over = nogHaken(), x = ITEM[over[Math.random() * over.length | 0]]; R.bollen = R.bollen.filter(i => i != R.i); if (S.run) S.run.bollen = R.bollen; geef(x.id); sfx("buit"); hud();
  vel.hidden = false; vel.className = "pauzevel wacht"; paneel.hidden = true; setTimeout(() => vel.classList.remove("wacht"), 500);
  vel.innerHTML = `<div class="pauze haak" role="dialog" aria-label="Gehaakt door Michelle"><h2>${heet(ik()) == "Michelle" ? "Eigen haakwerk!" : "Gehaakt door Michelle!"}</h2><img src="${icon(x.id)}" alt="">${sterren(x.q)}<b>${esc(x.n)}</b><button class="knop rood" id="h-aan">Trek aan</button><button class="knop twee" id="h-kast">Bewaar in je kast</button></div>`;
  K("h-aan", () => { S.look[x.s] = x.id; bewaar(); sluit(); knal("TADA!"); sneeuwpluim(0, figY - 110, 34, FEEST); }); K("h-kast", sluit);
}
cv.onpointerdown = e => { if (!R || cam == null || !vel.hidden) return; const k = cv.getBoundingClientRect(), x = (e.clientX - k.left) / schaal - W / 2, y = (e.clientY - k.top) / schaal + cam;
  if (R.i != R.bal) return; const [a, b] = balPlek(); if (Math.hypot(x - a, y - R.bal * RH - b) > 40) return; sneeuwpluim(a, R.bal * RH + b, 34, ["#ffd000", "#fff", "#e09a00"]); R.bal = -1; const nieuw = !S.bezit.includes("gbal"); if (nieuw) R.extra.push("gbal"); else R.p += 150; if (S.run) Object.assign(S.run, { bal: -1, p: S.run === R || nieuw ? S.run.p : S.run.p + 150, extra: S.run === R ? R.extra : [...S.run.extra, ...(nieuw ? ["gbal"] : [])] }); if (R.p > S.best.p) S.best = { i: R.i, p: R.p }; bewaar(); sfx("buit"); knal(nieuw ? "GOUD!" : "+150!"); hud(); };
/* hoe later, hoe meer spektakel: dansende gasten, lampen, confetti en af en toe vuurwerk */
// Wie er om 01:00 in het donker staat. Eerst zie je alleen ogen, precies op de plek waar ze straks staan. Dieren: item, plek, ogen (x, y)
const DIEREN = [["kat", -.62, 0, 14, 66], ["spruit", .62, -26, 13, 40], ["spruit", .62, 26, 13, 40]];
function verstopt(oy, t, aan) {
  const oog = (x, y, d, r, n) => { if ((t / 1650 + n * .4) % 3 < .22) return; for (const q of [-d, d]) { P.o(x + q, y, r, r + 1, "#ffe34d", 2.5); P.o(x + q + Math.sin(t / 470 + n) * r * .35, y + 1, r * .4, r * .5, "#140404", 0); } };
  DIEREN.forEach(([id, f, dx, ex, ey], n) => { const x = f * hw + dx, y = oy + 104 + (RH - 340) * .4, k = id == "kat" ? .62 : .56; if (aan) P.gr(x, y - (kalm ? 0 : Math.abs(Math.sin(t / 260 + n)) * 5), k, () => ITEM[id].d(P, Math.floor(t / 380 + n) % 2)); else oog(x, y - ey * k, ex * k + 1, 6, n); });
  if (!aan) gasten(15).forEach(([wie, f], n) => { const m = figuurMaat({ wie }); oog(klem(f * hw, m.links * KG + 5 - hw, hw - 5 - m.rechts * KG), oy + FL + 7 - 239 * KG, 21 * KG, 7, n + 3); });
}
let flitsT = -1e4;
function lichtKnalt() { R.licht = true; flitsT = performance.now(); muziek(); }
const feestNu = i => klem((i - 5) / 15, 0, 1), FEEST = ["#ffd000", "#e3170a", "#5cc8f0", "#ef5fa7", "#5fd12a", "#ff7a00"];
let laatsteSlag = 0, hoek = 0;
function lampen(i, t) { // zwaaiende spots, hun aantal groeit
  const n = klem(Math.floor((i - 6) / 4), 0, 4); if (kalm || i == 15 && !lichtAan()) return; g.save(); g.beginPath(); g.rect(-hw, i * RH, hw * 2, RH - 18); g.clip();
  for (let k = 0; k < n; k++) { const x = ((k + .5) / n * 2 - 1) * hw, b = x * -.4 + Math.sin(t / 1100 + k * 1.9) * hw * .7, y = i * RH; g.fillStyle = FEEST[(k * 2 + i) % 6] + "38"; g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 5, y); g.lineTo(b + 46, y + VOET); g.lineTo(b - 46, y + VOET); g.fill(); g.beginPath(); g.ellipse(b, y + VOET, 46, 9, 0, 0, 7); g.fill(); } g.restore();
}
function confetti(i, t) {
  const n = Math.round(feestNu(i) * 42); if (kalm || !n || donker()) return; const y0 = i * RH, h = RH - 24;
  for (let k = 0; k < n; k++) { const v = 34 + k % 5 * 9, y = (t / 1000 * v + k * 71) % h, x = ((k * 137.5) % (hw * 2)) - hw + Math.sin(t / 700 + k) * 9, q = Math.sin(t / 240 + k * 2); if (Math.abs(x) > hw - 6) continue; g.fillStyle = FEEST[k % 6]; g.fillRect(x - 3.5, y0 + y - 4 * Math.abs(q), 7, 8 * Math.abs(q) + 1.5); }
}
function vuurwerk(i) { const x = (Math.random() * 1.5 - .75) * hw, y = i * RH + 60 + Math.random() * 70, kl = FEEST[Math.random() * 6 | 0], n = 16; for (let k = 0; k < n; k++) deeltjes.push({ x, y, vx: Math.cos(k / n * 6.283) * 4.2, vy: Math.sin(k / n * 6.283) * 4.2 - 1, t: 20 + k % 3 * 3, r: 3.6, c: k % 3 ? kl : "#fff", z: .16 }); }
let vorig = 0;
// bovenaan is het beeld iets donkerder, zodat klok en knoppen loskomen van de kamer erboven
function vignet(c, cx) {
  const n = BALK / schaal + 46, v = g.createLinearGradient(0, c, 0, c + n), a = klem((figY + 104) / RH, 0, 1); if (!a) return;
  for (const [q, k] of [[0, .62], [.35, .42], [.7, .13], [1, 0]]) v.addColorStop(q, `rgba(20,4,4,${(k * a).toFixed(3)})`); g.fillStyle = v; g.fillRect(-cx, c, W, n);
}
// elke kamer heeft een bordje met de tijd. Komt de kamer boven aan, dan groeit het en klimt het over de rand van het kader; daar blijft het hangen tot je verder zakt
function klokken(c, boven, onder) {
  const top = c + BALK / schaal, groot = Math.min(46, BALK / schaal * .62), x1 = Math.max(9 - W / 2, -hw - 26);
  for (let i = Math.max(0, Math.floor(boven / RH) - 1); i <= Math.min(UREN.length - 1, Math.floor(onder / RH)); i++) {
    const q = klem(1 - (i * RH - top) / RH * 2.5, 0, 1), z = 23 + (groot - 23) * q, h = z * 1.32, w = z * 2.72, x = -hw + (x1 + hw) * q, y = Math.max(i * RH, Math.min(top, i * RH + 220)) - h * .74 * q + 6 * (1 - q);
    P.gr(x + w / 2, y + h / 2, 1, () => { P.b(-w / 2 + 3 + q, -h / 2 + 4 + q, w, h, 5 * q, "#140404", 0); P.b(-w / 2, -h / 2, w, h, 5 * q, "#fff1d0", 3 + q); P.t(i == R.i && R.tom && i == TOMUUR - 1 ? BONUS.u : UREN[i].u, 0, 1.5, z, "#a80d03"); }, -.05 * q);
  }
}
function teken(t) {
  requestAnimationFrame(teken); if (t - vorig < 14 || !vel.hidden || groot) { if (!vel.hidden || groot) vorig = t; return; } const duur = t - vorig, stap = klem(duur / 33, .1, 30); vorig = t;
  if (scherp > 2 && devicePixelRatio > 2 && duur < 250 && !opening && !schuif && !figV) { traag += duur > 40 ? 1 : 0; if (++geteld >= 90) { opRij = traag > 45 ? opRij + 1 : 0; if (opRij > 2) { scherp = 2; maat(); } traag = geteld = 0; } }
  for (let e = stap; e > 0 && figY < figDoel; e--) { const q = Math.min(1, e); figV = Math.min(valMax, figV + valMax * .065 * q); figY = kalm ? figDoel : Math.min(figDoel, figY + figV * q); if (figY >= figDoel) { figV = 0; sfx("plof"); knal("PLOF!", "#fff1d0"); sneeuwpluim(0, figY, 18); } }
  // Het beeld zakt met je mee: je voeten blijven net boven het paneel. In de val hang je iets hoger, onder je parachute.
  if (R) schuif = null; // al begonnen terwijl het dak nog schoof
  const a0 = ankerY(); let hart = a0; const hang = a0 - Math.min(24, figV * 1.6); voetOp = voetOp == null || kalm ? hang : voetOp + (hang - voetOp) * (1 - (voetOp > a0 ? .6 : .82) ** stap);
  if (opening) voetOp = H * 2 + 100;
  else if (schuif) {
    schuif.t ??= t; const q = klem((t - schuif.t) / 1000, 0, 1) - 1; voetOp = a0 - (H - a0 + opDak + 40) * q * q * (1.9 * q + .9); hart = a0 + (schuif.van - a0) * q * q;
    if (!q) { schuif = null; plaatsLogo(); sfx("plof"); sneeuwpluim(0, figY, 24); }
  }
  const D = K1, heel = v => Math.round(v * D) / D; cam = figY - voetOp; const c = heel(cam); if (figDoel == DAK) camBegin = c;
  const cx = heel(W / 2), x0 = heel(cx - hw - 16) - cx; g.setTransform(D, 0, 0, D, 0, 0);
  // stralen achter het huis, van kleur verschietend per uur
  const u = klem((figY + 104) / RH, 0, BUITEN.length - 1.01), ui = Math.floor(u), bui = k => k > 15 && donker() ? "#0a0618" : BUITEN[k], kl = mengHex(bui(ui), bui(ui + 1), u - ui); g.fillStyle = kl; g.fillRect(0, 0, W, H); straal(g, cx, hart - 100, Math.hypot(W, H), 20, "#14040455", kalm ? 0 : hoek += stap * (R ? .0012 : .0035));
  const maatje = maatNu(t), hup = kalm || ligt ? 0 : Math.abs(Math.sin(maatje * Math.PI)); // op de maat van de muziek
  if (R && !kalm && !figV && Math.floor(maatje) != laatsteSlag) { laatsteSlag = Math.floor(maatje); const om = R.i > 19 ? 8 : R.i > 13 ? 16 : 0; if (om && !ligt && !donker() && laatsteSlag % om == 0) vuurwerk(R.i); }
  g.setTransform(D, 0, 0, D, cx * D, -c * D); const boven = c, onder = c + H;
  if (boven < 60) g.drawImage(dak, -hw - 60, DAK - 96, dak.width / D, dak.height / D);
  const f = Math.floor(t / 380) % 2;
  for (let i = Math.max(0, Math.floor(boven / RH)); i <= Math.min(UREN.length - 1, Math.floor(onder / RH)); i++) {
    const k = kamer(i), oy = i * RH, y0 = heel(oy - c) + c; g.drawImage(k.c, x0, y0, k.c.width / D, k.c.height / D); g.save(); venster(g, hw, oy); g.clip(); for (const a of k.anim) if (a.t != "kaars" || !k.voor) animeer(a, oy, t);
    if (i == 15) verstopt(oy, t, k.aan);
    if (k.voor) { g.drawImage(k.voor, x0, y0, k.voor.width / D, k.voor.height / D); for (const a of k.anim) if (a.t == "kaars") animeer(a, oy, t); }
    if (i != 15 || k.aan) for (const [wie, x] of gasten(i)) { const s = i == 24 || i == 22 && wie % 2, j = s ? 0 : feestNu(i), m = s ? "slaap" : i == 9 ? "heet" : i > 11 || [4, 5, 8, 10].includes(i) ? "blij" : (t / 170 + wie * 5 | 0) % 25 == 0 ? "dicht" : "", y = oy + (k.voor ? FL + 13 : FL + 7) - hup * j * 13, gm = figuurMaat({ wie }), X = klem(x * hw, gm.links * KG + 5 - hw, hw - 5 - gm.rechts * KG); pop({ wie }, X, y, KG, (f + wie) % 2, m, s ? .13 : j && !kalm ? Math.sin(maatje * Math.PI / 2 + wie) * .09 * j : 0, 1 + (kalm ? 0 : Math.sin(t / 260 + wie) * .012)); if (s) zzz(X - 14, y - 330 * KG, t + wie * 300); }
    if (R && i == Math.round((figY - VOET) / RH)) { lampen(i, t); confetti(i, t); }
    if (i == 15 && !kalm && t - flitsT < 450) { g.fillStyle = `rgba(255,255,255,${klem(1 - (t - flitsT) / 450, 0, 1) * .9})`; g.fillRect(-hw, oy, hw * 2, RH); }
    if (R?.bal == i) { const [x, y] = balPlek(), q = Math.sin(t / 300) * 4; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, oy + 16); g.lineTo(x + q, oy + y - 22); g.stroke(); P.o(x + q, oy + y, 34, 34, "#ffd00033", 0); P.b(x + q - 5, oy + y - 25, 10, 8, 2, "#e09a00", 2); P.o(x + q, oy + y, 18, 18, "#ffd000", 3); P.o(x + q - 6, oy + y - 6, 4, 4, "#fff", 0); ster(P, x + q + 14, oy + y - 14, .7 + Math.sin(t / 160) * .5, "#fff"); }
    g.restore(); S.vrienden.filter(v => v.p && v.i == i).slice(0, 3).forEach((v, n) => slaper(v, [-.55, .56, .05][n] * hw, vloerY(i) - 2 + n * 3, .4, t));
  }
  if (onder > UREN.length * RH) { g.fillStyle = "#ffd000"; g.fillRect(-hw - 11, UREN.length * RH, hw * 2 + 22, H); }
  // jij
  const dans = R && !figV && mood != "heet" ? feestNu(R.i) : 0, wie = S.look.wie == null ? { wie: VASTE[Math.floor(t / 1100) % VASTE.length] } : S.look, y = figY - hup * dans * 11;
  if (ligt) slaper({ look: wie, naam: S.naam }, 0, y - (R?.i == UREN.length - 1 ? 24 : 0), KF * .8, t);
  else if (!R && S.look.wie == null) { popMaat = 0; tekenGroep(y, dakMaat, t); }
  else {
    g.fillStyle = "#0004"; if (!figV) { g.beginPath(); g.ellipse(0, figY, 46, 8, 0, 0, 7); g.fill(); }
    const chute = R && popMaat ? popMaat / KF : 1; if (figV > 3) P.gr(0, y - 262 * chute, .9 * chute * klem(figV / 9, .4, 1), () => { P.l("M-80 0L-16 96M80 0L16 96M-29 0L-8 92M29 0L8 92", INK, 2.5); P.s(PARA, "#e3170a", 3.5); P.in(PARA, () => { P.z("M-57 6C-57 -40 -30 -60 0 -60C-20 -50 -29 -30 -29 6ZM0 -60C20 -50 29 -30 29 6H0ZM57 6C57 -30 50 -44 30 -56H90V6Z", "#fff1d0"); }); P.l(PARA, INK, 3.5); }, Math.sin(t / 200) * .05);
    const lv = S.look.wie == null ? 1 : level(ik()), maat1 = R ? KF * (1 + (lv - 1) * .02) : dakMaat, kf = popMaat = !popMaat || kalm ? maat1 : popMaat + (maat1 - popMaat) * (1 - (figV ? .9 : .8) ** stap); g.save(); g.translate(0, y); g.scale(kf, kf); aura(g, lv, kalm ? 1500 : t); g.restore();
    // Het extra tikgebied van de kledingkast volgt je vechter op het dak.
    if (!R && S.look.wie != null) {
      kastje.style.setProperty("--voet", Math.round((y - c) * schaal) + "px");
      kastje.style.setProperty("--pop", kf * schaal + "px");
    }
    pop(wie, 0, y, kf, f, mood || ((t / 160 | 0) % 24 == 0 ? "dicht" : ""), kalm ? 0 : Math.sin(maatje * Math.PI / 2) * .05 * dans, 1 + (kalm || figV ? 0 : Math.sin(t / 240) * .014));
  }
  if (wolHier()) tekenWol(t); else wolUur = -1;
  if (R) { vignet(c, cx); klokken(c, boven, onder); }
  for (const p of deeltjes = deeltjes.filter(p => (p.t -= stap) > 0)) { p.x += p.vx * stap; p.y += p.vy * stap; p.vy += (p.z ?? .42) * stap; P.o(p.x, p.y, p.r, p.r, p.c, 1.8); }
  if (knalt) { const q = (t - knalt.s) / 850; if (q > 1) knalt = null; else P.gr(hw > 250 ? 150 : 112, y - 186, (hw > 250 ? 1 : .8) * Math.min(1, q * 7) * (q > .85 ? (1 - q) / .15 : 1) + .01, () => knalVorm(knalt.t, knalt.f, P), -.12); }
  // sneeuw buiten
  if (!kalm && boven < 3 * RH) { g.fillStyle = "#fff"; g.beginPath(); for (let i = 0; i < 60; i++) { const Y = (t * .045 * (1 + i % 3 * .4) + i * 97) % (H + 20) - 10 + c, x = (i * 137 + Math.sin(t / 900 + i) * 14 + 700) % W - cx; if (Y < -14 || (Y < 3 * RH && Math.abs(x) > hw + 16)) vlok(x, Y, 2 + i % 3); } g.fill(); }
  logo.style.transform = `translate(-50%,${(camBegin - c) * schaal}px)`; logo.hidden = !!R && c - camBegin > H;
}

/* ---------- stand bovenin ---------- */
const bons = el => { el.classList.remove("bons"); void el.offsetWidth; el.classList.add("bons"); };
function hud() {
  const aan = !!R;
  $("#hud").classList.toggle("strip", aan);
  const slot = aan && paneel.classList.contains("slot"); // in het hoofdmenu en op het eindscherm staat de menukaart als grote knop in beeld
  $("#pauze").hidden = !aan || slot; $("#kastje").hidden = opening;
  $("#b-menu").hidden = !aan || slot;
  if (!aan) return;
  $("#b-menu b").textContent = menuStand();
  $("#kastje b").textContent = aantalItems(S.bezit); // goud telt niet mee, net als in de kledingkast
}
// het gekozen item vliegt naar je kast
function vlieg(img) { const doel = $("#kastje"); if (kalm || !img) return bons(doel); const a = img.getBoundingClientRect(), b = doel.getBoundingClientRect(), e = img.cloneNode(); e.className = "vlieg"; Object.assign(e.style, { left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px" }); document.body.append(e); const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2; e.animate([{ transform: "none" }, { transform: `translate(${dx * .3}px,${dy * .5 - 40}px) scale(1.35) rotate(-12deg)`, offset: .45 }, { transform: `translate(${dx}px,${dy}px) scale(.25) rotate(20deg)` }], { duration: 700, easing: "ease-in" }).onfinish = () => { e.remove(); bons(doel); }; }
let rustKlok = 0;
// rust = hoelang knoppen na een schermwissel nog niets doen, zodat twee keer snel tikken geen scherm overslaat
const toon1 = (html, kl = "", rust = 550) => { sluitGroot(); clearTimeout(rustKlok); rustKlok = setTimeout(() => paneel.classList.remove("wacht"), rust); paneel.className = kl + (kl == "opening" ? "" : " uur") + " wacht"; paneel.innerHTML = html; paneel.scrollTop = 0; };
const K = (id, f) => { const e = document.getElementById(id); if (e) e.onclick = () => { sfx("klik"); f(e); }; };

/* ---------- beginscherm ---------- */
let bericht = "";
const foto = (look, kl = "") => `<span class="plaatje ${kl}" data-look="${esc(JSON.stringify(look))}"></span>`;
const kaart = (v, onder, kl = "", attr = "") => `<button class="vechter ${kl}" ${attr}>${foto(v.look)}<b>${esc(heet(v))}${echt(v) ? `<br>(${esc(echt(v))})` : ""}</b><span class="tekst">${onder}</span></button>`;
// elk portret precies zo groot als het op dit scherm te zien is, zodat ook de grote kaarten scherp zijn
const vulKaarten = el => el.querySelectorAll("[data-look]").forEach(e => { e.append(portret(JSON.parse(e.dataset.look), Math.round(klem((e.clientWidth || 150) * Math.min(3, Math.max(2, devicePixelRatio || 1)), 120, 900)))); e.removeAttribute("data-look"); });
const spreukVan = l => PERSONEN[l.wie]?.s || OPTIES.spreuk[uiterlijk(l)[9]], kaartTekst = l => `“${esc(spreukVan(l))}”`;
// De BLING-meter in de pagina. Nieuw verdiende sterren schitteren één keer: de eerste keer dat je je eigen meter ziet.
let blingVan = 6, blingOp = 0;
function blingMeter(v, eigen) {
  const n = level(v); if (eigen && n != S.bling) { if (n > S.bling) { blingVan = S.bling; blingOp = Date.now(); } S.bling = n; bewaar(); }
  const oud = Date.now() - blingOp, nieuw = i => eigen && oud < 2200 && i >= blingVan && i < n;
  return `<span class="bling${n > 5 ? " vol" : ""}" role="img" aria-label="BLING: ${n} van de 6 sterren">${[0, 1, 2, 3, 4, 5].map(i => `<svg viewBox="-13.5 -13.5 27 27" class="${i < n ? "goud" : ""}${nieuw(i) ? " nieuw" : ""}" style="--w:${i * -.7}s;--b:${400 + (i - blingVan) * 180 - oud}ms"><g transform="rotate(${BLING_SCHEEF[i]})">${i < n ? `<path class="rand" d="${BLING}"/><path class="geel" d="${BLING}"/><path class="glans" d="${BLING_GLANS}"/>` : `<path class="leeg" d="${BLING}"/>`}</g>${i < n ? `<path class="flits" d="${TWINKEL}"/>` : ""}</svg>`).join("")}</span>`;
}
const eigenBling = () => `<div class="blingmeter"><b>BLING</b>${blingMeter(ik(), true)}</div>`;
function verzameling() {
  const aantal = ITEMS.filter(x => S.bezit.includes(x.id)).length, over = telt(S.bezit) - aantal;
  return `<div class="verzameling"><b>${esc(heet(ik()))}</b><strong>${aantal} ${aantal === 1 ? "item" : "items"} verzameld</strong><span>${over ? `Nog ${over} te gaan` : "Collectie compleet!"}</span></div>`;
}
// Alle gerechten op volgorde. Een uur kan er twee hebben
const GANGEN = UREN.flatMap((h, i) => [h.gerecht, h.gerecht2].filter(Boolean).map(g => ({ u: h.u, i, g }))), menuStand = () => GANGEN.filter(x => S.menu.includes(x.u)).length;
const KAARTJE = `<svg class="kaartje" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 4Q7 2 12 5Q17 2 22 4V20Q17 18 12 21Q7 18 2 20ZM12 5V21" fill="#fff1d0"/><path d="M5 7v3a2 2 0 0 0 4 0V7M7 7v9M15 8l4-1M15 12l4-1M15 16l4-1"/></svg>`, BEKER = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5H3c0 5 2 7 5 7M17 5h4c0 5-2 7-5 7" fill="none"/><path d="M7 3h10v6c0 4-2 6-5 6s-5-2-5-6ZM10.500 15h3v3h-3ZM7 18h10v3H7Z" fill="#ffd000"/></svg>`, HUIS = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11v10h14V11" fill="#fff1d0"/><path d="M2 12 12 3l10 9" fill="none"/><path d="M10 21v-6h4v6" fill="#e3170a"/></svg>`;
const LUS = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.6-5.7M17.5 2.5v4.3h-4.3"/></svg>`; // het pijltje bij Speel nog een keer
function begin() {
  if (kiest) { kiest = false; bewaar(); }
  R = null; mood = ""; ligt = false; figY = figDoel = DAK; figV = 0; hud(); if (S.run) { S.run.nieuw ||= []; S.run.extra ||= []; S.run.nee ||= []; S.run.bollen ||= wolUren(S.run.i); }
  if (opening) {
    if ($("#durf")) return; toon1(`<button class="knop rood" id="durf">Ik durf nog steeds!</button><p class="tip-geluid">Speelt het beste met geluid aan</p>`, "opening"); plaatsLogo();
    return K("durf", () => { 
      const van = ankerY(); opening = false; logo.classList.add("schuift"); setTimeout(() => logo.classList.remove("schuift"), 900); begin(); if (kalm) return voetOp = null;
      schuif = { van, voet: ankerY() }; paneel.animate([{ translate: "0 calc(100% + 60px)" }, { translate: "0 0" }], { duration: 900, easing: "cubic-bezier(.2,1.15,.4,1)" });
    });
  }
  const gek = S.look.wie != null, hervat = gek && S.run;
  const profiel = gek ? `<div class="ik">
    <button id="b-kast" title="Kledingkast" aria-label="Kledingkast van ${esc(heet(ik()))}">${foto(S.look)}</button>
    ${verzameling()}
    ${S.vast ? PROEF ? `<button class="knop twee proef" id="wissel">Wissel<small>test</small></button>` : "" : `<button class="knop twee" id="wissel">Zet vast</button>`}
  </div>` : `<p class="vraag">Kerst met de vrienden. <span style="display:inline-block">Altijd gezellig.</span></p><p>Hoe lang hou jij het vol? Verzamel toffe merch en claim plek één!</p>`;
  const spelen = !gek ? `<button class="knop rood" id="wissel">Kies je vechter</button>`
    : hervat ? `<button class="knop rood" id="verder">Speel verder</button>`
    : `<button class="knop rood" id="start">Daar gaan we!</button>`;
  toon1(`${bericht ? `<p class="vraag">${bericht}</p>` : ""}${profiel}${spelen}
    <div class="rij hoofd"><button class="knop twee" id="b-kaart">${KAARTJE}Menukaart<b><span class="sr">, </span>${menuStand()}/${GANGEN.length}<span class="sr"> gerechten</span></b></button><button class="knop twee" id="b-score">${BEKER}Pronkkast</button></div>${hervat && S.run.i ? `<button class="stil lus" id="start">${LUS}Speel nog een keer!</button>` : ""}`);
  vulKaarten(paneel); plaatsLogo(); K("wissel", () => kies());
  const mag = () => S.vast || S.los || (kies(), false); // eerst weten wie je bent
  // Een lopende ronde wis je niet per ongeluk.
  K("start", () => { if (!mag()) return; if (!S.run || !S.run.i) return nieuweRonde();
    open("Nog een keer?", `<div class="pauze"><p>Je begint de dag opnieuw, om 10:00. Je bent nu al bij ${uurNaam(S.run.i)} en raakt deze ronde kwijt. Je items blijven van jou.</p><button class="knop rood" id="o-nee">Speel verder</button><button class="knop twee" id="o-ja">Begin opnieuw</button></div>`);
    K("o-nee", () => { sluit(); $("#verder").click(); }); K("o-ja", nieuweRonde); });
  K("verder", () => { if (!mag()) return; bericht = ""; R = S.run; verderNaar(); });
  K("b-kast", kast); K("b-kaart", menukaart); K("b-score", () => scorebord());
}
function nieuweRonde() { bericht = ""; if (S.run?.i) S.rondes++; R = { i: 0, p: 0, hoog: 0, r: S.rondes, nieuw: [], extra: [], nee: [], oud: S.best.p, bal: 1 + Math.random() * 22 | 0, bx: Math.random() * 4 | 0, bollen: wolUren() }; if (!vel.hidden) sluit(); valNaar(); }
function valNaar() {
  S.run = R; bewaar(); figDoel = vloerY(R.i); mood = ""; ligt = false; valMax = Math.max(17, (figDoel - figY) / 50); // ga je verder bij een later uur, dan suis je vanaf het dak langs alle kamers
  if (donker()) { muziek(); sfx("stroom"); } else sfx("val");
  intro();
}

/* pauze: het spel staat stil zolang dit open is */
function pauze() {
  if (R && vel.classList.contains("pauzevel")) return sluit(); // nog eens op de menuknop: verder spelen
  if (!R || !vel.hidden) return; geef("afstand"); vel.hidden = false; vel.className = "pauzevel"; paneel.hidden = true;
  vel.innerHTML = `<div class="pauze" role="dialog" aria-label="Pauze"><h2>Pauze</h2><button class="knop rood" id="p-door">${S.run ? "Verder spelen" : "Terug"}</button><button class="knop twee" id="p-menu">Naar hoofdmenu</button></div>`;
  K("p-door", sluit); K("p-menu", () => { R = null; bewaar(); sluit(); }); $("#p-door").focus({ preventScroll: true });
}
K("pauze", pauze); K("kastje", kast); K("b-menu", menukaart);

/* kies je vechter: een waaier van kaarten. Veeg, tik op een kaart of gebruik de pijltjes */
const bezet = (k, naam = S.naam) => LIVE && S.vrienden.some(v => v.live && v.look.wie == k && (k != ZELF || v.naam.toLowerCase() == naam.toLowerCase()));
// op een liggende telefoon staan de kaarten links en de knoppen rechts
const LIGGEND = matchMedia("(orientation:landscape) and (max-height:560px)");
function kies(naKeuze = sluit) {
  if (S.vast && !PROEF) return sluit();
  const l = [...PERSONEN.keys(), ...(EIGEN_VECHTER || S.look.wie == ZELF ? [ZELF] : [])], naam = k => k == ZELF ? S.naam || "Iemand anders" : PERSONEN[k].n; let doel = Math.max(0, S.look.wie == null ? 4 : l.indexOf(S.look.wie)), pos = doel, sleep = null, weg = false;
  open("Kies je vechter", `<div class="kiezer"><div class="waaier" id="waaier" tabindex="0" role="group" aria-label="Kaarten. Blader met de pijltjestoetsen.">${l.map((k, n) => kaart({ look: k == ZELF ? { wie: ZELF, eigen: S.look.eigen } : { wie: k }, naam: naam(k) }, k == ZELF ? "Maak je eigen vechter" : bezet(k) ? "Al gekozen" : kaartTekst({ wie: k }), k != ZELF && bezet(k) ? "bezet" : "", `data-n="${n}" tabindex="-1"`)).join("")}</div><div class="blader"><p class="spreuk" id="spreuk"></p><button class="knop" id="links" aria-label="Vorige kaart">◀</button><button class="knop rood" id="neem" aria-live="polite"></button><button class="knop" id="rechts" aria-label="Volgende kaart">▶</button></div></div>`);
  vulKaarten(vel); const w = $("#waaier"), kn = [...w.children];
  let formaat = ""; const zet = () => { const nu = innerWidth + "x" + innerHeight; if (nu != formaat) { formaat = nu; kn.forEach(e => e.style.minHeight = ""); } const H = Math.max(...kn.map(e => e.offsetHeight)); w.style.height = H + (LIGGEND.matches ? 34 : 78) + "px"; kn.forEach((e, n) => { const d = n - pos, a = Math.abs(d); e.style.transform = `translateX(-50%) rotate(${d * 12}deg) scale(${1 - Math.min(a, 1) * .1})`; e.style.minHeight = H + "px"; e.style.zIndex = 50 - Math.round(a * 4); e.style.visibility = a > 4.5 ? "hidden" : ""; e.style.setProperty("--schaduw", Math.min(.5, a * .4)); }); };
  const naar = n => { n = klem(n, 0, l.length - 1); if (n != doel) sfx("tik"); doel = n; const k = l[n]; $("#spreuk").innerHTML = kn[n].querySelector(".tekst").innerHTML; $("#neem").textContent = k == ZELF ? "Maak hem zelf" : bezet(k) ? "Ben jij dit?" : "Kies " + naam(k); $("#links").disabled = !n; $("#rechts").disabled = n == l.length - 1; };
  const neem = () => { sfx("klik"); l[doel] == ZELF ? maker(naKeuze) : bevestig(l[doel], naKeuze); };
  const f = () => { if (!w.isConnected) return; if (!sleep) pos = kalm || Math.abs(doel - pos) < .002 ? doel : pos + (doel - pos) * .2; zet(); requestAnimationFrame(f); };
  w.onpointerdown = e => { sleep = null; weg = false; const x = e.clientX, p0 = pos; let vx = 0, lx = x;
    w.onpointermove = m => { const d = m.clientX - x; if (!sleep && Math.abs(d) < 8) return; if (!sleep) { sleep = weg = true; w.setPointerCapture(m.pointerId); } vx = vx * .5 + (m.clientX - lx) * .5; lx = m.clientX; pos = klem(p0 - d / 115, -.4, l.length - .6); };
    w.onpointerup = w.onpointercancel = () => { w.onpointermove = null; if (sleep) { sleep = null; naar(Math.round(pos - klem(vx / 28, -.7, .7))); } }; };
  kn.forEach((e, n) => e.onclick = () => { if (weg) return; n == doel ? neem() : naar(n); });
  w.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); naar(doel + d); } else if (e.key == "Enter") { e.preventDefault(); neem(); } };
  $("#links").onclick = () => naar(doel - 1); $("#rechts").onclick = () => naar(doel + 1); K("neem", neem); naar(doel); f(); w.focus({ preventScroll: true });
}
/* je vechter vastzetten: daarna kun je niet meer wisselen */
function bevestig(k, naKeuze) {
  const al = bezet(k), look = { ...S.look, wie: k, eigen: [...S.look.eigen] }, naam = esc(heet({ look, naam: S.naam }));
  open(al ? "Ben jij dit?" : "Dit word jij", `<form class="papier vastzet" id="vastform">${foto(look)}<p class="vraag">${al ? `${naam} is al gekozen` : naam}</p><p>${al ? "Ben jij dat? <b>Kies je geheime dier</b> en speel hier verder." : "<b>Kies een geheim dier.</b> Dat is je wachtwoord, dus onthoud het goed!"}</p>
    <div class="dieren" id="dieren" role="radiogroup" aria-label="Geheim dier">${GEHEIM.map(([n], i) => `<label><input type="radio" name="dier" value="${i + 1}"><img src="${dier(i)}" alt="${n}"></label>`).join("")}</div><p class="melding" role="status"></p><button class="knop rood" id="vastknop">${al ? "Dat ben ik" : "Dit ben ik"}</button><button type="button" class="knop twee" id="anders">Toch een ander</button></form>`);
  vulKaarten(vel); K("anders", () => kies(naKeuze)); $("#dieren").onchange = () => { sfx("klik"); zeg(""); }; const zeg = t => { const m = $("#vastform .melding"); if (m) m.textContent = t; };
  $("#vastform").onsubmit = async e => { e.preventDefault(); const klaar = () => { bewaar(); sfx("buit"); naKeuze(); }, keus = $("#dieren input:checked");
    if (!keus) return zeg("Kies eerst een dier."); if (!LIVE) { S.look = look; S.vast = 1; return klaar(); }
    const pin = keus.value.padStart(4, "0"), knop = $("#vastknop"); if (knop.disabled) return; knop.disabled = true; zeg("Even controleren...");
    const fout = await zetVast(look, pin); if (!fout) { bericht = al ? "Welkom terug! Je spullen staan klaar." : ""; return knop.isConnected ? klaar() : bewaar(); } if (!knop.isConnected) return; knop.disabled = false;
    if (fout == "pin" && !al) { bevestig(k, naKeuze); return zeg("Net gekozen door iemand anders."); }
    zeg({ pin: "Dat is niet het goede dier.", wacht: "Te vaak geprobeerd. Wacht tien minuten.", vol: "De Pronkkast is vol.", heeftal: "Je hebt al een vechter. Ververs de pagina." }[fout] || "Geen verbinding. Probeer het nog een keer.");
    if (fout == "lijn" && !al && !$("#alvast")) { $("#anders").insertAdjacentHTML("beforebegin", `<button type="button" class="knop twee" id="alvast">Speel alvast zonder live Pronkkast</button>`); K("alvast", () => { S.look = look; S.los = 1; klaar(); }); } };
}
const NAMEN = { versie: "Versie", huid: "Huid", haar: "Kapsel", kleur: "Haarkleur", gezicht: "Gezicht", outfit: "Outfit", hoofd: "Hoofd", attribuut: "In de hand", decor: "Decor", spreuk: "Lijfspreuk" };
function maker(naKeuze) {
  open("Maak je vechter", `<div class="kast"><div class="etalage" id="spiegel"></div><div class="binnen maak"><label for="mnaam"><b>Strijdnaam</b></label><input type="text" id="mnaam" maxlength="14" autocomplete="off" value="${esc(S.naam)}"><button class="knop twee" id="gok">Verras me</button><div id="keuzes"></div><p class="melding" role="status"></p><button class="knop rood" id="klaar">Klaar</button></div></div>`);
  const vul = () => { $("#spiegel").replaceChildren(portret({ wie: ZELF, eigen: S.look.eigen }, 420)); $("#keuzes").innerHTML = SLEUTELS.map((k, n) => `<div class="keuze"><b>${NAMEN[k]}</b><div>${OPTIES[k].map((o, i) => `<button class="knop ${S.look.eigen[n] == i ? "aan" : ""}" data-n="${n}" data-i="${i}">${o}</button>`).join("")}</div></div>`).join(""); $("#keuzes").querySelectorAll("button").forEach(b => b.onclick = () => { S.look.eigen[b.dataset.n] = +b.dataset.i; bewaar(); sfx("klik"); vul(); }); };
  vul(); $("#mnaam").oninput = e => { S.naam = e.target.value.trim(); bewaar(); }; K("gok", () => { S.look.eigen = SLEUTELS.map(k => Math.random() * OPTIES[k].length | 0); bewaar(); vul(); }); K("klaar", () => { if (S.naam.length < 2) { $("#vel .melding").textContent = "Vul eerst een strijdnaam in."; return $("#mnaam").focus(); } bevestig(ZELF, naKeuze); });
}

/* ---------- een uur ---------- */
// Elk uur loot een vraag die je nog niet had. Wisselt meerkeuze, typen en schuiven zoveel mogelijk af; je allereerste vraag is meerkeuze.
const soort = v => v.kies ? "kies" : v.noem ? "noem" : "schuif";
function kiesVraag() {
  const u = UREN[R.i].k || UREN[R.i].u, l = VRAGEN[u]; if (R.vraag?.[0] == R.i && l[R.vraag[1]]) return l[R.vraag[1]]; // na verversen dezelfde vraag
  const gehad = (S.gehad ||= {})[u] ||= [], rij = R.soorten ||= []; let over = l.map((_, k) => k).filter(k => !gehad.includes(k));
  if (!over.length) { const vorige = gehad.at(-1); gehad.length = 0; over = l.map((_, k) => k).filter(k => l.length < 2 || k != vorige); }
  const liever = f => { const m = over.filter(k => f(soort(l[k]))); if (m.length) over = m; };
  if (!R.r && !R.i) liever(s => s == "kies"); if (rij.at(-1) == "noem") liever(s => s != "noem"); if (rij.length > 1 && rij.slice(-2).every(s => s == "kies")) liever(s => s != "kies");
  const k = wissel(over)[0]; gehad.push(k); rij.push(soort(l[k])); R.vraag = [R.i, k]; bewaar(); return l[k];
}
const DOEL = { oven: "kip", tap: "bierhelm", snij: "mes", stapel: "borden", heat: "draak", bed: "teddy", licht: "nachtkijker", dans: "cactus", sneeuw: "pinguin" };
// Een uur met een gerecht heet in het spel precies zoals op de menukaart.
const opKaart = h => h[h.hier || "gerecht"], uurTitel = h => opKaart(h)?.[0] || h.n;
function intro() {
  const h = UREN[R.i], d = DOEL[h.mini], g = opKaart(h), titel = h.kop || uurTitel(h); hud(); if (h.gerecht && !S.menu.includes(h.u)) { S.menu.push(h.u); bewaar(); hud(); bons($("#b-menu")); }
  const knop = `<button class="knop rood" id="kom">${esc(h.b || "Ik durf!")}</button>`;
  toon1(h.mini ? `<div class="minigame ${titel.length > 15 ? "lang" : ""}"><b role="heading" aria-level="2">${esc(titel)}</b></div>${g ? `<p>${esc(g[1])}</p>` : ""}<div class="doel"><img src="${icon(hoger(d), !S.bezit.includes(d))}" alt=""><span>${esc(h.t)}</span></div>${knop}` : `<h2>${esc(titel)}</h2><p>${esc(g ? g[1] : h.t)}</p>${knop}`, h.mini ? "spel" : "entree");
  if (h.mini && R.i && !donker()) setTimeout(() => sfx("buit"), 350);
  K("kom", () => h.mini ? MINI[h.mini]() : vraag(kiesVraag()));
}
// speelklok: loopt niet door als er een scherm overheen ligt, het tabblad weg is of de knoppen nog even wachten
function lus(el, fn) { let v = performance.now(), t = 0; const f = n => { if (!el.isConnected) return; const d = vel.hidden && !paneel.classList.contains("wacht") ? klem((n - v) / 1000, 0, .05) : 0; v = n; t += d; if (fn(t, d) !== false) requestAnimationFrame(f); }; requestAnimationFrame(f); }
const straks = (ms, f) => { const r = R, e = paneel.firstElementChild; setTimeout(() => { if (R === r && e.isConnected) f(); }, ms); };
function timer(sec, op) {
  const el = $(".tijd"), tot = sec, o = { rest: 1, af: false, stop() { o.af = true; } }; let sl = 99;
  lus(el, t => { if (o.af) return false; o.rest = klem(1 - t / tot, 0, 1); el.firstChild.style.transform = `scaleX(${o.rest})`; el.classList.toggle("kort", o.rest < .25); const s = Math.ceil(o.rest * tot); if (s < sl && s < 5) sfx("tik"); sl = s; if (!o.rest) { o.af = true; op(); return false; } }); return o;
}
const TIJD = `<div class="tijd"><i></i></div>`;
const norm = s => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
const afstand = (a, b) => { if (Math.abs(a.length - b.length) > 1) return 9; const d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let v = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const w = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, v + (a[i - 1] != b[j - 1])); v = w; } } return d[b.length]; };
function zoek(invoer, l) {
  const kaal = s => s.replace(/(tjes|jes|tje|je|en|s)$/, ""), lijst = l.split(",").map(x => { const [w, p] = x.split(":"); return { w: w.split("/").map(norm), toon: w.split("/")[0].trim(), p: +p }; }), q = norm(invoer), qs = invoer.split(/[^\p{L}\p{N}]+/u).map(norm).filter(Boolean); if (q.length < 2) return null;
  const tests = [w => w == q, w => qs.includes(w), w => kaal(w).length > 2 && kaal(w) == kaal(q), w => q.length > 4 && w.length > 4 && afstand(w, q) < 2, w => w.length > 3 && q.includes(w), w => q.length > 4 && w.startsWith(q)];
  for (const f of tests) { const m = lijst.find(x => x.w.some(f)); if (m) return m; } return null;
}
const snelheid = t => Math.round(t.rest * 50);
function vraag(v) {
  if (v.kies) {
    const a = wissel(v.a), vlucht = UREN[R.i].u == "00:00";
    toon1(`${TIJD}<p class="vraag">${esc(v.kies)}</p><div class="rij">${a.map((x, k) => `<button class="knop ${vlucht ? "vlucht" : ""}" data-k="${k}">${esc(x[0])}</button>`).join("")}</div>`);
    const kn = [...paneel.querySelectorAll("[data-k]")], klaar = (k, laat) => { t.stop(); const snel = laat ? 0 : snelheid(t); kn.forEach((b, j) => { b.disabled = true; b.classList.add(j == k ? "goed" : "weg"); }); straks(450, () => uitslag({ basis: a[k][1], snel, tekst: (laat ? `De kip koos voor jou: “${a[k][0]}”. ` : "") + a[k][2], item: a[k][3] })); };
    const t = timer(vlucht ? 25 : 20, () => klaar(Math.random() * a.length | 0, true)); let mis = 0;
    kn.forEach((b, k) => b.onclick = () => { if (vlucht && mis < 3) { mis++; sfx("slok"); b.style.transform = `translate(${(Math.random() < .5 ? -1 : 1) * (30 + Math.random() * 50)}px,${-20 - Math.random() * 60}px) rotate(${Math.random() * 20 - 10}deg)`; b.textContent = ["Mis", "Bijna", "Net niet"][mis - 1]; setTimeout(() => { b.textContent = a[k][0]; b.style.transform = ""; }, 700); return; } klaar(k); });
  } else if (v.noem) {
    toon1(`${TIJD}<p class="vraag">${esc(v.noem)}</p><form class="invoer"><label class="sr" for="antw">Jouw antwoord</label><input type="text" id="antw" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" maxlength="40" placeholder="Typ je antwoord"><button class="knop rood">Zeg het</button></form><button class="stil" id="pas">Mijn hoofd is leeg</button>`);
    const leeg = () => { t.stop(); uitslag({ basis: 60, tekst: "Een leeg hoofd is ook een hoofd." }); };
    const zeg = () => { const w = $("#antw").value.trim(); if (norm(w).length < 2) return false; const m = zoek(w, v.l), p = m ? Math.max(60, m.p) : 120, snel = snelheid(t); t.stop();
      uitslag({ basis: p, snel, zeld: p >= 200, tekst: `“${w}”. ` + (p >= 200 ? "De jury staat op de stoelen." : wissel(p >= 110 ? ["Daar wordt even stil van genoten.", "De jury knikt langzaam.", "Oh, dat is een mooie."] : ["Staat genoteerd.", "Daar heeft de jury ook zin in.", "Prima. Volgende gang."])[0]) }); return true; };
    const t = timer(25, () => zeg() || leeg()); $("form.invoer").onsubmit = e => { e.preventDefault(); if (!zeg()) { paneel.classList.remove("schud"); void paneel.offsetWidth; paneel.classList.add("schud"); $("#antw").focus(); } };
    if (matchMedia("(hover:hover)").matches) $("#antw").focus(); K("pas", leeg);
  } else {
    toon1(`${TIJD}<p class="vraag">${esc(v.schuif)}</p><output class="groot" id="uitk">${v.start}${v.eenheid}</output><label class="sr" for="schuif">${esc(v.schuif)}</label><input type="range" id="schuif" min="${v.van}" max="${v.tot}" value="${v.start}"><button class="knop rood" id="vast">Doe maar</button>`);
    $("#schuif").oninput = e => { $("#uitk").textContent = e.target.value + v.eenheid; bons($("#uitk")); };
    const af = () => { const snel = snelheid(t), r = v.r.find(x => +$("#schuif").value <= x[0]) || v.r.at(-1); t.stop(); uitslag({ basis: r[1], snel, tekst: r[2] }); }, t = timer(20, af); K("vast", af);
  }
}

/* ---------- minispelletjes: meer kunnen is meer punten, en voor de besten een speciaal item ---------- */
const veld = h => { const c = $("#veld"), b = c.clientWidth; c.width = b * 2; c.height = h * 2; c.style.height = h + "px"; const g = c.getContext("2d"); g.scale(2, 2); return { c, g, b, h, P: pen(g, 1), plek: e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * b / r.width, (e.clientY - r.top) * h / r.height]; } }; };
const GROENTE = [
  P => { P.s("M-4 -20C-14 -36 -8 -40 -2 -26C-2 -42 6 -42 4 -26C10 -38 16 -34 6 -20Z", "#2b8a3e", 2.5); P.s("M-13 -18Q0 -26 13 -18C12 4 6 24 0 34C-6 24 -12 4 -13 -18Z", "#ff7a00"); P.l("M-10 -6H-2M4 4H9M-6 14H0", "#b84d00", 2.5); },
  P => { P.b(-4, -34, 8, 14, 3, "#2b8a3e"); P.s("M0 -20C8 -30 28 -26 26 -4C25 18 14 28 6 24Q0 20 -6 24C-14 28 -25 18 -26 -4C-28 -26 -8 -30 0 -20Z", "#e3170a"); P.l("M-16 -12C-19 -2 -16 8 -12 14", "#ff8a7a", 5); },
  P => { for (const [x, y] of [[-15, -8], [15, -8], [0, -18], [-9, -20], [10, -19]]) P.o(x, y, 13, 12, "#5fae3a"); P.s("M-9 2H9L7 30H-7Z", "#a5dc6a"); },
  P => { P.s("M0 -34C4 -20 24 -14 24 6C24 22 12 30 0 30S-24 22 -24 6C-24 -14 -4 -20 0 -34Z", "#c23a8a"); P.l("M-8 -14C-16 0 -14 16 -6 26M8 -14C16 0 14 16 6 26M0 -20V28", "#7a1f56", 2.5); },
  P => { P.o(0, 0, 25, 25, "#7cc142"); P.s("M0 -25C-18 -18 -24 0 -14 18C-4 8 0 -8 0 -25ZM0 -25C18 -18 24 0 14 18C4 8 0 -8 0 -25Z", "#a5dc6a", 2.5); }
];
const VINGER = P => { P.s("M-9 -30C-9 -40 9 -40 9 -30V2C20 -2 26 6 24 18C22 32 8 36 -6 34C-20 32 -22 14 -9 8Z", "#f2b98a"); P.b(-5, -34, 10, 12, 5, "#ffd9d4", 2); P.b(-11, -14, 22, 11, 2, "#fff1d0", 2.5); };
const FLES = "M13 4H27V17C27 23 35 25 35 33V60Q35 67 28 67H12Q5 67 5 60V33C5 25 13 23 13 17Z";
const MINI = {
  oven() { // stop de wijzer als de kip goudbruin is
    toon1(`${TIJD}<canvas id="veld" class="ruit" aria-hidden="true"></canvas><div class="oven"><span>Rauw</span><b>Goudbruin</b><span>Kool</span><i></i></div><button class="knop rood" id="stop">Eruit!</button>`);
    let x = 0, klaar = 0; const w = $(".oven i"), t = timer(12, () => { x = 100; af(); }), { c, g, b, h, P } = veld(Math.round(klem(innerHeight * .2, 78, 178))), rook = [];
    // de kleur van de kip loopt met de wijzer mee: van bleek via goudbruin naar zwart
    const VEL = [[0, "#ffd9cc", "#efb3a4"], [30, "#ffd59a", "#e5a765"], [50, "#f0a044", "#c46f22"], [62, "#dd8026", "#a8530f"], [76, "#6b3517", "#48200c"], [100, "#2a1a17", "#170d0b"]];
    const kleur = k => { const i = Math.max(1, VEL.findIndex(v => v[0] >= x)), [p, q] = [VEL[i - 1], VEL[i]]; return mengHex(p[k], q[k], klem((x - p[0]) / (q[0] - p[0]), 0, 1)); };
    lus(w, (f, d) => {
      if (!klaar) { x = 50 - 50 * Math.cos(f * (1.9 + f * .12)); w.style.left = x + "%"; } else klaar += d;
      const goed = Math.abs(x - 56), raak = klaar && goed < 13, k = h / 150, m = b / 2, gloed = .75 + Math.sin(f * 5) * .1, hup = klaar ? Math.max(0, Math.sin(Math.min(1, klaar / .4) * Math.PI)) : 0;
      const v = g.createRadialGradient(m, h * 1.05, 5, m, h * .7, b * .62); v.addColorStop(0, raak ? "#ffe34d" : "#ff9a1f"); v.addColorStop(.55, "#c8420a"); v.addColorStop(1, "#3a0d05"); g.fillStyle = v; g.fillRect(0, 0, b, h); if (raak) straal(g, m, h * .55, b, 18, "#fff4b055", f * .4);
      g.lineCap = "round"; for (const [y, a] of [[9 * k, .9], [h - 9 * k, 1]]) for (const [kl, z] of [[INK, 9 * k], ["#ff3b1a", 5 * k], ["#ffd76a", 2 * k]]) { g.globalAlpha = kl == INK ? 1 : gloed * a; g.strokeStyle = kl; g.lineWidth = z; g.beginPath(); g.moveTo(14, y); g.lineTo(b - 14, y); g.stroke(); } g.globalAlpha = 1;
      g.strokeStyle = INK; g.lineWidth = 4 * k; g.beginPath(); for (let q = 118 * k, i = 0; i < 1; i++) { g.moveTo(0, q); g.lineTo(b, q); } g.stroke(); for (let q = m % 26 - 26; q < b; q += 26) { g.lineWidth = 2; g.globalAlpha = .5; g.beginPath(); g.moveTo(q, 118 * k); g.lineTo(q - 6, 130 * k); g.stroke(); } g.globalAlpha = 1;
      const vel = kleur(1), donker = kleur(2), tril = !klaar && x > 66 ? Math.sin(f * 60) * 1.2 : 0;
      P.gr(m + tril, 116 * k - hup * 16 * k, k * (1 + hup * .1), () => {
        P.s("M-92 -14H92L80 6H-80Z", "#8f9cab", 3.5); P.l("M-82 -9H82", "#dfe6ee", 3); for (const [q, kl] of [[-66, "#7cc142"], [-50, "#ff7a00"], [54, "#ff7a00"], [70, "#7cc142"]]) P.o(q, -16, 9, 8, kl, 2.5);
        for (const z of [1, -1]) P.gr(0, 0, z, () => { P.b(66, -56, 20, 9, 4, "#fff1d0", 2.5); P.o(87, -57, 6, 5.500, "#fff1d0", 2.5); P.o(86, -47, 6, 5.500, "#fff1d0", 2.5); P.s("M30 -20C28 -52 48 -68 66 -62C78 -56 74 -34 52 -18Z", vel, 3); });
        P.s("M-58 -16C-66 -60 -34 -86 0 -86S66 -60 58 -16C36 -6 -36 -6 -58 -16Z", vel, 3.5); P.z("M30 -78C50 -64 56 -40 52 -18C36 -10 12 -10 -4 -11C30 -20 42 -46 30 -78Z", donker); P.l("M-42 -46C-38 -62 -28 -71 -14 -74", "#ffffff99", 6); P.l("M-12 -30q6 5 12 0M10 -44q6 5 12 0M-30 -26q5 4 10 0", donker, 3);
      });
      // damp, en rook als hij te ver gaat
      if (d && Math.random() < (x > 66 ? .5 : x > 40 ? .12 : 0)) rook.push({ x: m + (Math.random() - .5) * 110 * k, y: 40 * k, r: 5 + Math.random() * 6, t: 1, z: x > 66 }); for (const o of rook) { o.t -= d * 1.1; o.y -= 34 * d; o.x += Math.sin(f * 4 + o.r) * .4; if (o.t > 0) { g.globalAlpha = o.t * .6; P.o(o.x, o.y, o.r * (2 - o.t), o.r * (2 - o.t), o.z ? "#3a2c2a" : "#fff", 0); } } g.globalAlpha = 1; while (rook[0]?.t <= 0) rook.shift();
      if (goed < 7 || raak) for (let i = 0; i < 5; i++) ster(P, m + [-104, -70, 78, 108, 2][i] * k, [40, 22, 26, 52, 14][i] * k, (.7 + Math.sin(f * 9 + i * 2) * .45) * Math.max(.7, k), i % 2 ? "#fff" : "#ffd000", 2);
      g.fillStyle = "#ffffff1f"; for (const [p, q] of [[.1, .2], [.23, .27]]) { g.beginPath(); g.moveTo(b * p, 0); g.lineTo(b * q, 0); g.lineTo(b * q - h * .5, h); g.lineTo(b * p - h * .5, h); g.fill(); } // glans op het ruitje
    });
    const af = () => { if (klaar) return; klaar = .001; t.stop(); w.parentElement.classList.add("klaar"); const d = Math.abs(x - 56); straks(850, () => uitslag({ basis: Math.max(50, Math.round(220 - d * 6)), item: d < 3 ? "kip" : null, tekst: d < 3 ? "Perfect gegaard." : d < 13 ? "Goudbruin." : x < 56 ? "Deze kip loopt nog." : "Heel krokant." })); };
    K("stop", af);
  },
  snij() { // veeg door de groente, niet door de vinger
    toon1(`${TIJD}<canvas id="veld" tabindex="0" aria-label="Snijveld. Met de spatiebalk snijd je de hoogste groente."></canvas>`);
    const { c, g, b, h, P, plek } = veld(214), l = [], spat = []; let n = 0, au = 0, v = .2, spoor = [], vorig = null, klaar = false;
    const t = timer(14, () => { klaar = true; straks(350, () => uitslag({ basis: klem(50 + n * 9 - au * 15, 50, 230), item: n >= 18 && !au ? "mes" : null, tekst: `${n} stuks gesneden${au ? ` en ${au == 1 ? "één vinger" : au + " vingers"}.` : "."}` })); });
    const snij = o => { if (o.af || klaar) return; o.af = 1; if (o.k < 0) { au++; sfx("fout"); knal("AU!", "#fff1d0"); bons(c); } else { n++; sfx("tik"); } for (let i = 0; i < 7; i++) spat.push({ x: o.x, y: o.y, vx: (Math.random() - .5) * 260, vy: -Math.random() * 220, t: .5, c: o.k < 0 ? "#e3170a" : ["#ff7a00", "#e3170a", "#5fae3a", "#c23a8a", "#a5dc6a"][o.k] }); };
    const raak = ([x, y], [p, q]) => l.forEach(o => { const m = (p - x) ** 2 + (q - y) ** 2, i = m ? klem(((o.x - x) * (p - x) + (o.y - y) * (q - y)) / m, 0, 1) : 0; if (Math.hypot(o.x - x - i * (p - x), o.y - y - i * (q - y)) < (o.k < 0 ? 24 : 36)) snij(o); });
    c.onpointerdown = e => { e.preventDefault(); c.setPointerCapture?.(e.pointerId); const p = plek(e); vorig = p; spoor = [[...p, .15]]; raak(p, p); }; c.onpointermove = e => { if (!e.buttons && e.pointerType != "mouse") return; const p = plek(e); raak(vorig || p, p); vorig = p; spoor.push([...p, .15]); }; c.onpointerup = c.onpointercancel = c.onpointerleave = () => { vorig = null; spoor = []; };
    c.onkeydown = e => { if (e.key == " ") { e.preventDefault(); const o = l.filter(o => !o.af && o.k >= 0 && o.y < h).sort((a, b) => a.y - b.y)[0]; if (o) snij(o); } };
    lus(c, (f, d) => {
      if (!klaar && (v -= d) < 0) { v = Math.max(.36, .62 - f * .02); const x = b * (.14 + Math.random() * .72); l.push({ af: 0, x, y: h + 34, vx: (b / 2 - x) * (.2 + Math.random() * .5), vy: -(400 + Math.random() * 60), a: Math.random() * 6, va: (Math.random() - .5) * 6, k: Math.random() < .17 ? -1 : Math.random() * 5 | 0 }); }
      g.fillStyle = "#e0b070"; g.fillRect(0, 0, b, h); g.fillStyle = "#c98f4e"; for (let y = 26; y < h; y += 44) g.fillRect(0, y, b, 4);
      for (const o of l) { o.vy += 480 * d; o.x += o.vx * d; o.y += o.vy * d; o.a += o.va * d; if (o.af) o.af += d * 5; for (const m of o.af ? [-1, 1] : [0]) { g.save(); g.translate(o.x + m * o.af * 9, o.y); g.rotate(o.a); if (m) { g.beginPath(); g.rect(m < 0 ? -60 : 0, -60, 60, 120); g.clip(); } (o.k < 0 ? VINGER : GROENTE[o.k])(P); g.restore(); } }
      for (let i = l.length; i--;) if (l[i].y > h + 60 && l[i].vy > 0) l.splice(i, 1);
      for (const s of spat) { s.t -= d; s.vy += 500 * d; s.x += s.vx * d; s.y += s.vy * d; if (s.t > 0) P.o(s.x, s.y, 5, 5, s.c, 1.5); } for (let i = spat.length; i--;) if (spat[i].t < 0) spat.splice(i, 1);
      for (const p of spoor) p[2] -= d; spoor = spoor.filter(p => p[2] > 0); if (spoor.length > 1) { for (const [k, w] of [[INK, 9], ["#fff", 5]]) { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); spoor.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); } }
      P.t(n, 30, 28, 38, "#ffd000", 7); P.t(n, 30, 28, 38, "#ffd000");
    });
  },
  tap() { // houd ingedrukt om te schenken
    toon1(`<canvas id="glas" width="480" height="528"></canvas><button class="knop rood" id="tap" style="touch-action:none;user-select:none;-webkit-user-select:none">Houd vast om te tappen</button>`);
    const c = $("#glas").getContext("2d"), P = pen(c), doel = 72, TUIT = 32, BODEM = 220, X = 112; let v = 0, open = false, klaar = false, sn = 22, kop = TUIT, staart = TUIT, hendel = 0, val = 0;
    lus($("#glas"), (f, d) => { if (open && !klaar) { sn += d * 34; v += sn * d; if (v > 108) af(); } const loopt = open && !klaar;
      const h = Math.min(100, v) * 1.6, vlak = BODEM - Math.max(4, h), s = Math.min(24, v * .4), top = vlak - s;
      // kop = onderkant van de straal, staart = bovenkant: hij valt uit de kraan en loopt er na het loslaten ook weer uit
      if (loopt) { if (staart > TUIT) kop = TUIT; staart = TUIT; val = Math.min(620, val + 1500 * d); kop = Math.min(vlak, kop + val * d); } else if (staart < vlak) { staart = Math.min(vlak, staart + 520 * d); kop = Math.min(vlak, kop + 520 * d); val = 0; }
      hendel += ((loopt ? 1 : 0) - hendel) * Math.min(1, d * 16);
      c.setTransform(2, 0, 0, 2, 8, 72); c.clearRect(-4, -36, 240, 264);
      P.l("M158 100C200 92 200 180 158 172", INK, 20); P.l("M158 100C200 92 200 180 158 172", "#dff1ff", 12); P.b(66, 48, 94, 174, 10, "#eaf6ff", 0);
      if (h > 1) { P.b(68, vlak, 90, h + 2, 7, "#ffb400", 0); c.fillStyle = "#e88f00"; c.fillRect(141, vlak + 4, 15, h - 8); c.fillStyle = "#ffe38a"; c.fillRect(76, vlak + 8, 7, Math.max(0, h - 20)); for (let i = 0; i < 9; i++) if (h > 24) P.o(90 + i * 6.3 + Math.sin(f * 3 + i) * 2, BODEM - 8 - (f * (34 + i % 3 * 16) + i * 41) % (h - 14), 1.6 + i % 3 * .7, 1.6 + i % 3 * .7, "#fff1d0", 0); }
      if (kop - staart > 3) { // de straal: boven breed, naar onderen smaller, met een lichte rimpeling
        const rand = kant => { const n = 9; for (let i = 0; i <= n; i++) { const q = kant > 0 ? i / n : 1 - i / n, y = staart + (kop - staart) * q, w = 6.4 - 2.3 * Math.min(1, (y - TUIT) / 90) + Math.sin(y * .13 - f * 24) * .75; c.lineTo(X + kant * w, y); } };
        c.beginPath(); rand(1); rand(-1); c.closePath(); c.strokeStyle = INK; c.lineWidth = 4.5; c.stroke(); c.fillStyle = "#ffb400"; c.fill(); c.strokeStyle = "#ffe89a"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(X - 1.6, staart + 4); c.lineTo(X - 1.2, Math.max(staart + 4, kop - 6)); c.stroke();
      }
      if (h > 1) { // schuim dat een beetje leeft, en opspat waar de straal landt
        const raakt = kop >= vlak - 1 && staart < vlak - 6, bult = i => 6 + Math.min(3, s * .14) + Math.sin(f * 4 + i * 2.1) * 1; c.save(); c.beginPath(); c.roundRect(66, 10, 94, 212, 10); c.clip(); c.beginPath(); c.rect(66, top, 94, s + 5); for (let i = 0; i < 7; i++) { c.moveTo(67 + i * 15.4 + bult(i), top + 1); c.arc(67 + i * 15.4, top + 1, bult(i), 0, 7); } c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.fillStyle = "#fff"; c.fill(); for (let i = 0; i < 4; i++) if (s > 9) P.o(80 + i * 22, top + s * .55 + (i % 2 ? 3 : -2), 2.6, 2.2, "#d8e6f2", 0); c.restore();
        if (raakt) for (let i = 0; i < 5; i++) { const q = (f * 3.2 + i * .2) % 1, k = i % 2 ? 1 : -1; P.o(X + k * (5 + q * (12 + i * 3)), top - 3 - Math.sin(q * Math.PI) * (9 + i * 2), 3.4 * (1 - q * .5), 3.4 * (1 - q * .5), "#fff", 1.8); }
      }
      P.b(66, 48, 94, 174, 10, null, 4); P.l("M76 62V96", "#fff", 5);
      const y = BODEM - doel * 1.6; c.fillStyle = "#e3170a"; c.fillRect(52, y - 2, 122, 4); P.gr(34, y, 1, () => P.s("M0 -11L22 0L0 11Z", "#e3170a", 3));
      // de kraan
      P.gr(X, 14, 1, () => { P.b(-5, -34, 10, 34, 4, "#7a1f2b", 3); P.b(-8, -46, 16, 24, 7, "#e3170a", 3); }, hendel * .5); P.b(X - 8, 8, 128, 15, 5, "#ffd000", 3.5); P.b(X - 9, 12, 18, TUIT - 11, 4, "#ffd000", 3.5); P.l(`M${X + 8} 13H${X + 100}`, "#fff4b0", 3); if (!loopt && !v && Math.sin(f * 3) > 0) { const q = f * .9 % 1; P.o(X, TUIT + 4 + q * q * 60, 2.6, 3.6, "#ffb400", 1.6); }
    });
    const af = () => { if (klaar) return; klaar = true; const d = Math.abs(v - doel); straks(750, () => uitslag({ basis: Math.max(50, Math.round(220 - d * 5)), item: d < 3 ? "bierhelm" : null, tekst: v > 105 ? "De kat likt het op." : d < 3 ? "Op de millimeter. Proost!" : d < 13 ? "Prima biertje. Proost!" : v < doel ? "Een half glas." : "Gul geschonken." })); };
    let sinds = 0; // een korte tik per ongeluk telt niet als tappen
    const b = $("#tap"), aan = e => { e.preventDefault(); if (!klaar) { open = true; sinds = performance.now(); sfx("slok"); } }, los = () => { if (!open) return; open = false; if (performance.now() - sinds < 160) { v = 0; sn = 22; } else af(); }; b.onpointerdown = e => { b.setPointerCapture?.(e.pointerId); aan(e); }; b.onpointerup = b.onpointercancel = los; b.oncontextmenu = e => e.preventDefault(); b.onkeydown = e => { if ((e.key == " " || e.key == "Enter") && !e.repeat) aan(e); }; b.onkeyup = los; b.onblur = los;
  },
  stapel() { // laat elk bord recht op de stapel vallen
    toon1(`${TIJD}<canvas id="veld"></canvas><button class="knop rood" id="zet">Zet neer</button>`);
    const { c, g, b, h, P } = veld(206), l = [{ x: b / 2, w: 128, y: 0 }]; let klaar = false, x = 0, nu = 0, weg = null, cam = 0, ster2 = 0, stuk = 0;
    const H1 = 17, t = timer(22, () => af("En alles staat nog."));
    const af = tekst => { if (klaar) return; klaar = true; t.stop(); const n = l.length - 1; straks(stuk > 2 ? 800 : 350, () => uitslag({ basis: klem(50 + n * 16 + ster2 * 4, 50, 230), item: n >= 9 ? "borden" : null, tekst: `${n} ${n == 1 ? "bord" : "borden"} hoog. ${tekst}` })); };
    const zet = () => { if (klaar) return; const o = l.at(-1), d = x - o.x; if (Math.abs(d) > o.w * .5) { weg = { x, y: (l.length) * H1, vy: 0, w: o.w, a: 0, s: Math.sign(d) }; stuk++; sfx("fout"); knal("KLETTER!", "#fff1d0"); if (stuk > 2) af("De rest ligt overal."); return; } if (Math.abs(d) < 5) { ster2++; sfx("goed"); } else sfx("plof"); l.push({ x: Math.abs(d) < 5 ? o.x : x, w: Math.max(34, o.w - Math.abs(d) * .55) }); if (l.length > 14) af("Hoger kan niet, daar begint het plafond."); };
    $("#zet").onpointerdown = e => { e.preventDefault(); zet(); }; $("#zet").onkeydown = e => { if ((e.key == " " || e.key == "Enter") && !e.repeat) { e.preventDefault(); zet(); } }; c.onpointerdown = e => { e.preventDefault(); zet(); };
    const bord = (x, y, w, i, a = 0) => P.gr(x, y, 1, () => { P.s(`M${-w / 2} -13C${-w / 2 + 8} 2 ${-w / 4} 4 0 4S${w / 2 - 8} 2 ${w / 2} -13Z`, i % 3 == 0 ? "#fff" : i % 3 == 1 ? "#5cc8f0" : "#ffd9d4", 3); P.o(0, -13, w / 2, 4.5, i % 3 == 0 ? "#eef2f7" : i % 3 == 1 ? "#d9f4ff" : "#fff", 2.5); }, a);
    lus(c, (f, d) => {
      nu += d * (2.3 + l.length * .17); x = b / 2 + Math.sin(nu) * Math.min(150, b / 2 - 40); cam += (Math.max(0, l.length - 8) * H1 - cam) * Math.min(1, d * 6);
      g.fillStyle = "#5b2bb0"; g.fillRect(0, 0, b, h); straal(g, b / 2, h, 500, 24, "#ffffff18", f * .08); const v = h - 26 + cam; P.b(-10, v + 3, b + 20, 60, 0, "#fff", 3); for (let i = 0; i < b / 22; i++) P.o(12 + i * 22, v + 16, 4, 4, i % 2 ? "#e3170a" : "#2b8a3e", 0);
      l.forEach((o, i) => bord(o.x, v - i * H1, o.w, i)); if (weg) { weg.vy += 700 * d; weg.y -= weg.vy * d; weg.x += weg.s * 60 * d; weg.a += weg.s * 5 * d; bord(weg.x, v - weg.y, weg.w, l.length, weg.a); if (weg.y < -120) weg = null; } if (!klaar) bord(x, v - l.length * H1 - 14, l.at(-1).w, l.length);
      for (let i = 0; i < 3; i++) { g.globalAlpha = i < 3 - stuk ? 1 : .25; P.gr(b - 24 - i * 34, 26, .3, () => bord(0, 0, 90, 0)); g.globalAlpha = 1; }
      P.t(l.length - 1, 30, 28, 38, "#ffd000", 7); P.t(l.length - 1, 30, 28, 38, "#ffd000");
    });
  },
  heat() { // tik zo snel als je kunt melk weg terwijl de hitte stijgt
    toon1(`${TIJD}<div class="hitte" role="img" aria-label="Hittemeter. Rechts is het rood."><i></i><b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2C14 7 20 9 20 15a8 8 0 0 1-16 0C4 11 7 10 8 6c2 1 3 3 3 5 2-2 3-5 2-9Z"/></svg>Hitte</b><em>Te heet!</em></div><button class="knop rood tik" id="melk"><svg class="fles" viewBox="0 0 40 70" aria-hidden="true"><defs><clipPath id="flesvorm"><path d="${FLES}"/></clipPath></defs><path d="${FLES}" fill="#cfe6f5"/><g clip-path="url(#flesvorm)"><rect class="vol" y="14" width="40" height="56" fill="#fff"/></g><path d="${FLES}" fill="none"/><path d="M12 3h16v8H12Z" fill="#e3170a"/></svg><span>Slok melk</span><svg class="vinger" viewBox="0 0 54 58" aria-hidden="true"><path d="M18 31V9a5.500 5.500 0 0 1 11 0v14c3-2 7-1 8 2 3-1 6 0 7 3 3 0 5 2 5 5v6c0 9-6 15-15 15h-3c-6 0-10-3-13-7L8 38c-2-5 4-9 7-5Z"/></svg></button>`);
    // De klok en de hitte wachten op je eerste slok. De vinger tikt voor tot je het doorhebt, en komt terug als je stilvalt
    let h = 45, klaar = false, piek = 0, golf = 0, n = 0, stil = 0, t = null; const bar = $(".hitte i"), b = $("#melk"), vol = b.querySelector(".vol"), fles = b.querySelector(".fles"); mood = "sip";
    const start = () => { t = timer(9, () => { klaar = true; R.heat = true; uitslag({ basis: Math.round(250 - Math.max(0, piek - 50) * 2.4), item: piek < 70 ? "draak" : null, tekst: piek < 70 ? "Geen druppel zweet." : "Je oren roken nog na." }); });
    lus(bar, (f, d) => { if (klaar) return false; b.classList.toggle("tik", n < 4 || (stil += d) > .8); if (golf < 2 && f > 3 + golf * 3) { golf++; h += 12; knal("HEET!"); paneel.classList.remove("schud"); void paneel.offsetWidth; paneel.classList.add("schud"); } // hittegolf
      h = klem(h + d * (27 + f * 2) * Math.min(1, .35 + f * .3), 0, 100); piek = Math.max(piek, h); bar.style.clipPath = `inset(0 ${100 - h}% 0 0)`; bar.parentElement.classList.toggle("rood", h >= 70); // het rood begint bij 70: wie eronder blijft, wint de Babydraak
      mood = h > 50 ? "heet" : "sip"; if (h > 70 && d) sneeuwpluim((Math.random() - .5) * 30, figY - 170, 1, ["#ff7a00", "#ffd000", "#e3170a"]); if (h >= 100) { klaar = true; t.stop(); R.melk = true; uitslag({ basis: 60 + Math.round(f * 11), tekst: `${Math.round(f)} seconden vuur gespuwd.` }); return false; } }); };
    const slok = () => { if (klaar) return; if (!t) start(); n++; stil = 0; h -= 6; sfx("slok"); vol.style.transform = `translateY(${n % 9 * 5.5}px)`; bons(fles); sneeuwpluim(n % 2 ? -46 : 46, figY - 95, 2, ["#fff", "#dff1ff"]); }; b.onpointerdown = e => { e.preventDefault(); slok(); }; b.onkeydown = e => { if ((e.key == " " || e.key == "Enter") && !e.repeat) slok(); };
  },
  bed() { // tik de kinderen die overeind komen terug in bed
    toon1(`${TIJD}<canvas id="veld" tabindex="0" aria-label="Zes bedden. Met de toetsen 1 tot en met 6 stop je iemand in."></canvas>`);
    const { c, g, b, h, P, plek } = veld(222), l = Array.from({ length: 6 }, (_, i) => ({ x: b * (i % 3 + .5) / 3, y: i < 3 ? 100 : 206, op: 0, tot: 0, z: 0, i })), k = Math.min(1, b / 330); let n = 0, v = .3, klaar = false;
    const t = timer(15, () => { klaar = true; straks(300, () => uitslag({ basis: klem(50 + n * 10, 50, 230), item: n >= 16 ? "teddy" : null, tekst: `${n} keer ingestopt. ${n >= 16 ? "Ze slapen allemaal." : n > 9 ? "Bijna iedereen slaapt." : "Er wordt nog gesprongen."}` })); });
    const stop = o => { if (klaar || !o || o.tot <= 0) return; o.tot = 0; o.z = 1; n++; sfx("slok"); };
    c.onpointerdown = e => { e.preventDefault(); const [x, y] = plek(e); stop(l.find(o => Math.abs(o.x - x) < b / 6 && y > o.y - 102 && y <= o.y + 6)); }; c.onkeydown = e => { if (/^[1-6]$/.test(e.key)) stop(l[e.key - 1]); };
    const HK = ["#5a321c", "#f2c14e", "#b8431c", "#231a1c", "#8a5434", "#ffe39a"], DK = ["#e3170a", "#2663d9", "#5fd12a", "#ff7a00", "#ef5fa7", "#5cc8f0"];
    lus(c, (f, d) => {
      if (!klaar && (v -= d) < 0) { v = Math.max(.36, .72 - f * .028); const o = wissel(l.filter(o => o.tot <= 0 && o.op < .1))[0]; if (o) { o.tot = Math.max(.75, 1.3 - f * .035); sfx("klik"); } }
      g.fillStyle = "#1b2f78"; g.fillRect(0, 0, b, h); for (let i = 0; i < 14; i++) ster(P, (i * 67 + 20) % b, (i * 41 + 12) % h, .5 + Math.sin(f * 3 + i) * .2, "#ffe34d", 0);
      for (const o of l) { o.tot -= d; o.z -= d * 1.2; o.op += ((o.tot > 0 ? 1 : 0) - o.op) * Math.min(1, d * 16); const u = o.op; P.gr(o.x, o.y, k, () => {
        P.b(-48, -62, 96, 58, 8, "#9a5a2a", 3); P.b(-38, -46, 76, 26, 9, "#fff", 2.5);
        P.gr(0, -34 - u * 30, 1, () => { if (u > .25) { P.l("M-14 26L-34 2M14 26L34 2", INK, 11); P.l("M-14 26L-34 2M14 26L34 2", "#f2b98a", 6); } P.o(0, 0, 19, 19, "#f2b98a"); P.s("M-20 -2C-22 -26 22 -26 20 -2C10 -12 -8 -14 -20 -2Z", HK[o.i], 2.5); if (u > .4) { P.o(-7, 2, 4, 5, "#140404", 0); P.o(7, 2, 4, 5, "#140404", 0); P.o(0, 11, 6, 5, "#5c0f0a", 2); } else P.l("M-11 3q4 4 8 0M3 3q4 4 8 0M-3 11h6", INK, 2.5); });
        P.b(-46, -26, 92, 26, 7, DK[o.i], 3); P.l("M-30 -14H30", "#ffffff88", 4);
      }); if (o.z > 0) { g.globalAlpha = Math.min(1, o.z * 2); P.t("Zzz", o.x + 14, o.y - 74 - (1 - o.z) * 16, 26, "#fff", 6); P.t("Zzz", o.x + 14, o.y - 74 - (1 - o.z) * 16, 26, "#fff"); g.globalAlpha = 1; } }
      P.t(n, 26, 24, 34, "#ffd000", 7); P.t(n, 26, 24, 34, "#ffd000");
    });
  },
  dans() { // tik steeds de voorste pijl
    const PIJL = ["←", "↓", "↑", "→"], NM = ["Links", "Omlaag", "Omhoog", "Rechts"], KL = ["#e3170a", "#2663d9", "#ff7a00", "#128a4a"], DR = [-Math.PI / 2, Math.PI, 0, Math.PI / 2];
    toon1(`${TIJD}<canvas id="veld"></canvas><div class="pijlen">${PIJL.map((p, k) => `<button class="knop" data-r="${k}" aria-label="${NM[k]}" style="background:${KL[k]}"><svg viewBox="-28 -28 56 56" aria-hidden="true"><path d="M0 -22L22 2H9V21H-9V2H-22Z" transform="rotate(${DR[k] * 57.2958})"/></svg></button>`).join("")}</div>`);
    const { c, g, b, h, P } = veld(118), nieuw = v => { let k; do k = Math.random() * 4 | 0; while (k == v); return k; }, rij = [nieuw()]; while (rij.length < 7) rij.push(nieuw(rij.at(-1)));
    let n = 0, mis = 0, schuif = 0, slot = 0, klaar = false;
    const t = timer(15, () => { klaar = true; removeEventListener("keydown", toets); straks(300, () => uitslag({ basis: klem(50 + n * 7, 50, 230), item: n >= 20 ? "cactus" : null, tekst: `${n} danspassen${mis ? `, ${mis} op andermans tenen.` : ". Geen teen geraakt."}` })); });
    const stap = k => { if (klaar || slot > 0) return; const e = paneel.querySelector(`[data-r="${k}"]`); if (k == rij[0]) { n++; rij.shift(); rij.push(nieuw(rij.at(-1))); schuif = 1; sfx("tik"); mood = "blij"; sneeuwpluim((Math.random() - .5) * 120, figY - 20, 4, FEEST); if (n % 10 == 0) knal(n + "!"); } else { mis++; slot = .45; sfx("fout"); bons(c); } bons(e); };
    const toets = e => { if (!c.isConnected) return removeEventListener("keydown", toets); const k = ["ArrowLeft", "ArrowDown", "ArrowUp", "ArrowRight"].indexOf(e.key); if (k >= 0 && vel.hidden && !e.repeat) { e.preventDefault(); stap(k); } }; addEventListener("keydown", toets);
    paneel.querySelectorAll("[data-r]").forEach(e => { e.onpointerdown = m => { m.preventDefault(); stap(+e.dataset.r); }; e.onkeydown = m => { if ((m.key == " " || m.key == "Enter") && !m.repeat) stap(+e.dataset.r); }; });
    lus(c, (f, d) => { schuif = Math.max(0, schuif - d * 9); slot -= d;
      g.fillStyle = slot > 0 ? "#5a0505" : "#2b1a8b"; g.fillRect(0, 0, b, h); for (let x = 0; x < b / 40; x++) for (let y = 0; y < 3; y++) { g.fillStyle = FEEST[(x * 3 + y * 5 + (f * 2 | 0)) % 6] + "40"; g.fillRect(x * 40 + 1, y * 40 + 1, 38, 38); }
      P.o(62, h / 2, 48, 48, "#fff1d0", 4); rij.forEach((k, j) => { const q = j + schuif, x = j ? 62 + 42 + q * 56 : 62 + schuif * 98, z = j ? 1.05 : 1.75 - schuif * .7; if (x < b + 40) P.gr(x, h / 2, z, () => P.s("M0 -22L22 2H9V21H-9V2H-22Z", KL[k], 3 / z * 1.2), DR[k]); });
      P.t(n, b - 30, 26, 36, "#ffd000", 7); P.t(n, b - 30, 26, 36, "#ffd000"); });
  },
  sneeuw() { // gooi je vrienden raak, maar niet de kat
    toon1(`${TIJD}<canvas id="veld" tabindex="0" aria-label="Zes sneeuwhopen. Met de toetsen 1 tot en met 6 gooi je."></canvas>`);
    const { c, g, b, h, P, plek } = veld(232), k = .27 * Math.min(1.15, b / 330), l = Array.from({ length: 6 }, (_, i) => ({ x: b * (i % 3 + .5 + (i < 3 ? 0 : (i - 4) * -.06)) / 3, y: i < 3 ? 118 : 220, op: 0, tot: 0, raak: 0, wie: 0 })), wieAl = VASTE.filter(w => w != S.look.wie), bal = [], plets = []; let n = 0, kat = 0, v = .3, klaar = false;
    const t = timer(16, () => { klaar = true; straks(350, () => uitslag({ basis: klem(50 + n * 11 - kat * 15, 50, 230), item: n >= 15 ? "pinguin" : null, tekst: `${n} keer raak${kat ? `. De kat onthoudt dit.` : n >= 15 ? ". Ze geven zich over!" : n > 7 ? ". Lekker gegooid." : ". Koude handen?"}` })); });
    const gooi = (x, y) => { if (klaar) return; bal.push({ x, y, q: 0 }); sfx("slok"); };
    const land = o => { plets.push({ x: o.x, y: o.y, t: .5 }); const m = l.filter(m => m.tot > 0 && !m.raak && m.op > .3 && Math.abs(m.x - o.x) < b / 7 && o.y > m.y - 98 && o.y < m.y + 8).sort((p, q) => q.y - p.y)[0]; if (!m) return; m.raak = 1; m.tot = .32; if (m.wie < 0) { kat++; sfx("fout"); knal("MIAUW!", "#fff1d0"); } else { n++; sfx("plof"); } };
    c.onpointerdown = e => { e.preventDefault(); gooi(...plek(e)); }; c.onkeydown = e => { if (/^[1-6]$/.test(e.key)) { const o = l[e.key - 1]; gooi(o.x, o.y - 40); } };
    lus(c, (f, d) => {
      if (!klaar && (v -= d) < 0) { v = Math.max(.42, .8 - f * .028); const o = wissel(l.filter(o => o.tot <= 0 && o.op < .08))[0]; if (o) { o.tot = Math.max(.85, 1.35 - f * .035); o.raak = 0; o.wie = Math.random() < .14 ? -1 : wissel(wieAl.filter(w => !l.some(z => z.op > .08 && z.wie == w)))[0]; } }
      const w = g.createLinearGradient(0, 0, 0, h); w.addColorStop(0, "#ffb06a"); w.addColorStop(.5, "#ffe9c8"); g.fillStyle = w; g.fillRect(0, 0, b, h); for (let i = 0; i < 7; i++) P.gr(b * (i + .3) / 6.5, 62 + i % 2 * 8, .9, () => P.s("M0 -46L20 -12H10L26 14H-26L-10 -12H-20Z", i % 2 ? "#1f9a48" : "#128a4a", 2.5));
      for (const rij of [0, 1]) { const y = rij ? 220 : 118; P.s(`M-10 ${y - 18}Q${(b * .25).toFixed(0)} ${y - 44} ${(b / 2).toFixed(0)} ${y - 24}T${(b + 10).toFixed(0)} ${y - 26}V${h + 10}H-10Z`, rij ? "#eaf7ff" : "#d5ecfb", 3);
        for (const o of l.slice(rij * 3, rij * 3 + 3)) { o.tot -= d; o.op += ((o.tot > 0 ? 1 : 0) - o.op) * Math.min(1, d * 15);
          if (o.op > .02) { g.save(); g.beginPath(); g.rect(0, 0, b, o.y - 6); g.clip(); const top = o.y - o.op * 82; if (o.wie < 0) P.gr(o.x, o.y + 14 + (1 - o.op) * 90, .95, () => ITEM.kat.d(P, 0)); else { const m = drawChar({ wie: o.wie }, 0, o.raak ? "dicht" : "blij", k * 2, 1.4); g.drawImage(m, o.x - VAK.mx * k, top - (VAK.my - 357) * k, VAK.w * k, VAK.h * k); } if (o.raak) { P.o(o.x, top + 32, 21, 18, "#fff", 2.5); P.o(o.x - 15, top + 42, 8, 7, "#fff", 0); P.o(o.x + 14, top + 24, 7, 7, "#fff", 0); } g.restore(); }
          P.s(`M${(o.x - b * .15).toFixed(0)} ${o.y + 14}C${(o.x - b * .13).toFixed(0)} ${o.y - 22} ${(o.x + b * .13).toFixed(0)} ${o.y - 22} ${(o.x + b * .15).toFixed(0)} ${o.y + 14}Z`, "#fff", 3); } }
      for (const o of plets) { o.t -= d; if (o.t > 0) for (let i = 0; i < 7; i++) { const a = i * .9, q = (.5 - o.t) * 80 + 6; P.o(o.x + Math.cos(a) * q, o.y + Math.sin(a) * q, 5 * o.t * 2 + 1, 5 * o.t * 2 + 1, "#fff", 1.8); } }
      for (const o of bal) { o.q += d / .16; const q = Math.min(1, o.q); P.o(b / 2 + (o.x - b / 2) * q, h + 10 + (o.y - h - 10) * q - Math.sin(q * 3.14) * 24, 15 - q * 6, 15 - q * 6, "#fff", 2.5); if (o.q >= 1) land(o); } for (let i = bal.length; i--;) if (bal[i].q >= 1) bal.splice(i, 1); for (let i = plets.length; i--;) if (plets[i].t <= 0) plets.splice(i, 1);
      P.t(n, 28, 26, 36, "#ffd000", 7); P.t(n, 28, 26, 36, "#ffd000"); });
  },
  licht() { // zoek de schakelaar in het donker
    const wat = wissel(["knop", "De kat. Hij is boos.", "Een stoel. Au.", "Koude jus.", "Iemands voet.", "De boom. Tinkel.", "Een spruitje.", "Nog een spruitje.", "De muur.", "Mariah?", "Een Legosteen. AU.", "Een warme hand..."]); let n = 0;
    toon1(`${TIJD}<div class="donkerte">${wat.map((_, k) => `<button data-k="${k}" aria-label="Voel plek ${k + 1}"></button>`).join("")}</div>`, "");
    const t = timer(14, () => { lichtKnalt(); uitslag({ basis: 80, tekst: "Je leunde per ongeluk op de schakelaar." }); knal("LICHT!"); });
    paneel.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { n++; const w = wat[b.dataset.k]; if (w == "knop") { t.stop(); sfx("klik"); lichtKnalt(); uitslag({ basis: 130 + Math.round(t.rest * 100), item: n < 4 ? "nachtkijker" : null, tekst: "Klik. De muziek knalt er weer in!" }); knal("LICHT!"); } else { sfx("plof"); b.textContent = w; b.classList.add("klik"); b.disabled = true; } });
  }
};

/* ---------- bonusgame om 16:55: Tom Sjalom gaat om! De teksten staan bij BONUS in inhoud.js ----------
   Hij zit tussen twee uren in: je staat nog in de kamer van 16:00 en S.run wijst al naar 17:00.
   R.tom is leeg zolang je hem nog niet speelde, daarna 1. Tijdens de bonusgame staat er de tijd voor het bordje aan de kamer. */
const TOMUUR = UREN.findIndex(h => h.u == BONUS.voor), TOM = PERSONEN.findIndex(p => p.gast), TOMBUIT = ITEMS.filter(x => x.uniek).map(x => x.id);
const verderNaar = () => R.i == TOMUUR && !R.tom ? bonus() : valNaar();
function bonus() {
  S.run = { ...R }; bewaar(); R.i--; R.tom = BONUS.u; figDoel = vloerY(R.i); valMax = Math.max(17, (figDoel - figY) / 50); mood = ""; ligt = false; hud(); sfx(figY < figDoel ? "val" : "buit");
  toon1(`<div class="minigame lang"><b role="heading" aria-level="2">${esc(BONUS.n)}</b></div><p>${esc(BONUS.t)}</p><div class="doel tom"><span class="prijzen">${TOMBUIT.map(id => `<img src="${icon(id, !S.bezit.includes(id))}" alt="">`).join("")}</span><span>${esc(BONUS.uitleg)}</span></div><button class="knop rood" id="kom">${esc(BONUS.b)}</button>`, "spel");
  K("kom", gooiTom);
}
const SPETTER = "M-5 -19C-4 -30 3 -40 8 -36C12 -32 5 -24 9 -18C16 -20 21 -31 27 -27C32 -23 21 -15 20 -9C27 -8 38 -9 38 -3C38 3 26 1 20 5C22 11 30 17 25 21C20 25 15 15 9 16C8 23 12 40 5 42C-3 43 0 26 -4 19C-10 19 -15 31 -21 27C-26 23 -17 16 -18 10C-24 8 -34 11 -35 5C-36 -1 -25 0 -20 -5C-20 -11 -29 -17 -25 -22C-20 -27 -13 -17 -5 -19Z";
const PLONS = "M-84 6C-80 -34 -96 -62 -108 -84C-86 -78 -70 -58 -58 -34C-54 -70 -52 -102 -38 -132C-26 -102 -24 -72 -18 -44C-12 -92 -2 -122 8 -154C18 -112 18 -80 24 -46C32 -76 42 -104 58 -122C60 -92 54 -60 58 -34C72 -58 88 -72 108 -80C98 -58 82 -34 84 6Z";
const TOMAAT = (P, r) => { P.o(0, 0, r, r * .92, "#e3170a", 2.5); P.o(-r * .36, -r * .3, r * .24, r * .18, "#ff8a7a", 0); P.gr(0, -r * .72, r / 14, () => P.s("M0 3C-5 5 -10 3 -12 -1C-7 -2 -4 -3 -2 -8H2C4 -3 7 -2 12 -1C10 3 5 5 0 3Z", "#2b8a3e", 1.8)); };
const STUKJE = [ // wat er in de yoghurt zit: aardbei, blauwe bes, muntblaadje en banaan
  P => { P.s("M0 10C-9 5 -11 -4 -6 -7Q0 -10 6 -7C11 -4 9 5 0 10Z", "#e3170a", 2); for (const [x, y] of [[-4, -1], [3, -2], [0, 4]]) P.o(x, y, .9, 1.3, "#ffd76a", 0); P.z("M-6 -7L0 -4L6 -7L2 -9L0 -13L-2 -9Z", "#2b8a3e"); },
  P => { P.o(0, 0, 6.5, 6.5, "#3f58c9", 2); P.o(-2, -2.5, 2, 1.4, "#a9b8ff", 0); }, P => { P.s("M0 11C-10 4 -9 -8 0 -12C9 -8 10 4 0 11Z", "#2b8a3e", 2); P.l("M0 8V-7", "#a5dc6a", 1.5); }, P => { P.o(0, 0, 8, 8, "#ffe38a", 2); P.o(0, 0, 4.500, 4.500, "#fff4c4", 0); P.o(0, -1.5, .9, 1.2, "#b98a2e", 0); P.o(1.5, 1.5, .9, 1.2, "#b98a2e", 0); }
];
// de klapstoel, op dezelfde maat als een poppetje: zitting op 300, poten op 380
const KLAPSTOEL = P => {
  for (const [c, w] of [[INK, 17], ["#d9a05a", 10]]) P.l("M14 176V304M210 176V304", c, w); P.s("M8 186H216V256H8Z", "#ffd000"); for (const x of [34, 86, 138, 190]) P.z(`M${x - 12} 187.500H${x + 12}V254.500H${x - 12}Z`, "#ff7a00"); P.l("M8 186H216V256H8Z");
  for (const [c, w] of [[INK, 17], ["#d9a05a", 10]]) P.l("M24 306L198 376M200 306L26 376", c, w); P.o(112, 341, 6, 6, "#8f9cab", 2.5); P.b(4, 294, 216, 15, 7, "#b06d36", 3);
};
// Tom zittend: het gewone poppetje tot zijn middel, met gebogen benen ervoor
function tekenTom(P, look, f, m) {
  P.in("M-60 -60H320V291H-60Z", () => figuur(P, look, f, m)); const br = OUTFIT[7].br, u = f ? 4 : -3;
  P.gr(u, 0, 1, () => { P.s("M58 312L62 360H98L100 312Z", br); P.s("M46 378C44 358 60 354 76 354H100V378Z", "#3a1a12"); P.l("M52 372H96", "#fff1d0", 4); }); P.gr(-u, 0, 1, () => { P.s("M124 312L126 360H162L166 312Z", br); P.s("M124 378V354H148C164 354 180 358 178 378Z", "#3a1a12"); P.l("M128 372H172", "#fff1d0", 4); });
  P.s("M56 268C40 282 38 320 54 330H98C110 324 111 304 112 296C113 304 114 324 126 330H170C186 320 184 282 168 268Q112 294 56 268Z", br); P.l("M58 300Q60 316 72 320M166 300Q164 316 152 320", "#ffffff44", 4);
}
/* Een spel dat het hele scherm vult: een eigen doek boven op de kamer, onder de knoppen en onder het pauzescherm.
   Zolang het open is, staat de kamer erachter stil. Het gaat dicht zodra er iets nieuws in het paneel komt, zie toon1(). */
let groot = null;
function openGroot(label) { paneel.inert = true; groot = document.createElement("div"); groot.id = "groot"; groot.innerHTML = `<canvas tabindex="0" aria-label="${esc(label)}"></canvas>`; paneel.after(groot); const c = groot.firstChild; c.focus({ preventScroll: true }); return c; }
function sluitGroot() { if (!groot) return; const e = groot; groot = null; paneel.inert = false; e.inert = true; if (kalm) return e.remove(); e.classList.add("dicht"); setTimeout(() => e.remove(), 260); }
function gooiTom() {
  const c = openGroot("Tom Sjalom zit op een klapstoel boven een bak yoghurt. Tik of druk op de spatiebalk als de schijf achter het kruis hangt."), g = c.getContext("2d"), P = pen(g, 1), moe = kalm ? .25 : 1;
  const kies1 = l => wissel(l)[0];
  let fase = Math.PI / 2, y = 0, n = 0, over = 5, bal = null, hoek = 0, hv = 0, plank = 0, veer = 0, val = -1, eind = 0, schok = 0, tik = 0, nieuw = true, zin = null, plons = 0, geplonsd = false, boven = false, boem = null;
  const vlek = [], stuk = [], lens = [], los = [], ROOD = ["#e3170a", "#ff4a2a", "#ff7a00"]; let weg = 0;
  /* De maten. Alles rekent in eenheden: minstens 390 breed en 600 hoog, de schijf in het midden, Tom rechts ervan en de bak onderaan.
     RAND = rand van de yoghurt, G = hoe groot de bak is, sc = hoe groot Tom is, px = de stoelpoot waar hij over kantelt */
  let b, h, k, B, H1, top, E, RAND, sc, PLANK, px, kx, tx, R, AIM, SLAG, achter, scherpte, voorraad; const G = 1.72;
  const meet = () => {
    b = c.clientWidth; h = c.clientHeight; scherpte = Math.min(2, devicePixelRatio || 1, Math.sqrt(5e6 / (b * h))); c.width = Math.round(b * scherpte); c.height = Math.round(h * scherpte);
    k = Math.min(b / 390, h / 600); B = b / k; H1 = h / k; E = H1 - 600; top = (BALK - 6) / k; RAND = H1 - 152 - E * .26; PLANK = RAND - 38; kx = Math.min(B / 2 + 60, B - 186); voorraad = {};
    const hoog = top + 44, laag = PLANK - 56; SLAG = Math.min(150, (laag - hoog) / 2); AIM = laag - SLAG; R = klem(SLAG * .3, 32, 42); sc = Math.min(klem(.62 + E * .0007, .62, .8), (B * .56 - R - 16) / 224); tx = Math.min(B / 2, B - 16 - R - 224 * sc); px = tx + R + klem((B - 390) / 8, 8, 34) + 26 * sc;
    const a = (achter = mk(B, H1)).getContext("2d"), q = a.createRadialGradient(B / 2, PLANK - 130, 20, B / 2, PLANK - 130, Math.max(B, H1) * .7); q.addColorStop(0, "#a04ae6"); q.addColorStop(.5, "#5b21ab"); q.addColorStop(1, "#250d58"); a.fillStyle = q; a.fillRect(0, 0, B, H1); a.fillStyle = "#ffffff17"; a.beginPath(); for (let j = 0; j < H1 / 12; j++) for (let i = 0; i < B / 12 + 1; i++) { const x = i * 12 + j % 2 * 6, r = 4 * (1 - j * 12 / (H1 * .62)); if (r > .3) { a.moveTo(x + r, j * 12); a.arc(x, j * 12, r, 0, 7); } } a.fill();
  }; meet();
  const zeg = (s, t = 2.2) => { zin = { s, t, v: 0 }; }, knalHier = (t, x, y, f = "#ffd000") => { boem = { t, x, y, f, v: 0 }; };
  const spat = (x, y, m, kracht, op = 1, kl = ["#fff", "#fffaf0", "#ffc2dc"]) => { for (let i = 0; i < m; i++) { const a = -Math.PI * (.1 + Math.random() * .8), v = kracht * (.35 + Math.random() * .75); stuk.push({ x: x + (Math.random() - .5) * 50, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * op, a: Math.random() * 6, va: (Math.random() - .5) * 14, t: 2.4, k: Math.random() < .3 && kl != ROOD ? Math.random() * 4 | 0 : -1, r: 4 + Math.random() * 8, c: kl[Math.random() * 3 | 0] }); } };
  // Toms plaatjes, op ware grootte getekend en bewaard zolang het spel duurt. st = wat hij al kwijt is
  const beeld = (st, m, f, z = sc) => voorraad[[st, m, f, z]] ||= (() => { const q = z * k * scherpte, o = mk(290 * q, 410 * q), h = o.getContext("2d"); h.scale(q, q); h.translate(20, 20); tekenTom(pen(h, 1.35), st > 1 ? { wie: null, eigen: PERSONEN[TOM].u.map((v, i) => i == 4 ? 1 : v), leeg: 1 } : { wie: TOM, leeg: st > 0 }, f, m); return o; })();
  const toonTom = (m, f) => g.drawImage(beeld(Math.min(n, 2), m, f), -20, -20, 290, 410);

  const klaarMet = s => { eind = s; };
  const gooi = () => { if (eind || bal || val >= 0 || !over || rust > 0 || !vel.hidden) return; over--; nieuw = false; const d = Math.abs(y - AIM); bal = { q: 0, raak: d < R * .95, roos: d < R * .32 }; sfx("gooi"); }; let rust = .35;
  const land = () => {
    const { raak, roos } = bal; bal = null; spat(tx, AIM, 20, 330, 1, ROOD);
    if (!raak) { vlek.push({ x: tx + (Math.random() - .5) * 20, y: AIM + (Math.random() - .5) * 16, a: Math.random() * 6, z: 1.1 + Math.random() * .4 }); sfx("mis"); mood = "sip"; if (over) zeg(kies1(BONUS.zegt.mis), 1.8); else { zeg(kies1(n ? BONUS.zegt.mis : BONUS.zegt.zit), 2.4); klaarMet(1.9); } return; }
    n++; tik = 1; schok = .5; hv += 2.2; veer = 1; sfx("raak"); knalHier(roos ? "ROOS!" : kies1(["RAAK!", "PATS!", "SPLAT!"]), tx - R - 42, AIM + R + 30); mood = "blij"; zeg(kies1(BONUS.zegt["raak" + n]), 2.4);
    if (n < 3) { const id = TOMBUIT[n - 1], [hx, hy] = n > 1 ? [112, 102] : [204, 178]; los.push({ id, hx, hy, x: px + (hx - 34) * sc, y: PLANK + (hy - 380) * sc, vx: n > 1 ? -210 : -230, vy: n > 1 ? -70 : -150, a: 0, t: 0 }); if (!over) klaarMet(2.4); }
    else { val = 0; sfx("wiebel"); }
  };
  c.onpointerdown = e => { e.preventDefault(); gooi(); };
  const toets = e => { if (!c.isConnected) return removeEventListener("keydown", toets); if ((e.key == " " || e.key == "Enter") && !e.repeat && !/^(BUTTON|INPUT)$/.test(document.activeElement?.tagName)) { e.preventDefault(); gooi(); } }; addEventListener("keydown", toets);

  const ballon = (o, x, y, wm, nx, ny) => { // stripballon met de punt naar Toms mond
    const z = Math.max(25, 17 / k); g.font = `${z}px Bangers,Impact,sans-serif`; const r = [""]; for (const w of o.s.split(" ")) { const t = (r.at(-1) + " " + w).trim(); if (g.measureText(t).width > wm - 30 && r.at(-1)) r.push(w); else r[r.length - 1] = t; }
    const w = Math.max(...r.map(t => g.measureText(t).width)) + 34, hb = r.length * z * 1.08 + 18, X = klem(x - w / 2, geplonsd ? 10 : tx + R + 8, Math.max(10, B - 10 - w)), Y = y - hb, m = klem(nx, X + 26, X + w - 26), q = kalm ? 1 : Math.min(1, o.v / .16), s = q < 1 ? q * 1.1 : 1 + Math.max(0, .1 - (o.v - .16)) * .8;
    g.save(); g.translate(nx, ny); g.scale(s, s); g.translate(-nx, -ny); g.beginPath(); g.roundRect(X, Y, w, hb, 18); g.moveTo(m + 13, Y + hb - 4); g.lineTo(nx, ny); g.lineTo(m - 13, Y + hb - 4); g.closePath(); g.strokeStyle = INK; g.lineWidth = 8; g.lineJoin = "round"; g.stroke(); g.fillStyle = "#fff"; g.fill(); r.forEach((t, i) => P.t(t, X + w / 2, Y + 10.5 + z * 1.08 * (i + .5), z, INK)); g.restore();
  };
  const inBak = fn => { g.save(); g.beginPath(); g.moveTo(-600, -900); g.lineTo(B + 600, -900); g.lineTo(B + 600, RAND); g.lineTo(kx + 90 * G, RAND); g.ellipse(kx, RAND + G, 90 * G, 16 * G, 0, 0, Math.PI); g.lineTo(-600, RAND); g.closePath(); g.clip(); fn(); g.restore(); };
  zeg(kies1(S.look.wie == TOM ? BONUS.zegt.zelf : BONUS.zegt.begin), 2.8);

  lus(c, (f, d) => {
    if (groot?.firstChild != c) return false; if (eind && (eind -= d) <= 0) { uitslagTom(n); return false; }
    if (c.clientWidth != b || c.clientHeight != h) meet(); rust -= d;
    // de schijf hangt aan een touw en gaat na elke treffer sneller; terwijl je tomaat vliegt, staat hij bijna stil
    if (val < 0) fase += d * [1.9, 2.4, 2.9][n] * (bal ? .1 : 1); else weg += d * 700; /* na de derde treffer schiet de schijf omhoog, weg uit beeld */ y = AIM + Math.sin(fase) * SLAG - weg; tik = Math.max(0, tik - d * 2.4);
    if (val < .1) { hv += ([0, .1, .2, .2][n] + Math.sin(f * 2.3) * .012 * (1 + n * 2) - hoek) * 95 * d - hv * 5.5 * d; hoek += hv * d; } veer = Math.max(0, veer - d * 1.6); plank = .02 + n * .018 + Math.sin(f * 26) * veer * .035 * moe; schok = Math.max(0, schok - d * 1.7);
    if (bal && (bal.q += d / .2) >= 1) land();
    if (zin && ((zin.v += d) > zin.t)) zin = null;

    g.setTransform(k * scherpte, 0, 0, k * scherpte, 0, 0); g.save(); g.drawImage(achter, 0, 0, B, H1); g.translate((Math.random() - .5) * 26 * schok * moe, (Math.random() - .5) * 22 * schok * moe);
    straal(g, B / 2, PLANK - 130, B + H1, 20, "#ffffff14", kalm ? 0 : f * .08);
    g.strokeStyle = INK; g.lineWidth = 3.5; const ly = top + 2; g.beginPath(); for (let i = -1; i * 66 < B; i++) { g.moveTo(i * 66, ly); g.quadraticCurveTo(i * 66 + 33, ly + 20, i * 66 + 66, ly); } g.stroke(); for (let i = -1; i * 66 < B; i++) P.o(i * 66 + 33, ly + 18, 7, 9.5, LAMP[(i + 4 + (f * 2 | 0)) % 4], 2.8);
    for (const o of vlek) P.gr(o.x, o.y, o.z, () => { P.s(SPETTER, "#c8190f", 2.5); P.o(-6, -4, 3, 4, "#ffb400", 0); P.o(7, 5, 3, 4, "#ffb400", 0); P.o(5, -9, 2.5, 3, "#ffb400", 0); }, o.a);
    // schijf met touw en het vaste kruis
    for (const [kl, w] of [[INK, 9], ["#f0d6a0", 4]]) { g.strokeStyle = kl; g.lineWidth = w; g.beginPath(); g.moveTo(tx, -20); g.lineTo(tx, y - R * .8); g.stroke(); }
    P.gr(tx, y, R / 29 * (1 + Math.sin(tik * 9) * tik * .22), () => { for (const [r, kl] of [[29, "#e3170a"], [21, "#fff"], [13.5, "#e3170a"], [6.5, "#ffd000"]]) P.o(0, 0, r, r, kl, r > 25 ? 3.2 : 1.8); }, Math.sin(f * 1.7) * .08 + Math.sin(tik * 14) * tik * .5);
    if (val < 0 && !eind) P.gr(tx, AIM, R / 29 * (1 + Math.sin(f * 7) * .05), () => { for (const [kl, w] of [[INK, 7.5], ["#ffe34d", 3.6]]) { P.o(0, 0, 17, 17, null, w, kl); P.l("M-27 0H-11M27 0H11M0 -27V-11M0 27V11", kl, w); } });

    // tafel, kom, plank en Tom
    const tafel = RAND + 54; P.b(-20, tafel, B + 40, H1, 0, "#128a4a", 4); for (let i = -1; i < B / 34 + 1; i++) for (let j = 0; j * 40 < H1 - tafel; j++) P.o(i * 34 + (j % 2 ? 17 : 0) + 12, tafel + 24 + j * 40, 4.5, 4.5, "#ffffff3d", 0);
    g.fillStyle = "#0005"; g.beginPath(); g.ellipse(kx, RAND + 86 * G, 80 * G, 10 * G, 0, 0, 7); g.fill();
    P.gr(kx, RAND, G, () => { P.o(0, 0, 100, 21, "#ffb3d3", 2.4); P.o(0, 1, 90, 16, "#fffaf0", 2); }); inBak(() => { P.o(kx - 70, RAND - 3 + Math.sin(f * 1.7), 44, 6, "#ffc2dc", 0); P.o(kx + 62, RAND + 9 - Math.sin(f * 1.7), 52, 6, "#ffd9e8", 0); for (let i = 0; i < 9; i++) P.gr(kx - 124 + i * 31, RAND + 3 + Math.sin(f * 2 + i * 2) * 2.4 + (i % 2 ? 9 : -9), 1.35, () => { g.scale(1, .55); STUKJE[i % 4](P); }, i); });
    const paal = Math.min(B + 4, px + 224 * sc + 60), L = paal - px + 40, zak = Math.sin(plank) * L, tf = Math.floor(f * 2.6) % 2;
    P.gr(paal, PLANK + 9, 1, () => { P.b(-L, -9, L + 10, 19, 5, "#d9813c", 4); g.strokeStyle = "#f2b06a"; g.lineWidth = 3.5; g.beginPath(); g.moveTo(16 - L, -2); g.lineTo(-20, -2); g.stroke(); }, -plank); P.b(paal - 16, PLANK - 8, 26, tafel - PLANK + 34, 4, "#9a5a2a", 4); P.o(paal - 3, PLANK + 9, 4.5, 4.5, "#cfd8e0", 2);
    const zit = fn => { g.save(); g.translate(px, PLANK + zak); g.rotate(-hoek); g.scale(sc, sc); g.translate(-34, -380); fn(); g.restore(); };
    if (val < 0) zit(() => { KLAPSTOEL(P); toonTom(bal ? "sip" : tik > 0 || n && zin?.v < .8 ? "schrik" : n > 1 ? (f * 3 | 0) % 9 ? "" : "dicht" : !over || !n && zin && !nieuw ? "blij" : (f * 3 | 0) % 11 ? "" : "dicht", tf); });
    else {
      val += d; const A = .55, T = .9, w = val - A, hk = .7;
      if (w < 0) { hoek = .2 + (val / A) ** 2 * .5 + Math.sin(val * 50) * .03 * moe; zit(() => { KLAPSTOEL(P); toonTom("schrik", (f * 14 | 0) % 2); }); }
      else {
        if (!boven) { boven = true; veer = 1.5; sfx("vallen"); }
        if (w < 1.2) { g.save(); g.translate(px + 10 + w * 130, PLANK - 100 - w * 760); g.rotate(w * 9); g.scale(sc, sc); g.translate(-112, -300); KLAPSTOEL(P); g.restore(); } // de stoel schiet weg
        const q = Math.min(1, w / T), x0 = px + (78 * Math.cos(hk) - 180 * Math.sin(hk)) * sc, y0 = PLANK + zak - (78 * Math.sin(hk) + 180 * Math.cos(hk)) * sc, X = x0 + (kx - 20 - x0) * q, Y = y0 + (RAND + 56 - y0) * q * q - 330 * q * (1 - q) + Math.max(0, w - T) * 210;
        if (w < T + .75) inBak(() => { g.save(); g.translate(X, Y); g.rotate(-hk - (Math.PI * 3 - hk + .12) * (1 - (1 - q) ** 1.5) + (w > T ? Math.sin(w * 26) * .09 : 0)); g.scale(sc, sc); g.translate(-112, -200); toonTom("schrik", (f * 16 | 0) % 2); g.restore(); });
        if (!geplonsd && q > .86) { geplonsd = true; schok = 1.1; plons = .001; zin = null; sfx("plons"); knalHier("PLONS!", kx + 118, RAND - 150); spat(kx, RAND, 95, 860, 1.15); spat(kx, RAND, 24, 480, 1.3); for (const [i, [x, y, z]] of [[.05, .2, 2.3], [.94, .33, 2.6], [.1, .62, 1.7], [.88, .1, 1.6], [.3, .06, 1.1], [.97, .74, 1.5], [.74, .55, 1], [.24, .4, .9], [.03, .88, 1.6]].entries()) lens.push({ x: B * x, y: H1 * y, z, a: Math.random() * 6, t: -i * .05 }); }
        if (w > T + 1.05) { // daar is hij weer, met een aardbei op zijn hoofd
          if (!zin) { zeg(kies1(BONUS.zegt.plons), 9); klaarMet(3); sfx("blub"); spat(kx, RAND, 18, 360); mood = "blij"; }
          const o = Math.min(1, (w - T - 1.05) / .35), op = 1 - (1 - o) ** 2 * (1 - 2.2 * o), Z = sc * 1.4, sy = RAND + 18 + Math.sin(f * 2.6) * 3 + (1 - op) * 190; g.save(); g.beginPath(); g.rect(-50, -400, B + 100, 400 + RAND + 15); g.clip(); g.translate(kx, sy); g.rotate(Math.sin(f * 2) * .05); g.scale(Z, Z); g.translate(-112, -170);
          g.drawImage(beeld(2, w < T + 1.55 ? "dicht" : (f * 3 | 0) % 8 ? "blij" : "dicht", 0, Z), -20, -20, 290, 410); P.s("M66 72C64 50 84 40 98 44C104 32 122 32 128 42C146 38 160 54 158 74C160 88 150 90 148 78C146 66 138 70 137 82C136 92 127 92 126 80C124 68 98 66 94 74C94 90 84 92 83 78C82 70 76 74 76 88C74 98 66 92 66 72Z", "#fffaf0", 3.5); P.l("M88 52Q100 46 112 47", "#ffc2dc", 5); P.gr(132, 40, 2.1, () => STUKJE[0](P), .3); P.gr(92, 32, 1.9, () => STUKJE[2](P), -.7); g.restore();
          P.o(kx, RAND + 15, 92 * Z, 12, "#fffaf0", 3.5); P.o(kx - 14, RAND + 13, 48 * Z, 4.4, "#ffc2dc", 0); if (w > T + 1.4 && w < T + 1.95 && Math.random() < .7) stuk.push({ x: kx, y: RAND - 34 * Z, vx: 100 + Math.random() * 80, vy: -290 - Math.random() * 80, a: 0, va: 0, t: 1.2, k: -1, r: 6, c: "#fff" });
        }
      }
    }
    if (plons && (plons += d) < .8) { const q = plons / .8; g.save(); g.translate(kx, RAND + 14); g.scale((.85 + q * .3) * G, (Math.sin(Math.min(1, q * 1.15) * Math.PI) * 1.3 + .01) * G); P.s(PLONS, "#fffaf0", 3); g.save(); g.scale(.7, .62); P.z(PLONS, "#ffd9e8"); g.restore(); g.restore(); }
    P.gr(kx, RAND, G, () => { P.s("M-100 0A100 21 0 0 0 100 0C98 64 70 88 0 88S-98 64 -100 0Z", "#ff7fb8", 2.6); P.z("M64 16Q88 10 98 4C95 60 74 82 40 86C60 68 66 44 64 16Z", "#dd5a95"); P.l("M-100 0A90 16 0 0 0 100 0", "#fff", 1.6); P.l("M-86 24C-80 48 -66 62 -46 70", "#ffb3d3", 5); P.t("yoghurt", 0, 52, 15, "#ffe3ef"); });

    // wat er rondvliegt
    for (const o of stuk) { o.t -= d; o.vy += 980 * d; o.x += o.vx * d; o.y += o.vy * d; o.a += o.va * d; if (o.k < 0) P.o(o.x, o.y, o.r, o.r, o.c, 2.6); else P.gr(o.x, o.y, 1.4, () => STUKJE[o.k](P), o.a); } for (let i = stuk.length; i--;) if (stuk[i].t < 0 || stuk[i].y > H1 + 20) stuk.splice(i, 1);
    if (bal) { const q = bal.q; P.gr(B / 2 + (tx - B / 2) * q, H1 + 30 + (AIM - H1 - 30) * q - Math.sin(q * Math.PI) * 60, 3.2 - q * 2, () => TOMAAT(P, 14), q * 7); }
    for (let i = 0; i < 5; i++) { g.globalAlpha = i < over ? 1 : .28; P.gr((B > 760 ? Math.max(B / 2 - 280, 124) : B / 2) + (i - 2) * 42, H1 - 28 + (i < over && !kalm ? Math.sin(f * 4 + i) * 1.5 : 0), 1.2, () => TOMAAT(P, 14)); } g.globalAlpha = 1;
    for (const o of los) { o.t += d; o.vy += 100 * d; o.x += o.vx * d; o.y += o.vy * d; o.a += d * 5; if (o.t < 1.8) P.gr(o.x, o.y, sc * (1 + o.t * 1.5), () => { g.translate(-o.hx, -o.hy); ITEM[o.id].d(P, 0); }, o.a); }
    if (nieuw && f > .7 && !bal) P.gr(tx - R - 46, AIM, 1 + Math.abs(Math.sin(f * 5)) * .16, () => { P.t("TIK!", 0, 0, 40, "#ffd000", 10); P.t("TIK!", 0, 0, 40, "#ffd000"); }, -.08);
    if (boem) { const q = (boem.v += d) / .85; if (q > 1) boem = null; else P.gr(klem(boem.x, 86, B - 86), boem.y, Math.min(1, q * 7) * (q > .85 ? (1 - q) / .15 : 1) + .01, () => knalVorm(boem.t, boem.f, P), -.12); }
    // spetters op het scherm zakken langzaam naar beneden, de titel blijft er leesbaar overheen
    for (const o of lens) { o.t += d; if (o.t < 0 || o.t > 1.7) continue; g.globalAlpha = Math.min(1, (1.7 - o.t) * 2); P.gr(o.x, o.y + o.t * o.t * 44, o.z * Math.min(1, o.t * 14 + .2), () => { g.scale(1, 1 + o.t * .35); P.s(SPETTER, "#fffaf0", 2.5); P.o(-7, -7, 5, 4, "#ffc2dc", 0); }, o.a * .1); g.globalAlpha = 1; }
    if (zin) { const hx = px + 78 * sc + 4 + (hoek > .1 ? -Math.sin(hoek) * 290 * sc + 78 * sc * (Math.cos(hoek) - 1) : 0), hy = PLANK - 368 * sc + hoek * 40 * sc; if (geplonsd) ballon(zin, kx + 40, RAND - 214 * sc, B - 40, kx + 34 * sc, RAND - 178 * sc); else if (val < .55) ballon(zin, hx + 8, Math.max(hy - 28, top + 92), Math.min(300, B - 18 - tx - R), hx + 6, hy + 6); }
    if (E > 110 && !geplonsd) { const m = B / 9.2, s = BONUS.n.toUpperCase(); P.gr(B / 2, top + 58 + E * .08, 1 + Math.sin(f * 3) * .012, () => { P.t(s, 2, 3, m, INK, 12); P.t(s, 0, 0, m, "#ffd000", 9); P.t(s, 0, 0, m, "#ffd000"); }, -.045); }
    if (geplonsd && plons > .3) { const q = Math.min(1, (plons - .3) / .28), z = kalm ? 1 : q < 1 ? q * 1.25 : 1 + Math.max(0, .25 - (plons - .58)) + Math.sin(f * 5) * .02, m = Math.min(104, B / 5.9), s = BONUS.titel.toUpperCase(); P.gr(B / 2, top + 26 + m * .7 + E * .1, z, () => { P.t(s, 3, 5, m, INK, 19); P.t(s, 0, 0, m, "#ffd000", 15); P.t(s, 0, 0, m, "#ffd000"); }, -.05); }
    g.restore();
    // hetzelfde tijdbordje als in de kamers
    const bz = Math.min(46, BALK / schaal * .62) * schaal / k; P.gr(12 + bz * 1.36, 10 + bz * .7, 1, () => { const w = bz * 2.72, h = bz * 1.32; P.b(-w / 2 + 4, -h / 2 + 5, w, h, 5, "#140404", 0); P.b(-w / 2, -h / 2, w, h, 5, "#fff1d0", 4); P.t(BONUS.u, 0, 1.5, bz, "#a80d03"); }, -.05);
  });
}
// Eén keer raak en alle drie de spullen zijn van jou, dragen mag je zelf kiezen. Heb je de spullen al, dan levert een treffer nog steeds BLING op.
function uitslagTom(n) {
  const l = n ? TOMBUIT : [], had = l.filter(id => S.bezit.includes(id)), lv = level(ik()), oud = { ...S.look }, erbij = n * 50; l.forEach(geef); R.p += erbij; R.tom = 1;
  S.run = { ...R, i: TOMUUR }; if (R.p > S.best.p) S.best = { i: R.i, p: R.p }; bewaar(); hud(); const nu = level(ik()), mis = TOMBUIT.filter(id => !S.bezit.includes(id)); mood = n ? "blij" : "sip"; sfx(n ? "buit" : "fout"); if (n) { knal("UNIEK!"); sneeuwpluim(0, figY - 100, 30, FEEST); } if (nu > lv) setTimeout(() => { sfx("buit"); knal("BLING!"); }, 700);
  toon1(`<p class="reactie">${esc(BONUS.na[n])}${n ? ` <span class="plus">+${erbij} BLING</span>` : ""}${nu > lv ? sterTekst(nu, lv) : ""}</p>${n ? `<div class="tweebuit drie">${l.map(id => buitkaart(id, "").replace("data-pak", `aria-pressed="false" data-draag`)).join("")}</div><p class="kiesnu" id="kiesnu">${had.length == l.length ? "Had je al. Tik om te dragen" : "Van jou! Tik om te dragen"}</p>` : ""}${mis.length ? `<p class="klein tomnog">Volgende ronde zit hij er weer. Nog te winnen: ${mis.map(id => ITEM[id].n).join(", ").replace(/, ([^,]*)$/, " en $1")}.</p>` : ""}<button class="knop rood" id="door">Verder</button>`, "tomuit", 800);
  const kn = [...paneel.querySelectorAll("[data-draag]")], stand = () => kn.forEach(b => { const x = ITEM[b.dataset.draag], aan = S.look[x.s] == x.id, e = b.lastElementChild; b.classList.toggle("gepakt", aan); b.setAttribute("aria-pressed", aan); e.className = aan ? "zit" : ""; e.textContent = aan ? "Staat je goed!" : x.n; }); stand();
  kn.forEach(b => b.onclick = () => { const x = ITEM[b.dataset.draag], aan = S.look[x.s] != x.id; S.look[x.s] = aan ? x.id : oud[x.s] == x.id ? null : oud[x.s]; bewaar(); stand(); if (aan) { sfx("buit"); knal("TADA!"); vlieg(b.querySelector("img")); } else sfx("klik"); });
  K("door", () => { R.i++; valNaar(); });
}

/* ---------- uitslag en buit ---------- */
function geef(id) { if (S.bezit.includes(id)) return false; S.bezit.push(id); if (R) R.nieuw.push(id); bewaar(); return true; }
// een prijs die je al hebt, win je de volgende keer in goud
const hoger = id => S.bezit.includes(id) && ITEM["g-" + id] ? "g-" + id : id;
// welke twee items liggen er klaar? Bijzondere prestaties gaan voor, daarna de spullen van dit uur.
// De Kroon van de doorzetter ligt er nooit tussen: die krijg je alleen in het laatste uur, zie uitslag()
function aanbod(o, goed, u) {
  const vrij = id => ITEM[id] && id != "doorzet" && !S.bezit.includes(id) && !R.nee.includes(id), uniek = l => [...new Set(l)].filter(vrij), [een, twee] = UURBUIT[u];
  const prijs = uniek([hoger(o.item), ...R.extra, o.zeld && hoger("sterbril"), R.heat && hoger("vuur"), R.melk && "melk", ...[[5000, "harnas"], [4000, "gewei"], [3000, "ski"], [2000, "baard"]].map(([p, id]) => R.p >= p && id), R.hoog >= 6 && "doos", R.hoog >= 3 && "neus", aantalItems(S.bezit) >= 20 && "elf", S.rondes >= 3 && "drie", u == "18:00" && "sneeuwpop", !goed && "zuurstok"]).sort((a, b) => ITEM[b].q - ITEM[a].q);
  const uur = Object.entries(UURBUIT).filter(([u]) => u != "slot").map(([, l]) => l), rest = uniek([...(goed ? [twee, een] : [een]), ...wissel(uur.map(x => x[0])), ...(goed ? wissel(uur.map(x => x[1])) : [])]);
  let l = uniek([...prijs.slice(0, 2), ...rest]).slice(0, 2);
  // alles van dit niveau al gehad? Dan mag wat je eerder liet liggen terugkomen, en anders de rest van de uren
  if (l.length < 2) l = [...new Set([...l, ...wissel(uur.flat().filter(id => id && !S.bezit.includes(id))).sort((a, b) => ITEM[a].q - ITEM[b].q)])].slice(0, 2);
  // zijn de gewone items op, dan vul je aan met goud: eerst dat van dit uur, dan van de rest van je kast. Wat je deze ronde al liet liggen, komt achteraan
  if (l.length < 2) { const inGoud = l => l.map(id => "g-" + id).filter(id => ITEM[id] && !ITEM[id].haak && !ITEM[id].geheim && !S.bezit.includes(id)), heb = l => l.filter(id => S.bezit.includes(id)); l = [...new Set([...l, ...[...inGoud(heb(goed ? [twee, een] : [een])), ...wissel(inGoud(S.bezit))].sort((a, b) => R.nee.includes(a) - R.nee.includes(b))])].slice(0, 2); }
  R.extra = prijs.filter(id => !l.includes(id) && ITEM[id].q > 2); R.heat = R.melk = false; return l;
}
// zeldzaamheid in sterren: 1 is gewoon, 4 is legendarisch
const sterren = q => `<svg class="rang" viewBox="0 0 92 23" role="img" aria-label="${q} van 4 sterren">${[0, 1, 2, 3].map(k => `<path class="${k < q ? "vol" : "leeg"}" transform="translate(${11.5 + k * 23} 12)" d="${STER}"/>`).join("")}</svg>`;
const klasse = x => `q${x.q}${x.goud ? " goud" : ""}`, UNIEKLABEL = `<em class="goudlabel uniek">Uniek</em>`, label1 = x => x.uniek ? UNIEKLABEL : "";
const buitkaart = (id, k) => { const x = ITEM[id]; return `<button class="buit1 ${klasse(x)}" data-k="${k}" data-pak="${id}">${label1(x)}<img src="${icon(id)}" alt="">${sterren(x.q)}<b>${esc(x.n)}</b></button>`; };
// een nieuwe ster komt onder de reactie te staan; bij de allereerste staat erbij waar BLING voor is
const sterTekst = (n, van) => `<b class="ster">Nieuwe BLING-ster: ${LEVELS[n - 1][1]}!</b>${van == 1 ? `<small class="ster">Hoe meer BLING, hoe hoger in de Pronkkast.</small>` : ""}`;
// pakken is meteen dragen; tot je verdergaat, mag je nog wisselen
function bindBuit(l) {
  const kn = [...paneel.querySelectorAll("[data-pak]")], lv = level(ik()), look = { ...S.look }, nee = [...R.nee]; let nu = null, ster = false; kiest = l.length > 0;
  kn.forEach(b => b.onclick = () => {
    const x = ITEM[b.dataset.pak]; if (nu == x) return;
    if (nu) { S.bezit = S.bezit.filter(id => id != nu.id); R.nieuw.splice(R.nieuw.lastIndexOf(nu.id), 1); if (S.look[nu.s] == nu.id) S.look[nu.s] = look[nu.s]; }
    nu = x; geef(x.id); S.look[x.s] = x.id; R.nee = [...nee, ...l.filter(id => id != x.id)]; if (S.run) Object.assign(S.run, { extra: R.extra, nee: R.nee, nieuw: R.nieuw }); bewaar();
    mood = "blij"; sfx("buit"); knal(x.goud ? "GOUD!" : "TADA!"); sneeuwpluim(0, figY - 110, x.goud ? 60 : 30 + R.i, x.goud ? ["#ffd000", "#fff4b0", "#ffb400"] : FEEST); vlieg(b.querySelector("img")); hud();
    kn.forEach(e => { const mijn = e == b, naam = e.lastElementChild; e.classList.toggle("weg", !mijn); e.classList.toggle("gepakt", mijn); e.setAttribute("aria-pressed", mijn); naam.className = mijn ? "zit" : ""; naam.textContent = mijn ? "Staat je goed!" : ITEM[e.dataset.pak].n; });
    const n = level(ik()); if (n > lv && !ster) { ster = true; const re = $(".reactie"); re.querySelectorAll(".ster").forEach(e => e.remove()); re.insertAdjacentHTML("beforeend", sterTekst(n, lv)); setTimeout(() => { sfx("buit"); knal("BLING!"); }, 700); } $("#kiesnu")?.remove(); $("#door").hidden = false; });
}
// o = { basis, snel, tekst, item, zeld }
function uitslag(o) {
  if (!R) return; const h = UREN[R.i], laatste = R.i == UREN.length - 1;
  const erbij = Math.round(o.basis + (o.snel || 0)) + (laatste ? 250 : 0), goed = erbij >= 150;
  const lv = level(ik()); R.p += erbij; if (goed) R.hoog++;
  mood = "blij"; sfx("goed"); knal(wissel(erbij >= 200 ? ["KABOEM!", "HATSEE!", "WAUW!"] : ["BAM!", "LEKKER!", "KNAL!", "HOPPA!"])[0]); sneeuwpluim(0, figY - 100, (goed ? 30 : 18) + R.i * 2, R.i > 9 ? FEEST : undefined);
  if (laatste) { S.rondes++; if (geef("doorzet")) S.look.hoofd = "doorzet"; } const l = aanbod(o, goed, h.k || h.u);
  // echt alles binnen, ook in goud? Dan is er altijd nog BLING
  const vol = l.length ? 0 : 50; R.p += vol;
  // tot je kiest, blijven bijzondere items bewaard voor als je de pagina sluit
  S.run = laatste ? null : { ...R, i: R.i + 1, extra: [...R.extra, ...l.filter(id => ITEM[id].q > 2)] }; if (R.p > S.best.p) S.best = { i: laatste ? UREN.length : R.i, p: R.p }; bewaar(); hud();
  const nu = level(ik()); if (nu > lv) setTimeout(() => { sfx("buit"); knal("BLING!"); }, 700);
  toon1(`<p class="reactie">${esc(o.tekst || "")} <span class="plus">+${erbij + vol} BLING</span>${nu > lv ? sterTekst(nu, lv) : ""}</p>${l.length ? `<div class="tweebuit${l.length < 2 ? " solo" : ""}">${l.map(buitkaart).join("")}</div><p class="kiesnu" id="kiesnu">${l.length > 1 ? `<span class="sr">Kies er één</span>` : "Pak het!"}</p>` : ""}<button class="knop rood" id="door" ${l.length ? "hidden" : ""}>${laatste ? "Welterusten" : "Verder"}</button>`, "", 800);
  bindBuit(l); K("door", () => { kiest = false; bewaar(); if (laatste) einde(); else { R.i++; verderNaar(); } });
}

/* ---------- einde ---------- */
function einde() {
  const r = R; ligt = true; mood = ""; sfx("buit"); sneeuwpluim(0, figY - 160, 60, FEEST); knal("ZZZ!"); hud();
  const l = rang(), plek = l.findIndex(v => v.ik) + 1, gerechten = menuStand();
  // één volgend doel: eerst naar de helft van je verzameling, daarna een item dat je nog niet hebt, met hoe je eraan komt
  const n = aantalItems(S.bezit), mijl = [[Math.ceil(telt(S.bezit) / 4), "een kwart"], [Math.ceil(telt(S.bezit) / 2), "de helft"]].find(([m]) => n < m), nog = mijl && mijl[0] - n, mis = !mijl && wissel(ITEMS.filter(x => !S.bezit.includes(x.id) && !x.geheim && x.id != "kabouter"))[0];
  toon1(`<h2>Tien uur. Naar bed!</h2><p class="punten">${r.p} BLING${r.oud && r.p > r.oud ? `<em>Nieuw record!</em>` : ""}</p><p class="klein">${!r.oud ? "Je eerste ronde zit erop." : r.p > r.oud ? "" : `Je record blijft ${r.oud}.`}${l.length > 1 ? ` Plek ${plek} van ${l.length}.` : ""} ${mijl ? `Nog ${nog} ${nog == 1 ? "item" : "items"} en je hebt ${mijl[1]}.` : mis ? "" : "Je collectie is compleet!"}</p>${mis ? `<p class="tip"><img src="${icon(mis.id, true)}" alt=""><span>Volgende buit: ${esc(/^\d/.test(mis.h) ? `speel ${mis.h}` : mis.h)}</span></p>` : ""}${r.nieuw.length ? `<div class="oogst">${[...r.nieuw].sort((a, b) => ITEM[b].q - ITEM[a].q).map(id => `<img class="${klasse(ITEM[id])}" src="${icon(id)}" alt="${esc(ITEM[id].n)}" title="${esc(ITEM[id].n)}">`).join("")}</div>` : ""}<button class="knop rood" id="kaart">${KAARTJE}<span>Bekijk je kerstmenu!<small>${gerechten < GANGEN.length ? `${gerechten} van ${GANGEN.length} gerechten vrijgespeeld` : `Alle ${GANGEN.length} gerechten vrijgespeeld`}</small></span></button><div class="verder"><button class="knop" id="nog">${LUS}Speel nog een keer!</button><button class="knop" id="bord">${BEKER}Pronkkast</button><button class="knop" id="huis">${HUIS}Hoofdmenu</button></div>`, "slot"); hud();
  K("kaart", menukaart); K("bord", () => scorebord()); K("huis", begin); K("nog", () => { begin(); nieuweRonde(); });
}

/* ---------- groot vel ---------- */
function open(titel, html) { ruimPronkstukOp(); vel.className = ""; vel.hidden = false; vel.innerHTML = `<div class="binnen"><div class="velkop"><h2>${titel}</h2><button class="knop twee" id="dicht">Terug</button></div>${html}</div>`; vel.scrollTop = 0; K("dicht", sluit); $("#hud").hidden = true; paneel.hidden = true; }
function sluit() { ruimPronkstukOp(); vel.hidden = true; vel.innerHTML = ""; vel.className = ""; paneel.hidden = false; $("#hud").hidden = false; if (R) hud(); else { begin(); if (!opening) meldPrijs(); } }
addEventListener("keydown", e => { if (e.key == "Escape") return vel.hidden ? pauze() : sluit(); if (vel.hidden && !paneel.classList.contains("wacht") && /^[1-4]$/.test(e.key) && document.activeElement?.tagName != "INPUT") paneel.querySelector(`[data-k="${e.key - 1}"]`)?.click(); });
// een poppetje met gloed op een eigen doek, k = grootte
function podiumPop(g, v, x, y, k, t) { g.save(); g.translate(x, y); g.scale(k, k); aura(g, level(v), t); g.restore(); const f = Math.floor(t / 380) % 2, m = drawChar({ ...v.look, maatje: null }, f, "", k * 2, 1.2); g.drawImage(m, x - VAK.mx * k, y - VAK.my * k, VAK.w * k, VAK.h * k); if (v.look.maatje) pen(g, 1.2).gr(x - 74 * k, y - 4, k * .76, () => ITEM[v.look.maatje].d(pen(g, 1.2), f)); } // buddy dicht tegen je aan, zodat hij op het podium past

/* kledingkast */
let tab = "hoofd";
function kast() {
  if (S.look.wie == null) return kies(kast);
  open("Kledingkast", `<div class="kast lv${level(ik())}"><div class="etalage"><canvas id="spiegel" role="img" aria-label="Zo zie je er nu uit"></canvas><div class="naambord"><div><b>${esc(heet(ik()))}</b><span>${aantalItems(S.bezit)}/${telt(S.bezit)} items</span></div>${eigenBling()}</div></div><div class="kasten"><div class="tabs">${[...SLOTS, ["decor", "Decor"]].map(([s, n]) => `<button class="knop" data-tab="${s}">${n}</button>`).join("")}</div><div id="inhoud"></div></div></div>`);
  vel.className = "kastvel"; // het vel zelf staat stil: alleen de items schuiven, je vechter blijft in beeld
  vel.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; sfx("klik"); vul(); $("#inhoud").scrollTop = 0; });
  let k = 0, gepast = -1e4; const doek = $("#spiegel"), bord = vel.querySelector(".naambord"), sp = doek.getContext("2d");
  const dr = n => {
    if (!doek.isConnected) return; requestAnimationFrame(dr);
    const w = doek.clientWidth, h = doek.clientHeight, voet = h - bord.offsetHeight - 14, m = figuurMaat(S.look), x = w / 2, y = voet * .55; if (!w || voet < 40) return;
    if (doek.width != w * 2 || doek.height != h * 2) { doek.width = w * 2; doek.height = h * 2; k = 0; }
    const doel = Math.min((voet - 12) / m.hoog, (w / 2 - 10) / Math.max(m.links, m.rechts)); k = k && !kalm ? k + (doel - k) * .18 : doel;
    const q = (n - gepast) / 260, hup = kalm || q > 1 ? 0 : Math.sin(Math.max(0, q) * Math.PI) * .06, straling = Math.hypot(w, h) * .62, kam = kamerVan(S.look);
    sp.setTransform(2, 0, 0, 2, 0, 0); if (kam >= 0) sp.drawImage(kamerBeeld(kam, w * 2, h * 2, voet * 2), 0, 0, w, h); else { const kl = sp.createRadialGradient(x, y, 0, x, y, straling); kleurVan(S.look).forEach((c, i) => kl.addColorStop(i / 2, c)); sp.fillStyle = kl; sp.fillRect(0, 0, w, h);
    straal(sp, x, y, straling * 1.7, 20, "#ffffff22", kalm ? 0 : n / 9000); } sp.fillStyle = "#0004"; sp.beginPath(); sp.ellipse(x, voet, 100 * k, 13 * k, 0, 0, 7); sp.fill();
    sp.save(); sp.translate(x, voet); sp.scale(k, k); aura(sp, level(ik()), kalm ? 1500 : n); sp.scale(1 - hup * .6, 1 + hup); sp.drawImage(drawChar(S.look, Math.floor(n / 380) % 2, "", Math.ceil(doel * 8) / 4, 1.1), -VAK.mx, -VAK.my, VAK.w, VAK.h); sp.restore();
  }; requestAnimationFrame(dr);
  const vul = () => {
    vel.querySelectorAll("[data-tab]").forEach(b => { b.classList.toggle("aan", b.dataset.tab == tab); b.setAttribute("aria-pressed", b.dataset.tab == tab); });
    if (tab == "decor") return vulDecor(() => { gepast = performance.now(); vul(); });
    const eigen = { hoofd: "Eigen hoofd", gezicht: "Eigen gezicht", lijf: "Eigen outfit", hand: "Eigen attribuut", maatje: "Geen buddy" }[tab];
    const l = ITEMS.filter(x => x.s == tab).sort((a, b) => a.q - b.q), mijn = l.filter(x => S.bezit.includes(x.id)), nog = l.filter(x => !S.bezit.includes(x.id) && !x.geheim), rijk = l.map(x => ITEM["g-" + x.id]).filter(x => x && S.bezit.includes(x.id));
    const kop = (t, n) => `<h3>${t} <span>${n}</span></h3>`, tijd = x => /^\d\d:\d\d$/.test(x.h) ? `<time>${x.h}</time>` : `<small>${esc(x.h)}</small>`;
    const stuk = x => `<button class="knop item ${klasse(x)} ${S.look[tab] == x.id ? "aan" : ""}" data-id="${x.id}">${x.uniek || x.geheim ? UNIEKLABEL : ""}<img src="${icon(x.id)}" alt=""><span>${sterren(x.q)}${esc(x.n)}${x.haak ? "<small>door Michelle</small>" : ""}</span></button>`;
    $("#inhoud").innerHTML = `${kop("Van jou", mijn.length)}<div class="items"><button class="knop item ${S.look[tab] ? "" : "aan"}" data-id="">${foto({ wie: S.look.wie, eigen: S.look.eigen })}<span>${eigen}</span></button>${mijn.map(stuk).join("")}</div>
      ${rijk.length ? `${kop("In goud", rijk.length)}<div class="items">${rijk.map(stuk).join("")}</div>` : ""}
      ${nog.length ? `${kop("Nog te halen", nog.length)}<div class="items">${nog.map(x => `<div class="knop item q${x.q} dicht">${x.uniek ? UNIEKLABEL : ""}<img src="${icon(x.id, true)}" alt="Nog geheim"><span>${sterren(x.q)}${tijd(x)}</span></div>`).join("")}</div>` : ""}`;
    vulKaarten($("#inhoud")); vel.querySelectorAll("[data-id]").forEach(b => b.onclick = () => { const id = b.dataset.id || null; S.look[tab] = S.look[tab] == id ? null : id; gepast = performance.now(); bewaar(); sfx("buit"); vul(); });
  }; vul();
}

/* achtergronden: vijf kleuren, en elke kamer waar je ooit bent geweest */
const kamerPlaatjes = [], kamerPlaatje = i => kamerPlaatjes[i] ||= kamerBeeld(i, 240, 176, 172).toDataURL("image/jpeg", .85);
function vulDecor(klaar) {
  const nu = isDecor(S.look.decor) ? S.look.decor : 0, eigen = uiterlijk(S.look)[8], kop = (t, n) => `<h3>${t} <span>${n}</span></h3>`, stop = k => `radial-gradient(${DECOR[k].join()})`;
  const tegel = (d, beeld, naam) => `<button class="knop item decor ${nu == d ? "aan" : ""}" data-decor="${d}" aria-pressed="${nu == d}" aria-label="${esc(naam)}" title="${esc(naam)}">${beeld}</button>`, vlak = k => `<i style="background:${stop(k)}"></i>`;
  const alle = KAMER.map((_, i) => i), open = alle.filter(i => i <= S.ver), nog = alle.filter(i => i > S.ver);
  $("#inhoud").innerHTML = `${open.length ? `${kop("Kamers", open.length)}<div class="items">${open.map(i => tegel(i + 1, `<img src="${kamerPlaatje(i)}" alt="">`, KAMERNAAM[i])).join("")}</div>` : ""}
    ${kop("Kleuren", DECOR.length)}<div class="items">${tegel(0, vlak(eigen), "Eigen kleur")}${DECOR.map((_, k) => k == eigen ? "" : tegel(KLEUR0 + k, vlak(k), ["Goud", "Vuur", "IJs", "Groen", "Paars"][k])).join("")}</div>
    ${nog.length ? `${kop("Nog te halen", nog.length)}<div class="items">${nog.map(i => `<div class="knop item decor dicht"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none"/><rect x="4" y="10" width="16" height="12" rx="3"/></svg><span class="sr">Speel door tot ${UREN[i].u}</span></i></div>`).join("")}</div>` : ""}`;
  vel.querySelectorAll("[data-decor]").forEach(b => b.onclick = () => { S.look.decor = +b.dataset.decor || null; bewaar(); sfx("buit"); klaar(); });
}

/* menukaart */
// Wie er bij een gerecht hoort: de strijdnamen uit de tekst, of iedereen die er echt bij is.
const makers = t => /iedereen/i.test(t) ? VASTE : [...PERSONEN.keys()].filter(k => t.includes(PERSONEN[k].n)).sort((a, b) => t.indexOf(PERSONEN[a].n) - t.indexOf(PERSONEN[b].n));
// De outfit van nu: die van jezelf, anders de laatste stand van het scorebord, anders de standaardoutfit.
const outfit = k => S.look.wie == k ? S.look : S.vrienden.filter(v => v.look.wie == k).sort((a, b) => (b.live || 0) - (a.live || 0))[0]?.look || { wie: k };
const vulMakers = () => { vel.querySelectorAll("[data-makers]").forEach(e => e.innerHTML = JSON.parse(e.dataset.makers).map(k => foto(outfit(k))).join("")); vulKaarten(vel); };
function menukaart() {
  if (LIVE && Date.now() - laatst > 5000) haal(); // nieuwe outfits ophalen, opBord ververst de foto's
  const gangen = GANGEN, dicht = gangen.filter(x => !S.menu.includes(x.u));
  const volgende = dicht.find(x => x.i >= (S.run?.i || 0)) || dicht[0]; // eerst wat er in deze ronde nog komt
  const hint = !volgende ? "Je kerstmenu is compleet!"
    : !volgende.i ? "Start een ronde om het eerste gerecht uit te pakken."
    : volgende.i < (S.run?.i || 0) ? `Speel in je volgende ronde door tot ${volgende.u} voor het volgende gerecht.`
    : `Speel door tot ${volgende.u} voor het volgende gerecht.`;
  const slot = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none"/><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M12 15v2"/></svg>`;
  open("Menukaart", `<div id="menukaart"><h3>Kerstmenu</h3>
    <div class="menuvoortgang"><strong>${gangen.length - dicht.length} van ${gangen.length} vrijgespeeld</strong><p>${hint}</p></div>
    ${gangen.map(x => dicht.includes(x)
      ? `<div class="gang pak">${slot}<span class="sr">Speel door tot </span><time>${x.u}</time></div>`
      : `<div class="gang"><time>${x.u}</time><b>${esc(x.g[0])}</b><span>${esc(x.g[1])}</span>${x.g[2] ? `${makers(x.g[2]).length ? `<div class="makers ${makers(x.g[2]).length > 4 ? "veel" : ""}" data-makers="${JSON.stringify(makers(x.g[2]))}" aria-hidden="true"></div>` : ""}<small>Door ${esc(x.g[2])}</small>` : ""}</div>`).join("")}
  </div>`);
  vulMakers();
}

/* ---------- Pronkkast ---------- */
// Dezelfde volgorde voor het podium, de lijst en je plek aan het eind van een ronde.
const rang = () => [...(S.look.wie == null ? [] : [ik()]), ...S.vrienden].sort((a, b) =>
  blingVanSpeler(b) - blingVanSpeler(a) || (b.bezit?.length || 0) - (a.bezit?.length || 0) || heet(a).localeCompare(heet(b), "nl") || a.id - b.id);
const besteItems = (v, n) => (v.bezit || []).filter(id => !BEZIT_START.includes(id) && !v.bezit.includes("g-" + id)).sort((a, b) => ITEM[b].q - ITEM[a].q || (ITEM[b].goud || 0) - (ITEM[a].goud || 0) || ITEM[b].i - ITEM[a].i).slice(0, n);
const podiumTekst = top => !top.length ? "Het podium is nog leeg" : top.map((v, k) => `${k + 1}: ${heet(v)}, ${level(v)} van de 6 BLING-sterren`).join(", ");
const bordRijen = l => { const over = VASTE.filter(k => !l.some(v => v.look.wie == k)); return `${l.map((v, k) => `<li class="${v.ik ? "zelf" : ""} ${k < 3 ? "top" + (k + 1) : ""}"><b class="nr">${k + 1}</b>${foto(v.look, "lv" + level(v))}<div><b>${esc(heet(v))}</b><span>${LEVELS[level(v) - 1][1]}</span>${blingMeter(v, v.ik)}</div><div class="vitrine"><span>${aantalItems(v.bezit)}/${telt(v.bezit)}${aantalGoud(v.bezit) ? `<i>+${aantalGoud(v.bezit)} goud</i>` : ""}</span>${besteItems(v, 5).map(id => `<img class="${klasse(ITEM[id])}" src="${icon(id)}" alt="${esc(ITEM[id].n)}" title="${esc(ITEM[id].n)}">`).join("")}</div></li>`).join("")}
    ${over.map(k => `<li class="nogniet"><b class="nr">–</b>${foto({ wie: k })}<div><b>${esc(PERSONEN[k].n)}</b><span>${esc(PERSONEN[k].e)}</span><span>Nog niet gespeeld</span></div></li>`).join("")}`; };
// Nieuwe stand van vrienden: ververs alleen het podium en de lijst, zodat je pronkstuk in beeld blijft.
function ververs() {
  const l = rang(), top = l.slice(0, 3), oud = $("#podium"), doek = oud.cloneNode(), lijst = $("#vel .bord");
  doek.setAttribute("aria-label", podiumTekst(top)); oud.replaceWith(doek); lijst.innerHTML = bordRijen(l); vulKaarten(lijst); podium(top); $("#livebord").textContent = LIVETEKST();
}
function scorebord() {
  if (LIVE && Date.now() - laatst > 5000) haal();
  const gek = S.look.wie != null, l = rang(), top = l.slice(0, 3);
  open("Pronkkast", `
    <canvas id="podium" role="img" aria-label="${esc(podiumTekst(top))}"></canvas>
    ${gek ? `<a class="knop rood" id="kaartje" download><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5"/></svg>Bewaar je pronkstuk</a>
    <img id="ansicht" hidden alt="Jouw pronkstuk met je huidige outfit">` : `<button class="knop rood" id="bordkies">Kies je vechter</button>`}
    <ol class="bord" aria-label="Ranglijst op BLING">${bordRijen(l)}</ol>
    ${LIVE ? `<div class="papier"><p class="klein" id="livebord" role="status">${LIVETEKST()}</p>
      ${gek ? `<p class="vraag">Verder op een ander toestel?</p><p>Open het spel daar, kies ${S.look.wie == ZELF ? "“Maak hem zelf” met dezelfde naam" : esc(heet(ik()))} en kies je geheime dier.</p>` : ""}</div>` : ""}`);
  vulKaarten(vel); podium(top);
  if (gek) maakDownload($("#kaartje")); else K("bordkies", () => kies());
}
function podium(top) {
  const c = $("#podium"), b = Math.min(c.clientWidth, 760), h = 300; c.width = b * 2; c.height = h * 2; c.style.height = h + "px"; c.style.maxWidth = b + "px"; const g = c.getContext("2d"), P = pen(g, 1), s = Math.min(b / 3.1, 190), M = b / 2;
  const plek = [[M, 116, "#ffd000"], [M - s, 98, "#d5dde6"], [M + s, 86, "#d98b4a"]], k = Math.min(.4, s / 300);
  const naam = (t, x, y) => { const z = Math.min(22, s * .19); g.font = `${z}px Bangers,Impact,sans-serif`; P.t(t, x, y, Math.min(z, z * (s - 20) / g.measureText(t).width), "#140404"); };
  const dr = t => { if (!c.isConnected) return; g.setTransform(2, 0, 0, 2, 0, 0); g.fillStyle = "#a80d03"; g.fillRect(0, 0, b, h); straal(g, M, 150, 600, 24, "#e3170a", kalm ? 0 : t / 9000);
    [2, 1, 0].forEach(n => { const v = top[n], [x, y, f] = plek[n], z = n ? k * .88 : k; if (v) { g.save(); g.beginPath(); g.rect(0, 0, b, h - y); g.clip(); podiumPop(g, v, x, h - y + 4, z, kalm ? 1500 : t); g.restore(); } P.b(x - s / 2 + 3, h - y, s - 6, y + 20, 7, f, 4); P.t(n + 1, x, h - y + 21, 29, "#140404"); if (v) naam(heet(v), x, h - y + 48); if (v) blingRij(P, x, h - 17, Math.min(20, (s - 14) / 6), level(v), kalm ? 0 : t); });
    requestAnimationFrame(dr); }; requestAnimationFrame(dr);
}
// De gewone downloadlink en de bewaarbare voorvertoning gebruiken dezelfde PNG.
function ruimPronkstukOp() {
  const url = $("#kaartje")?.href;
  if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
}
async function maakDownload(link) {
  const naam = heet(ik()).replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
  link.download = `Vriendenkerst-${naam || "pronkstuk"}.png`;
  const img = $("#ansicht");
  link.onclick = () => {
    sfx("klik");
    if (!link.href) link.href = pronkstuk().toDataURL("image/png");
    img.src = link.href; img.hidden = false;
  };
  await document.fonts?.ready;
  if (!link.isConnected || link.href) return;
  const kaart = pronkstuk();
  kaart.toBlob(blob => {
    if (link.isConnected && !link.href) link.href = blob ? URL.createObjectURL(blob) : kaart.toDataURL("image/png");
  }, "image/png");
}
function pronkstuk() {
  const W = 1080, H = 1440, VLOER = 1118, o = mk(W, H), c = o.getContext("2d"), p = pen(c, 1.15), n = level(ik()), look = S.look, kam = kamerVan(look);
  if (kam >= 0) c.drawImage(kamerBeeld(kam, W, H, VLOER), 0, 0);
  else {
    const kl = c.createRadialGradient(540, 660, 0, 540, 660, 980); kleurVan(look).forEach((kleur, i) => kl.addColorStop(i / 2, kleur));
    c.fillStyle = kl; c.fillRect(0, 0, W, H); straal(c, 540, 660, 1200, 20, "#ffffff2b");
  }
  // onderaan wordt het donker, zodat de naam goed leesbaar blijft
  const nacht = c.createLinearGradient(0, 1060, 0, H); nacht.addColorStop(0, "#14040400"); nacht.addColorStop(.55, "#140404b0"); nacht.addColorStop(1, "#140404f0"); c.fillStyle = nacht; c.fillRect(0, 1060, W, H - 1060);

  // Meet de hele figuur op een klein doek. Teken daarna opnieuw op volle resolutie.
  const proef = mk(560, 540).getContext("2d");
  proef.translate(160, 150); figuur(pen(proef, 1.15), look);
  const vlak = tekenGrenzen(proef), k = Math.min(960 / vlak.breedte, 985 / vlak.hoogte);
  const x = 540 - (vlak.links - 160 + vlak.breedte / 2) * k;
  const y = VLOER + 4 - (vlak.boven - 150 + vlak.hoogte) * k;
  p.o(540, VLOER, vlak.breedte * k * .44, 25, "#14040460", 0);
  p.gr(x + 112 * k, y + 340 * k, k, () => aura(c, n, 1500));
  p.gr(x, y, k, () => figuur(p, look));

  // de naam in stripletters, met de spreuk op een strook eronder
  const passend = (tekst, font, z, max) => { c.font = `${z}px ${font}`; return Math.min(z, z * max / c.measureText(tekst).width); }, BANG = "Bangers,Impact,sans-serif", TYP = "'Special Elite',monospace";
  const naam = heet(ik()), zn = passend(naam, BANG, 196, 900), spreuk = `“${spreukVan(look)}”`, zs = passend(spreuk, TYP, 50, 820);
  c.save(); c.translate(540, 1228); c.rotate(-.035); c.lineJoin = "round"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `${zn}px ${BANG}`;
  for (const [dx, dy, dik, kleur] of [[9, 11, 34, "#e3170a"], [0, 0, 30, "#140404"]]) { c.strokeStyle = kleur; c.lineWidth = dik; c.strokeText(naam, dx, dy); }
  c.fillStyle = "#ffd000"; c.fillText(naam, 0, 0); c.restore();
  c.font = `${zs}px ${TYP}`; const b = c.measureText(spreuk).width + 76;
  c.save(); c.translate(540, 1361); c.rotate(-.012); p.b(-b / 2 + 7, -36, b, 82, 10, "#140404", 0); p.b(-b / 2, -43, b, 82, 10, "#fff1d0", 5); p.t(spreuk, 0, 2, zs, "#2a0d08", 0, TYP); c.restore();
  c.lineWidth = 22; c.strokeStyle = LVK[n]; c.strokeRect(11, 11, W - 22, H - 22);
  return o;
}

/* ---------- Aan tafel: voorlopig uit het menu, bewaar de opdrachten en de stand ---------- */
let tu = null, tk = 0, wie = 0;
function tafel() {
  const nu = new Date().getHours(), idx = UREN.findIndex(h => +h.u.slice(0, 2) == nu); if (tu == null) tu = idx < 0 ? 0 : idx;
  const h = UREN[tu], sp = S.tafel, [soort, tekst] = TAFEL[h.u][tk % TAFEL[h.u].length]; if (wie >= sp.length) wie = 0;
  open("Aan tafel", `<p>Leg de telefoon midden op tafel. Wie de meeste BLING heeft, hoeft niet af te wassen.</p>
    <div class="papier"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><button class="knop" id="t-min" aria-label="Uur eerder">◀</button><h2>${h.u}<br><span class="klein">${esc(uurTitel(h))}</span></h2><button class="knop" id="t-plus" aria-label="Uur later">▶</button></div>
    ${sp.length < 2 ? `<p class="vraag">Wie zitten er aan tafel?</p><p>Vul hieronder minstens twee namen in.</p>` : soort == "doe" ? `<p class="punten">${esc(sp[wie].n)}</p><p class="vraag">${esc(tekst)}</p><div class="rij"><button class="knop rood" id="t-ok">Gelukt</button><button class="knop" id="t-nee">Mislukt</button></div>` : `<p>Tel tot drie, iedereen wijst tegelijk. Tik wie de meeste vingers kreeg.</p><p class="vraag">${esc(tekst)}</p><div class="rij">${sp.map((p, k) => `<button class="knop" data-wijs="${k}">${esc(p.n)}</button>`).join("")}</div>`}</div>
    <ol class="stand">${sp.map((p, k) => ({ ...p, k })).sort((a, b) => b.p - a.p).map((p, r) => `<li style="grid-template-columns:2em minmax(0,1fr) auto auto"><b>${r + 1}</b><b>${esc(p.n)}</b><em>${p.p}</em><button class="knop" data-weg="${p.k}" aria-label="${esc(p.n)} van tafel">×</button></li>`).join("")}</ol>
    <form class="invoer" id="tform"><label class="sr" for="tnaam">Naam aan tafel</label><input type="text" id="tnaam" maxlength="14" placeholder="Naam toevoegen" autocomplete="off"><button class="knop">Schuif aan</button></form><div class="chips">${PERSONEN.filter(q => !q.gast && !sp.some(z => z.n == q.n)).map(q => `<button class="knop" data-zit="${esc(q.n)}">+ ${esc(q.n)}</button>`).join("")}</div>${sp.some(p => p.p) ? `<button class="knop" id="t-nul">Alle punten op nul</button>` : ""}`);
  const top = vel.scrollTop, verder = () => { bewaar(); tk++; if (tk % 2 == 0) { tk = 0; tu = Math.min(UREN.length - 2, tu + 1); } if (sp.length > 1) wie = (wie + 1 + (Math.random() * (sp.length - 1) | 0)) % sp.length; tafel(); };
  K("t-min", () => { tu = Math.max(0, tu - 1); tk = 0; tafel(); }); K("t-plus", () => { tu = Math.min(UREN.length - 2, tu + 1); tk = 0; tafel(); });
  K("t-ok", () => { sp[wie].p += 100; sfx("goed"); verder(); }); K("t-nee", () => { sfx("fout"); verder(); }); K("t-nul", () => { sp.forEach(p => p.p = 0); bewaar(); tafel(); });
  vel.querySelectorAll("[data-wijs]").forEach(b => b.onclick = () => { sp[b.dataset.wijs].p += 50; sfx("goed"); verder(); });
  vel.querySelectorAll("[data-weg]").forEach(b => b.onclick = () => { sp.splice(b.dataset.weg, 1); bewaar(); tafel(); });
  vel.querySelectorAll("[data-zit]").forEach(b => b.onclick = () => { const y = vel.scrollTop; sp.push({ n: b.dataset.zit, p: 0 }); bewaar(); sfx("klik"); tafel(); vel.scrollTop = y; });
  $("#tform").onsubmit = e => { e.preventDefault(); const n = $("#tnaam").value.trim(); if (!n) return; sp.push({ n, p: 0 }); bewaar(); tafel(); vel.scrollTop = 1e6; $("#tnaam").focus(); };
}

/* ---------- start ---------- */
DROOM.forEach(iconBeeld); // de zwevende spullen van middernacht staan klaar voor als je die kamer als achtergrond kiest
// Geheime link: zet ?opnieuw achter het adres om alles van het spel op dit apparaat te wissen. De rij in de Sheet haal je zelf weg.
function wisAlles() {
  open("Alles wissen?", `<div class="pauze"><p>Al je items, punten en je vechter verdwijnen van dit apparaat. Dit kun je niet terugdraaien.</p>${LIVE ? "<p>Sta je in de Google Sheet? Haal daar eerst je eigen rij weg. Anders komt alles terug als je dezelfde vechter kiest.</p>" : ""}<button class="knop rood" id="w-nee">Nee, bewaar alles</button><button class="knop twee" id="w-ja">Ja, wis alles</button></div>`);
  const kaal = location.href.split(/[?#]/)[0], terug = () => { history.replaceState(null, "", kaal); sluit(); };
  K("dicht", terug); K("w-nee", terug);
  K("w-ja", () => { gewist = true; clearTimeout(wacht); try { localStorage.removeItem(SLEUTEL); localStorage.removeItem("niet-inkakken-1"); } catch { } location.replace(kaal); });
}
/* Prijslink uit het haakspel (wesleyklein443.github.io/crochetchristmas): die geeft de gehaakte set, en voor de winnaar ook in goud.
   Iedereen heeft dat spel uitgespeeld (24 december), dus wie een vechter heeft, krijgt de gewone set vanzelf. Alleen het goud gaat nog via de link.
   De codes staan ook in dat spel, dus niet veranderen. */
const GEHAAKT = ["h84", "h83", "h85"], PRIJS = { "#pak-k7m3xq9d": GEHAAKT, "#pak-w4tz8rbn": [...GEHAAKT, ...GEHAAKT.map(id => "g-" + id)] };
function toonPrijs(l, titel, tekst) {
  open(titel, `<div class="pauze prijs"><p>${tekst}</p><div class="tweebuit${l.length < 2 ? " solo" : l.length > 2 ? " drie" : ""}">${l.map(id => ITEM[id]).map(x => `<div class="buit1 ${klasse(x)}">${UNIEKLABEL}<img src="${icon(x.id)}" alt="">${sterren(x.q)}<b>${esc(x.n)}</b></div>`).join("")}</div><button class="knop rood" id="naarkast">${S.look.wie == null ? "Kies je vechter" : "Naar je kledingkast"}</button></div>`);
  K("naarkast", () => { tab = ITEM[l[0]].s; kast(); });
}
// Meldt elk gewonnen item één keer op dit apparaat, ook als het via de Pronkkast van je andere telefoon komt. S.gezien = al gemeld
function meldPrijs() {
  if (R || !vel.hidden) return false; if (S.look.wie != null) GEHAAKT.forEach(geef);
  const l = S.bezit.filter(id => ITEM[id]?.geheim && !S.gezien?.includes(id)); if (!l.length) return false;
  S.gezien = [...(S.gezien || []), ...l]; bewaar(); toonPrijs(l, "Gewonnen!", "Vers van de haaknaald. Nu in je kledingkast!"); sfx("buit"); knal("TADA!"); return true;
}
function prijs() {
  const l = PRIJS[location.hash.toLowerCase()]; if (!l) return false; history.replaceState(null, "", location.href.split("#")[0]);
  if (!vel.hidden) sluit(); if (R) { R = null; begin(); } // je ronde blijft bewaard, je kunt zo weer verder
  const nieuw = l.filter(geef); if (nieuw.length) { nieuw.forEach(id => S.look[ITEM[id].s] = id); bewaar(); begin(); } // pakken is meteen dragen
  if (!meldPrijs()) toonPrijs(l.slice(-3), "Die heb je al!", "Dit ligt al in je kledingkast."); return true;
}
function vanLink() { if (prijs()) return; const m = location.hash.match(/^#v-([a-z2-7-]+)$/i); if (!m) return; const r = voegToe(m[1]); if (r.fout) return; bericht = r.v && r.n ? `${esc(heet(r.v))} daagt je uit met ${aantalItems(r.v.bezit)} items!` : r.n ? "De Pronkkast is bijgewerkt." : ""; if (!R && vel.hidden) begin(); }
addEventListener("resize", () => { if (Math.abs(innerWidth - W * schaal) > 1 || innerHeight > H * schaal + 1 || innerHeight < H * schaal * .55) maat(); else plaatsLogo(); });
if (LIVE && !S.sleutel) S.sleutel = nieuweSleutel();
tekenLogo(); begin(); maat(); vanLink(); meldPrijs(); addEventListener("hashchange", vanLink); if (/^\?opnieuw\b/.test(location.search)) wisAlles();
new ResizeObserver(plaatsLogo).observe(paneel);
if (LIVE) { meld = () => { clearTimeout(wacht); wacht = setTimeout(stuur, 2500); }; bewaar(); if (!laatst) haal(); setInterval(() => { if ($("#livebord") && !document.hidden && Date.now() - laatst > 20000) haal(); }, 5000); addEventListener("visibilitychange", () => { if (document.hidden) { if (!S.vast) return; const b = bericht1(); if (b.code + b.stand != gestuurd) navigator.sendBeacon?.(SCORE_URL, JSON.stringify(b)); } else if (!document.hidden) haal(); }); } requestAnimationFrame(teken);
document.fonts?.load("20px Bangers").then(() => { tekenLogo(); kamers = []; voorraad.clear(); plaatsLogo(); }).catch(() => { });

}

