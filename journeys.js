"use strict";

const riverSource = ["Western Station and the river survey", "https://whalesite.org/RV/TIERRA/MAPS/STACRUZ.htm"];
const riverBook = ["FitzRoy · chapter XVI", "https://whalesite.org/RV/TIERRA/TEXTS/NARRATIVE2-2.htm#Chap16"];
const walkBook = ["Darwin · chapter XVIII", "https://friendsofdarwin.com/docs/beagle/chapter-18/"];
const itinerary = ["Day-by-day itinerary", editions.itinerary];

function excursion(id, name, date, point, detail, art, sources = [itinerary, ["Darwin’s journal", editions.journal]]) {
  return { id, name, date, point, detail, art, sources, type: "observed", accuracy: "approx", excursion: true };
}

const additions = [
  excursion("sossego", "From Rio to Sossego", "12–13 Apr 1832", [-41.8,-21.883], "Darwin rode through forest and farmland to a plantation on the Macaé. He stayed two nights. His enthusiasm for the forest sits alongside a much darker account of the power enslavers exercised over families here.", "05"),
  excursion("kater", "Kater’s Peak", "25 Dec 1832", [-67.55,-55.867], "Darwin, Sulivan and Hamond scrambled up through southern beech woods. From above, the islands looked to Darwin like the very tops of the Andes protruding from the sea. They were back aboard for the gale that night.", "28", [["Christmas Day in the diary", editions.diary], geographic]),
  excursion("port-louis", "Port Louis", "Mar 1833", [-58.13,-51.53], "At the inner end of Berkeley Sound, a handful of buildings formed the settlement. Look at the two panels in Martens’s plate: the entrance first, then the sheltered settlement. Martens saw the islands on the later visit.", "10"),
  excursion("colorado", "Crossing the Río Colorado", "13–15 Aug 1833", [-62.67,-39.53], "Heading north on horseback, Darwin reached the camp of Juan Manuel de Rosas on the Colorado. His account of this journey records the violence of the military campaign against Indigenous communities.", "11"),
  excursion("blanca-ride", "Bahía Blanca on horseback", "Aug 1833", [-62.27,-38.72], "This time Darwin came overland from the south. He crossed open plains on horseback, changing horses at posts along the way. The line connects named places rather than reconstructing every post.", "11"),
  excursion("buenos", "Buenos Aires", "Sep 1833", [-58.38,-34.61], "The long ride across the pampas ended here. Another journey led north toward Santa Fe; Darwin later came back down the Paraná by boat.", "11"),
  excursion("tarn", "Through the woods to Mount Tarn", "6 Feb 1834", [-71.02,-53.75], "From Port Famine the party climbed through dense forest to open ground above the tree line. Near the summit Darwin found fossil shells, an unexpected trace of an ancient sea.", "20", [["February diary", editions.diary], geographic]),
  excursion("keel", "Keel Point", "16–18 Apr 1834", [-68.3618,-50.1389], "With the ship laid ashore, the crew could see the damage to her false keel. On the 18th three boats left the estuary. Look west: beyond the tidal reach, almost every mile would have to be earned against the current.", "16", [riverBook, riverSource]),
  excursion("guanaco", "Guanaco Hill", "Lower river · April 1834", [-69.05,-50.0333], "Once the tide ceased to help, the river itself became the obstacle. Men walked the bank in relays, hauling the boats on a long line. A boat crew had to keep each hull angled away from shore.", "18", [riverBook, riverSource]),
  excursion("swim", "Swim Bluff", "Lower river · April 1834", [-69.55,-50.0722], "The river bends back on itself. Each projecting bluff could interrupt the towpath, forcing the men to change banks. The survey’s named landmarks give a better sense of their progress than a straight line across Patagonia.", "16", [riverBook, riverSource]),
  excursion("basalt", "Basalt Glen", "26 Apr 1834", [-70.1556,-50.1742], "Angular blocks of black lava lay just below the swirling surface. Tow ropes caught on them as the crew worked the boats through the rapids. A small tributary cut a ravine into the bare plateau. Martens drew the scene.", "17", [riverBook, riverSource]),
  excursion("last-hill", "Last Hill", "Upper river · May 1834", [-71.6833,-50.2083], "The party could see the Andes in the distance. But every bend added another stretch of hard towing, and provisions had to cover the return as well. Look at the mountains on the horizon in Martens’s view from the plain.", "19", [riverBook, riverSource]),
  excursion("western", "Western Station", "4 May 1834", [-71.8333,-50.2111], "Here the expedition turned back. Lago Argentino lay just beyond their western limit, but they never reached it. Compare the time it took to haul the boats upstream with the few days needed to come down.", "18", [riverSource, riverBook]),
  excursion("river-home", "Back to the Beagle", "8 May 1834", [-68.33,-50.12], "With the current now carrying them, the boats retraced the long, winding route to the estuary. The Beagle had stayed near the mouth while Darwin and FitzRoy went inland.", "16", [riverSource, itinerary]),
  excursion("castro", "Castro", "29–30 Nov 1834", [-73.78,-42.48], "From the water, the old town seemed almost swallowed by vegetation. Darwin spent two nights ashore here during the survey of the eastern coast of Chiloé.", "29"),
  excursion("tres-montes", "Tres Montes", "21–24 Dec 1834", [-74.92,-46.75], "At the southern end of the Taitao Peninsula, Darwin climbed a hill on the 22nd. The itinerary records a change of cove the next day. The point marks the vicinity rather than either anchorage.", "29"),
  excursion("quiriquina", "Quiriquina Island", "4 Mar 1835", [-73.065,-36.63], "At the mouth of the bay Darwin inspected evidence of the great wave and the changed level of the shore. An island, a port and a city offered three different views of the same earthquake.", "22"),
  excursion("valpo-return", "Valparaíso again", "11 Mar 1835", [-71.61,-33.03], "The ship returned to Valparaíso. Darwin prepared to cross the Andes by mule, a journey that took him from the Pacific side to the plains of Argentina and back.", "22"),
  excursion("portillo", "Across the Portillo Pass", "21 Mar 1835", [-69.8,-33.6], "Across the high passes Darwin examined folded rocks and marine fossils. Shells in the mountains gave him evidence that land once under the ocean had been raised thousands of feet.", "22"),
  excursion("uspallata", "Uspallata", "1 Apr 1835", [-69.35,-32.6], "On the return side of his Andean circuit Darwin saw fossil tree trunks standing upright in rock. He tried to reconstruct the burial of an entire forest and its eventual exposure high above the sea.", "22"),
  excursion("inca", "Puente del Inca", "4 Apr 1835", [-69.91,-32.826], "The return route took Darwin past a natural bridge over the river. Warm mineral springs were building up crusts of stone. The party continued toward Chile through the high valley.", "22"),
  excursion("santiago-chile", "Santiago de Chile", "10 Apr 1835", [-70.67,-33.45], "Back on the Chilean side of the Andes, Darwin reached Santiago. Follow the loop east and back: on this journey, mountains separated two very different landscapes within a few days’ ride.", "22"),
  excursion("black-beach", "Black Beach", "26–27 Sep 1835", [-90.49,-1.27], "The itinerary distinguishes this anchorage from Post Office Bay, a short distance north. The two shorelines belong to the same island, called Charles Island in Darwin’s account.", "23"),
  excursion("tagus", "Tagus Cove", "30 Sep–1 Oct 1835", [-91.36,-.26], "On the western shore of Isabela the expedition visited the sheltered inlet called Banks Cove in the voyage records. The shore rises steeply around this volcanic harbor.", "23"),
  excursion("buccaneer", "Buccaneer Cove", "9–12 Oct 1835", [-90.82,-.17], "Darwin stayed on Santiago while the ship went for water. The tracks of giant tortoises led inland toward springs, a natural network of paths made by generations of animals.", "finches"),
  excursion("venus", "Point Venus", "November 1835", [-149.495,-17.495], "Canoes surrounded the ship in Matavai Bay. Darwin describes landing near the crowd gathered at Point Venus. From the coast, follow the river inland between the narrowing walls of the valley.", "25", [walkBook]),
  excursion("tiaauru", "Into the Tiaauru valley", "November 1835", [-149.478,-17.56], "Two Tahitian guides led Darwin up a valley of stream crossings, waterfalls and steep rock. They used local plants for food and shelter. The line suggests the valley approach, not the precise path or the location of their night shelter.", "24", [walkBook]),
  excursion("paihia", "Paihia", "Dec 1835", [174.09,-35.28], "The mission settlement was Darwin’s base on the bay. His route inland began not on a road but in a boat, with a local guide for the walk beyond.", "26", [walkBook, itinerary]),
  excursion("haruru", "Haruru Falls", "23 Dec 1835", [174.055,-35.272], "James Busby offered Darwin a lift up the tidal creek. At the waterfall the boat journey gave way to a walk inland, through fern country toward Waimate.", "26", [walkBook]),
  excursion("waimate", "Te Waimate", "23 Dec 1835", [173.88,-35.315], "Darwin spent the night at the inland mission. He described the striking contrast between the surrounding country and the introduced crops, livestock and buildings he found there.", "26", [walkBook, itinerary]),
  excursion("emu", "Emu Ferry", "16 Jan 1836", [150.68,-33.75], "Darwin left Sydney on horseback. Crossing the Nepean near Penrith brought him to the foot of the Blue Mountains.", "beagle"),
  excursion("blackheath", "Blackheath", "17 Jan 1836", [150.28,-33.64], "Darwin stayed at the inn on the ridge. The broad valleys and nearly vertical sandstone walls led him to puzzle over how so much rock had been removed.", "beagle"),
  excursion("bathurst", "Bathurst", "20 Jan 1836", [149.57,-33.42], "West of the Blue Mountains, Darwin reached the open plains around Bathurst. The excursion ended with a return to Sydney, not a ship passage across Australia.", "beagle")
];

