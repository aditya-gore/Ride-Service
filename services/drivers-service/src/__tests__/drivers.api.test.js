process.env.NODE_ENV = 'test';

const request = require('supertest');
const mongoose = require('mongoose');
const { sign } = require('@ride-service/shared/jwt');
const config = require('@ride-service/shared/config');
const app = require('../app');
const { connectDb } = require('../db');

describe('Drivers API', () => {
  const userId = '507f1f77bcf86cd799439011';
  let driverToken;

  beforeAll(async () => {
    await connectDb();
    driverToken = sign(
      { userId, role: 'driver' },
      config.jwt.accessSecret,
      config.jwt.accessExpiry
    );
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  describe('POST /drivers', () => {
    it('returns 201 with driver when authenticated as driver', async () => {
      const res = await request(app)
        .post('/drivers')
        .set('Authorization', `Bearer ${driverToken}`)
        .send({ vehicleTypeId: 'vt1', vehicleName: 'Car', licensePlate: 'ABC', lat: 1, lng: 2 });
      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.userId).toBe(userId);
    });

    it('returns 403 when not driver role', async () => {
      const riderToken = sign(
        { userId: 'u2', role: 'rider' },
        config.jwt.accessSecret,
        config.jwt.accessExpiry
      );
      const res = await request(app)
        .post('/drivers')
        .set('Authorization', `Bearer ${riderToken}`)
        .send({ vehicleTypeId: 'vt1' });
      expect(res.status).toBe(403);
    });
  });

  describe('GET /health', () => {
    it('returns 200', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.service).toBe('drivers');
    });
  });
});
