const express = require('express');
const router = express.Router();
const legalController = require('../controllers/legalController');
const { isAuthenticated } = require('../middleware/authenticate');
const { requireRole } = require('../middleware/authorize');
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
router.get('/cases', legalController.getCases);
router.get('/cases/:id', legalController.getCaseById);
router.post('/cases', legalController.createCase);
router.patch('/cases/:id', legalController.updateCase);

// 3. Court Hearings
router.get('/hearings', legalController.getHearings);
router.post('/hearings', legalController.scheduleHearing);
router.patch('/hearings/:id', legalController.updateHearing);

// 4. Legal Documents & Court Orders
router.get('/documents', legalController.getDocuments);
router.post('/documents', upload.single('document_file'), legalController.uploadDocument);
router.patch('/documents/:id/status', legalController.updateDocumentStatus);
router.get('/documents/:id/download', legalController.downloadDocument);

// 5. Legal Aid & Representation
router.get('/representations', legalController.getRepresentations);
router.post('/representations', legalController.assignRepresentation);

// 6. Sentence & Release Records
router.get('/sentences', legalController.getSentences);

// 7. Tasks & Notifications
router.get('/tasks', legalController.getTasks);
router.patch('/tasks/:id', legalController.updateTask);
router.get('/notifications', legalController.getNotifications);
router.patch('/notifications/:id/read', legalController.markNotificationRead);

// 8. Legal Reports
router.get('/reports', legalController.getReports);

// 9. Prisoner Legal Records & Case Updates
router.get('/prisoners', legalController.getPrisonerLegalRecords);
router.get('/updates', legalController.getCaseUpdates);

module.exports = router;
