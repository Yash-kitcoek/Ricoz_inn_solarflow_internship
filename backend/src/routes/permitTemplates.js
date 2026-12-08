import { Router } from 'express'
import { z } from 'zod'
import PermitTemplate from '../models/PermitTemplate.js'
import { record } from '../models/ActivityLog.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { idParams } from '../utils/schemas.js'
import { AppError, asyncHandler } from '../utils/AppError.js'

const title = z.string().trim().min(2).max(200)
const item = z.object({
  title, defaultDueOffsetDays: z.number().int().min(0).max(3650),
  priority: z.enum(['Low', 'Medium', 'High']).default('Medium'),
  requiredDocs: z.array(title).max(30).default([])
})
const fields = z.object({
  name: title, projectType: z.enum(['Residential', 'Commercial']), jurisdiction: z.string().trim().max(200).optional(),
  items: z.array(item).min(1).max(100).refine(rows => new Set(rows.map(row => row.title)).size === rows.length, 'Duplicate checklist title'),
  active: z.boolean().default(true)
}).strict()
const r = Router()
r.use(authenticate, authorize('admin'))
r.get('/', asyncHandler(async (req, res) => res.json({ templates: await PermitTemplate.find().sort({ name: 1 }) })))
r.post('/', validate(fields), asyncHandler(async (req, res) => {
  const template = await PermitTemplate.create(req.body)
  await record(req.user, null, 'created permit template', template.name)
  res.status(201).json({ template })
}))
r.param('id', validate(idParams, 'params'))
async function requireTemplate(query) {
  const template = await query
  if (!template) throw new AppError(404, 'Template not found')
  return template
}
r.get('/:id', asyncHandler(async (req, res) => res.json({ template: await requireTemplate(PermitTemplate.findById(req.params.id)) })))
r.patch('/:id', validate(fields.partial()), asyncHandler(async (req, res) => {
  const template = await requireTemplate(PermitTemplate.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }))
  await record(req.user, null, 'updated permit template', template.name)
  res.json({ template })
}))
r.delete('/:id', asyncHandler(async (req, res) => {
  const template = await requireTemplate(PermitTemplate.findByIdAndDelete(req.params.id))
  await record(req.user, null, 'deleted permit template', template.name)
  res.json({ ok: true })
}))
export default r
