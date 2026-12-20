// In-memory demo backend used automatically when no live API server is reachable
// (e.g. frontend-only Vercel preview), allowing direct Admin Panel exploration.

export const DEMO_ADMIN = {
  id: 'u-admin',
  _id: 'u-admin',
  name: 'Demo Admin',
  email: 'admin@example.com',
  role: 'admin',
  approved: true,
  active: true,
  emailNotifications: true,
}

const daysAgo = d => new Date(Date.now() - d * 864e5).toISOString()
const daysFromNow = d => new Date(Date.now() + d * 864e5).toISOString()
let seq = 100
const nextId = prefix => `${prefix}-${++seq}`

const state = {
  users: [
    { ...DEMO_ADMIN, contractor: null },
    { id: 'u-pm', _id: 'u-pm', name: 'Priya Mehta', email: 'priya.pm@solarflow.demo', role: 'project_manager', approved: true, active: true, contractor: null },
    { id: 'u-eng', _id: 'u-eng', name: 'Arjun Nair', email: 'arjun.eng@solarflow.demo', role: 'engineer', approved: true, active: true, contractor: null },
    { id: 'u-fin', _id: 'u-fin', name: 'Kavita Rao', email: 'kavita.fin@solarflow.demo', role: 'finance', approved: true, active: true, contractor: null },
    { id: 'u-con', _id: 'u-con', name: 'R. Kumar', email: 'kumar@brightarc.demo', role: 'contractor', approved: true, active: true, contractor: 'c-1' },
    { id: 'u-pend', _id: 'u-pend', name: 'Neha Verma', email: 'neha.ops@solarflow.demo', role: 'engineer', approved: false, active: true, contractor: null },
  ],
  customers: [
    { id: 'cust-1', _id: 'cust-1', name: 'Anita Sharma', email: 'anita.sharma@example.com', active: true },
    { id: 'cust-2', _id: 'cust-2', name: 'Patil Industries', email: 'ops@patilindustries.example.com', active: true },
  ],
  contractors: [
    { _id: 'c-1', companyName: 'BrightArc Contractors', contactPerson: 'R. Kumar', phone: '+91 98201 44510', specialization: 'Residential rooftop', active: true },
    { _id: 'c-2', companyName: 'SunGrid EPC Services', contactPerson: 'S. Deshmukh', phone: '+91 97650 88219', specialization: 'Commercial C&I', active: true },
  ],
  projects: [
    {
      _id: 'p-1',
      code: 'SF-101',
      name: 'Sharma Residence',
      customerName: 'Anita Sharma',
      type: 'Residential',
      capacityKw: 6,
      status: 'Installation in Progress',
      progress: 62,
      contractValue: 850000,
      startDate: daysAgo(28),
      endDate: daysFromNow(18),
      customerAccount: 'cust-1',
      projectManager: 'u-pm',
      engineer: 'u-eng',
      requiredDocuments: ['Electricity bill copy', 'Roof ownership proof'],
      customerActions: ['Confirm inverter wall location'],
      archived: false,
    },
    {
      _id: 'p-2',
      code: 'SF-102',
      name: 'Textile Mill Rooftop',
      customerName: 'Patil Industries',
      type: 'Commercial',
      capacityKw: 250,
      status: 'Permitting',
      progress: 25,
      contractValue: 14500000,
      startDate: daysAgo(19),
      endDate: daysFromNow(70),
      customerAccount: 'cust-2',
      projectManager: 'u-pm',
      engineer: 'u-eng',
      requiredDocuments: ['Factory layout plan', 'Sanctioned load letter'],
      customerActions: ['Sign structural NOC form'],
      archived: false,
    },
    {
      _id: 'p-3',
      code: 'SF-103',
      name: 'Greenview Apartments',
      customerName: 'Greenview CHS',
      type: 'Commercial',
      capacityKw: 45,
      status: 'Commissioning',
      progress: 88,
      contractValue: 2950000,
      startDate: daysAgo(52),
      endDate: daysFromNow(5),
      customerAccount: '',
      projectManager: 'u-pm',
      engineer: 'u-eng',
      requiredDocuments: [],
      customerActions: [],
      archived: false,
    },
  ],
  permits: [
    { _id: 'perm-1', projectId: 'p-2', title: 'Municipal building permit', status: 'Submitted', dueDate: daysFromNow(12), assignee: 'u-eng', requiredDocs: ['Site plan'], documents: [], reason: '' },
    { _id: 'perm-2', projectId: 'p-2', title: 'Fire NOC', status: 'In Progress', dueDate: daysAgo(3), assignee: 'u-pm', requiredDocs: ['Fire safety plan'], documents: [], reason: '' },
    { _id: 'perm-3', projectId: 'p-1', title: 'Electrical safety approval', status: 'Approved', dueDate: daysAgo(8), assignee: 'u-eng', requiredDocs: ['Single-line diagram'], documents: [], reason: '' },
  ],
  permitTemplates: [
    { _id: 'tpl-1', name: 'Residential rooftop', projectType: 'Residential', jurisdiction: 'Standard DISCOM', items: [{ title: 'Roof plan review', defaultDueOffsetDays: 3, requiredDocs: ['Roof layout'] }, { title: 'Electrical permit', defaultDueOffsetDays: 7, requiredDocs: ['Single-line diagram'] }] },
    { _id: 'tpl-2', name: 'Commercial', projectType: 'Commercial', jurisdiction: 'Municipal + CEIG', items: [{ title: 'Municipal building permit', defaultDueOffsetDays: 7, requiredDocs: ['Site plan'] }, { title: 'Fire NOC', defaultDueOffsetDays: 14, requiredDocs: ['Fire safety plan'] }] },
  ],
  netMeteringLimits: {
    'Not Started': 5,
    'Documents Required': 7,
    'Ready to Submit': 3,
    Submitted: 14,
    'Under Review': 21,
    'Inspection Scheduled': 10,
    Approved: null,
    Rejected: 7,
    'Connected to Grid': null,
  },
  netMetering: [
    {
      _id: 'nm-1',
      projectId: 'p-1',
      utility: 'MSEDCL',
      status: 'Under Review',
      applicationNumber: 'NM-2026-4418',
      submittedOn: daysAgo(40),
      expectedBy: daysAgo(5),
      notes: 'Bi-directional meter fee paid; awaiting technical feasibility sign-off.',
      rejectionReason: '',
      statusChangedAt: daysAgo(26),
      checklist: [
        { kind: 'Application Form', received: true },
        { kind: 'Single-Line Diagram', received: true },
        { kind: 'ID & Ownership Proof', received: false },
      ],
      documents: [],
      history: [
        { status: 'Submitted', at: daysAgo(40), by: { name: 'Priya Mehta' } },
        { status: 'Under Review', at: daysAgo(26), by: { name: 'Priya Mehta' } },
      ],
    },
    {
      _id: 'nm-2',
      projectId: 'p-3',
      utility: 'Tata Power',
      status: 'Inspection Scheduled',
      applicationNumber: 'TP-NM-8821',
      submittedOn: daysAgo(22),
      expectedBy: daysFromNow(4),
      notes: 'Site inspection booked for Friday morning.',
      rejectionReason: '',
      statusChangedAt: daysAgo(4),
      checklist: [
        { kind: 'Application Form', received: true },
        { kind: 'Single-Line Diagram', received: true },
      ],
      documents: [],
      history: [
        { status: 'Submitted', at: daysAgo(22), by: { name: 'Arjun Nair' } },
        { status: 'Inspection Scheduled', at: daysAgo(4), by: { name: 'Arjun Nair' } },
      ],
    },
  ],
  policies: [
    { section: '194C (Individual)', gstMode: 'exclusive', gstPercent: 18, retentionPercent: 5, retentionBase: 'before_gst', tdsPercent: 1, tdsBase: 'before_gst' },
    { section: '194C (Company)', gstMode: 'exclusive', gstPercent: 18, retentionPercent: 5, retentionBase: 'before_gst', tdsPercent: 2, tdsBase: 'before_gst' },
  ],
  milestones: [
    {
      id: 'm-1',
      projectId: 'p-1',
      contractorId: 'c-1',
      description: 'Panel mounting & inverter installation',
      amount: 212000,
      dueDate: daysFromNow(5),
      status: 'awaiting_evidence',
      requiredEvidence: ['panels', 'inverter'],
      evidence: [{ id: 'ev-1', kind: 'panels', hasLocation: true }],
      invoice: null,
      documents: [],
      breakdown: null,
      attempts: [],
      payoutHistory: [],
      payment: null,
      approvalNotes: '',
    },
    {
      id: 'm-2',
      projectId: 'p-3',
      contractorId: 'c-2',
      description: 'AC/DC cabling & earthing completion',
      amount: 450000,
      dueDate: daysAgo(2),
      status: 'pending_approval',
      requiredEvidence: ['cabling', 'earthing'],
      evidence: [
        { id: 'ev-2', kind: 'cabling', hasLocation: true },
        { id: 'ev-3', kind: 'earthing', hasLocation: true },
      ],
      invoice: { number: 'INV-SG-209', date: daysAgo(3) },
      documents: [],
      breakdown: null,
      attempts: [],
      payoutHistory: [],
      payment: null,
      approvalNotes: '',
    },
  ],
  designs: [
    {
      _id: 'des-1',
      projectId: 'p-1',
      title: '6kW Rooftop Array Layout & SLD',
      category: 'SLD',
      status: 'In Review',
      currentVersion: 1,
      sharingRevision: 1,
      sharedWith: [],
      links: [],
      versions: [
        { version: 1, originalName: 'sharma-6kw-sld-v1.pdf', mime: 'application/pdf', size: 248320, uploadedAt: daysAgo(6), uploadedBy: { name: 'Arjun Nair' }, note: 'Initial string sizing & DCDB layout' },
      ],
      comments: [
        { _id: 'dc-1', version: 1, author: { name: 'Priya Mehta' }, createdAt: daysAgo(5), text: 'Verified inverter MPPT voltage range against datasheet.' },
      ],
    },
  ],
  supportRequests: [
    { _id: 'sr-1', customer: { name: 'Anita Sharma' }, projectId: 'p-1', status: 'Open', subject: 'Requesting updated installation schedule', createdAt: daysAgo(1) },
  ],
  tasks: [
    { _id: 't-1', title: 'Upload earthing test certificate', description: 'Attach calibrated meter reading for SF-103', status: 'In Progress', priority: 'High', dueDate: daysFromNow(2), projectId: 'p-3', assignee: 'u-eng' },
    { _id: 't-2', title: 'Follow up on Fire NOC inspection', description: 'Coordinate municipal inspector visit', status: 'To Do', priority: 'Urgent', dueDate: daysAgo(1), projectId: 'p-2', assignee: 'u-pm' },
  ],
  dailyNotes: [
    { _id: 'dn-1', date: new Date().toISOString().slice(0, 10), note: 'Morning crew dispatched to Sharma Residence for inverter commissioning.', projectId: 'p-1', authorName: 'Demo Admin', createdAt: new Date().toISOString() },
  ],
  notifications: [
    { _id: 'n-1', message: 'Net-metering application for SF-101 is over stage time limit (26 days).', link: '/net-metering', readAt: null },
    { _id: 'n-2', message: 'Fire NOC permit item on SF-102 is overdue.', link: '/permits', readAt: null },
  ],
  audit: [
    { _id: 'a-1', at: daysAgo(1), projectId: 'p-1', actorName: 'Priya Mehta', action: 'updated project status', detail: 'Installation in Progress (62%)' },
    { _id: 'a-2', at: daysAgo(2), projectId: 'p-2', actorName: 'Arjun Nair', action: 'submitted permit item', detail: 'Municipal building permit' },
    { _id: 'a-3', at: daysAgo(3), projectId: 'p-3', actorName: 'SunGrid EPC Services', action: 'submitted milestone', detail: 'AC/DC cabling & earthing completion' },
  ],
}

