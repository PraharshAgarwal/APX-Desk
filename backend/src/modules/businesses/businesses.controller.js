'use strict';

const { success, error } = require('../../utils/response');
const service = require('./businesses.service');

async function list(req, res, next) {
  try {
    const retailers = await service.listRetailers(req.query.search);
    return success(res, retailers);
  } catch (err) { next(err); }
}

async function getDetail(req, res, next) {
  try {
    const detail = await service.getRetailerDetail(req.params.id);
    if (!detail.profile) return error(res, 'Business not found', 404, 'NOT_FOUND');
    return success(res, detail);
  } catch (err) { next(err); }
}

async function updateProfile(req, res, next) {
  try {
    const updated = await service.updateProfile(req.params.id, req.body);
    if (!updated) return error(res, 'Business not found', 404, 'NOT_FOUND');
    return success(res, updated, 'Profile updated');
  } catch (err) { next(err); }
}

async function listSalesExecs(req, res, next) {
  try {
    const execs = await service.listSalesExecutives();
    return success(res, execs);
  } catch (err) { next(err); }
}

async function createRetailer(req, res, next) {
  try {
    const created = await service.createRetailer(req.body);
    return success(res, created, 'Retailer created', 201);
  } catch (err) { next(err); }
}

async function deleteRetailer(req, res, next) {
  try {
    const deleted = await service.deleteRetailer(req.params.id);
    return success(res, deleted, 'Retailer deleted');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode, 'CONFLICT');
    next(err);
  }
}

async function deactivateRetailer(req, res, next) {
  try {
    const updated = await service.deactivateRetailer(req.params.id);
    return success(res, updated, 'Retailer deactivated');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode, 'NOT_FOUND');
    next(err);
  }
}

module.exports = { list, getDetail, updateProfile, listSalesExecs, createRetailer, deleteRetailer, deactivateRetailer };
