const User = require('../models/User');
const { NotFoundError, BadRequestError, ConflictError } = require('@ride-service/shared');

async function create({ email, name, role }) {
  if (!email || !name || !role) throw new BadRequestError('email, name and role are required');
  if (!User.ROLES.includes(role)) throw new BadRequestError(`role must be one of: ${User.ROLES.join(', ')}`);
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw new ConflictError('User with this email already exists');
  const user = await User.create({ email: email.toLowerCase(), name, role });
  return toResponse(user);
}

async function getById(id) {
  const user = await User.findById(id);
  if (!user) throw new NotFoundError('User not found');
  return toResponse(user);
}

async function getByEmail(email) {
  const user = await User.findOne({ email: email?.toLowerCase() });
  if (!user) throw new NotFoundError('User not found');
  return toResponse(user);
}

async function update(id, updates, requesterRole) {
  const user = await User.findById(id);
  if (!user) throw new NotFoundError('User not found');
  const allowed = ['name'];
  if (requesterRole === 'admin') allowed.push('role', 'email');
  for (const key of Object.keys(updates)) {
    if (allowed.includes(key)) user[key] = updates[key];
  }
  await user.save();
  return toResponse(user);
}

async function list(roleFilter, page = 1, limit = 20) {
  const filter = roleFilter ? { role: roleFilter } : {};
  const skip = (Math.max(1, page) - 1) * Math.min(100, Math.max(1, limit));
  const size = Math.min(100, Math.max(1, limit));
  const [users, total] = await Promise.all([
    User.find(filter).skip(skip).limit(size).lean(),
    User.countDocuments(filter),
  ]);
  return {
    data: users.map((u) => toResponse(u)),
    pagination: { page: Math.ceil(skip / size) + 1, limit: size, total },
  };
}

function toResponse(doc) {
  const u = doc.toObject ? doc.toObject() : doc;
  return {
    id: u._id.toString(),
    email: u.email,
    name: u.name,
    role: u.role,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  };
}

module.exports = { create, getById, getByEmail, update, list };