const stops = new Map([...voyage, ...additions].map(stop => [stop.id, stop]));
const returns = [
  ["rio", "Back in Rio", "Apr 1832", "Darwin returned to Rio after his ride. He had months of collecting ahead before the voyage continued south.", "05"],
  ["wigwam", "Christmas night aboard", "25 Dec 1832", "The climbers came down to Wigwam Cove. That night the ship rode out a gale while the party slept aboard.", "28"],
  ["port-famine-feb", "Down from Mount Tarn", "6 Feb 1834", "The climb ended back at Port Famine. The next line connects survey stops weeks apart, not the exact course through the channels.", "20"],
  ["sydney", "Back to Port Jackson", "Jan 1836", "The return ride took Darwin back across the mountains to Sydney. Only then did the Beagle carry him south to Tasmania.", "beagle"]
];
for (const [base,name,date,detail,art] of returns) {
  const id = `${base}-rejoin`;
  stops.set(id, excursion(id,name,date,stops.get(base).point,detail,art,stops.get(base).sources));
}
const insertions = {
  3: { rio:"sossego rio-rejoin" }, 4: { wigwam: "kater wigwam-rejoin" }, 5: { berkeley: "port-louis" },
  6: { "rio-negro": "colorado blanca-ride buenos" }, 7: { "port-famine-feb": "tarn port-famine-feb-rejoin" },
  8: { "santa-cruz": "keel guanaco swim basalt last-hill western river-home" },
  9: { ancud: "castro tres-montes" }, 10: { valdivia: "quiriquina", concepcion:"valpo-return portillo uspallata inca santiago-chile" },
  12: { floreana: "black-beach", isabela: "tagus", santiago: "buccaneer" },
  13: { tahiti: "venus tiaauru" }, 14: { "bay-of-islands": "paihia haruru waimate" },
  15: { sydney: "emu blackheath bathurst sydney-rejoin" }
};
const covers = ["magellan","beagle","04","05","09","10","patagones","20","18","29","22","wreck","23","24","26","beagle","finches"];
for (const chapter of chapters) {
  chapter.entries = [...chapter.ids].filter(id => id !== "santa-cruz-boats").flatMap(id =>
    [id, ...(insertions[chapter.number]?.[id]?.split(" ") || [])]).map(id => stops.get(id));
  chapter.cover = covers[chapter.number];
}

