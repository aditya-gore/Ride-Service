const DriverMatchingStrategy = require('./DriverMatchingStrategy');

/**
 * Select the driver whose current location is nearest to pickup (by straight-line distance).
 * Fast, no external calls; good when OSRM is rate-limited.
 */
class NearestByDistanceStrategy extends DriverMatchingStrategy {
  async selectDriver(candidates, pickup, context) {
    if (!candidates.length) return null;
    const pickLat = pickup.lat;
    const pickLng = pickup.lng;
    let best = null;
    let bestDist = Infinity;
    for (const d of candidates) {
      const lat = d.location?.lat;
      const lng = d.location?.lng;
      if (lat == null || lng == null) continue;
      const dist = this._haversine(pickLat, pickLng, lat, lng);
      if (dist < bestDist) {
        bestDist = dist;
        best = d;
      }
    }
    return best ? { id: best.id } : null;
  }

  _haversine(lat1, lon1, lat2, lon2) {
    const R = 6371e3;
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
}

module.exports = NearestByDistanceStrategy;
