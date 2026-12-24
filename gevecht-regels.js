/* De regels van het gevecht: wie hoeveel energie heeft, wat een zet doet en hoe de computer kiest.
   Hier staat niets over beeld of geluid. Wil je iets sterker of zwakker maken, dan is dit het bestand.
   Het spel zelf (spel.js) gebruikt dit niet. */

const SLOK = 16, SLOKKEN = 2;

/* De speciale zet van elke vechter, op volgorde van PERSONEN in inhoud.js. De laatste is voor een eigen vechter.
   n = naam, sub = uitleg op de knop, roep = wat er in beeld knalt, s = schade, heel = energie erbij, eff = wat de ander (of jijzelf) krijgt
   beeld = wat er vliegt, zie BEELD in gevecht.html */
const SPECIAAL = [
  { n: "Lavamelk", sub: "de ander brandt na", roep: "HEET!", s: 20, eff: "brand", beeld: "lava" },
  { n: "Koude gazpacho", sub: "de ander wordt duizelig", roep: "SOEP!", s: 22, eff: "duizelig", beeld: "soep" },
  { n: "Ingehaakt", sub: "de ander zit vast", roep: "VAST!", s: 23, eff: "vast", beeld: "wol" },
  { n: "Harde witte ballen", sub: "drie sneeuwballen", roep: "RAAK!", s: 27, beeld: "sneeuw" },
  { n: "Ho ho parelhoen", sub: "komt van boven", roep: "TOK!", s: 27, beeld: "hoen" },
  { n: "!#@%&!", sub: "de ander wordt duizelig", roep: "PIEP!", s: 22, eff: "duizelig", beeld: "vloek" },
  { n: "Obier-Wan Kegobi", sub: "de ander wordt duizelig", roep: "PROOST!", s: 22, eff: "duizelig", beeld: "bier" },
  { n: "Water wordt bier", sub: "jij knapt op", roep: "AMEN!", s: 11, heel: 17, beeld: "wonder" },
  { n: "Kindjesbedtijd", sub: "de ander wordt slaperig", roep: "SLAAP!", s: 20, eff: "slaperig", beeld: "kussen" },
  { n: "Dubbele afspraak", sub: "jij bent er even niet bij", roep: "SJALOM!", s: 13, eff: "weg", beeld: "yoghurt" }
];
const SPECIAAL_EIGEN = { n: "Kerstbal des doods", sub: "recht op de neus", roep: "BAM!", s: 27, beeld: "bal" };

// Wat je in je hand hebt, bepaalt wat een goede klap extra doet. Staat iets er niet bij, dan slaat het gewoon wat harder.
const HANDSOORT = { peper: "heet", ster: "heet", staf: "heet", bier: "drank", wijn: "drank", haakbier: "drank", melk: "zoet", mok: "zoet", poot: "zoet", bitterbal: "zoet", zuurstok: "zoet", croissant: "zoet", tomyoghurt: "zoet" };
const HANDTEKST = { heet: "kan branden", drank: "kan duizelig maken", zoet: "geeft jou wat energie", hard: "slaat wat harder" };
// Wat je op je gezicht hebt, geeft een trucje.
const TRUC = { lees: "zien", nachtkijker: "zien", drie: "zien", sterbril: "zien", monocle: "scherp", laser: "scherp", hartbril: "scherp", snor: "scherp", zon: "koel", ski: "koel", neus: "koel", baard: "taai", haakbaard: "taai", tombril: "koel" };
const TRUCTEKST = { zien: "makkelijker blokken", scherp: "vaker een voltreffer", koel: "makkelijker raak slaan", taai: "sterker als je moe bent" };
// En je buddy doet één keer iets voor je.
const HULP = { teddy: "knuffel", spruit: "knuffel", kabouter: "knuffel", sneeuwpop: "knuffel", octopus: "inkt", vogel: "inkt" };
const HULPTEKST = { klap: "valt één keer aan", knuffel: "helpt je er weer bovenop", inkt: "maakt de ander duizelig" };

const STATUS = { brand: "Brandt", duizelig: "Duizelig", vast: "Zit vast", slaperig: "Slaperig", weg: "Is er niet" };

const soortId = id => id ? id.replace(/^g-/, "") : null;
// speler = { wie, look, naam }. Alles wat iemand draagt telt mee, maar bewust maar een beetje.
function maakVechter(speler) {
  const l = speler.look, it = s => ITEM[l[s]] || null, punt = x => x ? x.q + (x.goud ? 1 : 0) : 0;
  const hand = soortId(l.hand), max = 90 + Math.round(punt(it("lijf")) * 1.4);
  const soort = l.hand ? HANDSOORT[hand] || "hard" : "hard";
  return {
    naam: speler.naam, look: l, wie: l.wie, max, hp: max,
    klap: 17 + punt(it("hand")) * .25 + (soort == "hard" && l.hand ? .8 : 0), soort, handnaam: it("hand")?.n || OPTIES.attribuut[uiterlijk(l)[7]] || "Vuist",
    blok: punt(it("hoofd")) * .01, truc: l.gezicht ? TRUC[soortId(l.gezicht)] || "scherp" : null,
    speciaal: SPECIAAL[l.wie] || SPECIAAL_EIGEN,
    buddy: l.maatje ? { id: l.maatje, n: it("maatje").n, doet: HULP[soortId(l.maatje)] || "klap", s: 15 + punt(it("maatje")) * .5 } : { id: null, n: "Vieze sok", doet: "klap", s: 15 },
    over: { speciaal: 1, buddy: 1, slok: SLOKKEN }, st: {}
  };
}

