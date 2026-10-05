import api from './api'
import * as XLSX from 'xlsx'

export interface AuditLog {
  _id: string
  customerId: { _id: string; companyName: string } | null
  branchId: { _id: string; branchName: string; branchCode: string; companyName: string } | null
  actorName: string
  actorRole: string
  actorEmail: string | null
  category: string
  action: string
  description: string
  entityType: string | null
  entityRef: string | null
  metadata: Record<string, any> | null
  ipAddress: string | null
  status: 'success' | 'failed'
  errorMessage: string | null
  createdAt: string
}

export interface AuditFilters {
  branchId?: string
  category?: string
  status?: string
  startDate?: string
  endDate?: string
  search?: string
  page?: number
  limit?: number
}

export interface AuditBranch {
  _id: string
  companyName: string
  branchName: string
  branchCode: string
}

export const auditApi = {
  getLogs: (filters: AuditFilters) =>
    api.get<{ success: boolean; logs: AuditLog[]; total: number; page: number; limit: number; totalPages: number }>(
      '/audit-logs/my-logs',
      { params: filters }
    ),

  getBranches: () =>
    api.get<{ success: boolean; branches: AuditBranch[] }>('/audit-logs/my-branches'),
}

export const AUDIT_CATEGORIES = [
  { value: '', label: 'All Categories' },
  { value: 'auth', label: 'Authentication' },
  { value: 'user', label: 'User Management' },
  { value: 'order', label: 'Orders' },
  { value: 'invoice', label: 'Invoices' },
  { value: 'payment', label: 'Payments' },
  { value: 'rate_card', label: 'Rate Cards' },
  { value: 'budget', label: 'Budget' },
  { value: 'transaction', label: 'Transactions' },
  { value: 'approval', label: 'Approvals' },
  { value: 'vendor', label: 'Vendor' },
]

export const CATEGORY_COLORS: Record<string, string> = {
  auth:        'bg-blue-100 text-blue-800',
  user:        'bg-purple-100 text-purple-800',
  order:       'bg-orange-100 text-orange-800',
  invoice:     'bg-yellow-100 text-yellow-800',
  payment:     'bg-green-100 text-green-800',
  rate_card:   'bg-pink-100 text-pink-800',
  budget:      'bg-red-100 text-red-800',
  transaction: 'bg-teal-100 text-teal-800',
  approval:    'bg-violet-100 text-violet-800',
  vendor:      'bg-gray-100 text-gray-800',
}

export function exportAuditLogsToExcel(logs: AuditLog[]) {
  const rows = logs.map(log => ({
    'Timestamp': new Date(log.createdAt).toLocaleString('en-IN'),
    'Branch': log.branchId?.branchName || log.branchId?.companyName || 'HQ',
    'Actor': log.actorName,
    'Actor Role': log.actorRole.replace(/_/g, ' '),
    'Actor Email': log.actorEmail || '—',
    'Category': log.category,
    'Action': log.action,
    'Description': log.description,
    'Entity Ref': log.entityRef || '—',
    'Status': log.status,
    'Error': log.errorMessage || '—',
    'IP Address': (log.ipAddress || '—').replace(/^::ffff:/, ''),
  }))

  const ws = XLSX.utils.json_to_sheet(rows)
  ws['!cols'] = [
    { wch: 22 }, { wch: 20 }, { wch: 22 }, { wch: 15 }, { wch: 28 },
    { wch: 14 }, { wch: 28 }, { wch: 60 }, { wch: 20 }, { wch: 10 }, { wch: 30 }, { wch: 16 },
  ]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Audit Logs')
  XLSX.writeFile(wb, `audit-log_${new Date().toISOString().slice(0, 10)}.xlsx`)
}