const byProject = id => state.projects.find(p => p._id === id) || null
const byContractor = id => state.contractors.find(c => c._id === id) || null
const byUser = id => state.users.find(u => u.id === id || u._id === id) || null

function projectSummary(p) {
  return p ? { _id: p._id, code: p.code, name: p.name } : null
}

function hydratePermit(item) {
  const overdue = item.status !== 'Approved' && item.dueDate && new Date(item.dueDate) < new Date()
  return { ...item, project: projectSummary(byProject(item.projectId)), overdue }
}

function diagnoseNm(app) {
  const days = Math.max(0, Math.floor((Date.now() - new Date(app.statusChangedAt).getTime()) / 864e5))
  const limit = state.netMeteringLimits[app.status]
  const late = limit != null && days > limit
  const owner = ['Submitted', 'Under Review', 'Inspection Scheduled'].includes(app.status) ? `${app.utility} (authority)` : 'Internal team'
  const action = late ? `Follow up with ${app.utility} on ${app.applicationNumber || 'application'}` : `Monitor ${app.status.toLowerCase()} stage`
  return { owner, days, late, action }
}

function hydrateNm(app) {
  return { ...app, project: projectSummary(byProject(app.projectId)), diagnosis: diagnoseNm(app) }
}

function hydrateMilestone(m) {
  const doneKinds = new Set(m.evidence.filter(e => e.hasLocation).map(e => e.kind))
  const missingEvidence = (m.requiredEvidence || []).filter(k => !doneKinds.has(k))
  return { ...m, project: projectSummary(byProject(m.projectId)), contractor: byContractor(m.contractorId), missingEvidence }
}