// Generalized Natural Earth river centerline, supplemented by named survey landmarks near the estuary.
const river = [
  [-68.33,-50.12],[-68.3618,-50.1389],[-68.54,-49.953],[-68.77,-50.003],[-69.013,-50.017],
  [-69.05,-50.0333],[-69.09,-50.071],[-69.13,-50.114],[-69.184,-50.128],[-69.32,-50.125],
  [-69.4,-50.096],[-69.54,-50.095],[-69.55,-50.0722],[-69.627,-50.072],[-69.656,-50.089],
  [-69.69,-50.146],[-69.754,-50.187],[-69.837,-50.199],[-69.96,-50.162],[-70.1,-50.198],
  [-70.1556,-50.1742],[-70.197,-50.192],[-70.212,-50.237],[-70.257,-50.258],[-70.44,-50.22],
  [-70.498,-50.202],[-70.677,-50.218],[-70.75,-50.213],[-70.809,-50.187],[-70.92,-50.217],
  [-70.979,-50.247],[-71.156,-50.204],[-71.255,-50.219],[-71.48,-50.22],[-71.603,-50.195],
  [-71.6833,-50.2083],[-71.758,-50.228],[-71.8333,-50.2111]
];
const branches = {
  "rio:sossego":[[-42.89,-22.92],[-42.34,-22.8],[-42.05,-22.53]],
  "sossego:rio-rejoin":[[-42.34,-22.8]],
  "valpo-return:portillo":[[-70.67,-33.45],[-70.34,-33.59],[-70.13,-33.75]],
  "portillo:uspallata":[[-69.23,-33.58],[-68.84,-32.89],[-69.14,-32.53]],
  "inca:santiago-chile":[[-70.3,-32.9],[-70.6,-32.83]],
  "wigwam:kater": [[-67.559,-55.86]],
  "kater:wigwam-rejoin": [[-67.559,-55.86]],
  "goree:cutfinger": openBoatCorridor.slice(1,3),
  "cutfinger:murray": openBoatCorridor.slice(4,7),
  "murray:wulaia": [[-68.27,-55.004]],
  "wulaia:glacier": openBoatCorridor.slice(10,-1),
  "glacier:stewart": [[-69.51,-54.884],[-70.08,-54.86],[-70.374,-54.842],[-70.49,-54.82]],
  "stewart:wulaia-return": [[-70.96,-55.12],[-70.53,-55.21],[-70.1,-55.06],[-69.824,-54.864],[-69.13,-54.96],[-68.47,-54.87],[-68.33,-54.96]],
  "ponsonby:goree-return": [[-68.17,-55.35],[-67.6,-55.36],[-67.1,-55.32]],
  "blanca-ride:buenos": [[-61.8,-38.2],[-60.8,-37.3],[-59.2,-36.2]],
  "buenos:santa-fe": [[-59.47,-34.16],[-60.64,-32.95]],
  "ancud:castro": [[-73.5,-41.87],[-73.43,-42.17],[-73.59,-42.46],[-73.75,-42.55]],
  "venus:tiaauru": [[-149.492,-17.509],[-149.49,-17.52],[-149.48,-17.538]],
  "tiaauru:matavai": [[-149.48,-17.538],[-149.49,-17.52],[-149.492,-17.509],[-149.495,-17.495]],
  "paihia:haruru": [[174.085,-35.267],[174.068,-35.265]],
  "haruru:waimate": [[174.007,-35.29],[173.95,-35.30]],
  "blackheath:bathurst": [[150.06,-33.42]],
  "bathurst:sydney-rejoin": [[150.06,-33.42],[150.28,-33.64],[150.68,-33.75]]
};

