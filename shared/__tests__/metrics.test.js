const {
  metricsMiddleware,
  metricsHandler,
  register,
  httpRequestDuration,
  httpRequestsTotal,
} = require('../metrics');

describe('metrics', () => {
  describe('metricsMiddleware', () => {
    it('calls next()', () => {
      const next = jest.fn();
      metricsMiddleware({ method: 'GET', path: '/health' }, { on: jest.fn(), statusCode: 200 }, next);
      expect(next).toHaveBeenCalled();
    });

    it('observes duration and increments counter on response finish', (done) => {
      const req = { method: 'GET', path: '/health' };
      const res = { statusCode: 200, setHeader: jest.fn(), end: jest.fn() };
      const finishHandlers = [];
      res.on = (event, fn) => {
        if (event === 'finish') finishHandlers.push(fn);
      };
      const next = jest.fn();
      metricsMiddleware(req, res, next);
      expect(next).toHaveBeenCalled();
      const incSpy = jest.spyOn(httpRequestsTotal, 'inc');
      const observeSpy = jest.spyOn(httpRequestDuration, 'observe');
      finishHandlers.forEach((h) => h());
      setImmediate(() => {
        expect(observeSpy).toHaveBeenCalled();
        expect(incSpy).toHaveBeenCalled();
        done();
      });
    });
  });

  describe('metricsHandler', () => {
    it('sets Content-Type and returns metrics text', async () => {
      const res = { setHeader: jest.fn(), end: jest.fn() };
      await metricsHandler(null, res);
      expect(res.setHeader).toHaveBeenCalledWith('Content-Type', register.contentType);
      expect(res.end).toHaveBeenCalled();
      const output = res.end.mock.calls[0][0];
      expect(typeof output).toBe('string');
      expect(output).toContain('http_request_duration_seconds');
    });
  });
});
