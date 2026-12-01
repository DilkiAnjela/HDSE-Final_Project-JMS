const express = require('express');
const router = express.Router();
const officerController = require('../controllers/officerController');
const { isAuthenticated } = require('../middleware/authenticate');
const { requireRole } = require('../middleware/authorize');
const { validateBody, validateParams, validateQuery } = require('../middleware/validate');
const { idParamSchema, paginationQuerySchema } = require('../validators/commonValidator');
const uploadInmatePhoto = require('../middleware/inmatePhotoUpload');
const { verifyUploadedImageMagicBytes } = uploadInmatePhoto;
const {
  registerPrisonerSchema,
  registerVisitorSchema,
  createIncidentSchema,
  requestTransferSchema,
  createCellSchema,
  updateCellSchema
} = require('../validators/officerValidator');

// Strict session authentication & role authorization for Prison Officer
router.use(isAuthenticated);
router.use(requireRole('PRISON_OFFICER'));

// Operational Dashboard & Overview
router.get('/statistics', officerController.getStatistics);
router.get('/overview', officerController.getOverview);
router.get('/profile', officerController.getOfficerProfile);

// Prisoner Management
router.get('/prisoners', validateQuery(paginationQuerySchema), officerController.getPrisoners);
router.get('/prisoners/:id', validateParams(idParamSchema), officerController.getPrisonerById);
router.post('/prisoners', uploadInmatePhoto.single('photo'), verifyUploadedImageMagicBytes, validateBody(registerPrisonerSchema), officerController.registerPrisoner);

// Cell & Accommodation
router.get('/cells', officerController.getCells);
router.get('/cells/:id', validateParams(idParamSchema), officerController.getCellById);
router.post('/cells', validateBody(createCellSchema), officerController.createCell);
router.put('/cells/:id', validateParams(idParamSchema), validateBody(updateCellSchema), officerController.updateCell);
router.patch('/cells/:id', validateParams(idParamSchema), validateBody(updateCellSchema), officerController.updateCell);

// Daily Roll Call & Headcount
router.get('/roll-call', officerController.getRollCall);
router.post('/roll-call', officerController.saveRollCall);

// Visitor Management
router.get('/visitors', validateQuery(paginationQuerySchema), officerController.getVisitors);
router.post('/visitors', validateBody(registerVisitorSchema), officerController.registerVisitor);

// Security & Incident Reporting
router.get('/incidents', validateQuery(paginationQuerySchema), officerController.getIncidents);
router.post('/incidents', validateBody(createIncidentSchema), officerController.createIncident);

// Transfers Management
router.get('/transfers', validateQuery(paginationQuerySchema), officerController.getTransfers);
router.post('/transfers', validateBody(requestTransferSchema), officerController.requestTransfer);

// Duty Tasks & Notifications
router.get('/tasks', validateQuery(paginationQuerySchema), officerController.getTasks);
router.patch('/tasks/:id', validateParams(idParamSchema), officerController.updateTaskStatus);
router.get('/notifications', officerController.getNotifications);
router.patch('/notifications/:id/read', validateParams(idParamSchema), officerController.markNotificationRead);

// Rehabilitation Overview & Operational Reports
router.get('/rehabilitation', officerController.getRehabilitation);
router.get('/reports', officerController.getReports);

module.exports = router;