const calls = [
  ["noronha","Fernando de Noronha","20 Feb 1832",[-32.4,-3.84],"Darwin had only a short visit to this volcanic island. The tall rocky pinnacle made an unmistakable landmark after days on the open Atlantic."],
  ["plata-return","Montevideo · back from the survey","26 Oct 1832",[-56.22,-34.91],"After weeks among the banks of Bahía Blanca, the Beagle turned back into the Río de la Plata. The next crossing would take her west toward Buenos Aires, not south to Cape Horn."],
  ["buenos-port","Buenos Aires · from the water","2 Nov 1832",[-58.38,-34.61],"Shallow water kept seagoing vessels well out from the city. Darwin would return on horseback the following year, approaching this same skyline from the opposite direction."],
  ["plata-south","Montevideo · bound for Tierra del Fuego","13 Nov 1832",[-56.22,-34.91],"The ship came back across the estuary to prepare for the long southern passage. On 28 November the Beagle sailed south. This time the destination was beyond Patagonia."],
  ["maldonado","Maldonado","29 Apr 1833",[-54.96,-34.91],"Darwin spent weeks ashore near the mouth of the Río de la Plata. Rides into the grasslands gave him time to watch rheas and collect the smaller mammals of the plains."],
  ["uruguay","Montevideo · the winter survey","9 Jul 1833",[-56.22,-34.91],"The familiar port linked two very different journeys. After the stay in Uruguay, Darwin headed for the Río Negro and a long overland ride."],
  ["plata-final","Montevideo · south again","6 Dec 1833",[-56.22,-34.91],"Reunited with the survey after the journeys inland, Darwin left the estuary for the exposed Patagonian coast. The ship’s next shelter was a narrow inlet among the cliffs."],
  ["desire","Port Desire · Puerto Deseado","23 Dec 1833",[-65.88,-47.76],"The inlet cuts deep into the Patagonian plateau. At low tide the retreating water revealed extensive mud flats. Darwin spent Christmas exploring this dry, windswept country."],
  ["julian","Port St Julian","9 Jan 1834",[-67.68,-49.27],"In the deposits here Darwin found bones of the extinct mammal later named Macrauchenia. The find added a very different animal to the fossil collection from Bahía Blanca."],
  ["desire-return","Port Desire · return call","20 Jan 1834",[-65.88,-47.76],"The ship briefly doubled back north before turning south again. Follow the arrows to distinguish the return to Port Desire from the longer run toward the Strait of Magellan."],
  ["gregory-east","Gregory Bay · eastbound","12 Feb 1834",[-70.13,-52.6],"Instead of continuing west to the Pacific, the ship retraced the strait. The survey would take the Beagle around the Atlantic coast of Tierra del Fuego."],
  ["staten","Off Staten Island","22 Feb 1834",[-64.72,-54.83],"After working down the east coast, the expedition reached the waters between Isla de los Estados and Tierra del Fuego. Ahead lay the islands north of Cape Horn."],
  ["wollaston","Wollaston Islands","24 Feb 1834",[-67.26,-55.7],"The ship found shelter among the Wollaston Islands. A year after the open-boat trip, Darwin was returning to the channels where the party had left Jemmy Button."],
  ["channel-east","Eastern Beagle Channel","28 Feb 1834",[-66.72,-55.04],"The expedition approached from the east. This time the ship herself entered the channel that Darwin had explored in little boats the previous summer."],
  ["magdalena","Magdalena Channel","8 Jun 1834",[-70.9,-53.95],"Leaving Port Famine, the Beagle turned south between islands instead of following the main strait west. The mountains closed in on the channel on either side."],
  ["cockburn","Cockburn Channel · Pacific exit","10 Jun 1834",[-72.7,-54.67],"The sheltered channels gave way to the Pacific swell. With the Adventure in company, the Beagle now had to make her way north along the exposed coast of Chile."],
  ["pacific","Off western Patagonia","12 Jun 1834",[-74.4333,-55.1667],"FitzRoy’s position for this day places the ships out beyond the islands. The wide sweep offshore records the difference between a sailing passage and a line drawn along the coast."],
  ["ancud-first","San Carlos · first visit to Chiloé","28 Jun 1834",[-73.83,-41.86],"The Beagle entered San Carlos, today’s Ancud, after the long passage from the strait. Darwin went ashore on 30 June. The ships remained here until mid-July; the detailed survey of the eastern islands came on a later visit."],
  ["ancud-return","San Carlos · back from Chonos","10 Feb 1835",[-73.83,-41.86],"Back at the northern end of Chiloé, the expedition was about to leave the archipelago for Valdivia. The next chapter begins on the mainland."],
  ["coquimbo","Coquimbo","15 May 1835",[-71.34,-29.96],"Darwin reached the coast after traveling through the mining districts of central Chile. He studied the terraces stepping up from the bay, evidence of former shorelines now high above the sea."],
  ["caldera","Caldera · port of Copiapó","5 Jul 1835",[-70.82,-27.07],"Darwin returned to the Beagle after crossing the dry valleys of northern Chile. The port and the inland town of Copiapó were separated by a long ride through desert."],
  ["iquique","Iquique","12 Jul 1835",[-70.17,-20.22],"At this then-Peruvian port Darwin climbed inland from the coast to see the nitrate workings. Water was so scarce that supplying the settlement was itself a major undertaking."],
  ["recife","Pernambuco · Recife","12 Aug 1836",[-34.88,-8.06],"A long, narrow wall of sandstone sheltered the port like a breakwater. Darwin examined the reef before the ship made its last departure from South America."]
].map(args=>overview(...args));
for(const stop of calls)stops.set(stop.id,stop);
// Dates on month-only entries are reading cues, not claims of an exact arrival.
const cues = {
  "bahia-blanca":"1832-09-07", "punta-alta":"1832-09-22", "rio-negro":"1833-08-03",
  "santa-fe":"1833-10-01", "berkeley-1834":"1834-03-10", ancud:"1834-11-21",
  concepcion:"1835-03-05", floreana:"1835-09-23", isabela:"1835-09-29", santiago:"1835-10-09",
  "rio-rejoin":"1832-04-24","port-louis":"1833-03-03","blanca-ride":"1833-08-28",buenos:"1833-09-20",
  guanaco:"1834-04-21",swim:"1834-04-23","last-hill":"1834-05-03",
  venus:"1835-11-17",tiaauru:"1835-11-18",paihia:"1835-12-22","sydney-rejoin":"1836-01-27"
};
const day = iso => Date.parse(iso) / 86400000;
function eventDay(stop) {
  if (cues[stop.id]) return day(cues[stop.id]);
  const [, date, month, year] = stop.date.match(/^(\d+)(?:–\d+)? (\w+)(?:–\d+ \w+)? (\d{4})$/);
  return Date.UTC(+year, "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ").indexOf(month), +date) / 86400000;
}
const sideTrips=`sossego rio-rejoin kater christmas-sound false-horn cutfinger murray wulaia glacier stewart wulaia-return ponsonby goree-return port-louis colorado blanca-ride buenos port-famine-feb tarn wulaia-1834 keel guanaco swim basalt last-hill western river-home castro tres-montes inchemo quiriquina valpo-return portillo uspallata inca santiago-chile black-beach tagus buccaneer venus tiaauru matavai paihia haruru waimate emu blackheath bathurst sydney-rejoin`.split(" ");
const itineraryStops=[...voyage.filter(stop=>stop.world),...calls,...sideTrips.map(id=>stops.get(id))].sort((a,b)=>eventDay(a)-eventDay(b));
// Each heading opens a stretch of the chronological journal, ending before the next heading.
const headings=new Map([
  ["devonport"],["tenerife"],["praia"],["st-pauls"],["noronha"],["bahia"],
  ["rio","Rio and the ride to Sossego"],["montevideo"],["bahia-blanca"],["punta-alta"],
  ["plata-return","Across the Río de la Plata"],["good-success"],["cape-horn"],
  ["wigwam","Christmas at Wigwam Cove"],["goree","Goeree Roads · into the open boats"],
  ["wulaia","Wulaia and the western channels"],["berkeley"],["maldonado"],
  ["rio-negro","Riding north across the pampas"],["buenos","Buenos Aires and the Paraná"],
  ["desire"],["julian"],["st-gregory","Into the Strait of Magellan"],
  ["port-famine-feb","Port Famine and Mount Tarn"],["wulaia-1834"],["berkeley-1834"],
  ["santa-cruz","Up the Santa Cruz and back"],["port-famine","From Port Famine to the Pacific"],
  ["ancud-first"],["valparaiso"],["ancud","Chiloé and the Chonos Archipelago"],
  ["valdivia","The earthquake and its aftermath"],["valpo-return","Across the Andes and back"],
  ["coquimbo","Through the mining districts"],["iquique"],["callao"],
  ["san-cristobal"],["floreana"],["isabela"],["santiago"],
  ["tahiti","Tahiti · into the valley"],["bay-of-islands","Bay of Islands to Waimate"],
  ["sydney","Sydney and the Blue Mountains"],["hobart"],["king-george"],["cocos"],
  ["mauritius"],["simons-town"],["st-helena"],["ascension"],["bahia-return","Last days in Brazil"],
  ["cape-verde-return"],["azores"],["falmouth"]
]);
const world=[];
const stageFor=new Map(),stageStops=new Map();
for(const stop of itineraryStops){
  if(headings.has(stop.id)){
    world.push(stop);
    stageStops.set(stop,[]);
  }
  const stage=world.at(-1);
  stageStops.get(stage).push(stop);
  stageFor.set(stop,stage);
}
const dates = world.map(eventDay);
const passageDays = passages.map(([date])=>day(date));
const sailingLabels = new Map(shipFixes.map(([date,,,label])=>[day(date),label==="Montevideo to Bahia"?"Montevideo to Bahía Blanca":label]));
function mix(a,b,t) {
  const delta = ((b[0] - a[0] + 540) % 360) - 180;
  return [((a[0]+delta*t+540)%360)-180, a[1] + (b[1]-a[1])*t];
}
function shipOn(d) {
  const i=passageDays.findIndex(end=>end>=d);
  const path=passages[i][1];
  const start=passageDays[i-1];
  const moving=path.length>1;
  const point=moving?along(path,(d-start)/(passageDays[i]-start)):path[0];
  return {point,kind:moving?"Estimated sailing route":"Held near stop",leg:sailingLabels.get(d),
    passage:moving?i:Math.min(i+1,passages.length-1)};
}

