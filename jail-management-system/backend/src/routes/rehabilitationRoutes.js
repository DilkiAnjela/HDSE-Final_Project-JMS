'use strict';

const express = require('express');
const router = express.Router();
const rehabilitationController = require('../controllers/rehabilitationController');
const { isAuthenticated } = require('../middleware/authenticate');
const { requireRole } = require('../middleware/authorize');

// Enforce authentication & Rehabilitation Officer role for all rehabilitation endpoints
router.use(isAuthenticated);
router.use(requireRole('REHABILITATION_OFFICER'));

// Overview & Statistics
router.get('/overview', rehabilitationController.getOverview);
router.get('/statistics', rehabilitationController.getStatistics);
router.get('/profile', rehabilitationController.getProfile);
router.get('/inmates', rehabilitationController.getInmates);

// Prisoner Rehabilitation Profiles
router.get('/profiles', rehabilitationController.listProfiles);
router.get('/profiles/:id', rehabilitationController.getProfileById);
router.post('/profiles', rehabilitationController.createProfile);
router.put('/profiles/:id', rehabilitationController.updateProfile);

// Programmes (Educational, Vocational, Life Skills, etc.)
router.get('/programmes', rehabilitationController.listProgrammes);
router.get('/programmes/:id', rehabilitationController.getProgrammeById);
router.post('/programmes', rehabilitationController.createProgramme);
router.put('/programmes/:id', rehabilitationController.updateProgramme);

// Programme Enrollments
router.get('/enrollments', rehabilitationController.listEnrollments);
router.post('/enrollments', rehabilitationController.enrollPrisoner);
router.put('/enrollments/:id', rehabilitationController.updateEnrollment);

// Counselling Management
router.get('/counselling', rehabilitationController.listCounselling);
router.post('/counselling', rehabilitationController.scheduleCounselling);
router.put('/counselling/:id', rehabilitationController.updateCounselling);

// Behavioural Assessments
router.get('/assessments', rehabilitationController.listAssessments);
router.post('/assessments', rehabilitationController.createAssessment);
router.put('/assessments/:id', rehabilitationController.updateAssessment);

// Attendance & Participation
router.get('/attendance', rehabilitationController.listAttendance);
router.post('/attendance', rehabilitationController.recordAttendance);

// Progress Monitoring (Per-inmate progress summary)
router.get('/progress/:inmateId', rehabilitationController.getProgress);

// Reintegration Planning
router.get('/reintegration', rehabilitationController.listReintegration);
router.post('/reintegration', rehabilitationController.createReintegration);
router.put('/reintegration/:id', rehabilitationController.updateReintegration);

// Rehabilitation Reports
router.get('/reports', rehabilitationController.getReports);

// Notifications
router.get('/notifications', rehabilitationController.getNotifications);
router.patch('/notifications/:id/read', rehabilitationController.markNotificationRead);
router.patch('/notifications/read-all', rehabilitationController.markAllNotificationsRead);

module.exports = router;
