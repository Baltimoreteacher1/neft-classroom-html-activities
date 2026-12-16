// WorldQuest — leveled writing supports per mission (used by getLevelSupport in widaEngine.ts).
// l12 = model for WIDA Levels 1–2, l56 = model for Levels 5–6 (Levels 3–4 use twrTask.mentorExemplar).
// extraWords widen each mission's word bank with the speaking task's target terms.
// Spanish glosses are machine-assisted and need native review. Practice supports, not WIDA scores.
import type { LevelExtras } from './widaEngine';

export const WQ_LEVEL_EXTRAS: Record<string, LevelExtras> = {
  "missing-world-cup-trophy": {
    "l12": "The courier took the trophy, so we checked the manifest.",
    "l56": "Investigators followed the transit clue to Copacabana Pavilion because a luggage tag dropped near the metro, but they first checked the official manifest, so they prevented an unnecessary stadium panic. In the end, following the clues southeast from Maracanã to Copacabana kept the search calm and on track.",
    "extraWords": [
      {
        "word": "southeast",
        "definition": "The direction halfway between south and east on a map.",
        "es": "sureste"
      }
    ]
  },
  "amazon-rainforest-expedition": {
    "l12": "Trees in the Amazon make rain. The canopy cools the forest.",
    "l56": "Across the Amazon basin, tall canopy trees sustain the rainforest ecosystem by transpiring moisture into clouds. This happens because the moisture cools habitats and generates daily rain, so the whole region stays humid.",
    "extraWords": [
      {
        "word": "transpiration",
        "definition": "When plants release water vapor into the air through their leaves.",
        "es": "transpiración"
      }
    ]
  },
  "ancient-egypt-archaeology": {
    "l12": "The Nile inundation helped stone boats reach Giza.",
    "l56": "The Nile River, Egypt’s seasonal lifeblood, allowed limestone barges to sail close to Giza during the annual inundation. In addition, excavated bakeries and clinics corroborate that organized communities supported the builders, which shows that the pyramids relied on skilled, well-fed workers.",
    "extraWords": [
      {
        "word": "corroborate",
        "definition": "To give more evidence that supports an idea or finding.",
        "es": "corroborar"
      }
    ]
  },
  "tokyo-transportation-challenge": {
    "l12": "Tokyo trains are fast. Seismic brakes keep people safe.",
    "l56": "Tokyo engineers rely on integrated electric rail networks because millions of commuters cross the city daily, but earthquakes pose constant hazards. Consequently, automated P-wave braking systems protect every train, so passengers can travel the busy rail corridors safely.",
    "extraWords": [
      {
        "word": "corridor",
        "definition": "A route that connects places, like a busy rail line.",
        "es": "corredor"
      }
    ]
  },
  "great-barrier-reef-marine": {
    "l12": "Young parrotfish eat algae so coral gets sunlight.",
    "l56": "Guided by underwater soundscapes, young parrotfish protect recovering coral reefs by grazing away smothering algae. This happens because the cleared coral gets more light, so fragile coral polyps receive sunlight and can recover.",
    "extraWords": [
      {
        "word": "coral",
        "definition": "A small sea animal whose hard skeleton builds reefs.",
        "es": "coral"
      }
    ]
  },
  "lost-silk-road-artifact": {
    "l12": "Samarkand was a Silk Road crossroads. Astronomers worked there.",
    "l56": "Samarkand, a vibrant Silk Road crossroads in Central Asia, united merchants and astronomers. For instance, at its observatory, astronomers measured the solar year with remarkable precision, and merchants carried that knowledge along the trade routes.",
    "extraWords": [
      {
        "word": "observatory",
        "definition": "A building with telescopes for studying the stars and planets.",
        "es": "observatorio"
      }
    ]
  },
  "african-savanna-wildlife": {
    "l12": "Zebras join the migration to find rain.",
    "l56": "Zebras and wildebeest travel across the Serengeti because they follow seasonal rain, but rivers and roads can block their path. As a result, rangers keep open paths so each herd can keep moving.",
    "extraWords": [
      {
        "word": "herd",
        "definition": "A big group of animals that travel together.",
        "es": "manada"
      }
    ]
  },
  "antarctica-research-station": {
    "l12": "Antarctica has a treaty. Scientists share ice core data.",
    "l56": "Preserving peaceful, open-data research in Antarctica is essential for global climate resilience. The evidence shows that ice cores extracted near McMurdo trap 800,000 years of atmospheric evidence, allowing scientists to verify that modern CO₂ levels exceed 420 ppm. In addition, the Antarctic Treaty unites 56 nations in sharing sea-level telemetry openly. Therefore, international polar science helps every coastal community prepare wisely.",
    "extraWords": [
      {
        "word": "treaty",
        "definition": "A written agreement between countries, like the Antarctic Treaty.",
        "es": "tratado"
      }
    ]
  },
  "paris-architecture-mystery": {
    "l12": "The Eiffel Tower has a truss design. Wind goes through it.",
    "l56": "Gustave Eiffel, a visionary French bridge engineer, built the tower from open triangular trusses. This happens because gale-force winds pass safely through its iron lattice, so the wind pressure on the structure stays low.",
    "extraWords": [
      {
        "word": "lattice",
        "definition": "An open pattern of crossed bars, like a net.",
        "es": "celosía"
      }
    ]
  },
  "global-food-market-oaxaca": {
    "l12": "Farmers grow many kinds of heirloom maize. It protects the harvest.",
    "l56": "Oaxacan farmers cultivate multiple heirloom maize varieties because mountain rainfall changes each season, but single-crop fields risk failure. For instance, the cooperative shares many kinds of seed, so seed diversity safeguards village harvests.",
    "extraWords": [
      {
        "word": "terrace",
        "definition": "A flat step cut into a hillside for growing crops.",
        "es": "terraza"
      }
    ]
  },
  "himalayas-mountain-expedition": {
    "l12": "A Himalayan watershed brings glacier water to farms.",
    "l56": "High across the Himalayas, melting glaciers supply vital river water during dry seasons. As a result, farms and cities for over a billion people downstream have the water they need to grow food and live.",
    "extraWords": [
      {
        "word": "elevation",
        "definition": "How high a place is above sea level.",
        "es": "elevación"
      }
    ]
  },
  "baltimore-harbor-chesapeake": {
    "l12": "Oysters clean the water in the estuary. Trash wheels catch litter.",
    "l56": "Baltimore students cultivate oyster reefs in the Inner Harbor because oysters filter 50 gallons of water daily, but stormwater still washes street litter into the river. Consequently, solar trash wheels intercept debris before it reaches the bay, so the watershed stays cleaner for the whole Chesapeake estuary.",
    "extraWords": [
      {
        "word": "filter",
        "definition": "To clean water by taking out dirt and tiny bits.",
        "es": "filtrar"
      },
      {
        "word": "watershed",
        "definition": "All the land where rain and streams drain into one river or bay.",
        "es": "cuenca hidrográfica"
      }
    ]
  },
  "global-soccer-tournament-analytics": {
    "l12": "Evening games in Madrid are safer. Players need hydration.",
    "l56": "Scheduling Madrid youth matches at 19:00 protects both player safety and competitive excellence. The evidence shows that moving away from midday heat lowers pitch temperatures by 8°C and reduces stadium cooling energy by 35%. Moreover, pairing cooler kickoffs with hydration protocols keeps athletes performing safely. Therefore, putting health before midday ratings improves the entire tournament.",
    "extraWords": [
      {
        "word": "round-robin",
        "definition": "A tournament where every team plays every other team.",
        "es": "todos contra todos"
      }
    ]
  },
  "international-space-research-kourou": {
    "l12": "Kourou is equatorial, so rockets get extra speed.",
    "l56": "Kourou, an equatorial spaceport on the Atlantic coast, gives eastward rockets an 835 km/h rotational advantage over high-latitude sites. Consequently, missions like the James Webb Space Telescope conserve fuel for deeper orbital trajectories, and the added velocity helps rockets reach space with less fuel.",
    "extraWords": [
      {
        "word": "velocity",
        "definition": "How fast something moves in a certain direction.",
        "es": "velocidad"
      }
    ]
  },
  "extraordinary-bridges-golden-gate": {
    "l12": "The Golden Gate Bridge is a suspension bridge. Paint stops rust.",
    "l56": "Engineers chose a suspension design for the Golden Gate Strait because deep ocean tides prevented closely spaced piers, but Pacific fog and salt air constantly challenge steel. Consequently, crews maintain protective International Orange paint year-round, so the cables and towers stay strong under tension and compression.",
    "extraWords": [
      {
        "word": "suspension",
        "definition": "A bridge design where cables hang from towers to hold the road.",
        "es": "suspensión"
      }
    ]
  },
  "global-weather-emergency-manila": {
    "l12": "Storm surge is dangerous. Mangroves and alerts help people.",
    "l56": "Combining nature-based coastal defenses with accessible multilingual alerts builds true typhoon resilience. Although warm ocean water fuels rapid intensification, meteorologists can translate barometric warnings into plain-language broadcasts in every community language. In addition, restoring coastal mangrove forests absorbs storm-surge energy before waves reach neighborhoods. Therefore, ecological protection and clear communication together save lives, including during an evacuation.",
    "extraWords": [
      {
        "word": "evacuation",
        "definition": "Moving people out of a dangerous area to keep them safe.",
        "es": "evacuación"
      }
    ]
  },
  "venice-floating-engineering": {
    "l12": "Venice has wooden piles under the lagoon. Mobile gates stop floods.",
    "l56": "Venice’s underwater wooden piles survived for a millennium because oxygen-free mud prevents rot, but rising Adriatic storm tides now threaten historic plazas. As a result, buoyant mobile gates rise when surges exceed 110 centimeters, and the old foundation keeps holding the city up.",
    "extraWords": [
      {
        "word": "foundation",
        "definition": "The strong base under a building that holds it up.",
        "es": "cimientos"
      }
    ]
  },
  "machu-picchu-inca-engineering": {
    "l12": "Machu Picchu has stone terrace walls. Water drains away.",
    "l56": "Machu Picchu, a 15th-century Inca citadel perched high in Peru, relies on hidden stone drainage layers and mortar-free interlocking walls to survive torrential rains and earthquakes. In addition, the stone terraces keep the slopes steady, so the walls can shift with the ground instead of cracking.",
    "extraWords": [
      {
        "word": "interlocking",
        "definition": "Fitting together tightly, like puzzle pieces.",
        "es": "entrelazado"
      }
    ]
  },
  "nairobi-solar-entrepreneurship": {
    "l12": "Solar power is renewable. Cold rooms cut spoilage.",
    "l56": "Community solar innovations in Kenya prove that clean technology and economic opportunity reinforce each other. The evidence shows that pay-as-you-go home kits immediately lower monthly energy costs below kerosene while eliminating indoor smoke. Similarly, shared solar cold-rooms slash farm spoilage from 35% to under 6%, boosting family incomes by 40%. Therefore, investing in local renewable entrepreneurship strengthens both livelihoods and the climate.",
    "extraWords": [
      {
        "word": "spoilage",
        "definition": "When food goes bad before it can be sold or eaten.",
        "es": "deterioro de los alimentos"
      }
    ]
  },
  "reykjavik-geothermal-volcanoes": {
    "l12": "Geothermal steam warms greenhouses in Iceland.",
    "l56": "Across snowy Iceland, underground geothermal steam warms glass greenhouses because tectonic heat warms groundwater. As a result, fresh tomatoes thrive all winter, even when snow covers the ground outside.",
    "extraWords": [
      {
        "word": "greenhouse",
        "definition": "A glass building that keeps plants warm so they can grow.",
        "es": "invernadero"
      }
    ]
  },
  "kyoto-soundscape-art-music": {
    "l12": "The bamboo makes soft music. Visitors walk quietly.",
    "l56": "Kyoto preserves the Arashiyama bamboo grove because swaying hollow stalks create a rare musical soundscape, but busy city noise can drown it out. As a result, visitors walk quietly along the shaded path, so everyone can hear the bamboo.",
    "extraWords": [
      {
        "word": "bamboo",
        "definition": "A tall, hollow plant with strong stems.",
        "es": "bambú"
      }
    ]
  },
  "sydney-harbor-ferry-colors": {
    "l12": "The ferry sailed at nine across Sydney Harbour.",
    "l56": "At nine o’clock, the green ferry sailed across blue Sydney Harbour to Taronga Wharf. In the end, it reached the wharf safely.",
    "extraWords": [
      {
        "word": "wharf",
        "definition": "A place where boats stop so people can get on and off.",
        "es": "muelle"
      }
    ]
  },
  "michoacan-monarch-butterfly-forest": {
    "l12": "Butterflies flew over the forest in the morning.",
    "l56": "When the morning sun warmed the mountain forest, orange butterflies flew toward the stream. Eventually, they rested on the cool trees.",
    "extraWords": [
      {
        "word": "butterfly",
        "definition": "An insect with four colorful wings.",
        "es": "mariposa"
      },
      {
        "word": "warm",
        "definition": "A little hot, like the sun on your skin.",
        "es": "cálido"
      }
    ]
  },
  "galapagos-giant-tortoise-trail": {
    "l12": "The tortoise rested in a cool puddle.",
    "l56": "On a warm afternoon, the giant tortoise rested in a cool highland puddle to stay comfortable. For instance, the water helps its body stay cool.",
    "extraWords": [
      {
        "word": "tortoise",
        "definition": "A big, slow animal with a hard shell that lives on land.",
        "es": "tortuga"
      },
      {
        "word": "shell",
        "definition": "The hard cover on a tortoise’s back.",
        "es": "caparazón"
      }
    ]
  },
  "amsterdam-canal-bridges-bicycles": {
    "l12": "The bridge opened for a sailboat.",
    "l56": "In Amsterdam, the white wooden bridge opened so a tall sailboat could pass down the canal. As a result, the bicycles waited and then crossed.",
    "extraWords": [
      {
        "word": "bicycle",
        "definition": "A vehicle with two wheels that you pedal.",
        "es": "bicicleta"
      }
    ]
  },
  "marrakesh-spice-market-counting": {
    "l12": "Merchants made spice cones at the market.",
    "l56": "In the sunny Marrakesh market, friendly merchants arranged colorful spices into neat pointed cones. For instance, each cone held one kind of spice.",
    "extraWords": [
      {
        "word": "cone",
        "definition": "A shape with a round bottom and a pointy top.",
        "es": "cono"
      }
    ]
  },
  "palmer-station-adelie-penguins": {
    "l12": "Penguins stack pebbles for their eggs.",
    "l56": "On the rocky Antarctic shore, Adélie penguins stacked smooth pebbles so their eggs would stay dry. In addition, the pebbles keep the eggs off the cold ground.",
    "extraWords": [
      {
        "word": "penguin",
        "definition": "A black and white bird that swims but cannot fly.",
        "es": "pingüino"
      },
      {
        "word": "cold",
        "definition": "Not warm; having a low temperature.",
        "es": "frío"
      }
    ]
  },
  "vancouver-seaplane-totem-park": {
    "l12": "Seaplanes land on the water because they float.",
    "l56": "Seaplanes can land on Vancouver’s harbor because they have floating pontoons, but pilots check the waves first. As a result, passengers enjoy a smooth ride along the coast, so the trip feels safe.",
    "extraWords": [
      {
        "word": "seaplane",
        "definition": "An airplane that can take off and land on water.",
        "es": "hidroavión"
      },
      {
        "word": "cedar",
        "definition": "A tall tree with sweet-smelling wood, often used for carving.",
        "es": "cedro"
      }
    ]
  },
  "chengdu-bamboo-panda-sanctuary": {
    "l12": "Pandas eat bamboo. Scientists protect the forest.",
    "l56": "Giant pandas eat bamboo all day because the leaves give gentle energy, but bamboo groves need rain and space. As a result, scientists protect green forests in Sichuan, so the pandas always have food.",
    "extraWords": [
      {
        "word": "panda",
        "definition": "A large black and white bear that eats bamboo.",
        "es": "panda"
      },
      {
        "word": "forest",
        "definition": "A large area full of trees.",
        "es": "bosque"
      }
    ]
  },
  "rotorua-geothermal-storytelling": {
    "l12": "Rotorua is a place with geysers. Steam helps people.",
    "l56": "Rotorua, a vibrant Māori geothermal valley on New Zealand’s North Island, reveals how natural steam cooks food and powers clean heating. Meanwhile, the pressure under the ground sends hot water high into the air, and the community uses that heat every day.",
    "extraWords": [
      {
        "word": "pressure",
        "definition": "A strong push from steam or water against something.",
        "es": "presión"
      },
      {
        "word": "community",
        "definition": "A group of people who live and work together.",
        "es": "comunidad"
      }
    ]
  },
  "timbuktu-desert-library-manuscripts": {
    "l12": "Timbuktu kept old manuscripts about stars and math.",
    "l56": "Timbuktu, a historic center of West African scholarship near the Niger River, preserved thousands of manuscripts on astronomy and mathematics. For instance, caravans carried goods and ideas across the Sahara, so scholars met traders there.",
    "extraWords": [
      {
        "word": "caravan",
        "definition": "A group of travelers and animals crossing a desert together.",
        "es": "caravana"
      }
    ]
  },
  "barcelona-geometric-mosaic-quest": {
    "l12": "Barcelona artists make a mosaic from broken tiles.",
    "l56": "Trencadís, a Catalan mosaic craft made from recycled ceramic shards, wraps curving park benches in brilliant color. In the end, the broken pieces become dazzling public art for everyone to enjoy.",
    "extraWords": [
      {
        "word": "curve",
        "definition": "A line that bends smoothly instead of going straight.",
        "es": "curva"
      },
      {
        "word": "recycle",
        "definition": "To use old things again to make something new.",
        "es": "reciclar"
      }
    ]
  },
  "seoul-hanok-village-taekwondo": {
    "l12": "Ondol is a Korean tradition that warms homes.",
    "l56": "Ondol, an ingenious Korean under-floor stone heating system, warmed entire rooms using gentle heat from the kitchen hearth. In addition, this tradition kept homes comfortable through freezing winters.",
    "extraWords": [
      {
        "word": "balance",
        "definition": "To stay steady without falling to one side.",
        "es": "equilibrio"
      },
      {
        "word": "tradition",
        "definition": "A custom that families pass down for many years.",
        "es": "tradición"
      }
    ]
  },
  "suva-coral-lagoon-solar-boats": {
    "l12": "Solar ferries save money. They protect the lagoon.",
    "l56": "Fijian solar ferries, twin-hull vessels inspired by ancestral drua canoes, save $340 each week while keeping coral lagoons quiet and oil-free. Specifically, the lower fuel costs help villages, and the clean propulsion protects the reef.",
    "extraWords": [
      {
        "word": "lagoon",
        "definition": "Calm, shallow water separated from the ocean by a reef.",
        "es": "laguna"
      }
    ]
  },
  "south-pole-neutrino-telescope": {
    "l12": "Neutrino research at the South Pole is worth the cost.",
    "l56": "Despite high polar logistics costs, international investment in South Pole neutrino research yields irreplaceable global benefits. First, 5,160 sensors suspended in ultra-clear deep ice detect cosmic neutrinos invisible to conventional telescopes. Furthermore, the 1959 Antarctic Treaty ensures that every discovery is shared peacefully across nations, which shows how cooperation can work. Although skeptics note the expense of supplying a 2,835-meter plateau, the evidence shows that no other site on Earth offers a natural cubic-kilometer optical detector. Therefore, sustaining IceCube advances both astrophysics and peaceful global diplomacy.",
    "extraWords": [
      {
        "word": "cooperation",
        "definition": "People or countries working together toward one goal.",
        "es": "cooperación"
      }
    ]
  },
  "atacama-dark-sky-treaty": {
    "l12": "Shielded lights protect the night sky from skyglow.",
    "l56": "Adopting a shielded amber-lighting ordinance in northern Chile protects both world-class astronomy and regional prosperity. Although residents rightly prioritize well-lit streets, downward-shielded warm LEDs direct light onto sidewalks rather than wasting energy into the atmosphere. Financially, the evidence shows that a $1.2 million municipal retrofit pays for itself in five years through $240,000 in annual power savings while safeguarding $50 million in observatory and indigenous astrotourism revenue. However, the policy is about more than money. Therefore, dark-sky regulation exemplifies sustainable policy where science, culture, and economics reinforce one another.",
    "extraWords": [
      {
        "word": "sustainable",
        "definition": "Able to continue for a long time without harming the environment.",
        "es": "sostenible"
      }
    ]
  },
  "lagos-afrobeats-creative-economy": {
    "l12": "Artists should keep more royalty money from their music.",
    "l56": "Sustaining Lagos’s global Afrobeats boom requires pairing artistic innovation with fair ownership and local infrastructure. Although international streaming delivers instant global reach, contract structures determine whether wealth actually strengthens local communities. Specifically, an independent collective retaining 70 percent of master rights keeps $50,000 more per $100,000 in streams than a 20 percent deal, generating $90,000 in neighborhood studio, design, and live-music activity. Consequently, investing in copyright literacy and solar-powered studios ensures Nigerian creators capture the long-term value of their cultural export, and the whole ecosystem benefits.",
    "extraWords": [
      {
        "word": "export",
        "definition": "A good or service that is sold to other countries.",
        "es": "exportación"
      }
    ]
  },
  "london-thames-flood-barrier": {
    "l12": "Salt marshes and gates build London’s resilience.",
    "l56": "Because Thames storm-surge closures rose twentyfold between the 1980s and 2010s, London must invest in hybrid coastal adaptation before mid-century. While the existing 520-meter barrier’s rotating gates currently shield 1.4 million residents without halting calm-day shipping, projected sea-level rise of 0.9 meters will strain its design limits. However, relying solely on a new concrete wall risks disrupting estuary shipping and wildlife, whereas pairing modernized gates with restored downstream salt marshes absorbs surge volume and rebuilds biodiversity. Therefore, combining mechanical engineering with natural ecosystems offers London the most durable defense for 2100.",
    "extraWords": [
      {
        "word": "frequency",
        "definition": "How often something happens in a period of time.",
        "es": "frecuencia"
      },
      {
        "word": "resilience",
        "definition": "The ability to recover quickly after a hard event.",
        "es": "resiliencia"
      }
    ]
  },
  "panama-canal-watershed-logistics": {
    "l12": "Drought lowers the canal water. Forests protect the watershed.",
    "l56": "Safeguarding global shipping through the Panama Canal depends just as much on rainforest watershed stewardship as on concrete lock engineering. Unlike sea-level canals, Panama’s gravity-fed locks draw freshwater from Gatun Lake, which simultaneously supplies drinking water to half the nation. When El Niño droughts cut daily transits by one-third, from 36 ships to 24, rerouting cargo around South America adds two weeks of fuel costs and emissions. Although water-saving basins already recycle 60 percent of lockage volume, the evidence shows that pairing that engineering with paid reforestation across upland farms ensures steady dry-season flow for both Panamanian families and global trade.",
    "extraWords": [
      {
        "word": "gravity",
        "definition": "The force that pulls things down toward the Earth.",
        "es": "gravedad"
      }
    ]
  },
  "doha-desert-stadium-cooling": {
    "l12": "Passive cooling keeps Doha stadiums cooler.",
    "l56": "Future sports venues in hot climates should pair passive desert architecture with solar-powered targeted cooling rather than relying on conventional enclosed arenas. Traditional Gulf courtyards and wind-catchers already cut felt heat by up to 10°C without electricity, providing shaded transit corridors for fans. Inside the stadium bowl, targeted recirculation lowers pitch temperatures by 16°C while consuming 40 percent less energy, 300 megawatt-hours instead of 500, when paired with solar generation. Although critics note that mega-venues still carry construction footprints, requiring modular post-event reuse turns temporary tournaments into durable community infrastructure. Therefore, the evidence shows that Doha can host fans safely while saving energy.",
    "extraWords": [
      {
        "word": "passive",
        "definition": "Working through the design itself, without machines or electricity.",
        "es": "pasivo"
      },
      {
        "word": "legacy",
        "definition": "Something valuable that lasts after an event is over.",
        "es": "legado"
      }
    ]
  }
};
