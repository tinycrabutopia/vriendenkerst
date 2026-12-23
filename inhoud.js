/* ------------------------------------------------------------------
   INHOUD VAN HET SPEL. Dit is het bestand om zelf in te rommelen.
   - SCORE_URL : het adres van de live Pronkkast (Google-script)
   - PERSONEN  : wie je kunt kiezen, met strijdnaam en uiterlijk
   - UREN      : de verdiepingen, met per uur een grap en eventueel een gerecht
   - BONUS     : de bonusgame met Tom Sjalom, vlak voor het voorgerecht
   - VRAGEN    : drie vragen per uur, elke ronde loot het spel er een die je nog niet had
   - TAFEL     : opdrachten voor op de avond zelf
   ------------------------------------------------------------------ */

// Het webadres van het Google-script achter de Sheet (eindigt op /exec). Leeg = alleen de lokale stand.
const SCORE_URL = "https://script.google.com/macros/s/AKfycbx3gAzEnu0OJ6HTaTRbK-NCcuTi1icK9u3AwUADNRur5WSEcVAUpQrkYgBlTCn4O7l0/exec";

/* De vechters. n = strijdnaam, e = echte naam (mag leeg), u = uiterlijk als rij nummers:
   versie, huid, haar, haarkleur, gezicht, outfit, hoofd, attribuut, decor, spreuk (de lijsten staan bovenin figuren.js, tellen vanaf 0).
   De volgorde niet veranderen, die zit in de uitdaagcodes. Nieuwe mensen achteraan toevoegen (maximaal 14). */
const PERSONEN = [
  { n: "Spice Vader", e: "Kasper", u: [0, 1, 1, 1, 5, 2, 8, 7, 1, 6] },
  { n: "Woeschloe", e: "Wesley", u: [0, 1, 0, 5, 2, 2, 4, 0, 0, 2] },
  { n: "Michelle", e: "", u: [1, 1, 0, 0, 1, 1, 7, 4, 2, 3] },
  { n: "Lélé", e: "Leonie", u: [0, 1, 3, 4, 2, 1, 8, 1, 4, 7] },
  { n: "Joekoepoekoe", e: "Menno", u: [0, 0, 4, 2, 2, 1, 7, 4, 2, 7] },
  { n: "Meierood!#@", e: "Merel", u: [1, 2, 0, 5, 1, 5, 0, 2, 3, 2] },
  { n: "Obier-Wan", e: "Jeroen", u: [0, 0, 4, 5, 5, 4, 5, 2, 4, 7] },
  { n: "Ĵesus", e: "Jesse", u: [0, 0, 1, 0, 4, 6, 7, 3, 0, 0] },
  { n: "Charlotte", e: "", u: [1, 1, 0, 0, 0, 4, 8, 7, 2, 5] },
  // gast: is er niet bij, dus wel te kiezen maar niet te zien op het dak en op het feest. s = eigen spreuk
  { n: "Tom Sjalom", e: "gastaccount", u: [0, 0, 5, 2, 6, 7, 1, 8, 3, 7], gast: 1, s: "Ik ben er niet bij." }
];
// true = er staat ook een kaart "Maak je eigen vechter" tussen
const EIGEN_VECHTER = false;

