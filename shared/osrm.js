/**
 * OSRM client for route distance and duration (public OSRM).
 * Used by Rides service for fare calculation and ETA.
 */
const axios = require('axios');
const { AppError } = require('./errors');
const logger = require('./logger');

const DEFAULT_BASE_URL = 'https://router.project-osrm.org';

/**
 * Get route between two points. Returns distance (meters) and duration (seconds).
 * @param {number} fromLon - Origin longitude
 * @param {number} fromLat - Origin latitude
 * @param {number} toLon - Destination longitude
 * @param {number} toLat - Destination latitude
 * @param {string} baseUrl - OSRM base URL
 * @returns {{ distanceMeters: number, durationSeconds: number }}
 */
async function getRoute(fromLon, fromLat, toLon, toLat, baseUrl = DEFAULT_BASE_URL) {
  const url = `${baseUrl}/route/v1/driving/${fromLon},${fromLat};${toLon},${toLat}?overview=false`;
  try {
    const res = await axios.get(url, { timeout: 5000 });
    const data = res.data;
    if (data.code !== 'Ok' || !data.routes || !data.routes[0]) {
      logger.warn('OSRM returned no route', { data });
      throw new AppError('Route not found', 422, 'ROUTE_NOT_FOUND');
    }
    const route = data.routes[0];
    return {
      distanceMeters: Math.round(route.distance),
      durationSeconds: Math.round(route.duration),
    };
  } catch (err) {
    if (err.response?.status === 429) {
      throw new AppError('OSRM rate limit exceeded', 429, 'OSRM_RATE_LIMIT');
    }
    if (err.code === 'ECONNABORTED' || err.code === 'ENOTFOUND') {
      logger.error('OSRM request failed', { message: err.message });
      throw new AppError('Routing service unavailable', 503, 'OSRM_UNAVAILABLE');
    }
    if (err instanceof AppError) throw err;
    logger.error('OSRM error', { message: err.message });
    throw new AppError('Failed to get route', 502, 'OSRM_ERROR');
  }
}

/**
 * Get distance and duration from driver location to pickup, then pickup to dropoff.
 * Useful for ETA (driver→pickup) and fare (pickup→dropoff).
 * @param {{ lon: number, lat: number }} driver
 * @param {{ lon: number, lat: number }} pickup
 * @param {{ lon: number, lat: number }} dropoff
 * @param {string} baseUrl
 * @returns {{ pickupDistanceMeters: number, pickupDurationSeconds: number, tripDistanceMeters: number, tripDurationSeconds: number }}
 */
async function getRideRoute(driver, pickup, dropoff, baseUrl = DEFAULT_BASE_URL) {
  const [toPickup, trip] = await Promise.all([
    getRoute(driver.lon, driver.lat, pickup.lon, pickup.lat, baseUrl),
    getRoute(pickup.lon, pickup.lat, dropoff.lon, dropoff.lat, baseUrl),
  ]);
  return {
    pickupDistanceMeters: toPickup.distanceMeters,
    pickupDurationSeconds: toPickup.durationSeconds,
    tripDistanceMeters: trip.distanceMeters,
    tripDurationSeconds: trip.durationSeconds,
  };
}

module.exports = { getRoute, getRideRoute };
