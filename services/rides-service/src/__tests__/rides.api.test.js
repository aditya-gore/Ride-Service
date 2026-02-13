process.env.NODE_ENV = 'test';

const request = require('supertest');
const axios = require('axios');
const mongoose = require('mongoose');
const { sign } = require('@ride-service/shared/jwt');
const config = require('@ride-service/shared/config');
const { osrm } = require('@ride-service/shared');
const app = require('../app');
const { connectDb } = require('../db');
const VehicleType = require('../models/VehicleType');

jest.mock('axios');
jest.mock('@ride-service/shared', () => ({
  ...jest.requireActual('@ride-service/shared'),
  osrm: { getRoute: jest.fn() },
}));

describe('Rides API', () => {
  let riderToken;
  const riderId = '507f1f77bcf86cd799439012';

  beforeAll(async () => {
    await connectDb();
    await VehicleType.create({ name: 'Economy', baseFare: 5, perKm: 2, perMinute: 0.5 });
    riderToken = sign(
      { userId: riderId, role: 'rider' },
      config.jwt.accessSecret,
      config.jwt.accessExpiry
    );
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    osrm.getRoute.mockResolvedValue({ distanceMeters: 5000, durationSeconds: 600 });
    axios.get.mockResolvedValue({
      data: { data: [{ id: 'driver-1', location: { lat: 1, lng: 1 } }] },
    });
  });

  describe('GET /vehicle-types', () => {
    it('returns 200 with list of vehicle types', async () => {
      const res = await request(app).get('/vehicle-types');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('GET /health', () => {
    it('returns 200', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.service).toBe('rides');
    });
  });

  describe('POST /rides', () => {
    it('returns 201 with ride when driver available', async () => {
      const vt = await VehicleType.findOne().lean();
      const res = await request(app)
        .post('/rides')
        .set('Authorization', `Bearer ${riderToken}`)
        .send({
          pickupLat: 1,
          pickupLng: 1,
          dropoffLat: 2,
          dropoffLng: 2,
          vehicleTypeId: vt._id.toString(),
        });
      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.status).toBe('matched');
    });
  });
});
