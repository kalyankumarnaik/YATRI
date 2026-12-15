export interface ServiceableCity {
  code: string;
  name: string;
  state: string;
  center: { lat: number; lng: number };
  radiusKm: number;
  nightGuardSafeHubs: Array<{
    name: string;
    lat: number;
    lng: number;
    lightingNote: string;
  }>;
}

export const SERVICEABLE_CITIES: readonly ServiceableCity[] = [
  {
    code: 'BLR',
    name: 'Bengaluru',
    state: 'Karnataka',
    center: { lat: 12.9716, lng: 77.5946 },
    radiusKm: 35,
    nightGuardSafeHubs: [
      {
        name: 'MG Road Metro Safe Bay',
        lat: 12.9756,
        lng: 77.6066,
        lightingNote: 'Well-lit metro concourse & 24/7 security kiosk',
      },
      {
        name: 'Indiranagar 100ft Road Junction',
        lat: 12.9784,
        lng: 77.6408,
        lightingNote: 'High-visibility commercial frontage',
      },
    ],
  },
  {
    code: 'HYD',
    name: 'Hyderabad',
    state: 'Telangana',
    center: { lat: 17.385, lng: 78.4867 },
    radiusKm: 35,
    nightGuardSafeHubs: [
      {
        name: 'HITEC City Metro Pickup Zone',
        lat: 17.4486,
        lng: 78.3827,
        lightingNote: 'Illuminated IT corridor transit bay',
      },
      {
        name: 'Secunderabad Railway Forecourt',
        lat: 17.4344,
        lng: 78.5013,
        lightingNote: '24/7 lit station pickup lane',
      },
    ],
  },
  {
    code: 'PUN',
    name: 'Pune',
    state: 'Maharashtra',
    center: { lat: 18.5204, lng: 73.8567 },
    radiusKm: 30,
    nightGuardSafeHubs: [
      {
        name: 'Shivajinagar Bus & Metro Plaza',
        lat: 18.5308,
        lng: 73.8475,
        lightingNote: 'Floodlit public transit plaza',
      },
    ],
  },
  {
    code: 'DEL',
    name: 'Delhi NCR',
    state: 'Delhi',
    center: { lat: 28.6139, lng: 77.209 },
    radiusKm: 40,
    nightGuardSafeHubs: [
      {
        name: 'Connaught Place Outer Circle Gate 4',
        lat: 28.6328,
        lng: 77.2197,
        lightingNote: 'CCTV-monitored well-lit commercial plaza',
      },
    ],
  },
  {
    code: 'MUM',
    name: 'Mumbai',
    state: 'Maharashtra',
    center: { lat: 19.076, lng: 72.8777 },
    radiusKm: 35,
    nightGuardSafeHubs: [
      {
        name: 'BKC Trade Centre Pickup Bay',
        lat: 19.0653,
        lng: 72.8681,
        lightingNote: 'Lit commercial security bay',
      },
    ],
  },
  {
    code: 'CHN',
    name: 'Chennai',
    state: 'Tamil Nadu',
    center: { lat: 13.0827, lng: 80.2707 },
    radiusKm: 30,
    nightGuardSafeHubs: [
      {
        name: 'Chennai Central Metro Forecourt',
        lat: 13.0823,
        lng: 80.2755,
        lightingNote: '24/7 illuminated station bay',
      },
    ],
  },
];