function computeBreakdown(amountRupees, policy) {
  const grossPaise = Math.round(Number(amountRupees) * 100)
  const gstPaise = policy.gstMode === 'exclusive' ? Math.round(grossPaise * policy.gstPercent / 100) : 0
  const retBase = policy.retentionBase === 'including_gst' ? grossPaise + gstPaise : grossPaise
  const tdsBase = policy.tdsBase === 'including_gst' ? grossPaise + gstPaise : grossPaise
  const retentionPaise = Math.round(retBase * policy.retentionPercent / 100)
  const tdsPaise = Math.round(tdsBase * policy.tdsPercent / 100)
  const netPaise = grossPaise + gstPaise - retentionPaise - tdsPaise
  return { policy, grossPaise, gstPaise, retentionPaise, tdsPaise, netPaise }
}

function buildDashboard() {
  const active = state.projects.filter(p => !p.archived)
  const permits = state.permits.map(hydratePermit)
  const nms = state.netMetering.map(hydrateNm)
  const unpaidMilestoneAmount = state.milestones.filter(m => m.status !== 'paid').reduce((s, m) => s + m.amount, 0)
  return {
    totalProjects: active.length,
    activeInstallations: active.filter(p => ['Installation in Progress', 'Inspection', 'Commissioning'].includes(p.status)).length,
    openPermitItems: permits.filter(p => p.status !== 'Approved').length,
    overduePermitItems: permits.filter(p => p.overdue).length,
    pendingNetMetering: nms.filter(a => !['Approved', 'Connected to Grid'].includes(a.status)).length,
    openCustomerRequests: state.supportRequests.filter(r => r.status !== 'Closed' && r.status !== 'Resolved').length,
    unpaidMilestoneAmount,
    admin: {
      pendingUsers: state.users.filter(u => !u.approved).length,
      lateApplications: nms.filter(a => a.diagnosis.late).length,
      awaitingApproval: state.milestones.filter(m => m.status === 'pending_approval').length,
      payouts: [],
    },
    stuckApplications: nms.filter(a => a.diagnosis.late).map(a => ({ id: a._id, project: a.project, utility: a.utility, status: a.status, ...a.diagnosis })),
    recentCustomerRequests: state.supportRequests.map(r => ({ ...r, project: projectSummary(byProject(r.projectId)) })),
  }
}

