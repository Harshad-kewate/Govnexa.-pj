import type { FeatureCollection, Polygon } from 'geojson';

/**
 * Simplified geographical boundary outline of Madhya Pradesh state
 * used to anchor spatial context on the Leaflet intelligence map even
 * when external OpenStreetMap tiles are slow or unavailable.
 */
export const MP_STATE_OUTLINE_GEOJSON: FeatureCollection<Polygon> = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { name: 'Madhya Pradesh' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [74.03, 22.45], // Alirajpur West
            [74.35, 23.15], // Jhabua
            [74.85, 23.45], // Ratlam West
            [74.80, 24.45], // Neemuch West
            [75.35, 24.75], // Neemuch North
            [75.85, 24.20], // Mandsaur East
            [76.45, 24.05], // Agar / Rajgarh
            [76.90, 24.75], // Guna West
            [77.35, 25.45], // Shivpuri West
            [76.85, 26.05], // Sheopur
            [77.55, 26.65], // Morena North
            [78.55, 26.82], // Bhind North
            [79.15, 26.15], // Datia / Jhansi border
            [78.20, 25.15], // Shivpuri South / Tikamgarh indent
            [78.75, 24.70], // Tikamgarh / Chhatarpur
            [79.60, 25.25], // Chhatarpur North
            [80.45, 25.05], // Panna
            [81.10, 24.95], // Satna North
            [81.80, 24.85], // Rewa North
            [82.65, 24.30], // Singrauli East
            [82.35, 23.45], // Sidhi / Shahdol
            [81.85, 22.85], // Anuppur
            [81.20, 22.25], // Dindori
            [80.65, 21.65], // Balaghat East
            [79.85, 21.55], // Balaghat / Seoni South
            [78.90, 21.60], // Chhindwara South
            [77.95, 21.45], // Betul South
            [77.05, 21.55], // Harda / Khandwa indent
            [76.25, 21.12], // Burhanpur South
            [75.35, 21.45], // Khargone / Barwani
            [74.45, 21.85], // Barwani West
            [74.03, 22.45], // Close polygon
          ],
        ],
      },
    },
  ],
};

export interface MPDistrictReference {
  district: string;
  division: string;
  lat: number;
  lng: number;
}

/**
 * Reference coordinates for major Madhya Pradesh districts.
 * Districts present in govnexa.db show real live database stats;
 * districts without records are explicitly labeled "No Data Available".
 */
export const MP_REFERENCE_DISTRICTS: MPDistrictReference[] = [
  { district: 'Bhopal', division: 'Bhopal', lat: 23.2599, lng: 77.4126 },
  { district: 'Indore', division: 'Indore', lat: 22.7196, lng: 75.8577 },
  { district: 'Gwalior', division: 'Gwalior', lat: 26.2183, lng: 78.1828 },
  { district: 'Jabalpur', division: 'Jabalpur', lat: 23.1815, lng: 79.9864 },
  { district: 'Ujjain', division: 'Ujjain', lat: 23.1765, lng: 75.7885 },
  { district: 'Sagar', division: 'Sagar', lat: 23.8388, lng: 78.7378 },
  { district: 'Rewa', division: 'Rewa', lat: 24.5362, lng: 81.3037 },
  { district: 'Satna', division: 'Rewa', lat: 24.6005, lng: 80.8322 },
  { district: 'Khargone', division: 'Indore', lat: 21.8236, lng: 75.6171 },
  { district: 'Chhindwara', division: 'Jabalpur', lat: 22.0574, lng: 78.9382 },
  { district: 'Dewas', division: 'Ujjain', lat: 22.9676, lng: 76.0534 },
  { district: 'Shivpuri', division: 'Gwalior', lat: 25.4358, lng: 77.6534 },
  // Additional Madhya Pradesh districts (clearly marked "No Data" unless imported)
  { district: 'Morena', division: 'Chambal', lat: 26.4947, lng: 77.9940 },
  { district: 'Ratlam', division: 'Ujjain', lat: 23.3315, lng: 75.0367 },
  { district: 'Neemuch', division: 'Ujjain', lat: 24.4738, lng: 74.8726 },
  { district: 'Vidisha', division: 'Bhopal', lat: 23.5251, lng: 77.8081 },
  { district: 'Betul', division: 'Narmadapuram', lat: 21.9016, lng: 77.8961 },
  { district: 'Khandwa', division: 'Indore', lat: 21.8245, lng: 76.3526 },
  { district: 'Burhanpur', division: 'Indore', lat: 21.3104, lng: 76.2180 },
  { district: 'Chhatarpur', division: 'Sagar', lat: 24.9168, lng: 79.5812 },
  { district: 'Shahdol', division: 'Shahdol', lat: 23.2981, lng: 81.3614 },
  { district: 'Singrauli', division: 'Rewa', lat: 24.1992, lng: 82.6645 },
  { district: 'Balaghat', division: 'Jabalpur', lat: 21.8129, lng: 80.1867 },
];

/**
 * Builds an approximate hexagonal district boundary zone polygon around a district coordinate
 * so districts display interactive spatial zones on the MP map alongside markers.
 */
export function buildDistrictZonePolygon(lat: number, lng: number, radiusDeg = 0.42): [number, number][] {
  const points: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i + Math.PI / 6;
    const pLat = lat + radiusDeg * 0.85 * Math.sin(angle);
    const pLng = lng + radiusDeg * Math.cos(angle);
    points.push([pLat, pLng]);
  }
  return points;
}
