'use strict';

const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const AppError = require('../utils/AppError');

// Ensure controlled upload directory exists
const uploadDir = path.resolve(__dirname, '../../uploads/inmates');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Allowed MIME types and extensions for inmate photos
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
const BLOCKED_EXTENSIONS = ['.exe', '.sh', '.bat', '.cmd', '.js', '.vbs', '.msi', '.php', '.py', '.html', '.htm', '.svg'];

const EXTENSION_BY_FORMAT = {
  jpeg: ['.jpg', '.jpeg'],
  png: ['.png'],
  webp: ['.webp']
};

/**
 * Inspect actual file header magic bytes to confirm real image format.
 * Prevents extension/MIME spoofing (e.g., text or executable renamed to .jpg).
 */
function detectImageFormatFromBuffer(buf, bytesRead) {
  if (bytesRead >= 3 && buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) {
    return 'jpeg';
  }
  if (
    bytesRead >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4E &&
    buf[3] === 0x47 &&
    buf[4] === 0x0D &&
    buf[5] === 0x0A &&
    buf[6] === 0x1A &&
    buf[7] === 0x0A
  ) {
    return 'png';
  }
  if (
    bytesRead >= 12 &&
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function removeFileSafe(filePath) {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (_) {}
}

// Disk storage configuration with unique server-generated filenames (ignores client filename)
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.includes(ext) ? ext : '';
    const randomHex = crypto.randomBytes(8).toString('hex');
    const uniqueFileName = `inmate_${Date.now()}_${randomHex}${safeExt}`;
    cb(null, uniqueFileName);
  }
});

// Pre-write extension and MIME type filter
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();

  if (BLOCKED_EXTENSIONS.includes(ext)) {
    return cb(AppError.badRequest('Executable or script files are strictly prohibited.', 'INVALID_FILE_TYPE'), false);
  }

  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return cb(AppError.badRequest('Invalid photo format. Only JPG, JPEG, PNG, and WebP images are allowed.', 'INVALID_FILE_TYPE'), false);
  }

  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    return cb(AppError.badRequest('Invalid image MIME type. Only JPG, JPEG, PNG, and WebP images are allowed.', 'INVALID_FILE_TYPE'), false);
  }

  cb(null, true);
};

const uploadInmatePhoto = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5 MB maximum file size
  },
  fileFilter
});

/**
 * Post-upload magic-byte verification middleware.
 * Validates the actual image file signature on disk and deletes invalid files immediately.
 */
function verifyUploadedImageMagicBytes(req, res, next) {
  if (!req.file) {
    return next();
  }

  const filePath = req.file.path;
  let fd;
  try {
    const stat = fs.statSync(filePath);
    if (!stat.size || stat.size === 0) {
      removeFileSafe(filePath);
      return next(AppError.badRequest('Uploaded photo file is empty.', 'INVALID_IMAGE_FILE'));
    }

    const headerBuf = Buffer.alloc(12);
    fd = fs.openSync(filePath, 'r');
    const bytesRead = fs.readSync(fd, headerBuf, 0, 12, 0);
    fs.closeSync(fd);
    fd = null;

    const detectedFormat = detectImageFormatFromBuffer(headerBuf, bytesRead);
    const ext = path.extname(req.file.filename || '').toLowerCase();

    if (!detectedFormat || !EXTENSION_BY_FORMAT[detectedFormat].includes(ext)) {
      removeFileSafe(filePath);
      return next(
        AppError.badRequest(
          'Uploaded file content is not a valid JPG, JPEG, PNG, or WebP image.',
          'INVALID_IMAGE_SIGNATURE'
        )
      );
    }

    return next();
  } catch (err) {
    if (fd !== null && fd !== undefined) {
      try { fs.closeSync(fd); } catch (_) {}
    }
    removeFileSafe(filePath);
    return next(AppError.badRequest('Failed to verify uploaded inmate photo.', 'INVALID_IMAGE_FILE'));
  }
}

module.exports = uploadInmatePhoto;
module.exports.verifyUploadedImageMagicBytes = verifyUploadedImageMagicBytes;