const ashore = new Set(["sossego","portillo","uspallata","inca","santiago-chile","kater","cutfinger","murray","wulaia","glacier","stewart","wulaia-return","ponsonby",
  "port-louis","colorado","blanca-ride","buenos","santa-fe","tarn","castro","challenger","challenger-lebu",
  "buccaneer","venus","tiaauru","paihia","haruru","waimate","emu","blackheath","bathurst","punta-alta"]);
function legsFor(chapter) {
  if ([0,1,16].includes(chapter.number)) return [];
  const mapped = chapter.entries.filter(s => s.point);
  return mapped.slice(1).map((stop,i) => {
    const from = mapped[i];
    let points = [from.point, ...(branches[`${from.id}:${stop.id}`] || []),stop.point];
    if (chapter.number === 8) {
      const index = s => river.findIndex(p => p[0] === s.point[0]);
      points = stop.id === "river-home" ? [...river].reverse() : river.slice(index(from),index(stop)+1);
    }
    const land = chapter.number === 8 || ashore.has(stop.id) || stop.id.endsWith("-rejoin") || stop.id==="goree-return" || from.id==="tiaauru";
    const boat=marine[`${from.id}:${stop.id}`];
    if (land && Array.isArray(boat)) points=boat;
    if (!land) {
      const port=id=>({"port-famine-feb":"port-famine","berkeley-1834":"berkeley","valpo-return":"valparaiso","cape-verde-return":"praia"}[id] || id.replace(/-return$/,""));
      const key=port(from.id.replace(/-rejoin$/,""))+":"+port(stop.id);
      const route=marine[key];
      if (route==null) throw Error(`Missing sailing route: ${key}`);
      points=Array.isArray(route)?route:passages[route][1];
    }
    return {from,stop,points,land};
  });
}
