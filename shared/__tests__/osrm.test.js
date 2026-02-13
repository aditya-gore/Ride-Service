const axios = require('axios');
const { AppError } = require('../errors');
const { getRoute, getRideRoute } = require('../osrm');

jest.mock('axios');

describe('osrm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getRoute', () => {
    it('returns distanceMeters and durationSeconds when OSRM returns Ok', async () => {
      axios.get.mockResolvedValue({
        data: {
          code: 'Ok',
          routes: [{ distance: 5000.3, duration: 600.7 }],
        },
      });
      const result = await getRoute(1, 2, 3, 4);
      expect(result).toEqual({ distanceMeters: 5000, durationSeconds: 601 });
      expect(axios.get).toHaveBeenCalledWith(
        'https://router.project-osrm.org/route/v1/driving/1,2;3,4?overview=false',
        { timeout: 5000 }
      );
    });

    it('uses custom baseUrl when provided', async () => {
      axios.get.mockResolvedValue({
        data: { code: 'Ok', routes: [{ distance: 100, duration: 20 }] },
      });
      await getRoute(0, 0, 1, 1, 'http://custom');
      expect(axios.get).toHaveBeenCalledWith(
        'http://custom/route/v1/driving/0,0;1,1?overview=false',
        { timeout: 5000 }
      );
    });

    it('throws AppError ROUTE_NOT_FOUND when code is not Ok', async () => {
      axios.get.mockResolvedValue({ data: { code: 'NoRoute' } });
      await expect(getRoute(1, 2, 3, 4)).rejects.toThrow(AppError);
      await expect(getRoute(1, 2, 3, 4)).rejects.toMatchObject({
        statusCode: 422,
        code: 'ROUTE_NOT_FOUND',
      });
    });

    it('throws AppError ROUTE_NOT_FOUND when routes is empty', async () => {
      axios.get.mockResolvedValue({ data: { code: 'Ok', routes: [] } });
      await expect(getRoute(1, 2, 3, 4)).rejects.toThrow(AppError);
      await expect(getRoute(1, 2, 3, 4)).rejects.toMatchObject({ code: 'ROUTE_NOT_FOUND' });
    });

    it('throws AppError OSRM_RATE_LIMIT on 429', async () => {
      axios.get.mockRejectedValue({ response: { status: 429 } });
      await expect(getRoute(1, 2, 3, 4)).rejects.toMatchObject({
        statusCode: 429,
        code: 'OSRM_RATE_LIMIT',
      });
    });

    it('throws AppError OSRM_UNAVAILABLE on ECONNABORTED', async () => {
      const err = new Error('timeout');
      err.code = 'ECONNABORTED';
      axios.get.mockRejectedValue(err);
      await expect(getRoute(1, 2, 3, 4)).rejects.toMatchObject({
        statusCode: 503,
        code: 'OSRM_UNAVAILABLE',
      });
    });

    it('throws AppError OSRM_UNAVAILABLE on ENOTFOUND', async () => {
      const err = new Error('getaddrinfo ENOTFOUND');
      err.code = 'ENOTFOUND';
      axios.get.mockRejectedValue(err);
      await expect(getRoute(1, 2, 3, 4)).rejects.toMatchObject({
        code: 'OSRM_UNAVAILABLE',
      });
    });

    it('throws AppError OSRM_ERROR for other axios errors', async () => {
      axios.get.mockRejectedValue(new Error('Network error'));
      await expect(getRoute(1, 2, 3, 4)).rejects.toMatchObject({
        statusCode: 502,
        code: 'OSRM_ERROR',
      });
    });

    it('rethrows existing AppError', async () => {
      const appErr = new AppError('Custom', 400, 'CUSTOM');
      axios.get.mockRejectedValue(appErr);
      await expect(getRoute(1, 2, 3, 4)).rejects.toBe(appErr);
    });
  });

  describe('getRideRoute', () => {
    it('returns pickup and trip distances/durations', async () => {
      axios.get
        .mockResolvedValueOnce({
          data: { code: 'Ok', routes: [{ distance: 1000, duration: 120 }] },
        })
        .mockResolvedValueOnce({
          data: { code: 'Ok', routes: [{ distance: 5000, duration: 600 }] },
        });
      const result = await getRideRoute(
        { lon: 0, lat: 0 },
        { lon: 1, lat: 1 },
        { lon: 2, lat: 2 }
      );
      expect(result).toEqual({
        pickupDistanceMeters: 1000,
        pickupDurationSeconds: 120,
        tripDistanceMeters: 5000,
        tripDurationSeconds: 600,
      });
    });
  });
});
