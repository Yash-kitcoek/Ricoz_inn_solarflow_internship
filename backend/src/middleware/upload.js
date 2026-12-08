import multer from 'multer'
import path from 'node:path'
import fs from 'node:fs'
import crypto from 'node:crypto'
import { uploadsRoot } from '../services/storage.js'
export { uploadsRoot }
import { AppError } from '../utils/AppError.js'
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }

const permitUpload = multer({
  storage: multer.memoryStorage(),
  // Busboy rejects a file as soon as it reaches this threshold.
  limits: { fileSize: 10 * 1024 * 1024 + 1, files: 1, fields: 0 },
  fileFilter: (req, file, cb) => ['application/pdf', 'image/jpeg', 'image/png'].includes(file.mimetype)
    ? cb(null, true) : cb(new AppError(400, 'Upload a PDF, JPEG or PNG document'))
}).single('document')
export const documentUpload = (req, res, next) => permitUpload(req, res, err =>
  next(err?.code === 'LIMIT_FILE_SIZE' ? new AppError(400, 'File is larger than 10 MB') : err))
// Files live outside any public folder and are only served through an authenticated route
export const evidenceUpload = multer({
  storage: multer.diskStorage({ destination: (req, file, cb) => { const dir = path.join(uploadsRoot, String(req.params.id)); fs.mkdirSync(dir, { recursive: true }); cb(null, dir) },
    filename: (req, file, cb) => cb(null, crypto.randomUUID() + EXT[file.mimetype]) }),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(new AppError(400, 'Upload a JPEG, PNG or WebP photo'))) }).single('photo')
