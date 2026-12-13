const express = require('express');
const router = express.Router();
const legalController = require('../controllers/legalController');
const { isAuthenticated } = require('../middleware/authenticate');
const { requireRole } = require('../middleware/authorize');
const { validateParams, validateQuery, validateBody } = require('../middleware/validate');
const { idParamSchema, paginationQuerySchema } = require('../validators/commonValidator');
const {
  createCaseSchema,
  updateCaseSchema,
  scheduleHearingSchema,
  updateHearingSchema,
  uploadDocumentSchema,
  updateDocumentStatusSchema
} = require('../validators/legalValidator');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure upload directory exists
const uploadDir = path.resolve(__dirname, '../../uploads/legal_documents');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer configuration with security filters
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeBase = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    const uniqueSuffix = `${Date.now()}_${Math.round(Math.random() * 1e9)}`;
    cb(null, `${safeBase}_${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedMimes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png'
  ];
  const ext = path.extname(file.originalname).toLowerCase();
  const blockedExtensions = ['.exe', '.sh', '.bat', '.cmd', '.js', '.vbs', '.msi', '.php', '.py'];

  if (blockedExtensions.includes(ext)) {
    return cb(new Error('Executable and script file uploads are strictly prohibited.'), false);
  }

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, DOC, DOCX, JPG, and PNG documents are allowed.'), false);
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB maximum
  fileFilter
});

// Strict session authentication & role authorization for Legal Officer
router.use(isAuthenticated);
router.use(requireRole('LEGAL_OFFICER'));

// 1. Statistics & Overview
router.get('/statistics', legalController.getStatistics);
router.get('/overview', legalController.getOverview);
router.get('/profile', legalController.getProfile);

// 2. Legal Case Management
router.get('/cases', validateQuery(paginationQuerySchema), legalController.getCases);
router.get('/cases/:id', validateParams(idParamSchema), legalController.getCaseById);
router.post('/cases', validateBody(createCaseSchema), legalController.createCase);
router.patch('/cases/:id', validateParams(idParamSchema), validateBody(updateCaseSchema), legalController.updateCase);

// 3. Court Hearings
router.get('/hearings', validateQuery(paginationQuerySchema), legalController.getHearings);
router.get('/hearings/:id', validateParams(idParamSchema), legalController.getHearingById);
router.post('/hearings', validateBody(scheduleHearingSchema), legalController.scheduleHearing);
router.patch('/hearings/:id', validateParams(idParamSchema), validateBody(updateHearingSchema), legalController.updateHearing);

// 4. Legal Documents & Court Orders
router.get('/documents', validateQuery(paginationQuerySchema), legalController.getDocuments);
router.post('/documents', upload.single('document_file'), validateBody(uploadDocumentSchema), legalController.uploadDocument);
router.patch('/documents/:id/status', validateParams(idParamSchema), validateBody(updateDocumentStatusSchema), legalController.updateDocumentStatus);
router.get('/documents/:id/download', validateParams(idParamSchema), legalController.downloadDocument);

// 5. Legal Aid & Representation
router.get('/representations', legalController.getRepresentations);
router.post('/representations', legalController.assignRepresentation);

// 6. Sentence & Release Records
router.get('/sentences', validateQuery(paginationQuerySchema), legalController.getSentences);

// 7. Tasks & Notifications
router.get('/tasks', validateQuery(paginationQuerySchema), legalController.getTasks);
router.patch('/tasks/:id', validateParams(idParamSchema), legalController.updateTask);
router.get('/notifications', validateQuery(paginationQuerySchema), legalController.getNotifications);
router.patch('/notifications/:id/read', validateParams(idParamSchema), legalController.markNotificationRead);

// 8. Legal Reports
router.get('/reports', legalController.getReports);

// 9. Prisoner Legal Records & Case Updates
router.get('/prisoners', validateQuery(paginationQuerySchema), legalController.getPrisonerLegalRecords);
router.get('/prisoners/:id', validateParams(idParamSchema), legalController.getPrisonerLegalDetail);
router.get('/updates', legalController.getCaseUpdates);

module.exports = router;
