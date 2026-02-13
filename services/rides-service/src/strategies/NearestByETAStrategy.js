const DriverMatchingStrategy = require('./DriverMatchingStrategy');

/**
 * Select the driver with smallest ETA to pickup using OSRM route duration.
 * More accurate for "when will driver arrive" but uses one OSRM call per candidate.
 */
class NearestByETAStrategy extends DriverMatchingStrategy {
  async selectDriver(candidates, pickup, context) {
    if (!candidates.length) return null;
    const { getRoute } = context;
    if (!getRoute) return null;
    const pickLat = pickup.lat;
    const pickLng = pickup.lng;
    let best = null;
    let bestDuration = Infinity;
    for (const d of candidates) {
      const lat = d.location?.lat;
      const lng = d.location?.lng;
      if (lat == null || lng == null) continue;
      try {
        const { durationSeconds } = await getRoute(lng, lat, pickLng, pickLat);
        if (durationSeconds < bestDuration) {
          bestDuration = durationSeconds;
          best = d;
        }
      } catch (err) {
        continue;
      }
    }
    return best ? { id: best.id, etaSeconds: bestDuration } : null;
  }
}

module.exports = NearestByETAStrategy;
