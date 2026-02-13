const FareCalculationStrategy = require('./FareCalculationStrategy');

/**
 * Fare = baseFare + (distanceKm * perKm) + (durationMin * perMinute).
 * Amount in same unit as vehicle type (e.g. dollars).
 */
class VehicleTypeFareStrategy extends FareCalculationStrategy {
  calculate(vehicleType, distanceMeters, durationSeconds) {
    const base = vehicleType.baseFare || 0;
    const perKm = vehicleType.perKm || 0;
    const perMinute = vehicleType.perMinute || 0;
    const km = distanceMeters / 1000;
    const minutes = durationSeconds / 60;
    const amount = base + km * perKm + minutes * perMinute;
    return Math.round(amount * 100) / 100;
  }
}

module.exports = VehicleTypeFareStrategy;
