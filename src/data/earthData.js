// Scientific data aligned directly with Jihoo Noh's APES essay:
// "Earth's Internal Layers and the Chain Reaction of Human Disruption"
// Tone: 10th-11th grade clear, direct, formal, academic English.

export const EARTH_LAYERS = {
  crust: {
    id: 'crust',
    name: 'Crust (Continental & Oceanic)',
    shortName: 'Crust',
    classification: 'chemical',
    color: '#4f8360',
    volume: '~1% of Earth',
    thickness: '5–70 km',
    state: 'Solid Rock',
    composition: 'Silicate rocks (granite & basalt)',
    cameraOffset: [4.2, 2.5, 4.4],
    summary:
      'The crust is Earth\'s thin, hard outer layer. According to the U.S. Geological Survey, it makes up about 1 percent of Earth\'s volume. It has two main types: thicker continental crust (30–70 km) and thinner, denser oceanic crust (5–10 km).',
    process:
      'Weathering turns crustal rock into soil and forms underground aquifers. Because humans live directly on the upper crust, groundwater pumping and mining change this layer first.',
    systemLink:
      'Geosphere ↔ Biosphere & Hydrosphere: Soil filters rainwater, supports crops, and stores fresh groundwater in sand, gravel, and rock pores.',
  },
  lithosphere: {
    id: 'lithosphere',
    name: 'Lithosphere',
    shortName: 'Lithosphere',
    classification: 'mechanical',
    color: '#6b7280',
    volume: 'Crust + Uppermost Mantle',
    thickness: '50–150 km',
    state: 'Rigid Solid Shell',
    composition: 'Crust + rigid top mantle',
    cameraOffset: [4.3, 2.3, 4.2],
    summary:
      'Scientists classify the outer layers by physical behavior as well as chemistry. The lithosphere combines the crust and the rigid top section of the mantle into a hard outer shell.',
    process:
      'The lithosphere is broken into large tectonic plates that slide across the softer asthenosphere below. According to NOAA\'s National Ocean Service, plates move about 1.5 cm per year on average, and nearly 5 cm per year near California.',
    systemLink:
      'Plate interactions build continents, mountain ranges, volcanic islands, and ocean trenches that shape ocean currents and regional weather.',
  },
  asthenosphere: {
    id: 'asthenosphere',
    name: 'Asthenosphere',
    shortName: 'Asthenosphere',
    classification: 'mechanical',
    color: '#ea580c',
    volume: 'Upper Mantle Zone',
    thickness: '~100–350 km depth',
    state: 'Soft, Plastic Solid',
    composition: 'Hot, partially deformable rock',
    cameraOffset: [3.9, 1.8, 3.9],
    summary:
      'Directly beneath the lithosphere lies the asthenosphere, a hotter and softer part of the upper mantle. High pressure and heat allow this rock to bend and flow very slowly.',
    process:
      'Heat rising from the deep mantle moves rock inside the asthenosphere, carrying the rigid lithospheric tectonic plates above it.',
    systemLink:
      'Acts as the mechanical gliding layer that connects internal mantle heat flow to surface plate motion.',
  },
  mantle: {
    id: 'mantle',
    name: 'Mantle',
    shortName: 'Mantle',
    classification: 'chemical',
    color: '#c23616',
    volume: '~84% of Earth',
    thickness: '~2,900 km',
    state: 'Hot Solid Rock (Flows Slowly)',
    composition: 'Iron- and magnesium-rich silicates',
    cameraOffset: [3.6, 1.5, 3.8],
    summary:
      'According to the U.S. Geological Survey, the mantle accounts for about 84 percent of Earth\'s volume. It is a thick layer of hot rock between the crust and the outer core.',
    process:
      'Heat from the core warms deep mantle rock, causing it to expand and rise toward the lithosphere. Near the top, it cools, becomes denser, and sinks. This cycle is called convection currents.',
    systemLink:
      'Mantle convection currents drive plate tectonics, magma plumes (hotspots like Hawaii), and volcanism that releases carbon dioxide and ash into the atmosphere.',
  },
  outerCore: {
    id: 'outerCore',
    name: 'Outer Core',
    shortName: 'Outer Core',
    classification: 'chemical',
    color: '#f59e0b',
    volume: 'Part of 15% Core',
    thickness: '~2,200 km',
    state: 'Liquid Metal',
    composition: 'Molten iron and nickel',
    cameraOffset: [3.0, 1.1, 3.2],
    summary:
      'According to the U.S. Geological Survey, the outer core is a 2,200-kilometer-thick liquid layer made mostly of molten iron and nickel, plus radioactive elements that generate heat.',
    process:
      'According to NASA Science, Earth\'s rotation swirls the liquid iron and nickel in the outer core, generating electric currents and Earth\'s magnetic field.',
    systemLink:
      'Geosphere ↔ Atmosphere: The magnetic field shields Earth\'s atmosphere from solar winds, helping keep air and liquid water stable for life.',
  },
  innerCore: {
    id: 'innerCore',
    name: 'Inner Core',
    shortName: 'Inner Core',
    classification: 'chemical',
    color: '#fde047',
    volume: 'Center of 15% Core',
    thickness: '~1,250 km radius',
    state: 'Solid Metal',
    composition: 'Solid iron and nickel',
    cameraOffset: [2.4, 0.8, 2.6],
    summary:
      'According to the U.S. Geological Survey, the inner core measures around 1,250 kilometers in thickness. Even though temperatures are extreme, intense pressure keeps this iron-nickel center solid.',
    process:
      'Heat conducted outward from the inner core and radioactive decay inside the core power convection currents in the outer core and mantle.',
    systemLink:
      'Provides the primary internal heat source that keeps Earth\'s plate tectonics and magnetic field active.',
  },
};