// gerecht: [naam op de menukaart, omschrijving, wie het maakt (mag weg)]. Tweede gerecht in hetzelfde uur: gerecht2
// Een uur met een gerecht gebruikt die naam en omschrijving ook in het spel zelf. De maker staat alleen op de menukaart. hier: "gerecht2" = in het spel het tweede gerecht
// n: naam van een uur zonder gerecht
// t: één kort zinnetje. mini: een minigame in plaats van een vraag (oven, snij, tap, stapel, heat, bed, licht, dans, sneeuw), met uitleg in t
// wie: wie er in die kamer op de achtergrond staat. Op een telefoon past alleen de eerste, op een breed scherm de eerste twee (om 01:00 twee en vier).
//      samen: 1 = ook op een telefoon allebei. Speel je zelf als een van hen, dan komt er iemand anders
// kop: kortere naam voor de rode balk boven een minigame, hooguit 15 tekens (anders n)
// b: tekst op de knop (anders "Ik durf!")
// k: alleen voor het laatste uur, omdat 10:00 twee keer voorkomt
const UREN = [
  { u: "10:00", wie: ["Obier-Wan"],
    gerecht: ["Het eerste bakkie", "Geen ontbijt. Volgieten die handel", "Obier-Wan"] },
  { u: "11:00", wie: ["Joekoepoekoe"],
    gerecht: ["Nog een bakkie", "Dat wordt voor Menno dan de eerste", "Obier-Wan"] },
  { u: "12:00", wie: ["Lélé", "Meierood!#@"], n: "De kip gaat in de oven", kop: "Kip in de oven", t: "Haal hem eruit als hij goudbruin is.", mini: "oven" },
  { u: "13:00", wie: ["Michelle", "Charlotte"], n: "Groente snijden", t: "Veeg door de groente, niet door de vingers.", mini: "snij" },
  { u: "14:00", wie: ["Ĵesus"], t: "Houd vast en laat los bij de streep.", mini: "tap",
    gerecht: ["Het eerste biertje", "Het gaat beginnen! (0.0 is gedoogd)", "sowieso Ĵesus"] },
  { u: "15:00", wie: ["Charlotte", "Spice Vader"],
    gerecht: ["Borrelhapje", "Van de afwezige chef. Als hij komt...", "Tom Sjalom"] },
  { u: "16:00", wie: ["Meierood!#@", "Charlotte"], n: "Tafel dekken", t: "Stapel de borden recht op elkaar. Drie keer mis is klaar.", mini: "stapel" },
  { u: "17:00", wie: ["Woeschloe", "Michelle"], samen: 1,
    gerecht: ["Gazpacho of Soepje", "Invallende helden voor de afwezige chef", "Woeschloe en Michelle"] },
  { u: "18:00", wie: ["Joekoepoekoe"],
    gerecht: ["Ho Ho Parelhoentje!", "Kip, maar dan chiq!", "Joekoepoekoe, Obier-Wan en Ĵesus"],
    gerecht2: ["Puffy Sandwich", "Voor de kids", "Meierood!#@, Charlotte en de kids"] },
  { u: "19:00", wie: ["Spice Vader"], t: "Tik zo snel als je kunt op de melk.", mini: "heat", hier: "gerecht2",
    gerecht: ["Sneeuwpop Toetje", "Lekkere zachte en harde witte ballen!", "Lélé en de kinderen"],
    gerecht2: ["Heat Challenge!", "Gemaakt van echte lava!", "Spice Vader"] },
  { u: "20:00", wie: ["Michelle", "Obier-Wan"],
    gerecht: ["Nazitten", "Kinderen achter de tv, kunnen wij ouwehoeren", "iedereen"] },
  { u: "21:00", wie: ["Charlotte", "Meierood!#@"], t: "Tik elk kind terug onder de dekens.", mini: "bed",
    gerecht: ["Kindjesbedtijd", "Officiële tijd. Uitloop mag"] },
  { u: "22:00", wie: ["Ĵesus", "Lélé"], n: "Het wordt wel echt al laat", b: "Nog eentje dan", t: "De eersten staan op tafel." },
  { u: "23:00", wie: ["Obier-Wan", "Meierood!#@"], n: "Afscheid nemen in de gang", b: "Even dag zeggen", t: "Iedereen gaat weer zitten." },
  { u: "00:00", wie: ["Woeschloe", "Lélé"], n: "Middernacht", b: "Hè, wat?", t: "Niemand weet nog waarom." },
  { u: "01:00", wie: ["Spice Vader", "Ĵesus", "Meierood!#@", "Obier-Wan", "Woeschloe"], n: "De stroom valt uit", kop: "Stroom uit!", b: "Tast in het donker", t: "Zoek de schakelaar op de tast.", mini: "licht" },
  { u: "02:00", wie: ["Joekoepoekoe", "Lélé"], n: "Polonaise!", b: "Haak aan", t: "Handen op de schouders." },
  { u: "03:00", wie: ["Woeschloe", "Charlotte"], n: "De dansvloer", b: "Dansen", t: "Tik de pijl die je ziet.", mini: "dans" },
  { u: "04:00", wie: ["Obier-Wan", "Joekoepoekoe"], b: "Eten",
    gerecht: ["Parelhoen Restjes", "Rammen wat er nog over is (maar zal wel op zijn)"] },
  { u: "05:00", wie: ["Michelle", "Ĵesus"], n: "Karaoke", b: "Zingen", t: "De buren zijn toch al wakker." },
  { u: "06:00", wie: ["Spice Vader", "Woeschloe"], n: "De vogels fluiten", b: "Gordijn dicht", t: "Niet naar buiten kijken." },
  { u: "07:00", wie: ["Lélé", "Woeschloe"], n: "Sneeuwballen!", b: "Gooien", t: "Gooi je vrienden raak, maar niet de kat.", mini: "sneeuw" },
  { u: "08:00", wie: ["Ĵesus", "Charlotte"], b: "Schuif aan",
    gerecht: ["Ontbijt met een Kater", "Koffie, croissantje, krantje en een nieuw biertje"] },
  { u: "09:00", wie: ["Meierood!#@", "Joekoepoekoe"], n: "Opruimen", b: "Vooruit dan", t: "Of doen alsof." },
  { u: "10:00", k: "slot", wie: ["Obier-Wan", "Michelle"], n: "Naar bed", b: "Tanden poetsen", t: "Het is mooi geweest." }
];

/* De bonusgame om 16:55. Je speelt hem na 16:00, daarna gaat het spel gewoon door met het voorgerecht.
   zegt: wat Tom roept. Per moment loot het spel er een; raak1, raak2 en raak3 horen bij de eerste, tweede en derde treffer
   na: de tekst op het eind, bij 0, 1, 2 en 3 treffers */