export async function handleDemoRequest(path, { method = 'GET', body, form } = {}) {
  const [pathname, queryStr = ''] = path.split('?')
  const params = new URLSearchParams(queryStr)
  const m = method.toUpperCase()

  if (['/auth/me', '/auth/login', '/auth/demo'].includes(pathname)) return { user: DEMO_ADMIN }
  if (pathname === '/auth/logout') return { ok: true }
  if (pathname === '/auth/preferences' && m === 'PATCH') {
    DEMO_ADMIN.emailNotifications = !!body?.emailNotifications
    return { user: DEMO_ADMIN }
  }

  if (pathname === '/dashboard') return buildDashboard()

  if (pathname === '/projects/assignments') {
    return {
      customers: state.customers,
      team: state.users.filter(u => u.approved).map(u => ({ id: u.id, name: u.name, role: u.role })),
    }
  }

  if (pathname === '/projects') {
    if (m === 'GET') {
      const q = (params.get('q') || '').toLowerCase()
      const status = params.get('status') || ''
      const projects = state.projects.filter(p => !p.archived
        && (!status || p.status === status)
        && (!q || `${p.code} ${p.name} ${p.customerName}`.toLowerCase().includes(q)))
      return { projects }
    }
    if (m === 'POST') {
      const project = {
        _id: nextId('p'),
        code: `SF-${100 + state.projects.length + 1}`,
        name: body.name,
        customerName: body.customerName,
        type: body.type || 'Residential',
        capacityKw: Number(body.capacityKw) || 5,
        status: 'Draft',
        progress: 0,
        contractValue: Number(body.contractValue) || 0,
        startDate: new Date().toISOString(),
        endDate: daysFromNow(30),
        requiredDocuments: body.requiredDocuments || [],
        customerActions: body.customerActions || [],
        customerAccount: body.customerAccount || '',
        projectManager: body.projectManager || '',
        engineer: body.engineer || '',
        archived: false,
      }
      state.projects.unshift(project)
      return { project }
    }
  }

  const projMatch = pathname.match(/^\/projects\/([^/]+)(\/.*)?$/)
  if (projMatch) {
    const [, id, sub = ''] = projMatch
    const project = byProject(id)
    if (!project) throw Object.assign(new Error('Project not found'), { status: 404 })
    if (sub === '/permit-templates') {
      return { templates: state.permitTemplates.filter(t => t.projectType === project.type) }
    }
    if (sub === '/apply-template' && m === 'POST') {
      const tpl = state.permitTemplates.find(t => t._id === body.templateId)
      if (!tpl) return { created: 0, skipped: 0 }
      let created = 0, skipped = 0
      for (const item of tpl.items) {
        if (state.permits.some(p => p.projectId === id && p.title === item.title)) { skipped++; continue }
        state.permits.push({ _id: nextId('perm'), projectId: id, title: item.title, status: 'Not Started', dueDate: daysFromNow(item.defaultDueOffsetDays), assignee: null, requiredDocs: item.requiredDocs, documents: [], reason: '' })
        created++
      }
      return { created, skipped }
    }
    if (sub === '' && m === 'GET') {
      return {
        project,
        counts: {
          permits: state.permits.filter(p => p.projectId === id).length,
          netMetering: state.netMetering.filter(n => n.projectId === id).length,
          milestones: state.milestones.filter(ms => ms.projectId === id).length,
        },
        activity: state.audit.filter(a => a.projectId === id),
      }
    }
    if (sub === '' && m === 'PATCH') {
      Object.assign(project, body)
      return { project }
    }
  }

  if (pathname === '/permits') {
    if (m === 'GET') {
      const assignees = {}
      const staff = state.users.filter(u => u.approved && ['admin', 'project_manager', 'engineer'].includes(u.role))
      for (const p of state.projects) assignees[p._id] = staff
      return { items: state.permits.map(hydratePermit), assignees }
    }
    if (m === 'POST') {
      const item = { _id: nextId('perm'), projectId: body.project, title: body.title, status: 'Not Started', dueDate: body.dueDate || daysFromNow(7), assignee: null, requiredDocs: [], documents: [], reason: '' }
      state.permits.unshift(item)
      return { item: hydratePermit(item) }
    }
  }
  const permitMatch = pathname.match(/^\/permits\/([^/]+)(\/documents)?$/)
  if (permitMatch) {
    const [, id, docs] = permitMatch
    const item = state.permits.find(i => i._id === id)
    if (item && docs && m === 'POST') {
      const f = form?.get('document')
      item.documents.push({ _id: nextId('doc'), name: f?.name || 'document.pdf' })
      return { item: hydratePermit(item) }
    }
    if (item && m === 'PATCH') {
      Object.assign(item, body)
      return { item: hydratePermit(item) }
    }
  }

  if (pathname === '/net-metering') {
    if (m === 'GET') {
      const applications = state.netMetering.map(hydrateNm)
      const utilities = [...new Set(applications.map(a => a.utility))]
      const scorecard = utilities.map(utility => {
        const rows = applications.filter(a => a.utility === utility)
        const avgDays = Math.round(rows.reduce((s, a) => s + a.diagnosis.days, 0) / rows.length)
        return { utility, applications: rows.length, avgDays }
      })
      return { applications, scorecard }
    }
    if (m === 'POST') {
      const app = {
        _id: nextId('nm'),
        projectId: body.project,
        utility: body.utility,
        status: 'Not Started',
        applicationNumber: '',
        submittedOn: null,
        expectedBy: null,
        notes: '',
        rejectionReason: '',
        statusChangedAt: new Date().toISOString(),
        checklist: [{ kind: 'Application Form', received: false }, { kind: 'Single-Line Diagram', received: false }],
        documents: [],
        history: [{ status: 'Not Started', at: new Date().toISOString(), by: { name: DEMO_ADMIN.name } }],
      }
      state.netMetering.unshift(app)
      return { application: hydrateNm(app) }
    }
  }
  const nmMatch = pathname.match(/^\/net-metering\/([^/]+)(\/.*)?$/)
  if (nmMatch) {
    const [, id, sub = ''] = nmMatch
    const app = state.netMetering.find(a => a._id === id)
    if (app) {
      if (sub === '/status' && m === 'PATCH') {
        app.status = body.status
        app.rejectionReason = body.rejectionReason || ''
        app.statusChangedAt = new Date().toISOString()
        app.history.push({ status: body.status, at: app.statusChangedAt, by: { name: DEMO_ADMIN.name }, rejectionReason: body.rejectionReason })
        return { application: hydrateNm(app) }
      }
      if (sub.startsWith('/documents/') && m === 'POST') {
        const kind = decodeURIComponent(sub.slice('/documents/'.length))
        const f = form?.get('document')
        app.documents.push({ _id: nextId('nmdoc'), kind, name: f?.name || `${kind}.pdf` })
        const c = app.checklist.find(x => x.kind === kind)
        if (c) c.received = true
        return { application: hydrateNm(app) }
      }
      if (sub === '' && m === 'PATCH') {
        Object.assign(app, body)
        return { application: hydrateNm(app) }
      }
    }
  }

  if (pathname === '/payouts/policies') {
    if (m === 'GET') return { policies: state.policies }
    if (m === 'PUT') {
      const idx = state.policies.findIndex(p => p.section === body.section)
      if (idx >= 0) state.policies[idx] = body
      else state.policies.push(body)
      return { policies: state.policies }
    }
  }

  if (pathname === '/milestones') {
    if (m === 'GET') return { milestones: state.milestones.map(hydrateMilestone) }
    if (m === 'POST') {
      const ms = {
        id: nextId('m'),
        projectId: body.project,
        contractorId: body.contractor,
        description: body.description,
        amount: Number(body.amount) || 0,
        dueDate: body.dueDate || daysFromNow(14),
        status: 'not_due',
        requiredEvidence: ['work_photo'],
        evidence: [],
        invoice: null,
        documents: [],
        breakdown: null,
        attempts: [],
        payoutHistory: [],
        payment: null,
        approvalNotes: '',
      }
      state.milestones.unshift(ms)
      return { milestone: hydrateMilestone(ms) }
    }
  }
  const msMatch = pathname.match(/^\/milestones\/([^/]+)(\/.*)?$/)
  if (msMatch) {
    const [, id, sub = ''] = msMatch
    const ms = state.milestones.find(x => x.id === id)
    if (ms) {
      if (sub === '/quote') {
        const policy = state.policies.find(p => p.section === params.get('section')) || state.policies[0]
        return { breakdown: computeBreakdown(ms.amount, policy) }
      }
      if (sub === '/transition' && m === 'POST') {
        ms.status = body.to
        if (body.notes) ms.approvalNotes = body.notes
        if (body.policy) ms.breakdown = computeBreakdown(ms.amount, body.policy)
        return { milestone: hydrateMilestone(ms) }
      }
      if (sub === '/freeze' && m === 'POST') {
        ms.breakdown = computeBreakdown(ms.amount, body.policy)
        return { milestone: hydrateMilestone(ms) }
      }
      if (sub === '/release' && m === 'POST') {
        ms.status = 'processing'
        ms.attempts.push({ key: body.key, at: new Date().toISOString() })
        ms.payoutHistory.push({ at: new Date().toISOString(), actorName: DEMO_ADMIN.name, status: 'processing', detail: 'Released for manual payment' })
        return { milestone: hydrateMilestone(ms) }
      }
      if (sub === '/pay' && m === 'POST') {
        ms.status = body.status
        if (body.status === 'paid') ms.payment = { paidOn: new Date().toISOString(), reference: body.reference }
        ms.payoutHistory.push({ at: new Date().toISOString(), actorName: DEMO_ADMIN.name, status: body.status, detail: body.reference || body.reason })
        return { milestone: hydrateMilestone(ms) }
      }
      if (sub === '/invoice' && m === 'PUT') {
        ms.invoice = { number: body.number, date: body.date }
        return { milestone: hydrateMilestone(ms) }
      }
      if (sub === '/invoice/files' && m === 'POST') {
        const f = form?.get('document')
        ms.documents.push({ id: nextId('inv'), name: f?.name || 'invoice.pdf' })
        return { milestone: hydrateMilestone(ms) }
      }
      if (sub === '/evidence' && m === 'POST') {
        const kind = form?.get('kind') || 'photo'
        const hasLocation = Boolean(form?.get('lat') && form?.get('lng'))
        ms.evidence.push({ id: nextId('ev'), kind, hasLocation })
        return { milestone: hydrateMilestone(ms) }
      }
    }
  }

  if (pathname === '/contractors') {
    if (m === 'GET') return { contractors: state.contractors }
    if (m === 'POST') {
      const c = { _id: nextId('c'), companyName: body.companyName, contactPerson: body.contactPerson || '', phone: body.phone || '', specialization: body.specialization || '', active: true }
      state.contractors.push(c)
      return { contractor: c }
    }
  }
  const conMatch = pathname.match(/^\/contractors\/([^/]+)(\/payout-details)?$/)
  if (conMatch) {
    const [, id, payout] = conMatch
    const c = byContractor(id)
    if (c && m === 'PATCH') {
      if (payout) c.payoutDetails = body
      else Object.assign(c, body)
      return { contractor: c }
    }
  }

  if (pathname === '/designs') {
    if (m === 'GET') {
      const pFilter = params.get('project')
      const files = state.designs.filter(d => !pFilter || d.projectId === pFilter).map(d => ({ ...d, project: projectSummary(byProject(d.projectId)) }))
      return { files }
    }
    if (m === 'POST') {
      const file = form?.get('file')
      const des = {
        _id: nextId('des'),
        projectId: params.get('project') || state.projects[0]?._id,
        title: params.get('title') || file?.name || 'New design',
        category: params.get('category') || 'Other',
        status: 'Draft',
        currentVersion: 1,
        sharingRevision: 1,
        sharedWith: [],
        links: [],
        versions: [{ version: 1, originalName: file?.name || 'design.pdf', mime: file?.type || 'application/pdf', size: file?.size || 102400, uploadedAt: new Date().toISOString(), uploadedBy: { name: DEMO_ADMIN.name }, note: '' }],
        comments: [],
      }
      state.designs.unshift(des)
      return { id: des._id }
    }
  }
  const desMatch = pathname.match(/^\/designs\/([^/]+)(\/.*)?$/)
  if (desMatch) {
    const [, id, sub = ''] = desMatch
    const des = state.designs.find(d => d._id === id)
    if (des) {
      if (sub === '/versions' && m === 'GET') {
        return {
          file: { ...des, project: projectSummary(byProject(des.projectId)) },
          rights: { edit: true, manage: true, comment: true },
          versions: des.versions,
          comments: des.comments,
          sharedWith: des.sharedWith,
          sharingRevision: des.sharingRevision,
          links: des.links,
          users: state.users.filter(u => u.approved),
          contractors: state.contractors,
        }
      }
      if (sub === '/versions' && m === 'POST') {
        const file = form?.get('file')
        const ver = des.currentVersion + 1
        des.currentVersion = ver
        des.versions.unshift({ version: ver, originalName: file?.name || `revision-v${ver}.pdf`, mime: file?.type || 'application/pdf', size: file?.size || 102400, uploadedAt: new Date().toISOString(), uploadedBy: { name: DEMO_ADMIN.name }, note: params.get('note') || '' })
        return { version: ver }
      }
      if (sub === '/status' && m === 'PATCH') { des.status = body.status; return { file: des } }
      if (sub === '/comments' && m === 'POST') {
        des.comments.push({ _id: nextId('dc'), version: body.version, author: { name: DEMO_ADMIN.name }, createdAt: new Date().toISOString(), text: body.text })
        return { ok: true }
      }
      if (sub === '/sharing' && m === 'PUT') { des.sharedWith = body.sharedWith; des.sharingRevision++; return { ok: true } }
      if (sub === '/links' && m === 'POST') {
        const link = { _id: nextId('lnk'), version: body.version, expiresAt: body.expiresAt, revokedAt: null }
        des.links.push(link)
        return { path: `/designs?share=${link._id}` }
      }
      if (sub.startsWith('/links/') && m === 'DELETE') {
        const lid = sub.slice('/links/'.length)
        const lnk = des.links.find(l => l._id === lid)
        if (lnk) lnk.revokedAt = new Date().toISOString()
        return { ok: true }
      }
      if (sub === '' && m === 'DELETE') {
        state.designs = state.designs.filter(d => d._id !== id)
        return { ok: true }
      }
    }
  }

  if (pathname === '/users/customers') {
    if (m === 'GET') {
      return {
        customers: state.customers.map(c => ({
          ...c,
          projects: state.projects.filter(p => p.customerAccount === c.id).map(p => ({ id: p._id, code: p.code, name: p.name, progress: p.progress })),
        })),
      }
    }
    if (m === 'POST') {
      const customer = { id: nextId('cust'), _id: nextId('cust'), name: body.name, email: body.email, active: true }
      state.customers.push(customer)
      return { customer }
    }
  }
  if (pathname === '/users') return { users: state.users }
  const userMatch = pathname.match(/^\/users\/([^/]+)(\/reset-password)?$/)
  if (userMatch) {
    const [, id, reset] = userMatch
    const u = byUser(id) || state.customers.find(c => c.id === id || c._id === id)
    if (u && reset && m === 'POST') return { path: `/reset-password?token=demo-${id}` }
    if (u && m === 'PATCH') { Object.assign(u, body); return { user: u } }
  }

  if (pathname === '/support-requests') {
    return {
      requests: state.supportRequests.map(r => ({
        ...r,
        updatedAt: r.updatedAt || r.createdAt,
        project: projectSummary(byProject(r.projectId)),
      })),
    }
  }
  const srMatch = pathname.match(/^\/support-requests\/([^/]+)$/)
  if (srMatch && m === 'PATCH') {
    const r = state.supportRequests.find(x => x._id === srMatch[1])
    if (r) Object.assign(r, body, { updatedAt: new Date().toISOString() })
    return { request: r }
  }

  if (pathname === '/tasks/assignees') return { users: state.users.filter(u => u.approved) }
  if (pathname === '/tasks') {
    if (m === 'GET') {
      const hydrateTask = t => ({
        ...t,
        createdAt: t.createdAt || daysAgo(3),
        project: projectSummary(byProject(t.projectId ?? t.project)),
        assignedTo: byUser(t.assignedTo || t.assignee),
      })
      const tasks = state.tasks.map(hydrateTask)
      const summary = {
        total: tasks.length,
        pending: tasks.filter(t => t.status === 'To Do' || t.status === 'In Progress').length,
        completed: tasks.filter(t => t.status === 'Completed').length,
        blocked: tasks.filter(t => t.status === 'Blocked').length,
        overdue: tasks.filter(t => t.status !== 'Completed' && t.dueDate && new Date(t.dueDate) < new Date()).length,
      }
      return { tasks, summary }
    }
    if (m === 'POST') {
      const task = { _id: nextId('t'), ...body, projectId: body.project || null, assignee: body.assignedTo, createdAt: new Date().toISOString() }
      state.tasks.unshift(task)
      return { task }
    }
  }
  const taskMatch = pathname.match(/^\/tasks\/([^/]+)$/)
  if (taskMatch && m === 'PATCH') {
    const t = state.tasks.find(x => x._id === taskMatch[1])
    if (t) Object.assign(t, body, body.assignedTo ? { assignee: body.assignedTo } : {})
    return { task: t }
  }

  if (pathname === '/reports/daily') {
    const date = params.get('date') || new Date().toISOString().slice(0, 10)
    const tasks = state.tasks.map(t => ({ ...t, project: projectSummary(byProject(t.projectId ?? t.project)), assignedTo: byUser(t.assignedTo || t.assignee) }))
    const completedTasks = tasks.filter(t => t.status === 'Completed')
    const blockedTasks = tasks.filter(t => t.status === 'Blocked')
    const overdueTasks = tasks.filter(t => t.status !== 'Completed' && t.dueDate && new Date(t.dueDate) < new Date())
    const pendingTasks = tasks.filter(t => t.status === 'To Do' || t.status === 'In Progress')
    const notes = state.dailyNotes.filter(n => n.date === date).map(n => ({ ...n, createdBy: { name: n.authorName }, project: projectSummary(byProject(n.projectId)) }))
    return {
      date,
      taskRecords: tasks.length,
      dataAvailable: tasks.length > 0,
      metrics: { completed: completedTasks.length, pending: pendingTasks.length, overdue: overdueTasks.length, blocked: blockedTasks.length },
      completedTasks,
      pendingTasks,
      overdueTasks,
      blockedTasks,
      notes,
    }
  }
  if (pathname === '/reports/daily/notes' && m === 'POST') {
    const n = { _id: nextId('dn'), date: body.date, note: body.note, projectId: body.project, authorName: DEMO_ADMIN.name, createdAt: new Date().toISOString() }
    state.dailyNotes.unshift(n)
    return { note: n }
  }

  if (pathname === '/settings/net-metering-limits') {
    if (m === 'GET') return { limits: state.netMeteringLimits }
    if (m === 'PUT') { state.netMeteringLimits = { ...state.netMeteringLimits, ...body.limits }; return { limits: state.netMeteringLimits } }
  }

  if (pathname === '/notifications') return { notifications: state.notifications }
  if (pathname === '/notifications/read-all' && m === 'POST') {
    const now = new Date().toISOString()
    state.notifications.forEach(n => { n.readAt ||= now })
    return { ok: true }
  }
  const notifMatch = pathname.match(/^\/notifications\/([^/]+)\/read$/)
  if (notifMatch && m === 'PATCH') {
    const n = state.notifications.find(x => x._id === notifMatch[1])
    if (n) n.readAt = new Date().toISOString()
    return { ok: true }
  }

  if (pathname === '/audit') {
    const entries = state.audit.map(a => ({ ...a, project: projectSummary(byProject(a.projectId)) }))
    return { entries, total: entries.length, limit: 25 }
  }

  return {}
}
