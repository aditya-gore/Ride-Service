const bcrypt = require('bcryptjs');
const axios = require('axios');
const Credential = require('../models/Credential');
const RefreshToken = require('../models/RefreshToken');
const { register, login, refresh } = require('./authService');

jest.mock('bcryptjs');
jest.mock('axios');
jest.mock('../models/Credential');
jest.mock('../models/RefreshToken');
jest.mock('@ride-service/shared', () => ({
  config: {
    jwt: {
      accessSecret: 'a',
      refreshSecret: 'r',
      accessExpiry: '15m',
      refreshExpiry: '7d',
    },
    services: { users: 'http://users' },
  },
  jwt: {
    sign: jest.fn(),
    verifyRefresh: jest.fn(),
  },
  BadRequestError: require('../../../../shared/errors').BadRequestError,
  UnauthorizedError: require('../../../../shared/errors').UnauthorizedError,
}));

const { jwt: jwtLib } = require('@ride-service/shared');

describe('authService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jwtLib.sign.mockReturnValue('access-token');
    jwtLib.sign.mockReturnValueOnce('access-token').mockReturnValueOnce('refresh-token');
  });

  describe('register', () => {
    it('returns tokens when registration succeeds', async () => {
      Credential.findOne.mockResolvedValue(null);
      bcrypt.hash.mockResolvedValue('hashed');
      axios.post.mockResolvedValue({ data: { id: 'u1', email: 'a@b.com', role: 'rider' } });
      Credential.create.mockResolvedValue({});
      RefreshToken.create.mockResolvedValue(undefined);

      const result = await register({
        email: 'a@b.com',
        password: 'secret',
        name: 'Alice',
        role: 'rider',
      });

      expect(result).toMatchObject({ accessToken: 'access-token', refreshToken: 'refresh-token' });
      expect(axios.post).toHaveBeenCalledWith('http://users/users', expect.any(Object), expect.any(Object));
      expect(Credential.create).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'u1', email: 'a@b.com', passwordHash: 'hashed' })
      );
    });

    it('throws when email, password, name or role missing', async () => {
      await expect(register({ email: 'a@b.com' })).rejects.toThrow('email, password, name and role are required');
      await expect(register({ email: 'a@b.com', password: 'x', name: 'A', role: '' })).rejects.toThrow();
    });

    it('throws when role is not rider or driver', async () => {
      Credential.findOne.mockResolvedValue(null);
      await expect(
        register({ email: 'a@b.com', password: 'x', name: 'A', role: 'admin' })
      ).rejects.toThrow('role must be rider or driver');
    });

    it('throws when email already registered', async () => {
      Credential.findOne.mockResolvedValue({ email: 'a@b.com' });
      await expect(
        register({ email: 'a@b.com', password: 'x', name: 'A', role: 'rider' })
      ).rejects.toThrow('Email already registered');
    });
  });

  describe('login', () => {
    it('returns tokens when credentials are valid', async () => {
      Credential.findOne.mockResolvedValue({
        userId: 'u1',
        email: 'a@b.com',
        passwordHash: 'hashed',
      });
      bcrypt.compare.mockResolvedValue(true);
      axios.get.mockResolvedValue({ data: { id: 'u1', role: 'rider' } });
      jwtLib.sign.mockReset().mockReturnValueOnce('access').mockReturnValueOnce('refresh');
      RefreshToken.create.mockResolvedValue(undefined);

      const result = await login({ email: 'a@b.com', password: 'secret' });
      expect(result).toMatchObject({ accessToken: 'access', refreshToken: 'refresh' });
      expect(Credential.findOne).toHaveBeenCalledWith({ email: 'a@b.com' });
    });

    it('throws when email or password missing', async () => {
      await expect(login({})).rejects.toThrow('email and password are required');
    });

    it('throws when user not found', async () => {
      Credential.findOne.mockResolvedValue(null);
      await expect(login({ email: 'a@b.com', password: 'x' })).rejects.toThrow('Invalid email or password');
    });

    it('throws when password wrong', async () => {
      Credential.findOne.mockResolvedValue({ userId: 'u1', passwordHash: 'h' });
      bcrypt.compare.mockResolvedValue(false);
      await expect(login({ email: 'a@b.com', password: 'wrong' })).rejects.toThrow('Invalid email or password');
    });
  });

  describe('refresh', () => {
    it('returns new tokens when refresh token is valid', async () => {
      jwtLib.verifyRefresh.mockReturnValue({ userId: 'u1', tokenId: 'tid1' });
      RefreshToken.findOne.mockResolvedValue({
        tokenId: 'tid1',
        userId: 'u1',
        expiresAt: new Date(Date.now() + 86400000),
      });
      axios.get.mockResolvedValue({ data: { id: 'u1', role: 'rider' } });
      RefreshToken.deleteOne.mockResolvedValue({});
      jwtLib.sign.mockReset().mockReturnValueOnce('new-access').mockReturnValueOnce('new-refresh');
      RefreshToken.create.mockResolvedValue(undefined);

      const result = await refresh('valid-refresh-token');
      expect(result).toMatchObject({ accessToken: 'new-access', refreshToken: 'new-refresh' });
      expect(RefreshToken.deleteOne).toHaveBeenCalledWith({ tokenId: 'tid1' });
    });

    it('throws when stored token missing or expired', async () => {
      jwtLib.verifyRefresh.mockReturnValue({ userId: 'u1', tokenId: 'tid1' });
      RefreshToken.findOne.mockResolvedValue(null);
      await expect(refresh('token')).rejects.toThrow('Refresh token invalid or expired');

      RefreshToken.findOne.mockResolvedValue({ expiresAt: new Date(0) });
      await expect(refresh('token')).rejects.toThrow('Refresh token invalid or expired');
    });
  });
});
