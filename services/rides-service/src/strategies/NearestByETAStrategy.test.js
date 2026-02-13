const NearestByETAStrategy = require('./NearestByETAStrategy');

describe('NearestByETAStrategy', () => {
  let strategy;

  beforeEach(() => {
    strategy = new NearestByETAStrategy();
  });

  it('returns null for empty candidates', async () => {
    const result = await strategy.selectDriver([], { lat: 0, lng: 0 }, { getRoute: jest.fn() });
    expect(result).toBeNull();
  });

  it('returns null when context has no getRoute', async () => {
    const candidates = [{ id: 'd1', location: { lat: 1, lng: 0 } }];
    const result = await strategy.selectDriver(candidates, { lat: 0, lng: 0 }, {});
    expect(result).toBeNull();
  });

  it('selects driver with smallest ETA (durationSeconds)', async () => {
    const pickup = { lat: 0, lng: 0 };
    const candidates = [
      { id: 'd1', location: { lat: 1, lng: 0 } },
      { id: 'd2', location: { lat: 2, lng: 0 } },
      { id: 'd3', location: { lat: 0.5, lng: 0 } },
    ];
    const getRoute = jest.fn()
      .mockResolvedValueOnce({ durationSeconds: 300 })
      .mockResolvedValueOnce({ durationSeconds: 600 })
      .mockResolvedValueOnce({ durationSeconds: 120 });
    const result = await strategy.selectDriver(candidates, pickup, { getRoute });
    expect(result).toEqual({ id: 'd3', etaSeconds: 120 });
    expect(getRoute).toHaveBeenCalledTimes(3);
  });

  it('skips candidates when getRoute throws', async () => {
    const pickup = { lat: 0, lng: 0 };
    const candidates = [
      { id: 'd1', location: { lat: 1, lng: 0 } },
      { id: 'd2', location: { lat: 0.1, lng: 0 } },
    ];
    const getRoute = jest.fn()
      .mockRejectedValueOnce(new Error('OSRM error'))
      .mockResolvedValueOnce({ durationSeconds: 60 });
    const result = await strategy.selectDriver(candidates, pickup, { getRoute });
    expect(result).toEqual({ id: 'd2', etaSeconds: 60 });
  });

  it('skips candidates with missing location', async () => {
    const pickup = { lat: 0, lng: 0 };
    const candidates = [
      { id: 'd1', location: {} },
      { id: 'd2', location: { lat: 0, lng: 0 } },
    ];
    const getRoute = jest.fn().mockResolvedValue({ durationSeconds: 100 });
    const result = await strategy.selectDriver(candidates, pickup, { getRoute });
    expect(result).toEqual({ id: 'd2', etaSeconds: 100 });
    expect(getRoute).toHaveBeenCalledTimes(1);
  });
});
