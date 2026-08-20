
function calculateFare({ distanceKm, pricing, scheduledTime }) {
  const dayRate = Number(pricing.per_km_rate);
  const nightRate = dayRate + 5;

  const hour = new Date(scheduledTime).getHours();
  const isNight = hour >= 22 || hour < 5;
  const rateUsed = isNight ? nightRate : dayRate;

  const fare = Math.round(Number(distanceKm) * rateUsed * 100) / 100;

  return { fare, isNight, rate_used: rateUsed };
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

module.exports = { calculateFare, haversineKm };