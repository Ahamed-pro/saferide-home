const axios = require("axios");

const OSRM_BASE_URL =
  process.env.OSRM_BASE_URL || "https://router.project-osrm.org";

/**

 *
 * @param {number} startLng 
 * @param {number} startLat 
 * @param {number} endLng 
 * @param {number} endLat 
 * @returns {Promise<object>}
 */
async function getRoute(startLng, startLat, endLng, endLat) {
  const url =
    `${OSRM_BASE_URL}/route/v1/driving/` +
    `${startLng},${startLat};${endLng},${endLat}` +
    `?overview=full&geometries=geojson`;

  const response = await axios.get(url, {
    timeout: 10000,
  });

  if (
    !response.data ||
    response.data.code !== "Ok" ||
    !response.data.routes ||
    response.data.routes.length === 0
  ) {
    throw new Error("No route found");
  }

  const route = response.data.routes[0];

  return {
    distanceMeters: route.distance,
    distanceKm: route.distance / 1000,
    durationSeconds: route.duration,
    geometry: route.geometry,
  };
}

module.exports = {
  getRoute,
};