export const TECTONIC_FEATURES = {
  divergent: {
    id: 'divergent',
    name: 'Divergent Boundary (Mid-Ocean Ridge)',
    kicker: 'Plate Boundary · Moving Apart',
    color: '#ff6b35',
    stats: [
      { label: 'Plate Motion', value: '← Pulling Apart →' },
      { label: 'Landforms', value: 'Ridges & Rift Valleys' },
    ],
    summary:
      'At divergent boundaries, two tectonic plates move away from each other. Rising magma fills the gap and cools into new oceanic crust.',
    process:
      'This process creates mid-ocean ridges, drives seafloor spreading, and forms rift valleys where continents pull apart.',
    systemLink:
      'Continuously renews the ocean floor and releases heat and minerals into deep-ocean ecosystems.',
  },
  convergent: {
    id: 'convergent',
    name: 'Convergent Boundary (Subduction & Mountains)',
    kicker: 'Plate Boundary · Colliding',
    color: '#ef4444',
    stats: [
      { label: 'Plate Motion', value: '→ Colliding ←' },
      { label: 'Examples', value: 'Japan, Andes, Himalayas' },
    ],
    summary:
      'At convergent boundaries, plates push toward each other. When a denser oceanic plate meets another plate, it subducts underneath and remelts into magma.',
    process:
      'Subduction forms deep ocean trenches, volcanic island arcs like Japan, and coastal mountain chains like the Andes. When two continental plates collide, the crust pushes upward to build ranges like the Himalayas.',
    systemLink:
      'Geosphere ↔ Atmosphere: Tall mountains like the Andes block moist ocean air and create dry rain shadow regions; volcanoes release CO₂ and ash.',
  },
  transform: {
    id: 'transform',
    name: 'Transform Fault Boundary',
    kicker: 'Plate Boundary · Sliding Past',
    color: '#facc15',
    stats: [
      { label: 'Plate Motion', value: '⇄ Sideways Shear' },
      { label: 'Speed (CA)', value: 'Up to ~5 cm / yr' },
    ],
    summary:
      'At transform fault boundaries, plates grind sideways past one another. Friction locks the rocks in place until stored stress breaks suddenly as an earthquake.',
    process:
      'According to NOAA\'s National Ocean Service, plates along the California coast move almost 5 cm per year. Together with convergent zones, these boundaries form the Ring of Fire around the Pacific Plate.',
    systemLink:
      'Sudden fault slip alters river paths, fractures bedrock, and creates seismic hazards for cities built on the upper crust.',
  },
  hotspot: {
    id: 'hotspot',
    name: 'Mantle Plume Hotspot (Hawaii)',
    kicker: 'Intraplate Volcanism',
    color: '#fb923c',
    stats: [
      { label: 'Heat Source', value: 'Deep Mantle Plume' },
      { label: 'Example', value: 'Hawaiian Islands' },
    ],
    summary:
      'Hotspots form inside a tectonic plate where a focused plume of hot magma rises from deep in the mantle and breaks through the crust.',
    process:
      'As the tectonic plate moves over the stationary plume, a chain of volcanic islands like Hawaii forms over millions of years.',
    systemLink:
      'Creates new volcanic land and fertile basaltic soils while emitting volcanic gases into the atmosphere.',
  },
  convection: {
    id: 'convection',
    name: 'Mantle Convection Currents',
    kicker: 'Internal Heat Engine',
    color: '#f97316',
    stats: [
      { label: 'Mechanism', value: 'Hot Rises, Cool Sinks' },
      { label: 'Avg Plate Rate', value: '~1.5 cm / yr (NOAA)' },
    ],
    summary:
      'Heat from the core warms rock deep in the mantle, making it expand and rise toward the lithosphere. Near the top, the rock cools, becomes denser, and sinks back down.',
    process:
      'This continuous cycle drags and pushes the rigid tectonic plates across the flexible asthenosphere.',
    systemLink:
      'Connects Earth\'s deep interior directly to surface landforms, earthquakes, volcanic activity, and global climate.',
  },
  magneticField: {
    id: 'magneticField',
    name: 'Earth\'s Magnetic Field (Geodynamo)',
    kicker: 'Outer Core Process',
    color: '#38bdf8',
    stats: [
      { label: 'Source', value: 'Rotating Liquid Outer Core' },
      { label: 'Function', value: 'Deflects Solar Wind' },
    ],
    summary:
      'According to NASA Science, Earth\'s rotation spins the liquid iron and nickel in the outer core, producing a protective magnetic field around the planet.',
    process:
      'Charged particles from the Sun (solar wind) are deflected around the magnetosphere instead of stripping away Earth\'s upper atmosphere.',
    systemLink:
      'Directly links the liquid outer core to the survival of Earth\'s atmosphere and biosphere.',
  },
};

