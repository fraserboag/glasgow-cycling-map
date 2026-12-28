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
    introSections: [
      {
        heading: 'Why there are four overlapping route layers',
        paragraphs: [
          'If you switch all four layers on at once, you will notice lines stacking on top of each other along places like the River Clyde, Victoria Road, and the Forth & Clyde Canal. That is not a duplicate-data bug - each dataset is maintained by a different organisation for a different purpose.',
          'Roughly speaking, Official Cycle Routes tells you what kind of cycling infrastructure is physically built on each stretch of street; the National Cycle Network (NCN) shows signposted long-distance trails linking Glasgow to other towns; Named City Ways & Quietways groups local streets and paths into continuous named corridors; and Glasgow Core Paths maps the wider statutory network of public walking and cycling paths through parks and green spaces.',
        ],
      },
    ],
    sections: [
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
    lead: 'Glasgow has a handful of named City Ways and local cycle routes linking the Southside, West End, East End, and northern suburbs into town. Here is how they work, followed by the full list with map links.',
    mapCta: {
      label: 'View Named City Ways on the map',
      href: '/?layers=city-ways&lat=55.8627&lng=-4.2588&z=13',
    },
    dataKind: 'city-ways',
    unitLabel: 'routes',
    tableTitle: 'Named Glasgow City Ways & Local Cycle Routes',
    tableSubtitle:
      'Local Cycle Network routes mapped across Greater Glasgow, sorted alphabetically.',
    introSections: [
      {
        heading: 'How the City Ways work',
        paragraphs: [
          'The City Ways are Glasgow City Council\'s main segregated cycle routes and quieter backstreet links. The South City Way along Victoria Road and Pollokshaws Road is the most complete - it gives you a kerb-separated two-way cycle track most of the way from Queen\'s Park to the Clyde and city centre.',
          'On the west and north sides, the West City Way, Kelvin Cycleway, and Garscadden Way link Finnieston, Kelvingrove, Partick, and Clydebank. Heading east and north-east, the East City Way and Strathkelvin Railway Path give you mostly traffic-free riding toward the East End and Kirkintilloch.',
        ],
      },
    ],
    sections: [
      {
        heading: 'Filtering out on-road painted lanes',
        paragraphs: [
          'Not every named route is separated from traffic the whole way - some sections drop back onto painted lanes or quieter side streets. On the map, switch on "Segregated & traffic-free only" at the top of the sidebar to hide on-road and mixed-traffic stretches.',
        ],
        mapLink: {
          label: 'Open Named City Ways on the map',
          href: '/?layers=city-ways&lat=55.855&lng=-4.26&z=13.2',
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
    relatedSlugs: ['glasgow-cycle-networks-explained', 'national-cycle-network', 'winter-gritted-cycleways'],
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
    relatedSlugs: ['glasgow-cycle-networks-explained', 'city-ways-quietways', 'repair-stands-bike-shops'],
  },
  {
    slug: 'winter-gritted-cycleways',
    category: 'routes-network',
    eyebrow: 'Winter Riding',
    title: 'Winter Gritted Cycleways in Glasgow',
    shortTitle: 'Winter Gritted Cycleways',
    metaTitle: 'Winter Gritted Cycleways in Glasgow | De-Iced Cycle Routes Map',
    metaDescription:
      'Which Glasgow cycleways get priority winter gritting from Glasgow City Council, including NCN 75, South City Way, Glasgow Green, and city-wide segregated lanes.',
    lead: 'When temperatures drop, Glasgow City Council runs compact Multihog gritters along a priority network of segregated cycleways and riverside paths. Here is how cycleway gritting works, followed by the corridors on the priority list.',
    mapCta: {
      label: 'View Winter Gritted Cycleways on the map',
      href: '/?layers=gritted-cycleways,gcc-cycle-routes,landmarks&lat=55.8627&lng=-4.2588&z=13',
    },
    dataKind: 'gritted-cycleways',
    unitLabel: 'corridors',
    tableTitle: 'Priority Winter Gritted Cycleways',
    tableSubtitle:
      'Named corridors from Glasgow City Council\'s winter gritting list, sorted by treated length, followed by unnamed segregated sections across the city.',
    introSections: [
      {
        heading: 'How cycleway gritting works in Glasgow',
        paragraphs: [
          'Full-size road gritters cannot fit inside kerb-separated cycle tracks or along narrow riverside paths, so Glasgow City Council uses smaller Multihog tractor gritters to de-ice priority cycle routes, including NCN 75 along the Clyde, the South City Way (Victoria Road & Pollokshaws Road), Glasgow Green, Garscube Road, Sauchiehall Street, and Waterloo Street.',
          'The council\'s gritting dataset names the main corridors below, alongside dozens of shorter newer segregated lanes across the city centre, West End, Southside, and North-East that are not given individual street names in the council data. If you want to check a specific street on your commute, open the map and look for the dashed light-blue lines.',
        ],
      },
    ],
    sections: [
      {
        heading: 'What is not gritted & winter riding tips',
        paragraphs: [
          'Priority cycleways are treated in order during cold snaps, so early-morning riders should still watch for black ice on bridges, shaded dips, and side streets.',
          'Painted on-road cycle lanes rely on standard road gritting rather than dedicated cycleway de-icing, and most park paths and canal towpaths are not gritted at all.',
        ],
        mapLink: {
          label: 'Open all winter gritted cycleways on the map',
          href: '/?layers=gritted-cycleways,gcc-cycle-routes&lat=55.8627&lng=-4.2588&z=12.5',
        },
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
    relatedSlugs: ['city-ways-quietways', 'glasgow-cycle-networks-explained', 'national-cycle-network'],
  },
  {
    slug: 'bike-hangars-shelters',
    category: 'routes-network',
    eyebrow: 'Bike Parking',
    title: 'Glasgow City Centre Bike Hangars, Cyclehoop Trips & Bike Racks',
    shortTitle: 'City Centre Bike Hangars',
    metaTitle: 'Glasgow City Centre Bike Hangars & Cyclehoop Trips | Short-Stay Bike Parking',
    metaDescription:
      'Find Glasgow city centre Cyclehoop Trips short-stay pay-as-you-go bike hangars, plus how they compare to residential rental hangars and free public Sheffield stands.',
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
          'Glasgow City Council and Cyclehoop operate enclosed bike hangars across the city centre (each holding up to 6 bikes, plus dedicated cargo bike units). Unlike residential street hangars, these are short-stay pay-as-you-go units ("Cyclehoop / Hooplr Trips") unlocked with a smartphone app, not free open shelters.',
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
          'No. The enclosed city centre Cyclehoop Trips hangars are pay-as-you-go via app, and residential hangars require an annual rental permit. For free bike parking, use the "Public Bike Racks & Stands" layer.',
      },
    ],
    relatedSlugs: ['bike-shops-workshops', 'repair-stands-bike-shops', 'glasgow-mural-trail-by-bike'],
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
    lead: 'Got a puncture or need to pump up your tyres? Here are the free public bike repair stands mapped across Greater Glasgow on OpenStreetMap.',
    mapCta: {
      label: 'View Repair Stands & Bike Shops on the map',
      href: '/?layers=repair-stations,bike-shops,landmarks&lat=55.8627&lng=-4.2588&z=12.8',
    },
    dataKind: 'repair-stands',
    unitLabel: 'repair stands',
    tableTitle: 'Free Public Bike Repair Stands & Pumps in Glasgow',
    tableSubtitle:
      'Mapped from OpenStreetMap across Greater Glasgow, listed alphabetically.',
    introSections: [
      {
        heading: 'What you get at a public repair stand',
        paragraphs: [
          'Public stands around Glasgow (mostly outside universities, parks, stations, and along main cycle routes) usually have a frame hanger, basic tethered hex keys and tyre levers, and a manual pump that fits Presta and Schrader valves.',
          'Public pumps do take a beating and sometimes have broken heads or missing bits, so it is still worth carrying a spare tube and mini-pump if you are heading out along the Clyde or the canal.',
        ],
      },
    ],
    sections: [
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
    relatedSlugs: ['bike-shops-workshops', 'national-cycle-network', 'bike-hangars-shelters'],
  },
  {
    slug: 'bike-shops-workshops',
    category: 'routes-network',
    eyebrow: 'Shops & Workshops',
    title: 'Bike Shops & Community Workshops in Glasgow',
    shortTitle: 'Bike Shops & Workshops',
    metaTitle: 'Bike Shops & Community Cycle Workshops in Glasgow | Map & Directory',
    metaDescription:
      'Directory of independent bike shops, repair workshops, and community cycling hubs across Greater Glasgow, with map links.',
    lead: 'Need a service, a spare tube, or a second-hand commuter bike? Here are the bike shops, repair workshops, and community hubs mapped around Greater Glasgow.',
    mapCta: {
      label: 'View Bike Shops & Workshops on the map',
      href: '/?layers=bike-shops,repair-stations,landmarks&lat=55.8627&lng=-4.2588&z=12.6',
    },
    dataKind: 'bike-shops',
    unitLabel: 'shops & workshops',
    tableTitle: 'Bike Shops & Community Workshops in Greater Glasgow',
    tableSubtitle:
      'Mapped from OpenStreetMap across Greater Glasgow, listed alphabetically.',
    introSections: [
      {
        heading: 'Local shops and community workshops',
        paragraphs: [
          'Most parts of Glasgow have a decent local bike shop within a short ride, from small independent repair workshops to larger stores in town and the West End.',
          'There are also a handful of community bike hubs around the city, like Bike for Good (West and South), Common Wheel, Glasgow Bike Hive, and Govan Community Bike Workshop. They are worth checking out if you want a refurbished commuter bike, cheaper repairs, or help learning how to fix your own bike.',
        ],
      },
    ],
    sections: [
      {
        heading: 'Free public pumps & repair stands',
        paragraphs: [
          'If you just need to pump up your tyres or tighten something with an Allen key, there are free public repair stands outside a bunch of stations, campuses, and parks too.',
        ],
        mapLink: {
          label: 'View Free Public Repair Stands on the map',
          href: '/?layers=repair-stations,bike-shops,landmarks&lat=55.8627&lng=-4.2588&z=12.8',
        },
      },
    ],
    faqs: [
      {
        question: 'Are there community bike workshops in Glasgow?',
        answer:
          'Yes. Places like Bike for Good (Haugh Road and Langside Lane), Common Wheel, Glasgow Bike Hive, and Govan Community Bike Workshop sell refurbished bikes, do repairs, and run community workshops.',
      },
      {
        question: 'How do I find the closest bike shop to me?',
        answer:
          'Open the map and tap the crosshair ("Show my location") button next to the search bar. A card will pop up with your nearest bike shop, repair stand, and bike parking.',
      },
    ],
    relatedSlugs: ['repair-stands-bike-shops', 'bike-hangars-shelters', 'city-ways-quietways'],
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
    lead: 'The Glasgow City Centre Mural Trail is an easy couple of hours by bike, with 27 stops mostly clustered around High Street, Merchant City, and the Clyde.',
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
    relatedSlugs: ['bike-hangars-shelters', 'forth-and-clyde-canal-cycling', 'glasgow-to-loch-lomond-by-bike'],
  },
  {
    slug: 'glasgow-to-loch-lomond-by-bike',
    category: 'leisure-destinations',
    eyebrow: 'Leisure Ride',
    title: 'Cycling from Glasgow to Loch Lomond (NCN 7)',
    shortTitle: 'Glasgow to Loch Lomond',
    metaTitle: 'Cycling from Glasgow to Loch Lomond (NCN 7) | Route, Surfaces & Train Back',
    metaDescription:
      'Guide to cycling from Glasgow to Balloch and Loch Lomond on National Cycle Network Route 7 - distance, traffic-free Clyde and canal sections, surfaces, and getting the ScotRail train back.',
    lead: 'Riding from Glasgow to Balloch at the south end of Loch Lomond is an easy, flat day out. It follows NCN 7 along the Clyde, the Forth & Clyde Canal, and the River Leven path for about 20 miles (32 km) each way, almost all of it away from traffic.',
    mapCta: {
      label: 'View NCN 7 & canal route on the map',
      href: '/?layers=sustrans-ncn,rail-stations,drinking-water,repair-stations&route=loch-lomond&lat=55.885&lng=-4.36&z=11.8',
    },
    dataKind: 'sustrans-ncn',
    hideTable: true,
    sections: [
      {
        heading: 'The route from Glasgow to Balloch',
        paragraphs: [
          'From town or Finnieston, head west along the north bank of the Clyde (NCN 7 / NCN 75) past the Hydro and Riverside Museum, then through Partick, Whiteinch, and Yoker.',
          'At Clydebank you pick up the Forth & Clyde Canal towpath past Dalmuir and Old Kilpatrick to Bowling Basin, which is a handy coffee stop about halfway. From Bowling, NCN 7 follows the old railway path through Milton and Dumbarton, then turns north along the River Leven through Renton and Alexandria right into Balloch.',
        ],
      },
      {
        heading: 'Distance, surfaces, and what bike to take',
        paragraphs: [
          'It is about 20 miles (32 km) from central Glasgow to Balloch and basically flat the whole way. Nearly all of it is traffic-free, apart from a few short road links and crossings around Whiteinch, Yoker, and Dumbarton.',
          'Most of the path is tarmac or hard-packed gravel, so any hybrid, gravel bike, commuter bike, or road bike on 28mm+ tyres will be fine. Some canal and railway bits get puddly after rain and there are long stretches with no street lights, so bring mudguards if it is wet and decent lights if you might be heading back late.',
        ],
      },
      {
        heading: 'Getting the train back from Balloch',
        paragraphs: [
          'You don\'t need to cycle both ways. Balloch station is right at the end of the route, with direct ScotRail trains back to Partick, Charing Cross, and Queen Street (Low Level) in about 45 to 50 minutes.',
          'Bikes go free on local North Clyde Line trains with no booking needed, though space is first-come, first-served and trains can fill up on sunny weekends. Bowling, Dumbarton Central, Dalmuir, and Clydebank stations are all right beside the path too if you want to cut the ride short.',
        ],
        mapLink: {
          label: 'View NCN 7 with ScotRail stations & water refills',
          href: '/?layers=sustrans-ncn,rail-stations,drinking-water&route=loch-lomond&lat=55.89&lng=-4.38&z=11.5',
        },
      },
    ],
    faqs: [
      {
        question: 'How long does it take to cycle from Glasgow to Loch Lomond?',
        answer:
          'At an easy pace, roughly 2 to 2.5 hours from central Glasgow to Balloch (about 20 miles / 32 km), plus whatever time you spend stopped for coffee at Bowling or Dumbarton.',
      },
      {
        question: 'Is the Glasgow to Loch Lomond cycle route completely traffic-free?',
        answer:
          'Nearly all of it is off-road along the Clyde, the canal towpath, the old railway line, and the River Leven. There are just a few short quiet-road sections and crossings around Yoker and Dumbarton.',
      },
      {
        question: 'Can I take my bike on the train back from Balloch to Glasgow?',
        answer:
          'Yes. Balloch is on the local North Clyde ScotRail line, so bikes travel free without booking. Space is first-come, first-served, so sunny weekend afternoons can be busy.',
      },
    ],
    relatedSlugs: ['forth-and-clyde-canal-cycling', 'national-cycle-network', 'repair-stands-bike-shops'],
  },
  {
    slug: 'forth-and-clyde-canal-cycling',
    category: 'leisure-destinations',
    eyebrow: 'Leisure Ride',
    title: 'Cycling the Forth & Clyde Canal in Glasgow',
    shortTitle: 'Forth & Clyde Canal',
    metaTitle: 'Cycling the Forth & Clyde Canal in Glasgow | NCN 754 Towpath Guide',
    metaDescription:
      'Guide to cycling the Forth & Clyde Canal towpath (NCN 754) from Port Dundas and Stockingfield Bridge west to Bowling or east to Kirkintilloch and Falkirk.',
    lead: 'The Forth & Clyde Canal towpath (NCN 754) is dead flat and car-free right across the north of Glasgow. From Port Dundas and Stockingfield Bridge you can head west to Clydebank and Bowling, or east out to Bishopbriggs, Kirkintilloch, and Falkirk.',
    mapCta: {
      label: 'View the Forth & Clyde Canal (NCN 754) on the map',
      href: '/?layers=sustrans-ncn,rail-stations,drinking-water,repair-stations&route=forth-and-clyde-canal&lat=55.895&lng=-4.26&z=12.1',
    },
    dataKind: 'sustrans-ncn',
    hideTable: true,
    sections: [
      {
        heading: 'Getting onto the canal from town',
        paragraphs: [
          'The easiest way onto the canal from the city centre is at Port Dundas (just north of Cowcaddens and Dobbie\'s Loan). That puts you on the Glasgow Branch past Spiers Wharf and Firhill straight up to Stockingfield Bridge.',
          'Stockingfield Bridge links Maryhill, Ruchill, and Gilshochill. From there you turn left (west) for Clydebank and Bowling, or right (east) for Bishopbriggs, Kirkintilloch, and Falkirk. If you are coming from the West End, you can also head up the Kelvin Walkway through Maryhill and join near Maryhill Locks.',
        ],
      },
      {
        heading: 'Heading west: Maryhill, Clydebank & Bowling (about 10 miles)',
        paragraphs: [
          'Going west from Stockingfield Bridge takes you past Maryhill Locks and over the Kelvin Aqueduct, then out through Blairdardie, Clydebank, Dalmuir, and Old Kilpatrick to Bowling Basin on the Clyde.',
          'There are a couple of cafes at Bowling Harbour, and it joins straight onto NCN 7 if you feel like carrying on to Dumbarton or Loch Lomond. Clydebank, Dalmuir, Kilpatrick, and Bowling stations are all close to the towpath if you want to take the train back.',
        ],
      },
      {
        heading: 'Heading east: Bishopbriggs, Kirkintilloch & Falkirk',
        paragraphs: [
          'Going east from Stockingfield Bridge takes you past Lambhill Stables, Possil Marsh, and Cadder out to Bishopbriggs and Kirkintilloch (around 8 miles from Port Dundas, with cafes down by the canal basin).',
          'If you want a longer ride, the towpath keeps going through Twechar, Kilsyth, and Bonnybridge all the way to the Falkirk Wheel and the Kelpies (about 25 to 30 miles from Glasgow). Lenzie, Croy, and Falkirk High or Grahamston stations are nearby for getting home.',
        ],
        mapLink: {
          label: 'View Canal towpath, water refills & stations',
          href: '/?layers=sustrans-ncn,rail-stations,drinking-water&route=forth-and-clyde-canal&lat=55.905&lng=-4.22&z=11.8',
        },
      },
      {
        heading: 'Surfaces, lighting, and sharing the towpath',
        paragraphs: [
          'Through Glasgow the towpath is mostly tarmac or packed gravel, fine on a hybrid, gravel, or commuter bike. Bridges and lock approaches can be narrow and cobbled, so take it easy around walkers, dogs, and oncoming bikes and give your bell a ring early.',
          'Most of the canal outside the inner city has no street lights, so bring a proper front light if you are out after dark.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Which NCN route is the Forth & Clyde Canal?',
        answer:
          'The canal towpath is NCN 754. West of Clydebank toward Bowling it is shared with NCN 7 as well.',
      },
      {
        question: 'Can I ride a road bike on the Forth & Clyde Canal towpath?',
        answer:
          'Most of the stretch through Glasgow to Bowling and Kirkintilloch is tarmac or firm gravel, which is fine on 28mm+ road tyres when it is dry. After heavy rain, wider tyres and mudguards make the gravel bits a lot nicer.',
      },
      {
        question: 'Where can I join the Forth & Clyde Canal from Glasgow city centre?',
        answer:
          'Head north from Cowcaddens or Dobbie\'s Loan to Port Dundas (Pinkston / Spiers Wharf) to join the Glasgow Branch, then ride about 2 km north to Stockingfield Bridge where it meets the main east-west canal.',
      },
    ],
    relatedSlugs: ['glasgow-to-loch-lomond-by-bike', 'national-cycle-network', 'glasgow-mural-trail-by-bike'],
  },
];

export const GUIDE_BY_SLUG = Object.fromEntries(GUIDES.map((g) => [g.slug, g]));
