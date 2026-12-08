import multer from 'multer'
import path from 'node:path'
import { mkdirSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { open, unlink } from 'node:fs/promises'
import { uploadsRoot } from './upload.js'
import { AppError } from '../utils/AppError.js'

const formats = {
  '.pdf': ['application/pdf', b => b.subarray(0, 5).equals(Buffer.from('%PDF-'))],
  '.png': ['image/png', b => b.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))],
  '.jpg': ['image/jpeg', b => b.subarray(0, 3).equals(Buffer.from([255,216,255]))],
  '.dwg': ['image/vnd.dwg', b => /^AC10(?:02|03|04|06|09|12|14|15|18|21|24|27|32)/.test(b.toString('latin1', 0, 6))],
  '.dxf': ['image/vnd.dxf', b => b.subarray(0, 22).equals(Buffer.from('AutoCAD Binary DXF\r\n\x1a\0')) ||
    /^(?:\uFEFF)?\s*(?:999[ \t]*\r?\n[^\n]*\n\s*)*0[ \t]*\r?\nSECTION[ \t]*\r?\n\s*2[ \t]*\r?\n(?:HEADER|CLASSES|TABLES|BLOCKS|ENTITIES|OBJECTS|THUMBNAILIMAGE)\b/i.test(b.toString('utf8'))]
}
formats['.jpeg'] = formats['.jpg']
export const designsRoot = path.join(uploadsRoot, 'designs')
export function designMime(name, prefix) {
  const format = formats[path.extname(name).toLowerCase()]
  if (!format || !format[1](prefix)) throw new AppError(400, 'File content does not match a supported design format')
  return format[0]
}
const upload = multer({
  storage: multer.diskStorage({
    destination(req, file, cb) { try { mkdirSync(designsRoot, { recursive: true }); cb(null, designsRoot) } catch (err) { cb(err) } },
    filename(req, file, cb) { cb(null, randomUUID()) }
  }),
  fileFilter(req, file, cb) {
    if (!formats[path.extname(file.originalname).toLowerCase()] || file.originalname.length > 255 || /[\x00-\x1f\x7f]/.test(file.originalname))
      return cb(new AppError(400, 'Choose a DWG, DXF, PDF, PNG or JPEG file'))
    cb(null, true)
  },
  limits: { files: 1, fields: 0, fileSize: 50 * 1024 * 1024 + 1 }
}).single('file')
export function designUpload(req, res, next) {
  upload(req, res, async err => {
    if (err) return next(err.code === 'LIMIT_FILE_SIZE' ? new AppError(400, 'Design exceeds 50 MiB') : err)
    if (!req.file) return next(new AppError(400, 'Choose a design file'))
    try {
      const handle = await open(req.file.path, 'r')
      try {
        const buffer = Buffer.alloc(4096)
        const { bytesRead } = await handle.read(buffer)
        req.file.mime = designMime(req.file.originalname, buffer.subarray(0, bytesRead))
      } finally { await handle.close() }
    } catch (error) {
      await unlink(req.file.path).catch(() => {})
      return next(error)
    }
    next()
  })
}
