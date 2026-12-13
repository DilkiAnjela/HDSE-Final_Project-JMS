'use strict';

const express = require('express');
const router = express.Router();
const { z } = require('zod');
const rehabilitationController = require('../controllers/rehabilitationController');
const { isAuthenticated } = require('../middleware/authenticate');
const { requireRole } = require('../middleware/authorize');
const { validateParams, validateQuery } = require('../middleware/validate');
const { idParamSchema, paginationQuerySchema } = require('../validators/commonValidator');

const programmeQuerySchema = paginationQuerySchema.extend({
  category: z.string().max(50).optional()
});

const enrollmentQuerySchema = paginationQuerySchema.extend({
  programId: z.string().max(30).optional(),
  startDate: z.string().max(20).optional(),
  endDate: z.string().max(20).optional()
});

const inmateIdParamSchema = z.object({
  inmateId: z.string().trim().min(1).max(30).regex(/^[A-Za-z0-9_-]+$/, 'Invalid Inmate ID')
});

// Enforce authentication & Rehabilitation Officer role for all rehabilitation endpoints
router.use(isAuthenticated);
router.use(requireRole('REHABILITATION_OFFICER'));

// Overview & Statistics
router.get('/overview', rehabilitationController.getOverview);
router.get('/statistics', rehabilitationController.getStatistics);
router.get('/profile', rehabilitationController.getProfile);
router.get('/inmates', rehabilitationController.getInmates);

// Prisoner Rehabilitation Profiles
router.get('/profiles', validateQuery(paginationQuerySchema), rehabilitationController.listProfiles);
router.get('/profiles/:id', validateParams(idParamSchema), rehabilitationController.getProfileById);
router.post('/profiles', rehabilitationController.createProfile);
router.put('/profiles/:id', validateParams(idParamSchema), rehabilitationController.updateProfile);

// Programmes (Educational, Vocational, Psychosocial, Life Skills, Behavioural)
router.get('/programmes', validateQuery(programmeQuerySchema), rehabilitationController.listProgrammes);
router.get('/programmes/:id', validateParams(idParamSchema), rehabilitationController.getProgrammeById);
router.post('/programmes', rehabilitationController.createProgramme);
router.put('/programmes/:id', validateParams(idParamSchema), rehabilitationController.updateProgramme);
router.patch('/programmes/:id/status', validateParams(idParamSchema), rehabilitationController.updateProgrammeStatus);

// Programme Enrollments
router.get('/enrollments', validateQuery(enrollmentQuerySchema), rehabilitationController.listEnrollments);
router.get('/enrollments/:id', validateParams(idParamSchema), rehabilitationController.getEnrollmentById);
router.post('/enrollments', rehabilitationController.enrollPrisoner);
router.put('/enrollments/:id', validateParams(idParamSchema), rehabilitationController.updateEnrollment);

// Counselling Management
router.get('/counselling', validateQuery(paginationQuerySchema), rehabilitationController.listCounselling);
router.post('/counselling', rehabilitationController.scheduleCounselling);
router.put('/counselling/:id', validateParams(idParamSchema), rehabilitationController.updateCounselling);

// Behavioural Assessments
router.get('/assessments', validateQuery(paginationQuerySchema), rehabilitationController.listAssessments);
router.post('/assessments', rehabilitationController.createAssessment);
router.put('/assessments/:id', validateParams(idParamSchema), rehabilitationController.updateAssessment);

// Attendance & Participation
router.get('/attendance', rehabilitationController.listAttendance);
router.post('/attendance', rehabilitationController.recordAttendance);

// Progress Monitoring (Per-inmate progress summary)
router.get('/progress/:inmateId', validateParams(inmateIdParamSchema), rehabilitationController.getProgress);

// Reintegration Planning
router.get('/reintegration', validateQuery(paginationQuerySchema), rehabilitationController.listReintegration);
router.post('/reintegration', rehabilitationController.createReintegration);
router.put('/reintegration/:id', validateParams(idParamSchema), rehabilitationController.updateReintegration);

// Rehabilitation Reports
router.get('/reports', rehabilitationController.getReports);

// Notifications
router.get('/notifications', rehabilitationController.getNotifications);
router.patch('/notifications/:id/read', rehabilitationController.markNotificationRead);
router.patch('/notifications/read-all', rehabilitationController.markAllNotificationsRead);

module.exports = router;
