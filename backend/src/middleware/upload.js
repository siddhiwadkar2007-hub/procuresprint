const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.resolve(__dirname, '../../uploads');

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
});

/**
 * Persist an uploaded multer memory file into MySQL uploaded_files (and best-effort local disk)
 * so uploaded evidence remains intact across container restarts and redeployments.
 */
async function saveUploadedFile(conn, file) {
  if (!file || !file.buffer) return null;
  const safeName = (file.originalname || 'attachment').replace(/[^a-zA-Z0-9._-]/g, '_');
  const filename = `${Date.now()}-${safeName}`;

  await conn.execute(
    `INSERT INTO uploaded_files (filename, original_name, mime_type, size_bytes, data)
     VALUES (?, ?, ?, ?, ?)`,
    [
      filename,
      file.originalname || filename,
      file.mimetype || 'application/octet-stream',
      file.size || file.buffer.length,
      file.buffer,
    ]
  );

  // Best-effort local disk mirror for convenience in local development
  try {
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    fs.writeFileSync(path.join(uploadDir, filename), file.buffer);
  } catch (_) {
    // Ephemeral/read-only filesystems are expected in cloud containers
  }

  return `/uploads/${filename}`;
}

upload.saveUploadedFile = saveUploadedFile;

module.exports = upload;
