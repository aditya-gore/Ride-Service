const {
  AppError,
  BadRequestError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  ValidationError,
} = require('../errors');

describe('errors', () => {
  describe('AppError', () => {
    it('sets message, statusCode 500, code INTERNAL_ERROR by default', () => {
      const err = new AppError('Something broke');
      expect(err.message).toBe('Something broke');
      expect(err.statusCode).toBe(500);
      expect(err.code).toBe('INTERNAL_ERROR');
      expect(err.name).toBe('AppError');
    });

    it('allows custom statusCode and code', () => {
      const err = new AppError('Custom', 418, 'TEAPOT');
      expect(err.statusCode).toBe(418);
      expect(err.code).toBe('TEAPOT');
    });

    it('toJSON returns expected shape', () => {
      const err = new AppError('Test message', 500, 'CODE');
      expect(err.toJSON()).toEqual({
        error: { code: 'CODE', message: 'Test message' },
      });
    });
  });

  describe('BadRequestError', () => {
    it('has statusCode 400 and default code BAD_REQUEST', () => {
      const err = new BadRequestError();
      expect(err.statusCode).toBe(400);
      expect(err.code).toBe('BAD_REQUEST');
      expect(err.message).toBe('Bad request');
    });

    it('toJSON shape', () => {
      const err = new BadRequestError('Invalid input');
      expect(err.toJSON()).toEqual({ error: { code: 'BAD_REQUEST', message: 'Invalid input' } });
    });
  });

  describe('UnauthorizedError', () => {
    it('has statusCode 401 and default code UNAUTHORIZED', () => {
      const err = new UnauthorizedError();
      expect(err.statusCode).toBe(401);
      expect(err.code).toBe('UNAUTHORIZED');
    });
  });

  describe('ForbiddenError', () => {
    it('has statusCode 403 and default code FORBIDDEN', () => {
      const err = new ForbiddenError();
      expect(err.statusCode).toBe(403);
      expect(err.code).toBe('FORBIDDEN');
    });
  });

  describe('NotFoundError', () => {
    it('has statusCode 404 and default code NOT_FOUND', () => {
      const err = new NotFoundError();
      expect(err.statusCode).toBe(404);
      expect(err.code).toBe('NOT_FOUND');
    });
  });

  describe('ConflictError', () => {
    it('has statusCode 409 and default code CONFLICT', () => {
      const err = new ConflictError();
      expect(err.statusCode).toBe(409);
      expect(err.code).toBe('CONFLICT');
    });
  });

  describe('ValidationError', () => {
    it('has statusCode 422 and default code VALIDATION_ERROR', () => {
      const err = new ValidationError();
      expect(err.statusCode).toBe(422);
      expect(err.code).toBe('VALIDATION_ERROR');
    });
  });
});
