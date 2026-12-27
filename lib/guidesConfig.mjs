/**
 * Registry of SEO cycling guides for Glasgow Cycling Map.
 *
 * Each guide pairs local cycling info & FAQs with a data query (`dataKind`)
 * rendered server-side from Glasgow City Council Open Data, GlasgowGIS,
 * Sustrans NCN, Cyclehoop, and OpenStreetMap snapshots.
 */

export const GUIDES = [
  // Routes & Infrastructure
  {
    slug: 'glasgow-cycle-networks-explained',
    category: 'routes-network',
    eyebrow: 'Network Guide',
    title: 'Glasgow Cycle Networks Explained: Official Routes, NCN, City Ways & Core Paths',
    shortTitle: 'Cycle Networks Explained',
    metaTitle: 'Glasgow Cycle Networks Explained | Official Routes, NCN, City Ways & Core Paths',
    metaDescription:
      'What is the difference between Glasgow\'s Official Cycle Routes, National Cycle Network (NCN), Named City Ways, and Core Paths? Where the data comes from and what to expect on each.',
    lead: 'The map lists four separate cycle route networks at the top of the sidebar because each one answers a different question - from whether a lane is kerb-separated to where a long-distance trail or park shortcut goes. Here is how they differ, where the data comes from, and what you can expect when riding each one.',
    mapCta: {
      label: 'Compare all four cycle networks on the map',
      href: '/?layers=gcc-cycle-routes,sustrans-ncn,city-ways,core-paths,landmarks&lat=55.8627&lng=-4.2588&z=12.6',
    },
    dataKind: 'cycle-networks',
    unitLabel: 'networks',
    tableTitle: 'The Four Cycle Networks Compared',
    tableSubtitle:
      'Side-by-side summary of the first four layers under Routes & Network, with live counts from the map snapshots.',
    sections: [
      {
        heading: 'Why there are four overlapping route layers',
        paragraphs: [
          'If you switch all four layers on at once, you will notice lines stacking on top of each other along places like the River Clyde, Victoria Road, and the Forth & Clyde Canal. That is not a duplicate-data bug - each dataset is maintained by a different organisation for a different purpose.',
          'Roughly speaking, Official Cycle Routes tells you what kind of cycling infrastructure is physically built on each stretch of street; the National Cycle Network (NCN) shows signposted long-distance trails linking Glasgow to other towns; Named City Ways & Quietways groups local streets and paths into continuous named corridors; and Glasgow Core Paths maps the wider statutory network of public walking and cycling paths through parks and green spaces.',
        ],
      },
      {
        heading: '1. Official Cycle Routes (Glasgow City Council)',
        paragraphs: [
          'Data source: Glasgow City Council Open Data (Cycling_Routes_Open, published under the Open Government Licence v3.0). It is switched on by default because it is the most detailed guide to day-to-day cycling infrastructure quality inside the city.',
          'What to expect: Every segment is classified using Scotland\'s Cycling by Design 2021 framework into four colour-coded tiers - Segregated (kerb-protected tracks like the South City Way), Traffic-free (shared off-road paths and footways), On-road (painted cycle lanes), and Mixed (signed mixed-traffic streets). You can filter these individually in the sidebar or toggle "Segregated & traffic-free only" to hide painted lanes and busy roads.',
          'Limitations to keep in mind: Because this is a Glasgow City Council asset register, it stops at the council boundary (so neighbouring East Dunbartonshire, Renfrewshire, and Lanarkshire routes are not included) and can occasionally lag a few months behind brand-new schemes or temporary roadworks.',
        ],
        mapLink: {
          label: 'View Official Cycle Routes on the map',
          href: '/?layers=gcc-cycle-routes,landmarks&lat=55.8627&lng=-4.2588&z=13',
        },
      },
      {
        heading: '2. National Cycle Network (NCN)',
        paragraphs: [
          'Data source: Walk Wheel Cycle Trust (formerly Sustrans), via the National Cycle Network Open Data feed. Five numbered NCN routes pass through Greater Glasgow: NCN 7, 74, 75, 754, and 756.',
          'What to expect: Long-distance, blue-and-red signposted routes built for getting across the city and out toward Loch Lomond, Ayrshire, Edinburgh, Lanarkshire, and Falkirk. Through Glasgow, most of the mileage is traffic-free along the River Clyde (NCN 75), the Forth & Clyde Canal towpath (NCN 754), and old railway paths (NCN 7), usually on asphalt or firm compacted gravel.',
          'Limitations to keep in mind: NCN routes are not 100% traffic-free - short linking sections drop onto quieter streets or painted lanes, and outer canal and railway stretches often have no street lighting. Click any NCN segment on the map to check whether it is traffic-free, surfaced, or lit.',
        ],
        mapLink: {
          label: 'View National Cycle Network routes on the map',
          href: '/?layers=sustrans-ncn,landmarks&lat=55.8627&lng=-4.2588&z=12.2',
        },
      },
      {
        heading: '3. Named City Ways & Quietways',
        paragraphs: [
          'Data source: OpenStreetMap Local Cycle Network (network=lcn) route relations, maintained by local volunteer mappers under the Open Database Licence (ODbL).',
          'What to expect: Continuous, end-to-end named routes - such as the South City Way, West City Way, East City Way, Kelvin Cycleway, Bears Way, and Garscadden Way - rather than disconnected street segments. Because it comes from OpenStreetMap, it continues smoothly across council boundaries into surrounding towns and tends to reflect new links quickly.',
          'Limitations to keep in mind: A single named route can vary wildly in standard from one mile to the next. One stretch might be a wide kerb-separated track while the next drops onto a painted lane or quiet residential backstreet. Keep Official Cycle Routes switched on underneath to see how protected each section actually is.',
        ],
        mapLink: {
          label: 'View Named City Ways & Quietways on the map',
          href: '/?layers=city-ways,gcc-cycle-routes,landmarks&lat=55.8627&lng=-4.2588&z=12.6',
        },
      },
      {
        heading: '4. Glasgow Core Paths',
        paragraphs: [
          'Data source: GlasgowGIS / Glasgow City Council Core Paths Review dataset (Open Government Licence v3.0), designated under the Land Reform (Scotland) Act 2003. It is switched off by default so the map stays readable.',
          'What to expect: Scotland\'s statutory network of public multi-use paths for walking, wheeling, and cycling - threading through parks, riverbanks, woodlands, estates, and local cut-throughs that do not appear on dedicated cycle maps. They are brilliant for finding traffic-free park links and quieter shortcuts.',
          'Limitations to keep in mind: Core Paths are not dedicated cycleways. You are sharing with pedestrians, families, and dog walkers, and standards range from wide tarmacked park avenues to narrow, gravelly, unlit, or gated tracks. Where surveyed by the council, clicking a Core Path shows its width, paving, lighting, whether it is gated, and whether it is rated wide enough for cycles.',
        ],
        mapLink: {
          label: 'View Glasgow Core Paths on the map',
          href: '/?layers=core-paths,landmarks&lat=55.8627&lng=-4.2588&z=12.8',
        },
      },
      {
        heading: 'Which layers should you use?',
        paragraphs: [
          'For everyday commuting and staying off busy roads, start with Official Cycle Routes plus Named City Ways, and switch on "Segregated & traffic-free only" if you want to avoid painted lanes. For longer weekend rides out of town, add National Cycle Network (NCN). If you are exploring parks, looking for a local cut-through, or riding a hybrid or gravel bike, toggle on Glasgow Core Paths too.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Why do routes from different networks overlap on the same street or path?',
        answer:
          'Because a single physical path can belong to more than one network at once. For example, a stretch of the Clyde path is simultaneously a council Shared Path (Official Cycle Routes), part of NCN 75 (National Cycle Network), and a Glasgow Core Path. Each layer adds different details like separation type, route number, or surface survey notes.',
      },
      {
        question: 'Which network is best if I want to stay completely away from car traffic?',
        answer:
          'Turn on Official Cycle Routes and enable "Segregated & traffic-free only" at the top of the sidebar - that hides painted on-road lanes and mixed-traffic streets. The National Cycle Network (NCN) is also mostly traffic-free along the Clyde and Forth & Clyde Canal, though check individual segments for short on-road links.',
      },
      {
        question: 'Are Glasgow Core Paths suitable for road bikes?',
        answer:
          'Some are wide tarmac park paths that are fine on any bike, while others are narrow, unpaved gravel, or have gates and steps. Click any Core Path on the map to check its surface, width, and whether it is gated before riding it on skinny tyres.',
      },
      {
        question: 'Why do Named City Ways and NCN continue outside Glasgow when Official Cycle Routes stops?',
        answer:
          'Official Cycle Routes and Glasgow Core Paths come from Glasgow City Council\'s own GIS datasets, so they only cover the Glasgow City Council boundary. Named City Ways (OpenStreetMap) and National Cycle Network (Sustrans) cover the wider Greater Glasgow region across neighbouring councils.',
      },
    ],
    relatedSlugs: ['city-ways-quietways', 'national-cycle-network', 'winter-gritted-cycleways'],
  },
  {
    slug: 'city-ways-quietways',
    category: 'routes-network',
    eyebrow: 'Routes Guide',
    title: 'Glasgow City Ways & Named Cycle Routes',
    shortTitle: 'City Ways & Quietways',
    metaTitle: 'Glasgow City Ways & Cycle Routes | South, West & East City Ways',
    metaDescription:
      'List of named cycle routes in Glasgow including the South City Way, West City Way, Kelvin Cycleway, Garscadden Way, and Strathkelvin Railway Path.',
    lead: 'Glasgow has a handful of named City Ways and local cycle routes linking the Southside, West End, East End, and northern suburbs into town. Here is the full list with map links.',
    mapCta: {
      label: 'View City Ways & Official Cycle Routes on the map',
      href: '/?layers=gcc-cycle-routes,city-ways,landmarks&lat=55.8627&lng=-4.2588&z=13',
    },
    dataKind: 'city-ways',
    unitLabel: 'routes',
    tableTitle: 'Named Glasgow City Ways & Local Cycle Routes',
    tableSubtitle:
      'Local Cycle Network routes mapped across Greater Glasgow, sorted alphabetically.',
    sections: [
      {
        heading: 'How the City Ways work',
        paragraphs: [
          'The City Ways are Glasgow City Council\'s main segregated cycle routes and quieter backstreet links. The South City Way along Victoria Road and Pollokshaws Road is the most complete - it gives you a kerb-separated two-way cycle track most of the way from Queen\'s Park to the Clyde and city centre.',
          'On the west and north sides, the West City Way, Kelvin Cycleway, and Garscadden Way link Finnieston, Kelvingrove, Partick, and Clydebank. Heading east and north-east, the East City Way and Strathkelvin Railway Path give you mostly traffic-free riding toward the East End and Kirkintilloch.',
        ],
      },
      {
        heading: 'Filtering out on-road painted lanes',
        paragraphs: [
          'Not every named route is separated from traffic the whole way - some sections drop back onto painted lanes or quieter side streets. On the map, switch on "Segregated & traffic-free only" at the top of the sidebar to hide on-road and mixed-traffic stretches.',
        ],
        mapLink: {
          label: 'Open Official Cycle Routes on the map',
          href: '/?layers=gcc-cycle-routes,city-ways&lat=55.855&lng=-4.26&z=13.2',
        },
      },
    ],
    faqs: [
      {
        question: 'Which Glasgow City Way is the most segregated?',
        answer:
          'The South City Way (from Queen\'s Park down Victoria Road into town) has kerb-separated cycle track along most of its length, so it is usually the easiest one if you want to stay off busy roads.',
      },
      {
        question: 'Can I hide painted on-road lanes on the map?',
        answer:
          'Yes. Open the Layers sidebar and turn on "Segregated & traffic-free only", or untick On-road and Mixed under Official Cycle Routes.',
      },
    ],
    relatedSlugs: ['glasgow-cycle-networks-explained', 'national-cycle-network', 'southside-south-city-way'],
  },
  {
    slug: 'national-cycle-network',
    category: 'routes-network',
    eyebrow: 'Long-Distance & Traffic-Free',
    title: 'National Cycle Network (NCN) Routes in Glasgow',
    shortTitle: 'National Cycle Network',
    metaTitle: 'National Cycle Network Glasgow | NCN 7, 75, 754 & 756 Map',
    metaDescription:
      'Sustrans National Cycle Network routes through Greater Glasgow - NCN 7 (Loch Lomond & Ayrshire), NCN 75 (Clyde & Edinburgh), NCN 754 (Forth & Clyde Canal), and NCN 756.',
    lead: 'Five National Cycle Network routes run through Greater Glasgow, mostly following the River Clyde, the Forth & Clyde Canal, and old railway paths out toward Loch Lomond, Ayrshire, and Edinburgh.',
    mapCta: {
      label: 'View all NCN routes on the map',
      href: '/?layers=sustrans-ncn,gcc-cycle-routes,landmarks&lat=55.8627&lng=-4.2588&z=12.2',
    },
    dataKind: 'sustrans-ncn',
    unitLabel: 'NCN routes',
    tableTitle: 'National Cycle Network Routes Through Greater Glasgow',
    tableSubtitle:
      'Summarised from Sustrans National Cycle Network Open Data within Greater Glasgow.',
    sections: [
      {
        heading: 'The main traffic-free NCN routes',
        paragraphs: [
          'NCN 75 runs right along the Clyde past Glasgow Green, the city centre, the SEC / OVO Hydro, and Riverside Museum before heading west toward Dumbarton and east toward Uddingston and Edinburgh.',
          'NCN 754 sticks to the flat Forth & Clyde Canal towpath from Port Dundas and Stockingfield Bridge west toward Bowling and east toward Kirkintilloch and Falkirk. NCN 7 goes south-west through Bellahouston and Paisley toward Ayrshire, and north-west toward Loch Lomond.',
        ],
      },
      {
        heading: 'Surfaces and lighting',
        paragraphs: [
          'Most of NCN 75 and the central canal towpath are tarmac or decent sealed gravel, fine on a commuter, hybrid, or road bike. Plenty of the canal path outside the inner city has no street lighting though, so take proper lights if you are riding after dark.',
        ],
        mapLink: {
          label: 'View NCN routes with Drinking Water & Repair Stands',
          href: '/?layers=sustrans-ncn,repair-stations,drinking-water&lat=55.8627&lng=-4.2588&z=12.5',
        },
      },
    ],
    faqs: [
      {
        question: 'Which NCN route goes from Glasgow to Loch Lomond?',
        answer:
          'NCN 7 goes from Glasgow through Clydebank and Dumbarton to Balloch at the south end of Loch Lomond, mostly on canal towpath and old railway path.',
      },
      {
        question: 'Are Glasgow\'s NCN routes all traffic-free?',
        answer:
          'Big stretches along the Clyde and Forth & Clyde Canal are traffic-free, but some linking bits go onto quiet streets or painted lanes. Click any NCN segment on the map to see if it is traffic-free, surfaced, or lit.',
      },
    ],
    relatedSlugs: ['glasgow-cycle-networks-explained', 'city-ways-quietways', 'west-end-kelvingrove-cycling'],
  },
  {
    slug: 'winter-gritted-cycleways',
    category: 'routes-network',
    eyebrow: 'Winter Riding',
    title: 'Winter Gritted Cycleways in Glasgow',
    shortTitle: 'Winter Gritted Cycleways',
    metaTitle: 'Winter Gritted Cycleways in Glasgow | De-Iced Cycle Routes Map',
    metaDescription:
      'Which Glasgow cycleways get priority Multihog winter gritting from Glasgow City Council, including South City Way, Clyde paths, and West City Way.',
    lead: 'When it freezes, Glasgow City Council runs smaller Multihog gritters along a priority list of segregated cycleways and commuter paths. Here are the routes on the gritting list.',
    mapCta: {
      label: 'View Winter Gritted Cycleways on the map',
      href: '/?layers=gritted-cycleways,gcc-cycle-routes,landmarks&lat=55.8627&lng=-4.2588&z=13',
    },
    dataKind: 'gritted-cycleways',
    unitLabel: 'corridors',
    tableTitle: 'Priority Winter Gritted Cycleways',
    tableSubtitle:
      'Grouped from Glasgow City Council Land & Environmental Services winter gritting data, sorted by treated length.',
    sections: [
      {
        heading: 'How cycleway gritting works in Glasgow',
        paragraphs: [
          'Normal road gritters cannot fit on kerb-separated cycle tracks or narrow riverside paths, so the council uses smaller Multihog tractors on priority routes - including the South City Way (Victoria Road & Pollokshaws Road), Sauchiehall Street, Waterloo Street, West City Way, and stretches of the Clyde paths.',
          'They are treated in priority order during cold snaps, so if you are out early in the morning still watch out for black ice on bridges, shaded canal bits, and side streets.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Are all Glasgow cycle lanes gritted in winter?',
        answer:
          'No. Only the priority cycleways shown on the map get dedicated Multihog de-icing. Painted on-road lanes depend on normal road gritting, and most park paths and canal towpaths are not gritted at all.',
      },
      {
        question: 'How do I check if my commute is on a gritted route?',
        answer:
          'Open the map and turn on "Winter Gritted Cycleways" under Routes & Network - treated routes show up as dashed light-blue lines.',
      },
    ],
    relatedSlugs: ['city-ways-quietways', 'southside-south-city-way', 'city-centre-cycling'],
  },
  {
    slug: 'bike-hangars-shelters',
    category: 'routes-network',
    eyebrow: 'Bike Parking',
    title: 'Bike Hangars, Cyclehoop Trips & Public Bike Racks in Glasgow',
    shortTitle: 'Bike Hangars & Parking',
    metaTitle: 'Glasgow Bike Hangars & Public Bike Racks | Cyclehoop Trips & Residential Storage',
    metaDescription:
      'Find Cyclehoop Trips short-stay pay-as-you-go bike hangars, residential rental hangars, and free public Sheffield stands across Glasgow.',
    lead: 'Looking for locked or sheltered bike parking in town? Here are Glasgow\'s city centre Cyclehoop Trips short-stay hangars and enclosed council shelters (unlocked via app), plus how they differ from residential rental hangars and free street racks.',
    mapCta: {
      label: 'View Bike Hangars & Racks on the map',
      href: '/?layers=bike-hangars,bike-parking&lat=55.8611&lng=-4.2545&z=14.2',
    },
    dataKind: 'bike-hangars',
    unitLabel: 'city centre hangars',
    tableTitle: 'City Centre Bike Hangars (Cyclehoop Trips & GCC)',
    tableSubtitle:
      'App-unlocked short-stay Cyclehoop Trips hangars and city centre council hangars, sorted by distance from George Square.',
    sections: [
      {
        heading: 'City centre short-stay hangars (Cyclehoop / Hooplr Trips)',
        paragraphs: [
          'Glasgow City Council and Cyclehoop operate enclosed bike hangars across the city centre (each holding up to 6 bikes, plus dedicated cargo bike units). Unlike residential street hangars, these are short-stay pay-as-you-go units ("Cyclehoop / Hooplr Trips") unlocked with a smartphone app — not free open shelters.',
          'They are handy if you are working in town, going to a gig or the cinema, or leaving an e-bike for a few hours and do not want to leave it out on an open street rack.',
        ],
      },
      {
        heading: 'Residential bike hangars (annual rental) vs free public racks',
        paragraphs: [
          'For overnight tenement storage, Glasgow also runs a residential Bikehangar scheme (Hooplr Home) where residents rent a dedicated space for an annual permit fee. For quick free stops anywhere in the city, turn on "Public Bike Racks & Stands" to see over 1,000 free Sheffield stands and racks mapped on OpenStreetMap.',
        ],
        mapLink: {
          label: 'Show all Public Bike Racks & Stands on the map',
          href: '/?layers=bike-parking,bike-hangars&lat=55.8611&lng=-4.2545&z=14.5',
        },
      },
    ],
    faqs: [
      {
        question: 'How do I use a city centre Cyclehoop Trips bike hangar?',
        answer:
          'Install the Cyclehoop / Hooplr app, set up an account, and book a short-stay space in one of the city centre hangars. The app unlocks the unit via Bluetooth when you arrive.',
      },
      {
        question: 'Are the city centre cycle hangars free?',
        answer:
          'No — the enclosed city centre Cyclehoop Trips hangars are pay-as-you-go via app, and residential hangars require an annual rental permit. For free bike parking, use the "Public Bike Racks & Stands" layer.',
      },
    ],
    relatedSlugs: ['city-centre-cycling', 'rail-subway-bike-parking', 'repair-stands-bike-shops'],
  },
  {
    slug: 'rail-subway-bike-parking',
    category: 'routes-network',
    eyebrow: 'Bike & Rail',
    title: 'Cycling with ScotRail & Glasgow Subway',
    shortTitle: 'Rail & Subway Bike Parking',
    metaTitle: 'Glasgow Rail & Subway Bike Parking | ScotRail & SPT Cycling Guide',
    metaDescription:
      'Bike parking at Greater Glasgow ScotRail and SPT Subway stations, plus the rules for taking bikes on trains and folding bikes on the Subway.',
    lead: 'Mixing the bike with the train or Subway saves a lot of time across Greater Glasgow. Below are the 15 Subway stations and key ScotRail stations with mapped bike racks nearby.',
    mapCta: {
      label: 'View Rail & Subway stations with Bike Parking on the map',
      href: '/?layers=rail-stations,subway-stations,bike-parking&lat=55.8627&lng=-4.2588&z=12.8',
    },
    dataKind: 'rail-subway',
    unitLabel: 'stations',
    tableTitle: 'Glasgow Subway & Key ScotRail Stations with Bike Parking',
    tableSubtitle:
      'Stations matched with OpenStreetMap bike racks within 150m, sorted by mapped spaces.',
    sections: [
      {
        heading: 'Glasgow Subway bike rules',
        paragraphs: [
          'You cannot take a full-size bike on the Glasgow Subway. Only folding bikes (folded up before you go through the gates) are allowed on the trains. Most of the 15 stations - including Partick, Hillhead, Kelvinbridge, Buchanan Street, St Enoch, and Shields Road - have bike racks right outside though.',
        ],
      },
      {
        heading: 'Taking a bike on ScotRail trains',
        paragraphs: [
          'ScotRail lets you take bikes for free on local Greater Glasgow trains (Argyle Line, North Clyde Line, Cathcart Circle, Paisley Canal Line, etc.) without booking, though spaces fill up fast at rush hour. For long-distance routes (like the West Highland Line, Highland Main Line, Aberdeen, or Inverness), you need to book a free bike space in advance.',
          'Bigger stations like Glasgow Central, Queen Street, and Partick have covered bike racks if you would rather lock up at the station.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can I take a normal bike on the Glasgow Subway?',
        answer:
          'No. SPT only allows folding bikes on the Subway. For a normal bike, lock it outside the station or take a local ScotRail train instead.',
      },
      {
        question: 'Do I need to book a bike space on local Glasgow ScotRail trains?',
        answer:
          'Not on local Greater Glasgow commuter trains - spaces are free and first-come, first-served. You only need a free reservation on Inter7City and rural long-distance services.',
      },
    ],
    relatedSlugs: ['bike-hangars-shelters', 'city-centre-cycling', 'west-end-kelvingrove-cycling'],
  },
  {
    slug: 'repair-stands-bike-shops',
    category: 'routes-network',
    eyebrow: 'Repairs & Pumps',
    title: 'Public Bike Repair Stands & Bike Shops in Glasgow',
    shortTitle: 'Repair Stands & Bike Shops',
    metaTitle: 'Public Bike Repair Stands, Pumps & Bike Shops in Glasgow',
    metaDescription:
      'List of free public bike repair stands, pumps, and local bike shops across Greater Glasgow, with map links.',
    lead: 'Got a puncture or need to pump up your tyres? Here are the free public bike repair stands mapped across Greater Glasgow on OpenStreetMap, plus a link to local bike shops.',
    mapCta: {
      label: 'View Repair Stands & Bike Shops on the map',
      href: '/?layers=repair-stations,bike-shops,landmarks&lat=55.8627&lng=-4.2588&z=12.8',
    },
    dataKind: 'repair-stands',
    unitLabel: 'repair stands',
    tableTitle: 'Free Public Bike Repair Stands & Pumps in Glasgow',
    tableSubtitle:
      'Mapped from OpenStreetMap across Greater Glasgow, sorted by distance from George Square.',
    sections: [
      {
        heading: 'What you get at a public repair stand',
        paragraphs: [
          'Public stands around Glasgow (mostly outside universities, parks, stations, and along main cycle routes) usually have a frame hanger, basic tethered hex keys and tyre levers, and a manual pump that fits Presta and Schrader valves.',
          'Public pumps do take a beating and sometimes have broken heads or missing bits, so it is still worth carrying a spare tube and mini-pump if you are heading out along the Clyde or the canal.',
        ],
      },
      {
        heading: 'Local bike shops & workshops',
        paragraphs: [
          'For anything bigger, there are over 30 local bike shops and community workshops across town, the West End, Southside, and East End. Turn on "Bike Shops & Workshops" on the map to see opening hours, phone numbers, and websites.',
        ],
        mapLink: {
          label: 'View all Bike Shops & Workshops on the map',
          href: '/?layers=bike-shops,landmarks&lat=55.8627&lng=-4.2588&z=12.8',
        },
      },
    ],
    faqs: [
      {
        question: 'Are public bike repair stands in Glasgow free to use?',
        answer:
          'Yes - all the public repair stands and pumps on the map are free, and most are accessible 24/7 outside stations, campuses, and parks.',
      },
      {
        question: 'How can I find the closest repair stand or bike shop to me?',
        answer:
          'Open the map and tap the crosshair ("Show my location") button next to the search bar. A card will pop up with your nearest repair stand, bike shop, and bike parking.',
      },
    ],
    relatedSlugs: ['national-cycle-network', 'bike-hangars-shelters', 'west-end-kelvingrove-cycling'],
  },

  // Leisure & Popular Areas
  {
    slug: 'glasgow-mural-trail-by-bike',
    category: 'leisure-destinations',
    eyebrow: 'Leisure Ride',
    title: 'Glasgow Mural Trail by Bike',
    shortTitle: 'Glasgow Mural Trail',
    metaTitle: 'Glasgow Mural Trail by Bike | All 27 Stops & Interactive Map',
    metaDescription:
      'All 27 stops on the Glasgow City Centre Mural Trail, from Strathclyde University and High Street to the Clyde and West End, with map links.',
    lead: 'The Glasgow City Centre Mural Trail is an easy couple of hours by bike. Here are all 27 stops in order, mostly clustered around High Street, Merchant City, and the Clyde.',
    mapCta: {
      label: 'Open the Mural Trail on the map',
      href: '/?layers=mural-trail,gcc-cycle-routes,bike-parking&lat=55.8595&lng=-4.2495&z=14.2',
    },
    dataKind: 'mural-trail',
    unitLabel: 'murals',
    tableTitle: 'Glasgow City Centre Mural Trail Stops',
    tableSubtitle:
      'All stops from the GlasgowGIS City Centre Mural Trail dataset, in trail order.',
    sections: [
      {
        heading: 'Tips for riding the Mural Trail',
        paragraphs: [
          'Most of the murals are within about 3 km of each other between High Street, Merchant City, the Clyde, and Charing Cross, so you can do it easily on any bike or a hire e-bike. Sunday mornings are usually the quietest time for town traffic and taking photos.',
          'A few murals are down pedestrian lanes (like Mitchell Lane and the Argyle Street arches), so bring a light lock or just hop off and wheel your bike for a bit.',
        ],
      },
    ],
    faqs: [
      {
        question: 'How long does it take to cycle the Glasgow Mural Trail?',
        answer:
          'Roughly 2 to 3 hours if you stop for photos and a coffee. The total riding distance around the central murals is about 10 to 12 km.',
      },
      {
        question: 'Is the Mural Trail alright for less confident cyclists?',
        answer:
          'Yes, especially on Sunday mornings when town is quiet. Linking the Clyde path (NCN 75), Sauchiehall Street, and Merchant City keeps most of it flat and straightforward.',
      },
    ],
    relatedSlugs: ['city-centre-cycling', 'bike-hangars-shelters', 'west-end-kelvingrove-cycling'],
  },
  {
    slug: 'city-centre-cycling',
    category: 'leisure-destinations',
    eyebrow: 'Area Guide',
    title: 'Cycling in Glasgow City Centre',
    shortTitle: 'Glasgow City Centre',
    metaTitle: 'Cycling in Glasgow City Centre | Cycle Lanes, Hangars & Bike Racks',
    metaDescription:
      'Cycling in Glasgow city centre: segregated lanes, Cyclehoop Trips short-stay hangars, free public Sheffield stands, and station bike racks around George Square.',
    lead: 'Cycling into town for work, shopping, or the train? Here are the closest Cyclehoop short-stay bike hangars, repair stands, and stations around George Square.',
    mapCta: {
      label: 'Open map centred on Glasgow City Centre',
      href: '/?landmark=george-square&layers=gcc-cycle-routes,bike-hangars,bike-parking',
    },
    dataKind: 'destination',
    destination: {
      name: 'Glasgow City Centre (George Square)',
      coordinates: [-4.25, 55.8611],
      radiusMeters: 1200,
      maxResults: 16,
    },
    unitLabel: 'facilities',
    tableTitle: 'Nearest Bike Hangars, Repair Stands & Stations to George Square',
    tableSubtitle:
      'Sorted by straight-line distance from George Square.',
    sections: [
      {
        heading: 'Easiest ways into town',
        paragraphs: [
          'Coming from the Southside, the South City Way takes you across the Clyde on segregated lanes straight into Bridgegate and town. From the West End and Finnieston, the Clyde path (NCN 75), Sauchiehall Street, and Waterloo Street are the most direct options.',
          'Most city centre streets are now 20mph - turn on the "20mph Streets" layer on the map if you want to see calmer cut-throughs.',
        ],
      },
      {
        heading: 'Where to lock your bike in town',
        paragraphs: [
          'For quick free stops, there are Sheffield stands and racks around George Square, Buchanan Street, Merchant City, and St Enoch (turn on "Public Bike Racks & Stands"). If you are leaving your bike all day or riding an e-bike, the enclosed Cyclehoop Trips pay-as-you-go hangars around town are worth a look.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Where is the most secure bike parking in Glasgow city centre?',
        answer:
          'The enclosed Cyclehoop Trips short-stay bike hangars are the most secure public option (locked metal units unlocked pay-as-you-go via the Hooplr / Cyclehoop app). For free short stops, busy overlooked Sheffield stands near Buchanan Street and Central Station are your best bet.',
      },
    ],
    relatedSlugs: ['bike-hangars-shelters', 'glasgow-mural-trail-by-bike', 'rail-subway-bike-parking'],
  },
  {
    slug: 'west-end-kelvingrove-cycling',
    category: 'leisure-destinations',
    eyebrow: 'Area Guide',
    title: 'Cycling in Glasgow\'s West End & Kelvingrove',
    shortTitle: 'West End & Kelvingrove',
    metaTitle: 'Cycling in Glasgow West End & Kelvingrove | Routes, Racks & Shops',
    metaDescription:
      'Cycling around Glasgow\'s West End: Kelvingrove Park, Kelvin Way, University of Glasgow, Byres Road, and the Clyde/Kelvin traffic-free paths.',
    lead: 'Between Kelvingrove Park, Kelvin Way, and the River Kelvin path, the West End is one of the nicest parts of Glasgow to get around by bike. Here are the closest bike shops, repair stands, and stations around Kelvingrove.',
    mapCta: {
      label: 'Open map centred on Kelvingrove & West End',
      href: '/?landmark=kelvingrove&layers=gcc-cycle-routes,city-ways,sustrans-ncn,bike-parking,repair-stations',
    },
    dataKind: 'destination',
    destination: {
      name: 'Kelvingrove & West End',
      coordinates: [-4.2906, 55.8686],
      radiusMeters: 1800,
      maxResults: 14,
    },
    unitLabel: 'facilities',
    tableTitle: 'Nearest Cycling Facilities to Kelvingrove & West End',
    tableSubtitle:
      'Bike shops, repair stands, stations, and hangars sorted by distance from Kelvingrove Museum.',
    sections: [
      {
        heading: 'Traffic-free West End links',
        paragraphs: [
          'Kelvin Way through Kelvingrove Park is closed to normal car traffic, so it makes an easy link between Argyle Street, the University of Glasgow, and Great Western Road. From there you can pick up the Kelvin Walkway north to the Botanic Gardens and Maryhill, or head down to the Clyde path (NCN 75) by the SEC and Riverside Museum.',
          'Byres Road has also been rebuilt with 20mph limits and protected cycle lanes running between Partick Cross and University Avenue.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can you cycle through Kelvingrove Park?',
        answer:
          'Yes - Kelvin Way and the main paths through the park are shared with pedestrians. Take it easy on sunny afternoons when the park gets packed.',
      },
    ],
    relatedSlugs: ['national-cycle-network', 'repair-stands-bike-shops', 'city-ways-quietways'],
  },
  {
    slug: 'southside-south-city-way',
    category: 'leisure-destinations',
    eyebrow: 'Area Guide',
    title: 'Cycling in the Southside & South City Way',
    shortTitle: 'Southside & South City Way',
    metaTitle: 'Cycling in Glasgow Southside & South City Way | Routes & Bike Parking',
    metaDescription:
      'Cycling in Glasgow\'s Southside: the South City Way, Queen\'s Park, Pollok Country Park, Shawlands, bike shops, and nearby railway stations.',
    lead: 'The Southside has the kerb-separated South City Way down Victoria Road for commuting, plus Queen\'s Park and Pollok Country Park for quieter rides. Here are the closest cycling facilities around Queen\'s Park.',
    mapCta: {
      label: 'Open map centred on Queen\'s Park & South City Way',
      href: '/?landmark=queens-park&layers=gcc-cycle-routes,city-ways,gritted-cycleways,bike-parking',
    },
    dataKind: 'destination',
    destination: {
      name: "Queen's Park & Southside",
      coordinates: [-4.2695, 55.8322],
      radiusMeters: 2000,
      maxResults: 14,
    },
    unitLabel: 'facilities',
    tableTitle: 'Nearest Cycling Facilities to Queen\'s Park & Southside',
    tableSubtitle:
      'Bike shops, repair stands, railway stations, and hangars sorted by distance from Queen\'s Park.',
    sections: [
      {
        heading: 'Riding the South City Way',
        paragraphs: [
          'The South City Way runs from Queen\'s Park down Victoria Road through Govanhill and Laurieston, then over the Clyde into the city centre. It is separated from traffic by kerbs and is on the council\'s winter gritting list.',
          'If you are out for a weekend ride, Pollok Country Park is just west through Shawlands and Pollokshaws with quiet park roads and mountain bike trails, and NCN 7 runs out from Bellahouston Park toward Paisley.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Is the South City Way gritted in winter?',
        answer:
          'Yes - Victoria Road and Pollokshaws Road on the South City Way are on Glasgow City Council\'s priority Multihog winter gritting network.',
      },
    ],
    relatedSlugs: ['city-ways-quietways', 'winter-gritted-cycleways', 'rail-subway-bike-parking'],
  },
];

export const GUIDE_BY_SLUG = Object.fromEntries(GUIDES.map((g) => [g.slug, g]));
