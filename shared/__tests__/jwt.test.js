const jwt = require('jsonwebtoken');
const { UnauthorizedError } = require('../errors');
const { sign, verifyAccess, verifyRefresh } = require('../jwt');

jest.mock('jsonwebtoken');

describe('jwt', () => {
  const secret = 'test-secret';

  describe('sign', () => {
    it('returns token string from jwt.sign', () => {
      jwt.sign.mockReturnValue('fake-token');
      const result = sign({ userId: 'u1', role: 'rider' }, secret, '15m');
      expect(result).toBe('fake-token');
      expect(jwt.sign).toHaveBeenCalledWith(
        { userId: 'u1', role: 'rider' },
        secret,
        { expiresIn: '15m' }
      );
    });
  });

  describe('verifyAccess', () => {
    it('returns { userId, role } for valid token', () => {
      jwt.verify.mockReturnValue({ userId: 'u1', role: 'driver' });
      const result = verifyAccess('valid-token', secret);
      expect(result).toEqual({ userId: 'u1', role: 'driver' });
    });

    it('throws UnauthorizedError when token is missing', () => {
      expect(() => verifyAccess(null, secret)).toThrow(UnauthorizedError);
      expect(() => verifyAccess('', secret)).toThrow(UnauthorizedError);
      expect(() => verifyAccess(undefined, secret)).toThrow(UnauthorizedError);
    });

    it('throws UnauthorizedError when payload missing userId or role', () => {
      jwt.verify.mockReturnValue({ userId: 'u1' });
      expect(() => verifyAccess('t', secret)).toThrow(UnauthorizedError);
      jwt.verify.mockReturnValue({ role: 'admin' });
      expect(() => verifyAccess('t', secret)).toThrow(UnauthorizedError);
    });

    it('throws UnauthorizedError on TokenExpiredError', () => {
      const err = new Error('jwt expired');
      err.name = 'TokenExpiredError';
      jwt.verify.mockImplementation(() => {
        throw err;
      });
      expect(() => verifyAccess('t', secret)).toThrow(UnauthorizedError);
      expect(() => verifyAccess('t', secret)).toThrow('Token expired');
    });

    it('throws UnauthorizedError on JsonWebTokenError', () => {
      const err = new Error('invalid signature');
      err.name = 'JsonWebTokenError';
      jwt.verify.mockImplementation(() => {
        throw err;
      });
      expect(() => verifyAccess('t', secret)).toThrow(UnauthorizedError);
      expect(() => verifyAccess('t', secret)).toThrow('Invalid token');
    });
  });

  describe('verifyRefresh', () => {
    it('returns { userId, tokenId } for valid token', () => {
      jwt.verify.mockReturnValue({ userId: 'u1', tokenId: 'tid1' });
      const result = verifyRefresh('valid-token', secret);
      expect(result).toEqual({ userId: 'u1', tokenId: 'tid1' });
    });

    it('throws UnauthorizedError when token is missing', () => {
      expect(() => verifyRefresh(null, secret)).toThrow(UnauthorizedError);
      expect(() => verifyRefresh('', secret)).toThrow('Missing refresh token');
    });

    it('throws UnauthorizedError when payload missing userId', () => {
      jwt.verify.mockReturnValue({ tokenId: 'tid1' });
      expect(() => verifyRefresh('t', secret)).toThrow(UnauthorizedError);
    });

    it('throws UnauthorizedError on TokenExpiredError', () => {
      const err = new Error('jwt expired');
      err.name = 'TokenExpiredError';
      jwt.verify.mockImplementation(() => {
        throw err;
      });
      expect(() => verifyRefresh('t', secret)).toThrow('Refresh token expired');
    });

    it('throws UnauthorizedError on JsonWebTokenError', () => {
      const err = new Error('invalid token');
      err.name = 'JsonWebTokenError';
      jwt.verify.mockImplementation(() => {
        throw err;
      });
      expect(() => verifyRefresh('t', secret)).toThrow('Invalid refresh token');
    });
  });
});
