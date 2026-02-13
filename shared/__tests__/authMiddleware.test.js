const { UnauthorizedError, ForbiddenError } = require('../errors');

jest.mock('../jwt', () => ({
  verifyAccess: jest.fn(),
}));
jest.mock('../config', () => ({
  jwt: { accessSecret: 'test-secret' },
}));

const { verifyAccess } = require('../jwt');
const { authMiddleware, requireRole } = require('../middleware/auth');

describe('auth middleware', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('authMiddleware', () => {
    it('sets req.user and calls next when token is valid', () => {
      verifyAccess.mockReturnValue({ userId: 'u1', role: 'rider' });
      const req = { headers: { authorization: 'Bearer token123' } };
      const res = {};
      const next = jest.fn();
      authMiddleware(req, res, next);
      expect(verifyAccess).toHaveBeenCalledWith('token123', 'test-secret');
      expect(req.user).toEqual({ userId: 'u1', role: 'rider' });
      expect(next).toHaveBeenCalledWith();
    });

    it('passes null token when no Authorization header', () => {
      const req = { headers: {} };
      const next = jest.fn();
      authMiddleware(req, {}, next);
      expect(verifyAccess).toHaveBeenCalledWith(null, 'test-secret');
    });

    it('passes null when header does not start with Bearer ', () => {
      verifyAccess.mockImplementation((token) => {
        if (!token) throw new UnauthorizedError('Missing token');
      });
      const req = { headers: { authorization: 'Basic xyz' } };
      const next = jest.fn();
      authMiddleware(req, {}, next);
      expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
    });

    it('calls next(err) when verifyAccess throws', () => {
      verifyAccess.mockImplementation(() => {
        throw new UnauthorizedError('Token expired');
      });
      const req = { headers: { authorization: 'Bearer bad' } };
      const next = jest.fn();
      authMiddleware(req, {}, next);
      expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
    });
  });

  describe('requireRole', () => {
    it('calls next() when req.user.role is in allowed roles', () => {
      const middleware = requireRole('driver', 'admin');
      const req = { user: { userId: 'u1', role: 'driver' } };
      const next = jest.fn();
      middleware(req, {}, next);
      expect(next).toHaveBeenCalledWith();
    });

    it('calls next(ForbiddenError) when req.user.role is not allowed', () => {
      const middleware = requireRole('admin');
      const req = { user: { userId: 'u1', role: 'rider' } };
      const next = jest.fn();
      middleware(req, {}, next);
      expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
    });

    it('calls next(UnauthorizedError) when req.user is missing', () => {
      const middleware = requireRole('admin');
      const req = {};
      const next = jest.fn();
      middleware(req, {}, next);
      expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
    });
  });
});
