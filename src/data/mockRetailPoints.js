/**
 * Mock Retail Points for the Gauteng pilot. These are TEST LOCATIONS: Martin has
 * not yet sent the real list (see docs/CLIENT_COMMUNICATION.md).
 * TODO: Replace with real API (GET /retail-points).
 */

export const retailPoints = [
  { id: 'RP-04', name: 'Rosebank Corner Store', area: 'Rosebank', city: 'Johannesburg', address: '12 Tyrwhitt Ave, Rosebank, Johannesburg, 2196', hours: 'Mon–Sat 08:00–18:00 · Sun 09:00–14:00', distanceKm: 1.2, readyIn: 'Ready in 1–2 working days' },
  { id: 'RP-07', name: 'Braamfontein Print & Post', area: 'Braamfontein', city: 'Johannesburg', address: '73 Juta St, Braamfontein, Johannesburg, 2001', hours: 'Mon–Fri 08:00–17:30 · Sat 09:00–13:00', distanceKm: 4.8, readyIn: 'Ready in 1–2 working days' },
  { id: 'RP-11', name: 'Sandton Gadget Hub', area: 'Sandton', city: 'Johannesburg', address: 'Shop 14, 5th St, Sandton, 2196', hours: 'Daily 09:00–19:00', distanceKm: 6.1, readyIn: 'Ready in 1–2 working days' },
  { id: 'RP-15', name: 'Maponya Mall Collect', area: 'Soweto', city: 'Johannesburg', address: 'Maponya Mall, Chris Hani Rd, Soweto, 1809', hours: 'Daily 09:00–18:00', distanceKm: 18.4, readyIn: 'Ready in 2–3 working days' },
  { id: 'RP-21', name: 'Hatfield Campus Corner', area: 'Hatfield', city: 'Pretoria', address: '1122 Burnett St, Hatfield, Pretoria, 0083', hours: 'Mon–Sat 08:00–18:00', distanceKm: 52.0, readyIn: 'Ready in 2–3 working days' },
  { id: 'RP-24', name: 'Centurion Lifestyle Kiosk', area: 'Centurion', city: 'Centurion', address: 'Lifestyle Centre, Centurion, 0157', hours: 'Daily 09:00–18:00', distanceKm: 38.6, readyIn: 'Ready in 2–3 working days' },
  { id: 'RP-29', name: 'Midrand Mall Parcels', area: 'Midrand', city: 'Midrand', address: 'Boulders Shopping Centre, Midrand, 1685', hours: 'Mon–Sat 08:30–18:00 · Sun 09:00–14:00', distanceKm: 24.9, readyIn: 'Ready in 1–2 working days' },
];

export const retailPointById = Object.fromEntries(retailPoints.map((r) => [r.id, r]));
