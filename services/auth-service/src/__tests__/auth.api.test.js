process.env.NODE_ENV = 'test';

const request = require('supertest');
const axios = require('axios');
const mongoose = require('mongoose');
const app = require('../app');
const { connectDb } = require('../db');

jest.mock('axios');

describe('Auth API', () => {
  beforeAll(async () => {
    await connectDb();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    axios.post.mockImplementation((url, body) =>
      Promise.resolve({
        data: { id: `user-${(body.email || '').replace(/@/g, '-')}`, email: body.email, name: body.name, role: body.role },
      })
    );
    axios.get.mockImplementation((url) => {
      const id = url.split('/').filter(Boolean).pop();
      return Promise.resolve({
        data: { id, email: 'user@test.com', name: 'User', role: 'rider' },
      });
    });
  });

  describe('POST /auth/register', () => {
    it('returns 201 with accessToken and refreshToken', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({ email: 'rider@test.com', password: 'secret123', name: 'Rider', role: 'rider' });
      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
      expect(res.body).toHaveProperty('expiresIn');
    });

    it('returns 400 for duplicate email', async () => {
      await request(app)
        .post('/auth/register')
        .send({ email: 'dup@test.com', password: 'secret', name: 'First', role: 'rider' });
      const res = await request(app)
        .post('/auth/register')
        .send({ email: 'dup@test.com', password: 'secret', name: 'Second', role: 'rider' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatchObject({ code: 'BAD_REQUEST' });
    });

    it('returns 400 when role is not rider or driver', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({ email: 'a@b.com', password: 'x', name: 'A', role: 'admin' });
      expect(res.status).toBe(400);
    });
  });

  describe('POST /auth/login', () => {
    it('returns 200 with tokens for valid credentials', async () => {
      await request(app)
        .post('/auth/register')
        .send({ email: 'login@test.com', password: 'pass', name: 'U', role: 'rider' });
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'login@test.com', password: 'pass' });
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
    });

    it('returns 401 for wrong password', async () => {
      await request(app)
        .post('/auth/register')
        .send({ email: 'wrong@test.com', password: 'right', name: 'U', role: 'rider' });
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'wrong@test.com', password: 'wrong' });
      expect(res.status).toBe(401);
    });
  });

  describe('POST /auth/refresh', () => {
    it('returns 200 with new tokens for valid refresh token', async () => {
      const reg = await request(app)
        .post('/auth/register')
        .send({ email: 'refresh@test.com', password: 'p', name: 'U', role: 'rider' });
      const refreshToken = reg.body.refreshToken;
      const res = await request(app)
        .post('/auth/refresh')
        .send({ refreshToken });
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
    });
  });

  describe('GET /health', () => {
    it('returns 200 with status ok', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok', service: 'auth' });
    });
  });
});