const BONUS = {
  u: "16:55", voor: "17:00", n: "Tom Sjalom gaat om!", b: "Gooien!", titel: "Sjalom, Tom!",
  t: "Tom heeft ons laten zitten. Maar hoelang kan hij blijven zitten?",
  uitleg: "Tik als de schijf achter het kruis hangt. Raak? Dan is alles van jou!",
  zegt: {
    begin: ["Ik zit hier prima.", "Dubbele afspraak? Ik?", "Zijn dat tomaten?"],
    zelf: ["Wacht. Ben jij mij?"], // als je zelf Tom Sjalom bent
    mis: ["Mis! Ik was er ook niet.", "Zelfs de yoghurt lacht.", "Gooi je altijd zo?", "Ik zit nog. Jij ook?", "Bijna! Zei ik ook tegen de chef."],
    raak1: ["Niet m’n yoghurt!"],
    raak2: ["Dit is dus waarom ik er niet bij ben."],
    raak3: ["Sjaloooom!"],
    plons: ["Ach, het is gewoon yoghurt. Lekker!", "Ach, gewoon yoghurt. Met aardbei!", "Gewoon yoghurt. Mijn lievelings!"],
    zit: ["Zie je? Zitten is een vak."]
  },
  na: ["Vijf keer mis. Tom zit er nog en roert in zijn yoghurt.", "Eén keer raak. Tom wiebelt.", "Twee keer raak. Tom hangt nog aan één stoelpoot.", "Tom ligt in de yoghurt. Vier sterren."]
};

/* Zo heten de kamers als achtergrond in de kledingkast, van 10:00 tot 10:00. De volgorde hoort bij de uren. */
const KAMERNAAM = ["Koffiehoek", "Kerstboom", "Ovenkeuken", "Snijkeuken", "De bar", "Kerstdisco", "Eetkamer", "Voorgerecht", "Kiptafel", "Vuurkorven", "Open haard", "Kinderkamer", "Op de bank", "De gang", "Middernacht", "In het donker", "Polonaise", "Dansvloer", "Nachtkeuken", "Karaokebar", "Zonsopkomst", "In de sneeuw", "Ontbijttafel", "Lege flessen", "Logeerkamer"];

/* Niemand kan iets fout doen: elk antwoord geeft punten en een reactie. Drie soorten:
   kies  : { kies: "vraag", a: [["antwoord", punten, "reactie", "speciaal item (mag weg)"], ...] }
   noem  : { noem: "opdracht", l: "woord:punten, woord/ander woord:punten" }
           Een antwoord dat er niet tussen staat, is ook gewoon goed.
   schuif: { schuif: "vraag", van, tot, start, eenheid, r: [[tot en met, punten, "reactie"], ...] } */
