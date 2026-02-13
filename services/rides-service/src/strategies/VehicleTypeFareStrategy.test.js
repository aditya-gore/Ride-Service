const VehicleTypeFareStrategy = require('./VehicleTypeFareStrategy');

describe('VehicleTypeFareStrategy', () => {
  let strategy;

  beforeEach(() => {
    strategy = new VehicleTypeFareStrategy();
  });

  it('calculates fare as base + km*perKm + minutes*perMinute', () => {
    const vehicleType = { baseFare: 5, perKm: 2, perMinute: 0.5 };
    const amount = strategy.calculate(vehicleType, 10000, 600); // 10 km, 10 min
    expect(amount).toBe(5 + 20 + 5); // 30
  });

  it('rounds to two decimal places', () => {
    const vehicleType = { baseFare: 1.11, perKm: 1.111, perMinute: 0 };
    const amount = strategy.calculate(vehicleType, 1000, 0); // 1 km
    expect(amount).toBe(Math.round(2.221 * 100) / 100);
  });

  it('treats missing baseFare/perKm/perMinute as 0', () => {
    const vehicleType = {};
    const amount = strategy.calculate(vehicleType, 5000, 300);
    expect(amount).toBe(0);
  });

  it('handles zero distance and duration', () => {
    const vehicleType = { baseFare: 10, perKm: 1, perMinute: 0.2 };
    const amount = strategy.calculate(vehicleType, 0, 0);
    expect(amount).toBe(10);
  });
});
