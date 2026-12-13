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
  updateVisitorSchema,
  updateVisitorStatusSchema,
  updateVisitorVerificationSchema,
  visitorFilterQuerySchema,
  createVisitSchema,
  updateVisitSchema,
  visitFilterQuerySchema,
  createIncidentSchema,
  requestTransferSchema,
  scheduleTransferSchema,
  transferActionRemarksSchema,
  transferFilterQuerySchema,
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
router.get('/visitors', validateQuery(visitorFilterQuerySchema), officerController.getVisitors);
router.get('/visitors/:id', validateParams(idParamSchema), officerController.getVisitorById);
router.post('/visitors', validateBody(registerVisitorSchema), officerController.registerVisitor);
router.put('/visitors/:id', validateParams(idParamSchema), validateBody(updateVisitorSchema), officerController.updateVisitor);
router.patch('/visitors/:id/status', validateParams(idParamSchema), validateBody(updateVisitorStatusSchema), officerController.updateVisitorStatus);
router.patch('/visitors/:id/verification', validateParams(idParamSchema), validateBody(updateVisitorVerificationSchema), officerController.updateVisitorVerification);
router.get('/visitors/:id/visits', validateParams(idParamSchema), officerController.getVisitorVisits);

// Visit Management & Visitor Pass Issuance
router.get('/visits/lookups', officerController.getVisitLookups);
router.get('/visits', validateQuery(visitFilterQuerySchema), officerController.getVisits);
router.get('/visits/:id', validateParams(idParamSchema), officerController.getVisitById);
router.post('/visits', validateBody(createVisitSchema), officerController.createVisit);
router.put('/visits/:id', validateParams(idParamSchema), validateBody(updateVisitSchema), officerController.updateVisit);
router.patch('/visits/:id/approve', validateParams(idParamSchema), officerController.approveVisit);
router.patch('/visits/:id/reject', validateParams(idParamSchema), officerController.rejectVisit);
router.patch('/visits/:id/cancel', validateParams(idParamSchema), officerController.cancelVisit);
router.patch('/visits/:id/check-in', validateParams(idParamSchema), officerController.checkInVisit);
router.patch('/visits/:id/check-out', validateParams(idParamSchema), officerController.checkOutVisit);
router.get('/visits/:id/pass', validateParams(idParamSchema), officerController.getVisitorPass);
router.post('/visits/:id/pass', validateParams(idParamSchema), officerController.getVisitorPass);

// Inmate Visit & Transfer History
router.get('/inmates/:id/visits', validateParams(idParamSchema), officerController.getInmateVisits);
router.get('/inmates/:id/transfers', validateParams(idParamSchema), officerController.getInmateTransfers);

// Security & Incident Reporting
router.get('/incidents', validateQuery(paginationQuerySchema), officerController.getIncidents);
router.post('/incidents', validateBody(createIncidentSchema), officerController.createIncident);

// Transfers Management
router.get('/transfers/lookups', officerController.getTransferLookups);
router.get('/transfers/statistics', officerController.getTransferStatistics);
router.get('/transfers', validateQuery(transferFilterQuerySchema), officerController.getTransfers);
router.get('/transfers/:id', validateParams(idParamSchema), officerController.getTransferById);
router.post('/transfers', validateBody(requestTransferSchema), officerController.requestTransfer);
router.patch('/transfers/:id/approve', validateParams(idParamSchema), officerController.approveOrRejectTransfer);
router.patch('/transfers/:id/reject', validateParams(idParamSchema), officerController.approveOrRejectTransfer);
router.patch('/transfers/:id/schedule', validateParams(idParamSchema), validateBody(scheduleTransferSchema), officerController.scheduleTransfer);
router.patch('/transfers/:id/dispatch', validateParams(idParamSchema), validateBody(transferActionRemarksSchema), officerController.dispatchTransfer);
router.patch('/transfers/:id/complete', validateParams(idParamSchema), validateBody(transferActionRemarksSchema), officerController.completeTransfer);
router.patch('/transfers/:id/cancel', validateParams(idParamSchema), validateBody(transferActionRemarksSchema), officerController.cancelTransfer);

// Duty Tasks & Notifications
router.get('/tasks', validateQuery(paginationQuerySchema), officerController.getTasks);
router.patch('/tasks/:id', validateParams(idParamSchema), officerController.updateTaskStatus);
router.get('/notifications', officerController.getNotifications);
router.patch('/notifications/:id/read', validateParams(idParamSchema), officerController.markNotificationRead);

// Rehabilitation Overview & Operational Reports
router.get('/rehabilitation', officerController.getRehabilitation);
router.get('/reports', officerController.getReports);

module.exports = router;
