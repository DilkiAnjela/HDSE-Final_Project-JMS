'use strict';

const prisonService = require('../services/prisonService');

/**
 * GET /api/prisons
 */
async function getPrisons(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const { search, status, prison_type, district, page, limit } = req.validatedQuery || req.query;

    const result = await prisonService.listPrisons({
      authUser,
      search,
      status,
      prison_type,
      district,
      page,
      limit
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/prisons/:id
 */
async function getPrisonById(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const prison = await prisonService.getPrisonById({
      prisonId: req.params.id,
      authUser
    });

    if (!prison) {
      return res.status(404).json({ success: false, error: 'Prison facility not found.' });
    }

    return res.status(200).json({ success: true, data: prison });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/prisons (SYSTEM_ADMIN only)
 */
async function createPrison(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const created = await prisonService.createPrison({
      prisonData: req.body,
      authUser,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });

    return res.status(201).json({
      success: true,
      message: 'Prison facility registered successfully.',
      data: created
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT / PATCH /api/prisons/:id
 */
async function updatePrison(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const updated = await prisonService.updatePrison({
      prisonId: req.params.id,
      prisonData: req.body,
      authUser,
      ipAddress: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent']
    });

    return res.status(200).json({
      success: true,
      message: 'Prison facility updated successfully.',
      data: updated
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/prisons/cells (SYSTEM_ADMIN only)
 * Returns all prisons alongside their grouped cells and system-wide cell summary metrics.
 */
async function getAllCellsByPrison(req, res, next) {
  try {
    const authUser = req.session.authenticatedUser;
    const { prisonId, search, status, security_level } = req.query;

    const result = await prisonService.listAllCellsByPrison({
      authUser,
      prisonId,
      search,
      status,
      securityLevel: security_level
    });

    return res.status(200).json({
      success: true,
      data: result.prisons,
      summary: result.summary
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getPrisons,
  getPrisonById,
  createPrison,
  updatePrison,
  getAllCellsByPrison
};
