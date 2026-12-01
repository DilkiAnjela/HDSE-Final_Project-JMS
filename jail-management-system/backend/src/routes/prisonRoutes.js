'use strict';

const express = require('express');
const router = express.Router();
const prisonController = require('../controllers/prisonController');
const { isAuthenticated } = require('../middleware/authenticate');
const { requireRole, requireAdmin } = require('../middleware/authorize');
const { validateBody, validateParams, validateQuery } = require('../middleware/validate');
const { idParamSchema } = require('../validators/commonValidator');
const {
  listPrisonsQuerySchema,
  createPrisonSchema,
  updatePrisonSchema
} = require('../validators/prisonValidator');

router.use(isAuthenticated);

// Read & update authorized prison records (SYSTEM_ADMIN: all; PRISON_OFFICER: assigned prison only)
router.get('/', requireRole('SYSTEM_ADMIN', 'PRISON_OFFICER'), validateQuery(listPrisonsQuerySchema), prisonController.getPrisons);
router.get('/:id', requireRole('SYSTEM_ADMIN', 'PRISON_OFFICER'), validateParams(idParamSchema), prisonController.getPrisonById);
router.put('/:id', requireRole('SYSTEM_ADMIN', 'PRISON_OFFICER'), validateParams(idParamSchema), validateBody(updatePrisonSchema), prisonController.updatePrison);
router.patch('/:id', requireRole('SYSTEM_ADMIN', 'PRISON_OFFICER'), validateParams(idParamSchema), validateBody(updatePrisonSchema), prisonController.updatePrison);

// Creating new prison facilities is restricted strictly to SYSTEM_ADMIN
router.post('/', requireAdmin, validateBody(createPrisonSchema), prisonController.createPrison);

module.exports = router;