const VRAGEN = {
  "10:00": [
    { noem: "Noem iets wat mensen in of bij hun koffie nemen.",
      l: "melk/koemelk:40, suiker/suikerklontje:40, koekje/koek:50, zoetjes/zoetstof:80, havermelk/haver:90, sojamelk/soja/amandelmelk:110, slagroom/room:100, ijs/ijsblokjes/ijsklontjes:130, chocolade/chocola/cacao/bonbon:90, stroopwafel:90, speculaas/speculaasje:100, kruidnoten/pepernoten:120, whisky/whiskey:150, baileys:140, rum:170, cognac:180, amaretto:170, tiamaria:200, likeur:130, karamel/caramel:120, vanille:130, honing:150, kaneel:140, kardemom:250, zout:260, boter:250, taart/gebak/appeltaart:80, water:90, lepeltje/lepel:60, kerstkrans/kerststol/stol:110, kokosmelk:170, siroop:140, nootmuskaat:260, sinaasappel:250, brood/croissant:120" },
    { kies: "Iemand vraagt of je lekker geslapen hebt. Wat zeg je?", a: [
      ["Als een roos",90,"Niemand gelooft je, maar het klinkt goed."],
      ["Vraag het na de koffie",130,"Duidelijke grenzen. Heel volwassen."],
      ["Welke dag is het?",160,"Kerst. Het is kerst."],
      ["Ik slaap nog",190,"Eerlijk en efficiënt."]] },
    { kies: "De koffie is op. Wat doe je?", a: [
      ["Nieuwe zetten, voor iedereen",140,"Een held. Ondankbaar werk, maar een held."],
      ["De beker van iemand anders pakken",170,"Nog warm ook."],
      ["Thee dan maar",80,"We doen alsof we dit niet hoorden."],
      ["Koffiebonen kauwen",200,"Je ogen staan nu open tot oudjaarsdag."]] }
  ],
  "11:00": [
    { kies: "De boom staat scheef. Wat is jouw aanpak?", a: [
      ["Rechtzetten",90,"Even stond hij recht. Heel even."],
      ["Het huis staat scheef",180,"De boom geeft je gelijk."],
      ["De foto schuin nemen",150,"Op de foto is het perfect."],
      ["Ertegenaan leunen tot Driekoningen",200,"Toewijding. Er brengt zo iemand eten."]] },
    { noem: "Noem iets wat je in een kerstboom hangt.",
      l: "kerstbal/bal/ballen:30, lampje/lampjes/lichtjes/verlichting:30, slinger/guirlande:50, piek:50, ster:60, engel/engeltje:70, engelenhaar:140, kaars/kaarsje:80, klok/klokje/kerstklok:100, bel/belletje:100, strik/strikje/lint:90, sneeuwvlok:100, sneeuwpop/sneeuwpopje:100, rendier/rendiertje:110, kerstman/kerstmannetje:90, chocolade/chocola/chocoladekransje:100, kransje/kerstkransje/kerstkrans:90, zuurstok/candycane:120, dennenappel:130, vogel/vogeltje:180, hart/hartje:120, koekje/peperkoek/peperkoekmannetje:130, popcorn:230, foto/fotootje:200, trompetje/trompet:240, paddenstoel:200, notenkraker:190, augurk:300, kat/poes:280, cadeau/cadeautje:120, kerstkaart/kaart:150, sinaasappel/sinaasappelschijfje:200, ijspegel:170, kralen/kralenketting:140" },
    { kies: "Welke kerstbal ben jij?", a: [
      ["De glimmende, vooraan",120,"Iedereen ziet zichzelf in jou."],
      ["Die met de lijmresten",170,"Met liefde gerepareerd. Twee keer."],
      ["De zelfgemaakte uit groep 3",190,"Onverkoopbaar en onvervangbaar."],
      ["Die waar de kat naar kijkt",150,"Je leeft gevaarlijk."]] }
  ],
  "15:00": [
    { kies: "Mariah begint. Wat doe jij?", a: [
      ["Meezingen, hoge noot incluis",200,"Ergens is een glas gesprongen.","microfoon"],
      ["Dansen met een bitterbal in je hand",190,"De vloer is van jou. De mosterd ook.","disco"],
      ["Iets zachter zetten",80,"Er klinkt boegeroep uit de keuken."],
      ["Doen alsof je de wc zoekt",130,"Je bent vier liedjes weggebleven."]] },
    { schuif: "Hoeveel bitterballen neem jij?", van: 0, tot: 30, start: 6, eenheid: "", r: [
      [0,70,"Nul. We maken ons een beetje zorgen."],
      [4,110,"Beschaafd. Je tong is nog heel."],
      [10,140,"Een nette dubbele portie."],
      [20,170,"De schaal staat nu voor jouw stoel."],
      [30,200,"De schaal is leeg. Jij bent de schaal."]] },
    { noem: "Noem een borrelhapje.",
      l: "bitterbal/bitterballen:30, kaas/blokjekaas/kaasblokjes:30, chips:40, nootjes/noten/borrelnootjes/pindas:40, worst/worstje/plakjesworst/droogworst:50, olijven/olijf:60, toast/toastje/toastjes:70, stokbrood/brood:70, kruidenboter:100, kaasstengel/kaasstengels:110, vlammetje/vlammetjes:120, frikandel/frikandellen:100, kipnuggets/kipnugget/nuggets:100, brie:100, zalm:110, garnalen/garnaal:120, ham/hamrolletje:120, salami/chorizo:120, serranoham/parmaham:130, leverworst:140, augurk/augurken:150, hummus:120, tapenade:140, guacamole:150, nachos/nacho/tortillachips:110, popcorn:150, loempia/miniloempia:140, kroket/kroketje:90, gevuldeei/gevuldeeieren/ei/eieren:180, zilverui/zilveruitjes:220, ansjovis:210, paling:220, haring:210, dadels/dadel:220, oesters/oester:240, paté/pate:180, sushi:200, komkommer/worteltjes/snoeptomaatjes:120, gehaktballetjes/gehaktbal:120, saucijzenbroodje:150, kaassouffle:140, bruschetta:150, carpaccio:180, blokjeworst:50" }
  ],
  "17:00": [
    { kies: "Het voorgerecht is er. De maker niet. Wat doen we?", a: [
      ["Opeten en een foto sturen",140,"Met duim omhoog. Dubbele afspraak, enkele portie."],
      ["Proosten op de lege stoel",170,"De stoel was ontroerd."],
      ["De extra portie eerlijk verdelen",150,"Eerlijk: jij kreeg het grootste stuk."],
      ["Een recensie geven met je pink omhoog",200,"‘Gedurfd. Afwezig. Vier sterren.’","monocle"]] },
    { noem: "Noem een soep.",
      l: "tomatensoep/tomaat/tomaten:30, kippensoep/kip:40, groentesoep/groente:40, erwtensoep/snert/erwten:40, champignonsoep/champignon/paddenstoelensoep:60, uiensoep/ui/uien:60, pompoensoep/pompoen:60, aspergesoep/asperge:90, broccolisoep/broccoli:90, mosterdsoep/mosterd:100, paprikasoep/paprika:100, courgettesoep/courgette:110, preisoep/prei:110, linzensoep/linzen:110, bonensoep/bruinebonensoep/bonen:100, vissoep/vis:110, kreeftensoep/kreeft/bisque:140, garnalensoep:150, wortelsoep/wortel:130, aardappelsoep/aardappel:140, minestrone:140, goulash/goulashsoep:140, knoflooksoep/knoflook:180, bloemkoolsoep/bloemkool:130, ossenstaartsoep/ossenstaart:200, misosoep/miso:160, ramen:150, pho:180, tomkhakai/tomkha:190, tomyam:200, laksa:240, wonton/wontonsoep:200, gazpacho:180, bouillabaisse:220, borsjt/borscht/bietensoep:230, vichyssoise:280, soto/sotoayam:210, harira:270, kaassoep:230, bouillon:90, clamchowder/chowder:240, mosselsoep:200" },
    { noem: "Noem iets wat op een gedekte kersttafel staat of ligt.",
      l: "bord/borden:30, mes/messen:40, vork/vorken:40, lepel/lepels:50, bestek:30, glas/glazen/wijnglas:30, kaars/kaarsen/kaarsjes:40, servet/servetten:50, tafelkleed/kleed:60, tafelloper/loper:110, wijn/fles:70, water/waterkan:80, zout/zoutvaatje:90, peper/pepermolen:100, brood/stokbrood:90, boter/kruidenboter/botervlootje:110, bloemen/bloem/vaas:100, kerststuk/kerststukje:100, dennentak/dennentakken/dennengroen:120, naamkaartje/naamkaartjes:140, menukaart/menu:140, onderzetter/onderzetters/placemat:120, karaf:140, juskom/jus:150, schaal/schalen:80, kip:60, kandelaar:110, servetring/servetringen:200, kerstbal/kerstballen:120, dennenappel/dennenappels:150, knalbonbon/cracker/crackers:220, opscheplepel:170, telefoon:10, elleboog/ellebogen:280, kruimels:260, vlek/wijnvlek:270, kurkentrekker:200, confetti/glitter:180" }
  ],
  "18:00": [
    { kies: "Welk stuk van de kip is van jou?", a: [
      ["De poot",130,"Met je handen. Zoals het hoort."],
      ["De filet, heel netjes",90,"Met mes en vork. Je moeder is trots."],
      ["Het krokante vel van iedereen",200,"Je hebt rondgevraagd en niemand durfde nee te zeggen."],
      ["Alles wat aan het bot blijft zitten",170,"Een kenner. Dat zijn de beste stukjes."]] },
    { schuif: "Hoeveel lepels jus gaan erop?", van: 0, tot: 20, start: 3, eenheid: " lepels", r: [
      [0,80,"Droog. Stoer."],
      [3,120,"Een keurig meertje."],
      [9,160,"De aardappels hebben zwemles."],
      [15,180,"Dit is geen bord meer, dit is een vijver."],
      [20,200,"Je drinkt je hoofdgerecht."]] },
    { noem: "Noem een gerecht met kip.",
      l: "kipsate/sate:40, kipfilet:40, kipnuggets/nuggets:50, kipuitdeoven/ovenkip/gebradenkip/gegrildekip/braadkip:40, kippensoep/soep:50, kipcurry/curry:60, kipburger:70, drumsticks/drumstick:70, kippenpoot/kippenbout:60, wrap/kipwrap:80, kipkerrie/kerrie:80, kiptandoori/tandoori:90, tikkamasala/kiptikkamasala:110, butterchicken:120, shoarma/kipshoarma:90, gyros/kipgyros:100, kipschnitzel/schnitzel:90, caesarsalade/caesarsalad:120, nasi/nasigoreng:90, bami:90, pita/kippita:100, wings/chickenwings/kippenvleugels:90, kebab/doner:100, paella:140, fajita/fajitas:140, quesadilla/taco/tacos/burrito/enchiladas:140, piripiri/kippiripiri:140, kipsiam:160, cordonbleu:160, ragout/kipragout/pasteitje:130, coqauvin:170, teriyaki/kipteriyaki:160, yakitori:210, katsu/katsucurry:210, pho/ramen:180, risotto:160, pasta/pastakip/kippesto:100, kiprollade/rollade:140, jerkchicken/jerk:230, adobo:270, waterzooi:250, biryani:210, tajine:200, pokebowl:170, gongbao/kungpao:230, kipkorn:180, stoofpot:120, pastei/kippastei:170" }
  ],
  "20:00": [
    { kies: "Waar vinden we jou na het eten?", a: [
      ["Op de bank, gevaarlijk diep",130,"Er is geen weg terug."],
      ["Nog aan tafel, met een vork",170,"Er lag nog één aardappel."],
      ["Bij de afwas, echt waar",160,"We hebben een foto als bewijs."],
      ["Op de grond, dat was dichterbij",190,"Slim. Vallen kan niet meer."]] },
    { kies: "De broeksknoop. Eerlijk antwoorden.", a: [
      ["Nog dicht",90,"Voor hoelang?"],
      ["Al sinds 18:00 open",170,"Vooruitziend."],
      ["Ik draag een joggingbroek",190,"Voorbereiding is alles."],
      ["Welke knoop?",200,"Hij is door de kamer geschoten. De kat heeft hem."]] },
    { noem: "Noem een smoes van een kind dat niet naar bed wil.",
      l: "dorst/drinken/water/slokjewater:30, plassen/wc/toilet/naardewc/poepen:30, nietmoe/niet moe/ikbennietmoe:40, honger/eten/hongerig:50, bang/eng/donker/bangindonker:60, verhaaltje/voorlezen/verhaal/boekje:60, nogvijfminuten/vijfminuten/5minuten/nogeven/even:60, knuffel/beer/knuffelkwijt:80, kusje/kus:100, buikpijn:80, hoofdpijn/ziek/pijn:90, nachtmerrie/engedroom/droom:110, monster/spook/monsteronderbed:120, tewarm/warm/heet:110, tekoud/koud:120, kerst/hetiskerst/kerstmis:130, vakantie/hetisvakantie:130, licht/lampje:110, film/filmafkijken/tv:100, tanden/tandenpoetsen:140, huiswerk:260, zij mogen ook/broer/zus/hijmagook:150, kerstman/kerstmankomtnog:170, geluid/hoordeiets/lawaai:150, jeuk:220, mug/spin:200, kannietslapen/nietslapen:60, opa/oma/opaenoma:180, cadeau/cadeautjes:170, spelen/spelletje:90, zindat/geenzin:120, toetje:150" }
  ],
  "22:00": [
    { kies: "Je ogen vallen bijna dicht. Wat nu?", a: [
      ["Raam open",110,"Nu is iedereen wakker. En boos."],
      ["Espresso",130,"Je hart doet nu de polonaise."],
      ["Onder een dekbed, maar wel wakker",200,"Je bent nu een burrito met een mening.","dekbed"],
      ["Slapen met open ogen",180,"Griezelig goed gedaan."]] },
    { kies: "Iemand pakt een bordspel van drie uur.", a: [
      ["Leuk, ik doe mee!",140,"Je meent het ook nog."],
      ["Alleen als ik win",160,"De regels worden erbij gehaald."],
      ["Ik ben de bank",190,"Je verdeelt geld met je ogen dicht."],
      ["De dobbelsteen opeten",200,"Het spel is afgelopen. Jij hebt gewonnen."]] },
    { noem: "Noem een film die bij kerst hoort.",
      l: "home alone/homealone:40, love actually/loveactually:60, die hard/diehard:90, grinch/thegrinch:80, elf:100, polar express/polarexpress:120, harry potter/harrypotter:80, sissi:170, frozen:90, the holiday/holiday:110, all you need is love:150, gremlins:210, klaus:160, santa clause/santaclause:150, bad santa/badsanta:200, scrooge/christmas carol:150, nightmare before christmas:190, its a wonderful life/wonderful life:220, shrek:180, paddington:170, lord of the rings/lotr:150, sound of music:180, mary poppins:190, flodder:240, star wars:140, bassie en adriaan/bassie:260, alles is liefde:170, een moderne sneeuwwitje/sneeuwwitje:180, muppets:200, de kip:300" }
  ],
  "23:00": [
    { kies: "De jassen zijn aan. Wat doe jij?", a: [
      ["Nog één verhaal beginnen",170,"Het heeft drie delen en een voorgeschiedenis."],
      ["Stiekem weer gaan zitten",190,"Met je jas aan. Niemand merkt het."],
      ["Iedereen drie keer gedag zeggen",140,"Je hebt ook de kapstok gekust."],
      ["Restjes uitdelen in een rood pak",200,"Ho ho ho, twee bakjes kip.","kerstpak"]] },
    { noem: "Noem iets wat gasten vergeten mee naar huis te nemen.",
      l: "sleutels/sleutel/autosleutels:40, jas:40, telefoon/mobiel:40, sjaal:50, tas/tasje:60, handschoenen/handschoen/wanten:70, muts/pet:70, bril/zonnebril/leesbril:90, paraplu:100, portemonnee/pasje:80, bakje/tupperware/bakjes:100, schaal/ovenschaal/schalen:110, oplader/lader:120, cadeau/cadeautje/cadeaus:90, restjes/eten:120, speelgoed/knuffel:130, luier/luiertas/speen:180, trui/vest:110, schoenen:150, kind/kinderen:250, partner/man/vrouw/vriend/vriendin:270, bedanken/dankjewel/bedankt:260, zichzelf:300, drank/fles/wijn:140, bier/kratje/krat:160, hond:240, oordopjes/airpods/koptelefoon:160, oorbel/oorbellen/ring/sieraad:190, afwas:220, voorgerecht:280, waardigheid/verstand:300" },
    { kies: "Wat is jouw laatste zin van de avond?", a: [
      ["O ja, nog één ding",190,"Dit duurt nog twintig minuten."],
      ["Nou, wij gaan zo maar eens",160,"Dat zei je om 21:30 ook al."],
      ["App je als je thuis bent?",140,"Lief. Ze wonen aan de overkant."],
      ["Doei",100,"Kort. Je was al weg voordat je wegging."]] }
  ],
  "00:00": [
    { kies: "Hoeveel?", a: [
      ["Ja",150,"Dat dachten wij ook."],
      ["Dinsdag",170,"Afgerond wel, ja."],
      ["De kip",160,"Altijd de kip."],
      ["Abracadabra",200,"Er kwam rook uit je mouw.","staf"]] },
    { kies: "Als de kip gisteren morgen was, wie heeft dan de afwas?", a: [
      ["Jij. Sorry.",150,"Logisch. Vraag morgen niet waarom."],
      ["Groen",170,"Een kleur kan ook afwassen."],
      ["Ongeveer 14",160,"Plus of min een vork."],
      ["Ik zie het. Ik zie alles.",200,"Je ogen geven licht. Kijk niet naar de gordijnen.","laser"]] },
    { kies: "W@t w#s d3 vr**g ook alw33r?", a: [
      ["Precies",160,"Zo is het maar net."],
      ["Links",170,"Bij het tankstation."],
      ["Nog eentje dan",180,"De laatste. Echt."],
      ["Met jus",200,"Alles met jus."]] }
  ],
  "02:00": [
    { kies: "De polonaise start. Waar loop jij?", a: [
      ["Voorop, richting koelkast",200,"Dat is leiderschap."],
      ["In het midden, voor de warmte",140,"Gezellig en veilig."],
      ["Achteraan, los",160,"Eigenlijk je eigen polonaise."],
      ["De andere kant op",190,"Botsing. Veel gelach."]] },
    { schuif: "Hoeveel rondjes om de tafel?", van: 0, tot: 20, start: 4, eenheid: "", r: [
      [0,80,"Jij bent de paal."],
      [4,120,"Een nette warming-up."],
      [10,160,"De vloerbedekking rookt."],
      [20,200,"Er loopt nu een loopgraaf om de tafel."]] },
    { kies: "Wie sleur je van de bank?", a: [
      ["De kat",170,"Met tegenzin. En nagels."],
      ["Wie het hardst nee roept",200,"Loopt nu voorop."],
      ["De kerstboom",190,"Danst verrassend goed."],
      ["Niemand, ik duik er zelf op",110,"Bank 1, polonaise 0."]] }
  ],
  "04:00": [
    { kies: "De koelkast gaat open. Wat pak je?", a: [
      ["Koude kip, met je handen",200,"De enige juiste manier."],
      ["De laatste bitterbal",180,"Hij lag op je te wachten."],
      ["Een blok kaas. Het hele blok.",190,"Geen mes, geen schaamte."],
      ["Een wortel",100,"Iedereen kijkt bezorgd."]] },
    { kies: "Iemand betrapt je met de slagroom.", a: [
      ["Ook een beetje?",150,"Nu zijn jullie met z'n tweeën."],
      ["Dit is een inspectie",190,"Goedgekeurd."],
      ["Doorspuiten",200,"En oogcontact houden."],
      ["Ik slaapwandel",170,"Met een lepel. Knap."]] },
    { noem: "Noem iets wat je om vier uur 's nachts eet.",
      l: "kip:60, kaas:50, brood/boterham/tosti:60, chips:50, pizza:70, friet/patat/frietje:80, shoarma/doner/kebab/kapsalon:100, ei/eieren/gebakkenei:110, soep:130, noedels/noodles/ramen:120, chocola/chocolade:80, cornflakes/muesli:130, bitterbal/bitterballen:90, frikandel/kroket:90, ijs:120, augurk/augurken:180, slagroom:190, pindakaas:140, worst:110, wortel/wortels:230, spruitjes/spruit:280, kattenvoer/hondenvoer:300, restjes:60, koekjes/koek:80, banaan/appel/fruit:190" }
  ],
  "05:00": [
    { kies: "Welk nummer zet jij op?", a: [
      ["Mariah. Alweer.",200,"De buren zingen mee."],
      ["Iets met een gitaarsolo",170,"Je deed de solo met je mond."],
      ["Een slaapliedje",130,"Twee mensen zijn nu weg."],
      ["Het Wilhelmus",180,"Iedereen staat. Met moeite."]] },
    { kies: "De tekst valt weg. Wat nu?", a: [
      ["Na na na",150,"Beter dan het origineel."],
      ["Harder zingen",200,"Zekerheid wint."],
      ["Microfoon naar het publiek",190,"Het publiek was de kat."],
      ["Huilen",170,"Mooiste moment van de avond."]] },
    { schuif: "Hoe hard zing jij?", van: 0, tot: 11, start: 5, eenheid: "", r: [
      [2,90,"Dat was ademhalen."],
      [6,130,"Netjes binnen de lijntjes."],
      [10,170,"De lamp trilt."],
      [11,200,"Hij gaat tot elf. Jij ook."]] }
  ],
  "06:00": [
    { kies: "De vogels beginnen. Wat doe jij?", a: [
      ["Terugfluiten",180,"Ze vinden je vals."],
      ["Het raam dicht",110,"Te laat. Je hebt ze gehoord."],
      ["Ze uitnodigen",190,"Er zit een mees aan de borrelplank."],
      ["Vragen of het zachter kan",200,"Geen reactie. Onbeleefd."]] },
    { kies: "Het wordt licht. Hoe leg je dat uit?", a: [
      ["Dat is een lantaarnpaal",170,"Een hele grote."],
      ["Het wordt weer gisteren",200,"Niemand kan dat weerleggen."],
      ["Zonnebril op",180,"Probleem opgelost."],
      ["O nee",130,"Kort en eerlijk."]] },
    { kies: "Er loopt een hardloper langs.", a: [
      ["Applaudisseren",160,"Dat ging ineens een stuk sneller."],
      ["Een bitterbal aanbieden",200,"Aangenomen ook."],
      ["Meerennen tot de hoek",190,"De hoek is vier meter verderop."],
      ["Wegduiken achter de boom",140,"De boom viel om."]] }
  ],
  "08:00": [
    { kies: "Wat ligt er op je bord?", a: [
      ["Kip van gisteren",180,"Ontbijtkip. Het bestaat nu."],
      ["Croissant met jus",200,"Frankrijk belde. Ze zijn boos."],
      ["Alleen koffie",130,"In een soepkom."],
      ["Mijn hoofd",190,"Het bord is lekker koel."]] },
    { kies: "Hoe wil je je ei?", a: [
      ["Zacht, net als ik",180,"Ach."],
      ["Verstopt, het is bijna Pasen",200,"Goed vooruitgedacht."],
      ["Ver weg",140,"Begrepen."],
      ["Met een paracetamol",170,"De specialiteit van het huis."]] },
    { schuif: "Hoeveel koppen koffie?", van: 0, tot: 12, start: 3, eenheid: "", r: [
      [0,90,"Dapper. Of dom."],
      [3,130,"Je ogen gaan open."],
      [8,170,"Je hoort kleuren."],
      [12,200,"Je staat in de tuin. Te trillen."]] }
  ],
  "09:00": [
    { kies: "Er moet opgeruimd worden. Wat doe jij?", a: [
      ["De stofzuiger aanwijzen",160,"Goed management."],
      ["Met één glas heen en weer lopen",190,"Al een halfuur. Niemand merkt het."],
      ["Alles onder de bank",200,"De bank staat nu hoger."],
      ["Echt opruimen",150,"Wie ben jij?"]] },
    { kies: "Wat vind je achter de bank?", a: [
      ["Een bitterbal uit 2019",190,"Nog prima."],
      ["Iemands schoen",160,"Zonder iemand."],
      ["De afwezige chef",200,"Met het voorgerecht."],
      ["Mijn waardigheid",170,"Beetje stoffig."]] },
    { kies: "Wie doet de afwas?", a: [
      ["De kat likt voor",180,"Duurzaam."],
      ["De vaatwasser en een gebed",150,"Amen."],
      ["De afwezige chef",200,"Stuur maar een foto."],
      ["Ik. Vooruit.",190,"Er wordt gejuicht. Zachtjes."]] }
  ],
  slot: [
    { kies: "Tien uur. Nu echt naar bed.", a: [
      ["Ja, mam",180,"Braaf."],
      ["Nog vijf minuten",190,"Nee. Bed."],
      ["Is er koffie?",200,"Nee! Bed!"],
      ["Ik slaap al",200,"Met je schoenen aan. Prima."]] }
  ]
};

