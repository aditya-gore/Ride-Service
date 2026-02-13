const NearestByDistanceStrategy = require('./NearestByDistanceStrategy');

describe('NearestByDistanceStrategy', () => {
  let strategy;

  beforeEach(() => {
    strategy = new NearestByDistanceStrategy();
  });

  it('returns null for empty candidates', async () => {
    const result = await strategy.selectDriver([], { lat: 0, lng: 0 }, {});
    expect(result).toBeNull();
  });

  it('returns nearest driver by haversine distance to pickup', async () => {
    const pickup = { lat: 0, lng: 0 };
    const candidates = [
      { id: 'd1', location: { lat: 1, lng: 0 } },
      { id: 'd2', location: { lat: 0.1, lng: 0 } },
      { id: 'd3', location: { lat: 2, lng: 0 } },
    ];
    const result = await strategy.selectDriver(candidates, pickup, {});
    expect(result).toEqual({ id: 'd2' });
  });

  it('skips candidates with missing location', async () => {
    const pickup = { lat: 0, lng: 0 };
    const candidates = [
      { id: 'd1', location: {} },
      { id: 'd2', location: { lat: 0.01, lng: 0 } },
    ];
    const result = await strategy.selectDriver(candidates, pickup, {});
    expect(result).toEqual({ id: 'd2' });
  });

  it('returns null when all candidates have missing location', async () => {
    const pickup = { lat: 0, lng: 0 };
    const candidates = [
      { id: 'd1', location: {} },
      { id: 'd2', location: { lat: null, lng: 0 } },
    ];
    const result = await strategy.selectDriver(candidates, pickup, {});
    expect(result).toBeNull();
  });
});