export const IMPACT_FEATURES = {
  subsidence: {
    id: 'subsidence',
    name: 'Groundwater Over-Extraction & Land Subsidence',
    kicker: 'Human Impact #1 · Upper Crust',
    color: '#38bdf8',
    stats: [
      { label: 'U.S. Area Affected', value: '>17,000 sq mi (USGS)' },
      { label: 'San Joaquin Drop', value: 'Up to 10 ft' },
    ],
    summary:
      'Humans pump large volumes of groundwater from sand, gravel, and rock aquifers for homes, cities, and farms. When pumping exceeds rainfall recharge, pore water pressure drops and the weight of the ground permanently compresses the sediment.',
    chain: [
      'Human Activity: Heavy groundwater pumping for irrigation and cities.',
      'Environmental Change: Aquifer pore pressure falls; sediment compacts permanently.',
      'Consequences: Ground sinks (over 1 ft/yr in parts of California), damaging buildings, canals, and pipes, worsening urban flooding in Tokyo, Houston, and Mexico City, and permanently destroying aquifer storage.',
    ],
    solution:
      'According to the U.S. Geological Survey, pumping limits and managed aquifer recharge in California\'s Coachella Valley stabilized groundwater levels after 2010 and slowed or stopped land subsidence across most of the valley.',
  },
  mining: {
    id: 'mining',
    name: 'Mining, Erosion & Acid Mine Drainage (AMD)',
    kicker: 'Human Impact #2 · Upper Crust',
    color: '#f97316',
    stats: [
      { label: 'Abandoned Mines', value: '>560,000 U.S. sites (EPA)' },
      { label: 'PA Streams Impacted', value: '3,000 miles' },
    ],
    summary:
      'Surface mining strips away topsoil and upper rock, while deep mining digs tunnels through bedrock (~800 subsidence cave-ins per year). Both expose buried sulfur-containing rock to air and water.',
    chain: [
      'Human Activity: Surface and deep mining for metals and coal (phones, batteries, cars, buildings).',
      'Environmental Change: Topsoil erosion sends heavy sediment into watersheds; water reacts with sulfur rock to form sulfuric acid and leach toxic heavy metals (EPA).',
      'Consequences: Sediment blocks underwater plant photosynthesis; low pH kills fish and invertebrates; habitat fragmentation threatens specialist and slow-reproducing K-selected species, lowering biodiversity and ecosystem resilience.',
    ],
    solution:
      'According to the U.S. Environmental Protection Agency, mine reclamation (refilling pits, restoring topsoil, planting native vegetation) and limestone neutralization in Pennsylvania\'s Bennett Branch watershed reduced stream acidity by 27 to 40 percent and restored over 800 acres of habitat. Metal and electronics recycling reduces demand for new mines.',
  },
  aquiferRecharge: {
    id: 'aquiferRecharge',
    name: 'Managed Aquifer Recharge (MAR)',
    kicker: 'Solution #1 · Water Management',
    color: '#4ade80',
    stats: [
      { label: 'Case Study', value: 'Coachella Valley, CA' },
      { label: 'Outcome (USGS)', value: 'Subsidence Halted/Slowed' },
    ],
    summary:
      'Water agencies restrict over-pumping and direct extra surface water or purified rainwater back into underground aquifers during wet periods.',
    chain: [
      'Action: Recharge basins and injection wells refill pores in the upper crust.',
      'Mechanism: Restored water pressure supports the weight of overlying rock and soil.',
      'Result: Stops permanent sediment compression, protects canals and city foundations, and preserves clean groundwater supplies.',
    ],
    solution:
      'Works best when paired with metered extraction limits so pumping stays balanced with natural rainfall recharge.',
  },
  reclamation: {
    id: 'reclamation',
    name: 'Mine Reclamation, Limestone & Recycling',
    kicker: 'Solution #2 · Land & Watershed Recovery',
    color: '#22c55e',
    stats: [
      { label: 'Acid Reduction (EPA)', value: '27–40% in Bennett Branch' },
      { label: 'Habitat Restored', value: '>800 acres' },
    ],
    summary:
      'Strict reclamation laws require companies and agencies to refill mine pits, rebuild topsoil, plant native species, and treat acid runoff with alkaline limestone.',
    chain: [
      'Action: Refill open pits, stabilize soil with native roots, and route runoff through limestone beds.',
      'Mechanism: Native plants halt erosion; alkaline limestone neutralizes sulfuric acid and raises stream pH.',
      'Result: Stream water clears for underwater photosynthesis, fish and invertebrates return, and metal/e-waste recycling prevents new crustal damage.',
    ],
    solution:
      'Combining reclamation with electronics and metal recycling protects undamaged crust and intact wildlife habitats.',
  },
};