/* Voor de avond zelf. doe = opdracht voor één speler, wijs = iedereen wijst iemand aan. */
const TAFEL = {
  "10:00": [["doe", "Zet voor iemand anders koffie en raad vooraf hoe diegene het drinkt."], ["wijs", "Wie heeft er vannacht het slechtst geslapen?"]],
  "11:00": [["doe", "Vind binnen 30 seconden de lelijkste bal in de boom en verdedig hem."], ["wijs", "Wie zou de boom omgooien en de kat de schuld geven?"]],
  "12:00": [["doe", "Zwaai de kip uit met een toespraak van precies drie zinnen."], ["wijs", "Wie vertrouwen we absoluut niet met de oven?"]],
  "13:00": [["doe", "Beschrijf een groente zonder de naam te noemen. Raadt iemand het in 20 seconden?"], ["wijs", "Wie geeft het meeste advies en snijdt het minst?"]],
  "14:00": [["doe", "Schenk een glas in met een kraag van precies twee vingers. De tafel oordeelt."], ["wijs", "Wie keek om 13:58 al op de klok?"]],
  "15:00": [["doe", "Neurie een kerstlied. Herkent iemand het binnen 10 seconden?"], ["wijs", "Wie zingt straks het hardst mee en kent de tekst niet?"]],
  "16:00": [["doe", "Vouw een servet tot iets wat de tafel herkent. Je hebt één minuut."], ["wijs", "Wie legt het mes aan de verkeerde kant?"]],
  "17:00": [["doe", "Bel of app de afwezige chef met een recensie van het voorgerecht."], ["wijs", "Wie had óók bijna een dubbele afspraak gemaakt?"]],
  "18:00": [["doe", "Geef een compliment over het eten zonder ‘lekker’, ‘goed’ of ‘heerlijk’ te zeggen."], ["wijs", "Wie schept straks voor de derde keer op?"]],
  "19:00": [["doe", "Voorspel wie de heat challenge wint. Klopt het, dan is de BLING voor jou."], ["wijs", "Wie doet stoer maar heeft de melk al klaarstaan?"]],
  "20:00": [["doe", "Vertel je mooiste moment van dit jaar in één minuut."], ["wijs", "Wie heeft de broeksknoop al open?"]],
  "21:00": [["doe", "Vertel een verhaaltje voor het slapengaan met daarin: een kip, een biertje en een smoes."], ["wijs", "Wie valt zelf in slaap bij het voorlezen?"]],
  "22:00": [["doe", "Zeg drie keer foutloos: ‘Knappe kalkoenen kakken nooit knorrend in.’"], ["wijs", "Wie gaapte er net stiekem?"]],
  "23:00": [["doe", "Neem afscheid van iedereen aan tafel in minder dan 20 seconden."], ["wijs", "Wie staat straks het langst in de gang?"]],
  "00:00": [["doe", "Leg uit wat we hier ook alweer vieren. Zonder te lachen."], ["wijs", "Wie zit hier morgen nog?"]],
  "01:00": [["doe", "Doe het licht uit. Dat is de hele opdracht."], ["wijs", "Wie heeft gewonnen van de slaap?"]],
  "02:00": [["doe", "Start een polonaise met minstens drie mensen."], ["wijs", "Wie loopt altijd voorop?"]],
  "03:00": [["doe", "Doe een dansje van tien seconden. De tafel doet het na."], ["wijs", "Wie danst alsof niemand kijkt?"]],
  "04:00": [["doe", "Maak een hapje van precies drie dingen uit de koelkast."], ["wijs", "Wie eet nu nog koude kip?"]],
  "05:00": [["doe", "Zing één refrein. De tafel kiest welk."], ["wijs", "Wie geeft de microfoon nooit meer terug?"]],
  "06:00": [["doe", "Doe een vogel na. Raadt iemand welke?"], ["wijs", "Wie zegt nu dat het nog vroeg is?"]],
  "07:00": [["doe", "Raak iemand met een prop van een servet."], ["wijs", "Wie gooit er altijd een steentje in?"]],
  "08:00": [["doe", "Bestel ontbijt alsof je in een sterrenzaak zit."], ["wijs", "Wie eet er straks jus op brood?"]],
  "09:00": [["doe", "Ruim in dertig seconden zo veel mogelijk op."], ["wijs", "Wie is er ineens verdwenen?"]]
};
