const User = require('../models/User');
const { create, getById, getByEmail, update, list } = require('./userService');

jest.mock('../models/User', () => ({
  ROLES: ['rider', 'driver', 'admin'],
  findOne: jest.fn(),
  findById: jest.fn(),
  find: jest.fn(),
  countDocuments: jest.fn(),
  create: jest.fn(),
}));

describe('userService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('creates user and returns response shape', async () => {
      User.findOne.mockResolvedValue(null);
      const created = {
        _id: { toString: () => 'u1' },
        email: 'a@b.com',
        name: 'Alice',
        role: 'rider',
        createdAt: new Date(),
        updatedAt: new Date(),
        toObject: function () {
          return { _id: this._id, email: this.email, name: this.name, role: this.role, createdAt: this.createdAt, updatedAt: this.updatedAt };
        },
      };
      User.create.mockResolvedValue(created);

      const result = await create({ email: 'a@b.com', name: 'Alice', role: 'rider' });
      expect(result).toMatchObject({ id: 'u1', email: 'a@b.com', name: 'Alice', role: 'rider' });
      expect(User.create).toHaveBeenCalledWith({ email: 'a@b.com', name: 'Alice', role: 'rider' });
    });

    it('throws when email, name or role missing', async () => {
      await expect(create({})).rejects.toThrow('email, name and role are required');
    });

    it('throws when role invalid', async () => {
      await expect(create({ email: 'a@b.com', name: 'A', role: 'invalid' })).rejects.toThrow('role must be one of');
    });

    it('throws ConflictError when email exists', async () => {
      User.findOne.mockResolvedValue({ email: 'a@b.com' });
      await expect(create({ email: 'a@b.com', name: 'A', role: 'rider' })).rejects.toThrow('User with this email already exists');
    });
  });

  describe('getById', () => {
    it('returns user when found', async () => {
      const doc = {
        _id: { toString: () => 'u1' },
        email: 'a@b.com',
        name: 'Alice',
        role: 'rider',
        toObject: function () {
          return { _id: this._id, email: this.email, name: this.name, role: this.role };
        },
      };
      User.findById.mockResolvedValue(doc);
      const result = await getById('u1');
      expect(result.id).toBe('u1');
      expect(User.findById).toHaveBeenCalledWith('u1');
    });

    it('throws NotFoundError when not found', async () => {
      User.findById.mockResolvedValue(null);
      await expect(getById('none')).rejects.toThrow('User not found');
    });
  });

  describe('getByEmail', () => {
    it('returns user when found', async () => {
      const doc = {
        _id: { toString: () => 'u1' },
        email: 'a@b.com',
        name: 'Alice',
        role: 'rider',
        toObject: function () {
          return { _id: this._id, email: this.email, name: this.name, role: this.role };
        },
      };
      User.findOne.mockResolvedValue(doc);
      const result = await getByEmail('a@b.com');
      expect(result.email).toBe('a@b.com');
    });

    it('throws NotFoundError when not found', async () => {
      User.findOne.mockResolvedValue(null);
      await expect(getByEmail('x@y.com')).rejects.toThrow('User not found');
    });
  });

  describe('update', () => {
    it('updates allowed fields for non-admin (name only)', async () => {
      const doc = {
        _id: 'u1',
        name: 'Old',
        email: 'a@b.com',
        role: 'rider',
        save: jest.fn().mockResolvedValue(undefined),
        toObject: function () {
          return { _id: this._id, name: this.name, email: this.email, role: this.role };
        },
      };
      User.findById.mockResolvedValue(doc);
      const result = await update('u1', { name: 'New' }, 'rider');
      expect(doc.name).toBe('New');
      expect(doc.save).toHaveBeenCalled();
    });

    it('allows admin to update role and email', async () => {
      const doc = {
        _id: 'u1',
        name: 'A',
        email: 'old@b.com',
        role: 'rider',
        save: jest.fn().mockResolvedValue(undefined),
        toObject: function () {
          return { _id: this._id, name: this.name, email: this.email, role: this.role };
        },
      };
      User.findById.mockResolvedValue(doc);
      await update('u1', { role: 'admin', email: 'new@b.com' }, 'admin');
      expect(doc.role).toBe('admin');
      expect(doc.email).toBe('new@b.com');
    });

    it('throws NotFoundError when user not found', async () => {
      User.findById.mockResolvedValue(null);
      await expect(update('none', { name: 'X' }, 'rider')).rejects.toThrow('User not found');
    });
  });

  describe('list', () => {
    it('returns paginated list with role filter', async () => {
      const users = [
        { _id: { toString: () => 'u1' }, email: 'a@b.com', name: 'A', role: 'rider', createdAt: new Date(), updatedAt: new Date() },
      ];
      User.find.mockReturnValue({ skip: jest.fn().mockReturnThis(), limit: jest.fn().mockReturnThis(), lean: jest.fn().mockResolvedValue(users) });
      User.countDocuments.mockResolvedValue(1);
      const result = await list('rider', 1, 20);
      expect(result.data).toHaveLength(1);
      expect(result.pagination).toMatchObject({ total: 1 });
      expect(User.find).toHaveBeenCalledWith({ role: 'rider' });
    });

    it('uses empty filter when no roleFilter', async () => {
      User.find.mockReturnValue({ skip: jest.fn().mockReturnThis(), limit: jest.fn().mockReturnThis(), lean: jest.fn().mockResolvedValue([]) });
      User.countDocuments.mockResolvedValue(0);
      await list(null, 1, 10);
      expect(User.find).toHaveBeenCalledWith({});
    });
  });
});