export const TOUR_STEPS = [
  {
    id: 'overview',
    scene: 'earth',
    title: '1. Earth\'s Internal Structure',
    description:
      'Earth is not a solid, unchanging block of rock. According to the USGS, its volume is divided into the crust (1%), mantle (84%), and iron-nickel core (15%). Drag to rotate, or use the Cutaway selector to look inside.',
    state: { cutaway: 'quarter', explode: 0, classification: 'chemical', convection: true, tectonics: true, magnetic: false, focus: null },
    camera: { pos: [6.4, 3.6, 6.6], target: [0, 0, 0] },
  },
  {
    id: 'exploded',
    scene: 'earth',
    title: '2. Disassembled Chemical & Mechanical Layers',
    description:
      'Separating the shells reveals how composition (crust, mantle, outer core, inner core) pairs with behavior: the rigid lithosphere (tectonic plates) rests on the softer, slowly moving asthenosphere.',
    state: { cutaway: 'quarter', explode: 88, classification: 'mechanical', convection: false, tectonics: false, magnetic: false, focus: 'lithosphere' },
    camera: { pos: [-1.8, 3.3, 11.4], target: [0, 0, 0] },
  },
  {
    id: 'convection-tectonics',
    scene: 'earth',
    title: '3. Mantle Convection & Plate Boundaries',
    description:
      'Core heat makes deep mantle rock rise, cool near the lithosphere, and sink. These convection currents move plates (~1.5 cm/yr average, NOAA), driving mid-ocean ridges, subduction zones, transform earthquakes, and hotspots.',
    state: { cutaway: 'quarter', explode: 0, classification: 'chemical', convection: true, tectonics: true, magnetic: false, focus: 'convergent' },
    camera: { pos: [4.6, 3.4, 4.9], target: [0.6, 0.7, 0.5] },
  },
  {
    id: 'magnetic',
    scene: 'earth',
    title: '4. Liquid Outer Core & Magnetic Field',
    description:
      'According to NASA Science, Earth\'s rotation moves liquid iron and nickel in the 2,200 km outer core. This generates a magnetic field that blocks solar wind and protects Earth\'s atmosphere.',
    state: { cutaway: 'quarter', explode: 0, classification: 'chemical', convection: false, tectonics: false, magnetic: true, focus: 'outerCore' },
    camera: { pos: [9.4, 4.4, 10.6], target: [0, 0, 0] },
  },
  {
    id: 'human-disruption',
    scene: 'impact',
    title: '5. Chain Reaction of Human Disruption',
    description:
      'Humans cannot alter the core or mantle, but we directly disrupt the upper crust. Over-pumping groundwater compresses aquifers and causes permanent land subsidence, while mining triggers erosion, acid mine drainage, and habitat fragmentation.',
    state: { pumping: 85, mining: 85, recharge: false, reclamation: false, recycling: false, focus: 'mining' },
    camera: { pos: [9.8, 6.8, 11.4], target: [0, 0.2, 0] },
  },
  {
    id: 'solutions',
    scene: 'impact',
    title: '6. Engineering & Policy Solutions',
    description:
      'Managed aquifer recharge (Coachella Valley, USGS) stabilizes groundwater pressure and stops subsidence. Mine reclamation, limestone neutralization (Bennett Branch, 27–40% less acid, EPA), and metal recycling restore watersheds and habitats.',
    state: { pumping: 35, mining: 30, recharge: true, reclamation: true, recycling: true, focus: 'reclamation' },
    camera: { pos: [9.2, 6.5, 11.2], target: [0, 0.2, 0] },
  },
];

