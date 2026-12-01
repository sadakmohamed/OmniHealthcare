import React, { useState, useEffect } from 'react'
import { ArrowLeft, RefreshCw, Search, Calendar, User, FileText, Send } from 'lucide-react'
import { getImagingOrders, createImagingResult } from '../api'
import './ImagingQueue.css'

export default function ImagingQueue({ me, onBack }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [resultForm, setResultForm] = useState({ findings: '', impression: '' })
  const [submitting, setSubmitting] = useState(false)
  const [filterStatus, setFilterStatus] = useState('ordered')
  
  // Search and filter states
  const [searchPatient, setSearchPatient] = useState('')
  const [filterClinician, setFilterClinician] = useState('')
  const [filterDate, setFilterDate] = useState('')
  const [allOrders, setAllOrders] = useState([])

  useEffect(() => {
    loadOrders()
    const timer = setInterval(loadOrders, 15000)
    return () => clearInterval(timer)
  }, [filterStatus])

  async function loadOrders() {
    setLoading(true)
    setError('')
    try {
      const { data } = await getImagingOrders({ status: filterStatus })
      const orderList = Array.isArray(data) ? data : data.results || []
      setAllOrders(orderList)
      filterOrders(orderList)
    } catch (err) {
      setError('Failed to load imaging orders')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  function filterOrders(list) {
    let filtered = list

    // Filter by patient name
    if (searchPatient.trim()) {
      const query = searchPatient.toLowerCase()
      filtered = filtered.filter(o => {
        const fullName = `${o.patient?.first_name || ''} ${o.patient?.last_name || ''}`.toLowerCase()
        const mrn = (o.patient?.medical_record_number || '').toLowerCase()
        return fullName.includes(query) || mrn.includes(query)
      })
    }

    // Filter by clinician
    if (filterClinician.trim()) {
      filtered = filtered.filter(o => {
        const clinicianName = o.ordered_by?.first_name || ''
        return clinicianName.toLowerCase().includes(filterClinician.toLowerCase())
      })
    }

    // Filter by date
    if (filterDate.trim()) {
      filtered = filtered.filter(o => {
        const orderDate = new Date(o.created_at).toLocaleDateString()
        return orderDate === new Date(filterDate).toLocaleDateString()
      })
    }

    setOrders(filtered)
  }

  // Update filtered list when search/filter changes
  useEffect(() => {
    filterOrders(allOrders)
  }, [searchPatient, filterClinician, filterDate, allOrders])

  async function handleSubmitResult(e) {
    e.preventDefault()
    if (!selectedOrder || !resultForm.findings.trim()) {
      setError('Please enter imaging findings')
      return
    }

    setSubmitting(true)
    setError('')
    try {
      const payload = {
        order: selectedOrder.id,
        patient: selectedOrder.patient.id,
        findings: resultForm.findings.trim(),
        impression: resultForm.impression.trim() || ''
      }

      await createImagingResult(payload)
      setSuccess('Imaging result submitted successfully!')
      setResultForm({ findings: '', impression: '' })
      setSelectedOrder(null)
      await loadOrders()
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to submit imaging result')
    } finally {
      setSubmitting(false)
    }
  }

  const statusConfig = {
    ordered: { color: '#3b82f6', label: 'Ready for Imaging', icon: '📋' },
    resulted: { color: '#10b981', label: 'Result Entered', icon: '✓' }
  }

  if (!selectedOrder) {
    return (
      <div style={{ padding: '0' }}>
        {/* Page Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '24px', borderBottom: '1px solid #e5e7eb' }}>
          <button className="btn btn-icon" onClick={onBack} title="Back">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 style={{ margin: '0', fontSize: '24px', fontWeight: '700', color: '#1f2937' }}>Imaging Radiology Queue</h1>
            <p style={{ margin: '0', fontSize: '13px', color: '#6b7280', marginTop: '4px' }}>Process imaging orders and enter findings</p>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', color: '#991b1b', padding: '12px 16px', margin: '16px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>⚠️</span> {error}
          </div>
        )}
        {success && (
          <div style={{ background: '#dcfce7', border: '1px solid #86efac', color: '#166534', padding: '12px 16px', margin: '16px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>✓</span> {success}
          </div>
        )}

        {/* Filter Section */}
        <div style={{ padding: '16px', background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
          {/* Status Tabs */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            {['ordered', 'resulted'].map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                style={{
                  padding: '10px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  background: filterStatus === status ? '#667eea' : '#f3f4f6',
                  color: filterStatus === status ? 'white' : '#6b7280',
                  fontWeight: filterStatus === status ? '600' : '500',
                  cursor: 'pointer',
                  fontSize: '13px',
                  transition: 'all 0.3s ease'
                }}
              >
                {statusConfig[status].icon} {statusConfig[status].label}
              </button>
            ))}
            <button 
              onClick={loadOrders} 
              disabled={loading}
              style={{
                marginLeft: 'auto',
                padding: '10px 16px',
                borderRadius: '8px',
                border: 'none',
                background: '#f3f4f6',
                color: '#6b7280',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '13px',
                fontWeight: '500',
                transition: 'all 0.3s ease'
              }}
            >
              <RefreshCw size={14} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} /> Refresh
            </button>
          </div>

          {/* Search and Filters */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            {/* Search by Patient */}
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '12px', top: '12px', color: '#9ca3af' }} />
              <input
                type="text"
                placeholder="Search by patient name or MRN"
                value={searchPatient}
                onChange={(e) => setSearchPatient(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px 10px 36px',
                  borderRadius: '6px',
                  border: '1px solid #d1d5db',
                  fontSize: '13px',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            {/* Filter by Clinician */}
            <div style={{ position: 'relative' }}>
              <User size={14} style={{ position: 'absolute', left: '12px', top: '12px', color: '#9ca3af' }} />
              <input
                type="text"
                placeholder="Filter by clinician"
                value={filterClinician}
                onChange={(e) => setFilterClinician(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px 10px 36px',
                  borderRadius: '6px',
                  border: '1px solid #d1d5db',
                  fontSize: '13px',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            {/* Filter by Date */}
            <div style={{ position: 'relative' }}>
              <Calendar size={14} style={{ position: 'absolute', left: '12px', top: '12px', color: '#9ca3af' }} />
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px 10px 36px',
                  borderRadius: '6px',
                  border: '1px solid #d1d5db',
                  fontSize: '13px',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            {/* Clear Filters Button */}
            {(searchPatient || filterClinician || filterDate) && (
              <button
                onClick={() => {
                  setSearchPatient('')
                  setFilterClinician('')
                  setFilterDate('')
                }}
                style={{
                  padding: '10px 12px',
                  borderRadius: '6px',
                  border: '1px solid #d1d5db',
                  background: 'white',
                  color: '#6b7280',
                  cursor: 'pointer',
                  fontSize: '13px',
                  fontWeight: '500'
                }}
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* Table Section */}
        <div style={{ padding: '16px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '48px', color: '#6b7280' }}>
              <div style={{ animation: 'spin 1s linear infinite', display: 'inline-block', marginBottom: '12px' }}>
                ⟳
              </div>
              <p style={{ margin: 0, fontSize: '14px' }}>Loading imaging orders...</p>
            </div>
          ) : orders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px', color: '#6b7280' }}>
              <FileText size={48} style={{ margin: '0 auto 16px', opacity: 0.5 }} />
              <p style={{ margin: 0, fontSize: '14px' }}>No imaging orders found</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
              <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Patient Name</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>MRN</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Imaging Test</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Ordered By</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Ordered Date</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Status</th>
                    <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order, idx) => (
                    <tr
                      key={order.id}
                      style={{
                        borderBottom: '1px solid #e5e7eb',
                        background: idx % 2 === 0 ? '#ffffff' : '#f9fafb',
                        transition: 'all 0.3s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#f0f4ff'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = idx % 2 === 0 ? '#ffffff' : '#f9fafb'
                      }}
                    >
                      <td style={{ padding: '12px 16px', fontSize: '13px', fontWeight: '500', color: '#1f2937' }}>
                        {order.patient?.first_name} {order.patient?.last_name}
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: '13px', color: '#6b7280' }}>
                        {order.patient?.medical_record_number || 'N/A'}
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: '13px', fontWeight: '500', color: '#1f2937' }}>
                        {order.test_name}
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: '13px', color: '#6b7280' }}>
                        {order.ordered_by?.first_name} {order.ordered_by?.last_name}
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: '13px', color: '#6b7280' }}>
                        {new Date(order.created_at).toLocaleString()}
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '4px 12px',
                            borderRadius: '12px',
                            fontSize: '12px',
                            fontWeight: '600',
                            background: statusConfig[order.status]?.color,
                            color: 'white'
                          }}
                        >
                          {statusConfig[order.status]?.label}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                        <button
                          onClick={() => {
                            setSelectedOrder(order)
                            setResultForm({ findings: '', impression: '' })
                            setError('')
                          }}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: 'none',
                            background: '#667eea',
                            color: 'white',
                            fontWeight: '600',
                            cursor: 'pointer',
                            fontSize: '12px',
                            transition: 'all 0.3s ease'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = '#5a67d8'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = '#667eea'
                          }}
                        >
                          {order.status === 'ordered' ? 'Enter Result' : 'View'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Summary */}
          {!loading && orders.length > 0 && (
            <div style={{ marginTop: '12px', textAlign: 'right', fontSize: '12px', color: '#6b7280' }}>
              Showing {orders.length} of {allOrders.length} orders
            </div>
          )}
        </div>

        <style>{`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          .data-table { background: white; }
        `}</style>
      </div>
    )
  }

  // Result Entry Form
  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '24px', borderBottom: '1px solid #e5e7eb' }}>
        <button className="btn btn-icon" onClick={() => setSelectedOrder(null)} title="Back">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 style={{ margin: '0', fontSize: '24px', fontWeight: '700', color: '#1f2937' }}>Imaging Result Entry</h1>
          <p style={{ margin: '0', fontSize: '13px', color: '#6b7280', marginTop: '4px' }}>{selectedOrder.test_name}</p>
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: '24px', maxWidth: '1000px', margin: '0 auto' }}>
        {error && (
          <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', color: '#991b1b', padding: '12px 16px', borderRadius: '8px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>⚠️</span> {error}
          </div>
        )}
        {success && (
          <div style={{ background: '#dcfce7', border: '1px solid #86efac', color: '#166534', padding: '12px 16px', borderRadius: '8px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>✓</span> {success}
          </div>
        )}

        {/* Patient Info Panel */}
        <div style={{ background: 'white', borderRadius: '8px', padding: '20px', marginBottom: '24px', border: '1px solid #e5e7eb' }}>
          <h2 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '700', color: '#1f2937' }}>Patient Information</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#9ca3af', textTransform: 'uppercase', fontWeight: '600', marginBottom: '6px' }}>Patient Name</label>
              <div style={{ fontSize: '14px', fontWeight: '500', color: '#1f2937' }}>
                {selectedOrder.patient?.first_name} {selectedOrder.patient?.last_name}
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#9ca3af', textTransform: 'uppercase', fontWeight: '600', marginBottom: '6px' }}>MRN</label>
              <div style={{ fontSize: '14px', fontWeight: '500', color: '#1f2937' }}>
                {selectedOrder.patient?.medical_record_number || 'N/A'}
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#9ca3af', textTransform: 'uppercase', fontWeight: '600', marginBottom: '6px' }}>Imaging Test</label>
              <div style={{ fontSize: '14px', fontWeight: '500', color: '#1f2937' }}>
                {selectedOrder.test_name}
              </div>
            </div>
          </div>
        </div>

        {/* Findings Form */}
        <form onSubmit={handleSubmitResult} style={{ background: 'white', borderRadius: '8px', padding: '20px', border: '1px solid #e5e7eb' }}>
          <h2 style={{ margin: '0 0 20px 0', fontSize: '16px', fontWeight: '700', color: '#1f2937' }}>Imaging Findings</h2>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
              Detailed Findings <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <textarea
              placeholder="Describe all imaging findings, measurements, and observations in detail..."
              value={resultForm.findings}
              onChange={(e) => setResultForm({ ...resultForm, findings: e.target.value })}
              required
              rows="10"
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '6px',
                border: '1px solid #d1d5db',
                fontFamily: 'monospace',
                fontSize: '13px',
                fontWeight: '400',
                lineHeight: '1.6',
                boxSizing: 'border-box'
              }}
            />
            <div style={{ fontSize: '12px', color: '#9ca3af', marginTop: '6px' }}>
              {resultForm.findings.length} characters entered
            </div>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
              Clinical Impression (Summary)
            </label>
            <textarea
              placeholder="Provide a concise summary and clinical impression of the findings..."
              value={resultForm.impression}
              onChange={(e) => setResultForm({ ...resultForm, impression: e.target.value })}
              rows="6"
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '6px',
                border: '1px solid #d1d5db',
                fontFamily: 'monospace',
                fontSize: '13px',
                fontWeight: '400',
                lineHeight: '1.6',
                boxSizing: 'border-box'
              }}
            />
            <div style={{ fontSize: '12px', color: '#9ca3af', marginTop: '6px' }}>
              {resultForm.impression.length} characters entered (optional)
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', paddingTop: '20px', borderTop: '1px solid #e5e7eb' }}>
            <button
              type="button"
              onClick={() => setSelectedOrder(null)}
              disabled={submitting}
              style={{
                padding: '10px 20px',
                borderRadius: '6px',
                border: '1px solid #d1d5db',
                background: 'white',
                color: '#374151',
                fontWeight: '600',
                cursor: 'pointer',
                fontSize: '13px'
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !resultForm.findings.trim()}
              style={{
                padding: '10px 20px',
                borderRadius: '6px',
                border: 'none',
                background: !resultForm.findings.trim() ? '#d1d5db' : '#667eea',
                color: 'white',
                fontWeight: '600',
                cursor: !resultForm.findings.trim() ? 'not-allowed' : 'pointer',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Send size={14} />
              {submitting ? 'Submitting...' : 'Submit Result'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