// de vier knoppen
function zetten(v) {
  const vast = !!v.st.vast, op = (n, id) => vast ? "je zit vast" : !v.over[id] ? "op" : n;
  return [
    { id: "klap", n: v.handnaam, sub: v.look.hand ? HANDTEKST[v.soort] : "gewone klap", kan: true },
    { id: "speciaal", n: v.speciaal.n, sub: op(v.speciaal.sub, "speciaal"), kan: !vast && v.over.speciaal > 0 },
    { id: "buddy", n: v.buddy.n, sub: op(v.buddy.id ? HULPTEKST[v.buddy.doet] : "je hebt geen buddy", "buddy"), kan: !vast && v.over.buddy > 0 },
    { id: "slok", n: "Bakkie koffie", sub: op(`+${SLOK} energie, nog ${v.over.slok}`, "slok"), kan: !vast && v.over.slok > 0 && v.hp < v.max }
  ];
}
// moet je op tijd tikken, en kan de ander blokken?
const mikt = z => z == "klap" || z == "speciaal", teBlokken = (v, z) => mikt(z) || z == "buddy" && v.buddy.doet != "knuffel";

// Begin van je beurt: wie brandt, verliest wat energie. Geeft terug hoeveel. Je valt er nooit van om.
function beginBeurt(v) {
  if (!v.st.brand) return 0;
  const af = Math.min(4, v.hp - 1); v.hp -= af; if (!--v.st.brand) delete v.st.brand; return af;
}
const heel = (v, n) => { const voor = v.hp; v.hp = Math.min(v.max, v.hp + n); return v.hp - voor; };

/* Eén zet. tik en blok: 0 = mis, 1 = goed, 2 = perfect. kans = een functie die een getal van 0 tot 1 geeft.
   Geeft terug wat er gebeurde, zodat het beeld het kan laten zien. */
function doeZet(a, d, zet, tik, blok, kans = Math.random) {
  const uit = { zet, schade: 0, heel: 0, eff: null, vol: false, weg: false };
  if (zet != "klap") a.over[zet]--;
  const sp = a.speciaal, traag = a.st.slaperig ? .55 : 1;
  if (zet == "slok") uit.heel = heel(a, SLOK);
  else if (zet == "buddy" && a.buddy.doet == "knuffel") uit.heel = heel(a, a.buddy.s);
  else {
    let s = zet == "klap" ? a.klap * [.55, 1, 1.25][tik] : zet == "speciaal" ? sp.s * [.75, 1, 1.15][tik] : a.buddy.doet == "inkt" ? a.buddy.s - 6 : a.buddy.s;
    if (zet == "klap" && tik && kans() < (a.truc == "scherp" ? .15 : .08)) { uit.vol = true; s *= 1.4; }
    if (a.truc == "taai" && a.hp < a.max * .4) s *= 1.12;
    s *= traag * (.94 + kans() * .12) * (blok ? [1, .66, .4][blok] - d.blok : 1);
    if (d.st.weg) { uit.weg = true; s = 0; delete d.st.weg; }
    uit.schade = Math.min(d.hp, Math.round(s)); d.hp -= uit.schade;
    if (!uit.weg && d.hp > 0) {
      const geef = (e, n) => { d.st[e] = n; uit.eff = e; };
      if (zet == "klap" && tik && a.look.hand) {
        if (a.soort == "heet" && blok < 2 && kans() < .22) geef("brand", 2);
        if (a.soort == "drank" && blok < 2 && kans() < .2) geef("duizelig", 1);
      }
      if (zet == "speciaal" && ["brand", "duizelig", "vast", "slaperig"].includes(sp.eff)) geef(sp.eff, sp.eff == "brand" ? 2 : 1);
      if (zet == "buddy" && a.buddy.doet == "inkt") geef("duizelig", 1);
    }
    if (zet == "klap" && tik && a.look.hand && a.soort == "zoet") uit.heel = heel(a, 1);
    if (zet == "speciaal") { if (sp.heel) uit.heel = heel(a, sp.heel); if (sp.eff == "weg") a.st.weg = 1; }
  }
  // deze drie gelden voor één beurt en zijn nu voorbij
  delete a.st.duizelig; delete a.st.vast; delete a.st.slaperig;
  return uit;
}

// De computer. kunde loopt van 0 (net wakker) tot 1 (Kerstlegende).
function kiesZet(a, d, kunde, kans = Math.random) {
  const kan = Object.fromEntries(zetten(a).map(z => [z.id, z.kan])), moe = a.hp / a.max;
  if (kan.slok && moe < .45 && kans() < .35 + kunde * .4) return "slok";
  if (kan.buddy && a.buddy.doet == "knuffel" && moe < .65 && kans() < .6) return "buddy";
  if (kan.speciaal && (d.hp < 28 || kans() < .22 + kunde * .12)) return "speciaal";
  if (kan.buddy && a.buddy.doet != "knuffel" && kans() < .25) return "buddy";
  return "klap";
}
const tikVan = (kunde, duizelig, kans = Math.random) => { const k = kans() + (duizelig ? .22 : 0); return k < kunde * .42 ? 2 : k < .3 + kunde * .6 ? 1 : 0; };
const blokVan = (kunde, kans = Math.random) => { const k = kans(); return k < kunde * .3 ? 2 : k < .12 + kunde * .6 ? 1 : 0; };
