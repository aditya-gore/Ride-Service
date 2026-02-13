/**
 * Strategy interface for driver matching.
 * Implementations: NearestByDistance, NearestByETA.
 */

class DriverMatchingStrategy {
  /**
   * Select one driver from candidates based on pickup location.
   * @param {Array<{ id: string, location: { lat: number, lng: number }, vehicleTypeId: string }>} candidates
   * @param {{ lat: number, lng: number }} pickup
   * @param {object} context - e.g. { getRoute(from, to) }
   * @returns {Promise<{ id: string } | null>}
   */
  async selectDriver(candidates, pickup, context) {
    throw new Error('selectDriver must be implemented');
  }
}

module.exports = DriverMatchingStrategy;
