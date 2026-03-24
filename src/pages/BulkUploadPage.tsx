import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import * as XLSX from 'xlsx'
import { Upload, Download, FileSpreadsheet, CheckCircle, XCircle, ArrowLeft } from 'lucide-react'
import Header from '@/components/Header'
import { uploadProductsExcel, downloadProductTemplate } from '@/services/api'

const EXPECTED_COLUMNS = ['SKU', 'Name', 'Description', 'Category ID', 'Brand', 'Base Price', 'MRP', 'GST Rate', 'HSN Code', 'Unit']

interface UploadResult {
  message: string
  totalRows: number
  results: {
    success: { row: number; sku: string; name: string }[]
    errors: { row: number; error: string; data: any }[]
  }
}

export default function BulkUploadPage() {
  const navigate = useNavigate()
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<Record<string, any>[]>([])
  const [columns, setColumns] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<UploadResult | null>(null)
  const [error, setError] = useState('')

  const handleFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setResult(null)
    setError('')
    const f = e.target.files?.[0]
    if (!f) return
    if (!f.name.endsWith('.xlsx')) {
      setError('Please select an .xlsx file')
      return
    }
    setFile(f)
    const reader = new FileReader()
    reader.onload = (evt) => {
      const wb = XLSX.read(evt.target?.result, { type: 'array' })
      const ws = wb.Sheets[wb.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: '' })
      if (rows.length === 0) {
        setError('Excel file is empty')
        setFile(null)
        return
      }
      setColumns(Object.keys(rows[0]))
      setPreview(rows.slice(0, 50)) // preview first 50 rows
    }
    reader.readAsArrayBuffer(f)
  }, [])

  const handleUpload = async () => {
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const res = await uploadProductsExcel(file)
      setResult(res.data)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleDownloadTemplate = async () => {
    try {
      const res = await downloadProductTemplate()
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = 'product_upload_template.xlsx'
      a.click()
      window.URL.revokeObjectURL(url)
    } catch {
      setError('Failed to download template')
    }
  }

  const reset = () => {
    setFile(null)
    setPreview([])
    setColumns([])
    setResult(null)
    setError('')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="max-w-6xl mx-auto px-4 py-6">
        <button onClick={() => navigate(-1)} className="flex items-center text-gray-600 hover:text-gray-900 mb-4 text-sm">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back
        </button>

        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Bulk Upload Products</h1>
          <button onClick={handleDownloadTemplate} className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm hover:bg-gray-50">
            <Download className="w-4 h-4" /> Download Template
          </button>
        </div>

        {/* Result Summary */}
        {result && (
          <div className="bg-white border rounded-lg p-6 mb-6">
            <h2 className="text-lg font-semibold mb-3">{result.message}</h2>
            <div className="flex gap-6 mb-4">
              <div className="flex items-center gap-2 text-green-700">
                <CheckCircle className="w-5 h-5" />
                <span className="font-medium">{result.results.success.length} succeeded</span>
              </div>
              <div className="flex items-center gap-2 text-red-600">
                <XCircle className="w-5 h-5" />
                <span className="font-medium">{result.results.errors.length} failed</span>
              </div>
            </div>
            {result.results.errors.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-semibold text-red-700 mb-2">Errors:</h3>
                <div className="max-h-60 overflow-y-auto border rounded">
                  <table className="w-full text-sm">
                    <thead className="bg-red-50 sticky top-0">
                      <tr>
                        <th className="text-left px-3 py-2">Row</th>
                        <th className="text-left px-3 py-2">Error</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.results.errors.map((e, i) => (
                        <tr key={i} className="border-t">
                          <td className="px-3 py-2">{e.row}</td>
                          <td className="px-3 py-2 text-red-600">{e.error}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            <button onClick={reset} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
              Upload Another File
            </button>
          </div>
        )}

        {/* Upload Area */}
        {!result && (
          <>
            {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{error}</div>}

            <div className="bg-white border-2 border-dashed border-gray-300 rounded-lg p-10 text-center mb-6">
              <FileSpreadsheet className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600 mb-4">{file ? file.name : 'Select an Excel (.xlsx) file to upload'}</p>
              <label className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm cursor-pointer hover:bg-blue-700">
                <Upload className="w-4 h-4" /> {file ? 'Change File' : 'Select File'}
                <input type="file" accept=".xlsx" onChange={handleFile} className="hidden" />
              </label>
            </div>

            {/* Preview Table */}
            {preview.length > 0 && (
              <div className="bg-white border rounded-lg overflow-hidden mb-6">
                <div className="px-4 py-3 bg-gray-50 border-b flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">
                    Preview ({preview.length}{preview.length === 50 ? '+' : ''} rows)
                  </span>
                  <button
                    onClick={handleUpload}
                    disabled={uploading}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 disabled:opacity-50"
                  >
                    {uploading ? 'Uploading...' : 'Confirm & Upload'}
                  </button>
                </div>
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr>
                        <th className="text-left px-3 py-2 text-gray-500">#</th>
                        {columns.map(col => (
                          <th key={col} className={`text-left px-3 py-2 ${EXPECTED_COLUMNS.includes(col) ? 'text-gray-900' : 'text-orange-600'}`}>
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.map((row, i) => (
                        <tr key={i} className="border-t hover:bg-gray-50">
                          <td className="px-3 py-2 text-gray-400">{i + 1}</td>
                          {columns.map(col => (
                            <td key={col} className="px-3 py-2 max-w-[200px] truncate">{String(row[col])}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
