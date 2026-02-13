/**
 * Strategy interface for fare calculation.
 * Implementation: VehicleTypeFareStrategy (base + perKm + perMinute from vehicle type).
 */

class FareCalculationStrategy {
  /**
   * @param {object} vehicleType - { baseFare, perKm, perMinute }
   * @param {number} distanceMeters
   * @param {number} durationSeconds
   * @returns {number} fare amount (e.g. in currency minor units or whole units)
   */
  calculate(vehicleType, distanceMeters, durationSeconds) {
    throw new Error('calculate must be implemented');
  }
}

module.exports = FareCalculationStrategy;
