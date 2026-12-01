'use strict';

const express = require('express');
const router = express.Router();
const prisonController = require('../controllers/prisonController');
const { isAuthenticated } = require('../middleware/authenticate');
const { requireAdmin } = require('../middleware/authorize');
const { validateBody, validateParams, validateQuery } = require('../middleware/validate');
const { idParamSchema } = require('../validators/commonValidator');
const {
  listPrisonsQuerySchema,
  listPrisonCellsQuerySchema,
  createPrisonSchema,
  updatePrisonSchema
} = require('../validators/prisonValidator');

// Prison master records & cross-prison cell monitoring are restricted strictly to SYSTEM_ADMIN
router.use(isAuthenticated);
router.use(requireAdmin);

router.get('/', validateQuery(listPrisonsQuerySchema), prisonController.getPrisons);
router.get('/cells', validateQuery(listPrisonCellsQuerySchema), prisonController.getAllCellsByPrison);
router.get('/:id', validateParams(idParamSchema), prisonController.getPrisonById);
router.post('/', validateBody(createPrisonSchema), prisonController.createPrison);
router.put('/:id', validateParams(idParamSchema), validateBody(updatePrisonSchema), prisonController.updatePrison);
router.patch('/:id', validateParams(idParamSchema), validateBody(updatePrisonSchema), prisonController.updatePrison);

module.exports = router;
