const userService = require('../services/userService');

async function create(req, res, next) {
  try {
    const { email, name, role } = req.body;
    const user = await userService.create({ email, name, role });
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const { id } = req.params;
    const user = await userService.getById(id);
    res.json(user);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const { id } = req.params;
    const user = await userService.update(id, req.body, req.user.role);
    res.json(user);
  } catch (err) {
    next(err);
  }
}

async function list(req, res, next) {
  try {
    const { role, page, limit } = req.query;
    const result = await userService.list(role, page ? parseInt(page, 10) : 1, limit ? parseInt(limit, 10) : 20);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = { create, getById, update, list };