export const MLA_SOURCES = [
  '"Abandoned Mine Drainage." U.S. Environmental Protection Agency, 14 July 2026, https://www.epa.gov/nps/abandoned-mine-drainage.',
  '"Aquifer Compaction and Land Subsidence." U.S. Geological Survey, 8 Aug. 2022, https://www.usgs.gov/media/images/aquifer-compaction-and-land-subsidence.',
  '"Facts About Earth." NASA Science, 5 Dec. 2025, https://science.nasa.gov/earth/facts/.',
  '"Groundwater Pumping." U.S. Geological Survey, https://www.usgs.gov/centers/land-subsidence-in-california/science/science-topics/groundwater-pumping.',
  '"Inside the Earth." U.S. Geological Survey, 11 July 2025, https://pubs.usgs.gov/gip/dynamic/inside.html.',
  '"Land Subsidence Caused by Ground Water Withdrawal in Urban Areas." U.S. Geological Survey, https://www.usgs.gov/publications/land-subsidence-caused-ground-water-withdrawal-urban-areas.',
  '"Mitigating Land Subsidence in the Coachella Valley, California, USA." U.S. Geological Survey, 22 Apr. 2020, https://www.usgs.gov/publications/mitigating-land-subsidence-coachella-valley-california-usa-emerging-success-story.',
  '"Reclaiming Abandoned Mine Lands Reduces Impact of Acid Mine Drainage." U.S. Environmental Protection Agency, May 2016, https://www.epa.gov/sites/default/files/2016-05/documents/pa_bennett_508_0.pdf.',
  '"The Interior of the Earth." U.S. Geological Survey, 14 Jan. 2011, https://pubs.usgs.gov/gip/interior/.',
  '"What Is Tectonic Shift?" NOAA\'s National Ocean Service, 23 Sept. 2026, https://oceanservice.noaa.gov/facts/tectonics.html.',
];
