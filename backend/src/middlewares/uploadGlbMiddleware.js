const multer = require('multer');
const path = require('path');
const { env } = require('../config/env');
const { AppError } = require('./errorHandler');

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: env.maxGlbMb * 1024 * 1024,
    files: 1
  },
  fileFilter(req, file, callback) {
    const extension = path.extname(file.originalname || '').toLowerCase();
    if (extension !== '.glb') {
      return callback(
        new AppError(400, 'Solo se permiten archivos con extensión .glb (glTF binario).')
      );
    }
    return callback(null, true);
  }
});

const uploadGlbMiddleware = upload.single('modelo');

module.exports = { uploadGlbMiddleware, maxFileSizeBytes: env.maxGlbMb * 1024 * 1024 };
