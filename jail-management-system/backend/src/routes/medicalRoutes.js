'use strict';

const express = require('express');
const router = express.Router();
const medicalController = require('../controllers/medicalController');
const { isAuthenticated } = require('../middleware/authenticate');
const { requireRole } = require('../middleware/authorize');

// Enforce authentication & Medical Officer role for all medical endpoints
router.use(isAuthenticated);
router.use(requireRole('MEDICAL_OFFICER'));

// Overview & Statistics
router.get('/overview', medicalController.getOverview);
router.get('/statistics', medicalController.getStatistics);
router.get('/profile', medicalController.getProfile);
router.get('/inmates', medicalController.getInmates);

// Prisoner Medical Records
router.get('/records', medicalController.listMedicalRecords);
router.get('/records/:id', medicalController.getMedicalRecord);
router.post('/records', medicalController.createMedicalRecord);
router.put('/records/:id', medicalController.updateMedicalRecord);

// Health Assessments
router.get('/assessments', medicalController.listAssessments);
router.post('/assessments', medicalController.createAssessment);

// Inmate Chronological Medical History
router.get('/history/:inmateId', medicalController.getInmateMedicalHistory);

// Appointments
router.get('/appointments', medicalController.listAppointments);
router.post('/appointments', medicalController.scheduleAppointment);
router.put('/appointments/:id', medicalController.updateAppointmentStatus);

// Medications
router.get('/medications', medicalController.listMedications);
router.post('/medications', medicalController.prescribeMedication);
router.put('/medications/:id', medicalController.updateMedicationStatus);

// Treatments
router.get('/treatments', medicalController.listTreatments);
router.post('/treatments', medicalController.createTreatment);
router.put('/treatments/:id', medicalController.updateTreatment);

// Emergencies
router.get('/emergencies', medicalController.listEmergencies);
router.post('/emergencies', medicalController.createEmergency);
router.put('/emergencies/:id', medicalController.updateEmergency);

// Hospital Referrals
router.get('/referrals', medicalController.listReferrals);
router.post('/referrals', medicalController.createReferral);
router.put('/referrals/:id', medicalController.updateReferral);

// Reports
router.get('/reports', medicalController.getReports);

// Notifications
router.get('/notifications', medicalController.getNotifications);
router.patch('/notifications/:id/read', medicalController.markNotificationRead);
router.patch('/notifications/read-all', medicalController.markAllNotificationsRead);

module.exports = router;
