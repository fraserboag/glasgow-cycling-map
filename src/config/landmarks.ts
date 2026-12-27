import type { FeatureCollection, Point } from 'geojson';

export type LandmarkCategory =
  | 'transport'
  | 'civic'
  | 'culture'
  | 'hospital'
  | 'venue'
  | 'university'
  | 'park';

export interface CityLandmark {
  id: string;
  name: string;
  category: LandmarkCategory;
  /** [lng, lat] in WGS84 */
  coordinates: [number, number];
  /** Lower number = higher label priority at wider zoom levels */
  priority: 1 | 2;
}

export const GLASGOW_LANDMARKS: CityLandmark[] = [
  // City centre & inner ring
  {
    id: 'george-square',
    name: 'George Square',
    category: 'civic',
    coordinates: [-4.25, 55.8611],
    priority: 1,
  },
  {
    id: 'glasgow-central',
    name: 'Glasgow Central Station',
    category: 'transport',
    coordinates: [-4.2581, 55.8591],
    priority: 1,
  },
  {
    id: 'queen-street',
    name: 'Queen Street Station',
    category: 'transport',
    coordinates: [-4.2511, 55.8623],
    priority: 1,
  },
  {
    id: 'buchanan-bus-station',
    name: 'Buchanan Bus Station',
    category: 'transport',
    coordinates: [-4.2512, 55.8659],
    priority: 1,
  },
  {
    id: 'st-enoch',
    name: 'St Enoch',
    category: 'civic',
    coordinates: [-4.2547, 55.8576],
    priority: 2,
  },
  {
    id: 'charing-cross',
    name: 'Charing Cross',
    category: 'transport',
    coordinates: [-4.2706, 55.8662],
    priority: 1,
  },
  {
    id: 'glasgow-cathedral',
    name: 'Glasgow Cathedral',
    category: 'culture',
    coordinates: [-4.2346, 55.8629],
    priority: 1,
  },
  {
    id: 'glasgow-green',
    name: 'Glasgow Green',
    category: 'park',
    coordinates: [-4.2367, 55.8505],
    priority: 1,
  },
  {
    id: 'strathclyde-university',
    name: 'Strathclyde University',
    category: 'university',
    coordinates: [-4.2427, 55.8615],
    priority: 2,
  },
  {
    id: 'royal-infirmary',
    name: 'Glasgow Royal Infirmary',
    category: 'hospital',
    coordinates: [-4.2356, 55.8646],
    priority: 2,
  },

  // West End & North-West
  {
    id: 'sec-hydro',
    name: 'SEC / OVO Hydro',
    category: 'venue',
    coordinates: [-4.2855, 55.8601],
    priority: 1,
  },
  {
    id: 'kelvingrove',
    name: 'Kelvingrove Museum',
    category: 'culture',
    coordinates: [-4.2906, 55.8686],
    priority: 1,
  },
  {
    id: 'university-of-glasgow',
    name: 'University of Glasgow',
    category: 'university',
    coordinates: [-4.2882, 55.8721],
    priority: 1,
  },
  {
    id: 'botanic-gardens',
    name: 'Botanic Gardens',
    category: 'park',
    coordinates: [-4.2905, 55.8794],
    priority: 2,
  },
  {
    id: 'partick-station',
    name: 'Partick Station',
    category: 'transport',
    coordinates: [-4.3086, 55.8699],
    priority: 2,
  },
  {
    id: 'riverside-museum',
    name: 'Riverside Museum',
    category: 'culture',
    coordinates: [-4.3062, 55.8651],
    priority: 2,
  },
  {
    id: 'victoria-park',
    name: 'Victoria Park',
    category: 'park',
    coordinates: [-4.334, 55.8765],
    priority: 1,
  },
  {
    id: 'scotstoun-sports-campus',
    name: 'Scotstoun Sports Campus',
    category: 'venue',
    coordinates: [-4.3424, 55.8817],
    priority: 2,
  },
  {
    id: 'gartnavel-hospital',
    name: 'Gartnavel Hospital',
    category: 'hospital',
    coordinates: [-4.3125, 55.8829],
    priority: 2,
  },
  {
    id: 'anniesland-station',
    name: 'Anniesland',
    category: 'transport',
    coordinates: [-4.3219, 55.8895],
    priority: 1,
  },
  {
    id: 'knightswood-park',
    name: 'Knightswood Park',
    category: 'park',
    coordinates: [-4.3522, 55.8968],
    priority: 2,
  },
  {
    id: 'yoker-station',
    name: 'Yoker',
    category: 'transport',
    coordinates: [-4.3868, 55.8927],
    priority: 2,
  },
  {
    id: 'drumchapel',
    name: 'Drumchapel',
    category: 'civic',
    coordinates: [-4.3628, 55.9047],
    priority: 1,
  },

  // North Glasgow & Forth & Clyde Canal
  {
    id: 'stockingfield-bridge',
    name: 'Stockingfield Bridge',
    category: 'culture',
    coordinates: [-4.2858, 55.8924],
    priority: 1,
  },
  {
    id: 'dawsholm-park',
    name: 'Dawsholm Park',
    category: 'park',
    coordinates: [-4.308, 55.899],
    priority: 2,
  },
  {
    id: 'ruchill-park',
    name: 'Ruchill Park',
    category: 'park',
    coordinates: [-4.2731, 55.885],
    priority: 2,
  },
  {
    id: 'springburn-park',
    name: 'Springburn Park',
    category: 'park',
    coordinates: [-4.227, 55.889],
    priority: 1,
  },
  {
    id: 'stobhill-hospital',
    name: 'Stobhill Hospital',
    category: 'hospital',
    coordinates: [-4.2217, 55.8932],
    priority: 2,
  },

  // East End & North-East
  {
    id: 'celtic-park',
    name: 'Celtic Park',
    category: 'venue',
    coordinates: [-4.2055, 55.8497],
    priority: 1,
  },
  {
    id: 'emirates-arena',
    name: 'Emirates Arena & Velodrome',
    category: 'venue',
    coordinates: [-4.2073, 55.847],
    priority: 2,
  },
  {
    id: 'alexandra-park',
    name: 'Alexandra Park',
    category: 'park',
    coordinates: [-4.2039, 55.8658],
    priority: 1,
  },
  {
    id: 'tollcross-park',
    name: 'Tollcross Park',
    category: 'park',
    coordinates: [-4.1805, 55.8479],
    priority: 1,
  },
  {
    id: 'cuningar-loop',
    name: 'Cuningar Loop',
    category: 'park',
    coordinates: [-4.2026, 55.8415],
    priority: 1,
  },
  {
    id: 'hogganfield-park',
    name: 'Hogganfield Park',
    category: 'park',
    coordinates: [-4.171, 55.8779],
    priority: 1,
  },
  {
    id: 'robroyston-station',
    name: 'Robroyston',
    category: 'transport',
    coordinates: [-4.1741, 55.8871],
    priority: 2,
  },
  {
    id: 'glasgow-fort',
    name: 'Glasgow Fort',
    category: 'civic',
    coordinates: [-4.1367, 55.8712],
    priority: 1,
  },
  {
    id: 'easterhouse-station',
    name: 'Easterhouse',
    category: 'transport',
    coordinates: [-4.1072, 55.8598],
    priority: 2,
  },
  {
    id: 'baillieston-station',
    name: 'Baillieston',
    category: 'transport',
    coordinates: [-4.1136, 55.8445],
    priority: 2,
  },

  // Southside, South-West & South-East
  {
    id: 'science-centre',
    name: 'Glasgow Science Centre',
    category: 'culture',
    coordinates: [-4.2938, 55.8585],
    priority: 2,
  },
  {
    id: 'govan-cross',
    name: 'Govan Cross',
    category: 'civic',
    coordinates: [-4.3106, 55.8626],
    priority: 2,
  },
  {
    id: 'ibrox-stadium',
    name: 'Ibrox Stadium',
    category: 'venue',
    coordinates: [-4.3093, 55.8532],
    priority: 1,
  },
  {
    id: 'qeuh',
    name: 'Queen Elizabeth Univ. Hospital',
    category: 'hospital',
    coordinates: [-4.3414, 55.8628],
    priority: 1,
  },
  {
    id: 'braehead',
    name: 'Braehead',
    category: 'civic',
    coordinates: [-4.3656, 55.8755],
    priority: 1,
  },
  {
    id: 'bellahouston-park',
    name: 'Bellahouston Park',
    category: 'park',
    coordinates: [-4.3183, 55.8451],
    priority: 1,
  },
  {
    id: 'pollok-country-park',
    name: 'Pollok Country Park',
    category: 'park',
    coordinates: [-4.3125, 55.8278],
    priority: 1,
  },
  {
    id: 'silverburn',
    name: 'Silverburn',
    category: 'civic',
    coordinates: [-4.3394, 55.8222],
    priority: 1,
  },
  {
    id: 'shawlands-cross',
    name: 'Shawlands Cross',
    category: 'civic',
    coordinates: [-4.2845, 55.8287],
    priority: 1,
  },
  {
    id: 'queens-park',
    name: "Queen's Park",
    category: 'park',
    coordinates: [-4.2695, 55.8322],
    priority: 1,
  },
  {
    id: 'new-victoria-hospital',
    name: 'New Victoria Hospital',
    category: 'hospital',
    coordinates: [-4.2633, 55.8287],
    priority: 2,
  },
  {
    id: 'hampden-park',
    name: 'Hampden Park',
    category: 'venue',
    coordinates: [-4.252, 55.8259],
    priority: 1,
  },
  {
    id: 'linn-park',
    name: 'Linn Park',
    category: 'park',
    coordinates: [-4.2583, 55.8047],
    priority: 1,
  },
  {
    id: 'rouken-glen-park',
    name: 'Rouken Glen Park',
    category: 'park',
    coordinates: [-4.3125, 55.7925],
    priority: 2,
  },
  {
    id: 'cathkin-braes',
    name: 'Cathkin Braes',
    category: 'park',
    coordinates: [-4.2051, 55.8004],
    priority: 1,
  },
  {
    id: 'rutherglen-station',
    name: 'Rutherglen',
    category: 'transport',
    coordinates: [-4.2121, 55.8306],
    priority: 2,
  },
];

export const GLASGOW_LANDMARKS_GEOJSON: FeatureCollection<Point> = {
  type: 'FeatureCollection',
  features: GLASGOW_LANDMARKS.map((landmark) => ({
    type: 'Feature',
    id: landmark.id,
    geometry: {
      type: 'Point',
      coordinates: landmark.coordinates,
    },
    properties: {
      id: landmark.id,
      name: landmark.name,
      category: landmark.category,
      priority: landmark.priority,
    },
  })),
};
