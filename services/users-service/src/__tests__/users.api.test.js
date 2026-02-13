process.env.NODE_ENV = 'test';

const request = require('supertest');
const mongoose = require('mongoose');
const { sign } = require('@ride-service/shared/jwt');
const config = require('@ride-service/shared/config');
const app = require('../app');
const { connectDb } = require('../db');

describe('Users API', () => {
  let accessToken;

  beforeAll(async () => {
    await connectDb();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  beforeEach(async () => {
    const createRes = await request(app)
      .post('/users')
      .send({ email: `user-${Date.now()}@test.com`, name: 'Test User', role: 'rider' });
    const user = createRes.body;
    accessToken = sign(
      { userId: user.id, role: user.role },
      config.jwt.accessSecret,
      config.jwt.accessExpiry
    );
  });

  describe('POST /users', () => {
    it('returns 201 with user', async () => {
      const res = await request(app)
        .post('/users')
        .send({ email: 'new@test.com', name: 'New', role: 'rider' });
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ email: 'new@test.com', name: 'New', role: 'rider' });
      expect(res.body).toHaveProperty('id');
    });

    it('returns 409 for duplicate email', async () => {
      await request(app).post('/users').send({ email: 'dup@test.com', name: 'First', role: 'rider' });
      const res = await request(app).post('/users').send({ email: 'dup@test.com', name: 'Second', role: 'rider' });
      expect(res.status).toBe(409);
    });
  });

  describe('GET /users/:id', () => {
    it('returns 200 with user when authorized', async () => {
      const createRes = await request(app)
        .post('/users')
        .send({ email: 'get@test.com', name: 'Get', role: 'rider' });
      const token = sign(
        { userId: createRes.body.id, role: 'rider' },
        config.jwt.accessSecret,
        config.jwt.accessExpiry
      );
      const res = await request(app)
        .get(`/users/${createRes.body.id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.email).toBe('get@test.com');
    });

    it('returns 401 without token', async () => {
      const res = await request(app).get('/users/some-id');
      expect(res.status).toBe(401);
    });
  });

  describe('GET /health', () => {
    it('returns 200', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.service).toBe('users');
    });
  });
});
