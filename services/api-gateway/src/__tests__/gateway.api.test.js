process.env.NODE_ENV = 'test';

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });
const request = require('supertest');
const app = require('../app');

describe('API Gateway', () => {
  describe('GET /health', () => {
    it('returns 200 with status ok', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok', service: 'api-gateway' });
    });
  });

  describe('GET /api-docs', () => {
    it('returns 200', async () => {
      const res = await request(app).get('/api-docs/');
      expect(res.status).toBe(200);
    });
  });

  describe('GET /openapi.json', () => {
    it('returns 200 with OpenAPI spec', async () => {
      const res = await request(app).get('/openapi.json');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('openapi');
      expect(res.body).toHaveProperty('paths');
    });
  });
});
