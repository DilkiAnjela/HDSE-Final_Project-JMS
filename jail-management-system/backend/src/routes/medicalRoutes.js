'use strict';

const express = require('express');
const router = express.Router();
const { z } = require('zod');
const medicalController = require('../controllers/medicalController');
const { isAuthenticated } = require('../middleware/authenticate');
const { requireRole } = require('../middleware/authorize');
const { validateParams, validateQuery } = require('../middleware/validate');
const { idParamSchema, paginationQuerySchema } = require('../validators/commonValidator');

const medicalRecordsQuerySchema = paginationQuerySchema.extend({
  bloodGroup: z.string().max(10).optional(),
  attentionOnly: z.string().max(10).optional()
});

const inmateIdParamSchema = z.object({
  inmateId: z.string().trim().min(1).max(30).regex(/^[A-Za-z0-9_-]+$/, 'Invalid Inmate ID')
});

// Enforce authentication & Medical Officer role for all medical endpoints
router.use(isAuthenticated);
router.use(requireRole('MEDICAL_OFFICER'));

// Overview & Statistics
router.get('/overview', medicalController.getOverview);
router.get('/statistics', medicalController.getStatistics);
router.get('/profile', medicalController.getProfile);
router.get('/inmates', medicalController.getInmates);

// Prisoner Medical Records
router.get('/records', validateQuery(medicalRecordsQuerySchema), medicalController.listMedicalRecords);
router.get('/records/:id', validateParams(idParamSchema), medicalController.getMedicalRecord);
router.post('/records', medicalController.createMedicalRecord);
router.put('/records/:id', validateParams(idParamSchema), medicalController.updateMedicalRecord);
router.patch('/records/:id/status', validateParams(idParamSchema), medicalController.updateMedicalRecordStatus);

// Health Assessments
router.get('/assessments', validateQuery(paginationQuerySchema), medicalController.listAssessments);
router.post('/assessments', medicalController.createAssessment);

// Inmate Chronological Medical History
router.get('/history/:inmateId', validateParams(inmateIdParamSchema), medicalController.getInmateMedicalHistory);

// Appointments
router.get('/appointments', validateQuery(paginationQuerySchema), medicalController.listAppointments);
router.post('/appointments', medicalController.scheduleAppointment);
router.put('/appointments/:id', validateParams(idParamSchema), medicalController.updateAppointmentStatus);

// Medications
router.get('/medications', validateQuery(paginationQuerySchema), medicalController.listMedications);
router.post('/medications', medicalController.prescribeMedication);
router.put('/medications/:id', validateParams(idParamSchema), medicalController.updateMedicationStatus);

// Emergencies
router.get('/emergencies', validateQuery(paginationQuerySchema), medicalController.listEmergencies);
router.post('/emergencies', medicalController.createEmergency);
router.put('/emergencies/:id', validateParams(idParamSchema), medicalController.updateEmergency);

// Hospital Referrals
router.get('/referrals', validateQuery(paginationQuerySchema), medicalController.listReferrals);
router.post('/referrals', medicalController.createReferral);
router.put('/referrals/:id', validateParams(idParamSchema), medicalController.updateReferral);

// Reports
router.get('/reports', medicalController.getReports);

// Notifications
router.get('/notifications', medicalController.getNotifications);
router.patch('/notifications/:id/read', medicalController.markNotificationRead);
router.patch('/notifications/read-all', medicalController.markAllNotificationsRead);

module.exports = router;
