/* De lijn tussen twee telefoons, via een eigen Google-script (niet dat van de Pronkkast).
   Beide telefoons rekenen hetzelfde gevecht uit. Er gaan alleen genummerde berichten over de lijn:
   0 = de vechter van de uitdager, 1 = die van de ander, daarna om en om wat iemand koos en hoe goed die tikte of blokte. */

// Het webadres van dat script (eindigt op /exec). Leeg = de knop voor twee telefoons staat er niet.
const LIVE_URL = "https://script.google.com/macros/s/AKfycbxisjxMDG-5A7RUBwlCTQQpIVL3i5sfp1Zv0O1lPlwE0ZCXwTmhy1U-FyhGf5qYeWh-LA/exec";
const LIVE_VERSIE = 2; // ophogen als de regels veranderen, dan spelen een oude en een nieuwe pagina nooit tegen elkaar

const slaap = ms => new Promise(r => setTimeout(r, ms));
const nieuwToken = () => [...crypto.getRandomValues(new Uint8Array(20))].map(x => "abcdefghijklmnopqrstuvwxyz234567"[x & 31]).join("");
async function liveRoep(o, geduld = 15000) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), geduld);
  try { return await (await fetch(LIVE_URL, { method: "POST", body: JSON.stringify(o), signal: stop.signal })).json(); } finally { clearTimeout(t); } // platte tekst, dan neemt Google hem zonder omweg aan
}
// een paar keer proberen voordat we zeggen dat het niet lukt; geeft null als er echt geen verbinding is
async function probeer(o) { for (let n = 0; n < 4; n++) { try { return await liveRoep(o); } catch { await slaap(500 + n * 500); } } return null; }
// hetzelfde toeval op beide telefoons
const toeval = zaad => { let a = zaad | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const nieuwZaad = () => Math.random() * 2 ** 31 | 0;

/* kant: 0 = uitdager, 1 = de ander. log = alles wat er gezegd is, nr = waar we zijn.
   op.stil(sec) = de ander is stil, op.storing() = geen verbinding, op.hersteld() = weer wel, op.over(reden) = afgelopen */
function maakLijn({ kamer, token, kant }, op) {
  const L = {
    kamer, token, kant, log: [], nr: 2, dicht: false,
    // Mijn bericht: vraag het, bewaar het en stuur het. Dat van de ander: wacht erop. Staat het al in het log (na herladen), dan dat.
    async volgende(van, vraag) { const nr = L.nr++; if (L.log[nr]) return L.log[nr]; if (van != kant) return L.wacht(nr); const m = await vraag(); L.stuur(nr, m); return m; },
    async stuur(nr, bericht) {
      L.log[nr] = bericht;
      for (let mis = 0; !L.dicht;) { let a = null; try { a = await liveRoep({ actie: "stuur", kamer, token, nr, bericht }); } catch { } if (a?.ok) { if (mis > 1) op.hersteld(); return; } if (a?.fout == "kamer" || a?.fout == "gegevens") return L.over("kwijt"); if (++mis > 1 && !L.dicht) op.storing(); await slaap(1200); }
    },
    async wacht(nr) {
      const begin = Date.now(); let mis = 0;
      while (!L.dicht) {
        if (L.log[nr]) return L.log[nr];
        let a = null; try { a = await liveRoep({ actie: "haal", kamer, token, vanaf: nr, wacht: 20 }, 35000); } catch { }
        if (L.dicht) break;
        if (a?.ok) { if (mis > 1) op.hersteld(); mis = 0; a.lijst.forEach((m, i) => L.log[nr + i] ??= m); if (!L.log[nr]) { if (a.gestopt) return L.over("weg"); op.stil((Date.now() - begin) / 1000); } }
        else if (a?.fout == "kamer" || a?.fout == "gegevens") return L.over("kwijt");
        else { if (++mis > 1) op.storing(); await slaap(1200); }
      }
      return new Promise(() => { }); // gestopt: hier komt nooit meer antwoord
    },
    // na herladen: haal alles op wat er al gezegd is
    async herstel() { for (let n = 0; n < 20; n++) { const a = await probeer({ actie: "haal", kamer, token, vanaf: L.log.length, wacht: 0 }); if (!a) throw Error("lijn"); if (!a.ok) throw Error(a.fout); if (a.gestopt) throw Error("kamer"); if (!a.lijst.length) return; L.log.push(...a.lijst); } },
    over(reden) { if (!L.dicht) { L.dicht = true; op.over(reden); } return new Promise(() => { }); },
    sluit(zeg) { if (L.dicht) return; L.dicht = true; if (zeg) probeer({ actie: "weg", kamer, token }); }
  };
  return L;
}

/* ---------- de ranglijst ---------- */
/* Iedereen begint met 1000 punten. Win je van iemand die hoger staat, dan krijg je er veel bij; van iemand die lager staat weinig.
   Vecht je tegen de computer, dan veranderen alleen jouw eigen punten. Live telt zwaarder en dan verliest de ander ze ook echt.
   Een stand is { sleutel: [punten, gewonnen, verloren, naam] }. Het Google-script rekent precies zo: verander je hier iets, dan daar ook. */
const PUNTEN_START = 1000, SLEUTEL_OK = /^(kaart \d{1,2}|eigen \d{1,5})$/;
const puntenErbij = (ik, zij, won, live) => { const d = Math.round((live ? 48 : 32) * ((won ? 1 : 0) - 1 / (1 + 10 ** ((zij - ik) / 400)))); return won ? Math.max(1, d) : Math.min(-1, d); };
// u = { id, a, an, b, bn, zwaar, won, live }: a vocht tegen b (sleutels, met hun namen), zwaar = hoe sterk de computer speelde. Geeft wat a erbij krijgt
function verreken(stand, u) {
  const rij = (s, n) => { const r = stand[s] ||= [PUNTEN_START, 0, 0, ""]; r[3] = n; return r; }, a = rij(u.a, u.an), b = u.live ? rij(u.b, u.bn) : null;
  const d = puntenErbij(a[0], b ? b[0] : u.zwaar, u.won, u.live); a[0] = Math.max(100, a[0] + d); a[u.won ? 1 : 2]++; if (b) { b[0] = Math.max(100, b[0] - d); b[u.won ? 2 : 1]++; } return d;
}
// wat er van internet komt, controleren we eerst
function schoneStand(o) {
  const s = {}; for (const k in o || {}) { const r = o[k]; if (SLEUTEL_OK.test(k) && Array.isArray(r) && r.slice(0, 3).every(Number.isFinite)) s[k] = [Math.round(r[0]), Math.round(r[1]), Math.round(r[2]), String(r[3] || "").slice(0, 14)]; } return s;
}
