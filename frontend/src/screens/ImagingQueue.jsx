import React, { useState, useEffect } from 'react'
import { Plus, Edit2, CheckCircle, AlertCircle, Loader, ArrowLeft, RefreshCw, Stethoscope, Clock, User, FileText, Send } from 'lucide-react'
import { getImagingOrders, createImagingResult, updateImagingResult, updateImagingOrder } from '../api'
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
  const [updatingOrder, setUpdatingOrder] = useState(null)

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
      setOrders(Array.isArray(data) ? data : data.results || [])
    } catch (err) {
      setError('Failed to load imaging orders')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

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
      <div style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', minHeight: '100vh', padding: '0' }}>
        {/* Header */}
        <div style={{ background: 'rgba(0,0,0,0.3)', padding: '24px', backdropFilter: 'blur(10px)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', maxWidth: '1400px', margin: '0 auto' }}>
            <button className="btn btn-icon" onClick={onBack} title="Back" style={{ background: 'rgba(255,255,255,0.2)', color: 'white', border: 'none' }}>
              <ArrowLeft size={18} />
            </button>
            <div style={{ color: 'white' }}>
              <h1 style={{ margin: '0 0 4px 0', fontSize: '28px', fontWeight: '700' }}>Imaging Radiology Queue</h1>
              <p style={{ margin: 0, fontSize: '13px', opacity: 0.9 }}>Process imaging orders and enter findings</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
          {error && (
            <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', color: '#991b1b', padding: '12px 16px', borderRadius: '8px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={18} />
              {error}
            </div>
          )}
          {success && (
            <div style={{ background: '#dcfce7', border: '1px solid #86efac', color: '#166534', padding: '12px 16px', borderRadius: '8px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle size={18} />
              {success}
            </div>
          )}

          {/* Filter Tabs */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', background: 'white', padding: '12px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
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
                  transition: 'all 0.3s ease',
                  fontSize: '13px'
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
                fontWeight: '500'
              }}
            >
              <RefreshCw size={14} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} /> Refresh
            </button>
          </div>

          {/* Loading State */}
          {loading && (
            <div style={{ textAlign: 'center', padding: '48px 24px', background: 'white', borderRadius: '12px' }}>
              <Loader size={40} style={{ margin: '0 auto 16px', animation: 'spin 1s linear infinite', color: '#667eea' }} />
              <p style={{ color: '#6b7280', fontSize: '14px' }}>Loading imaging orders...</p>
            </div>
          )}

          {/* Empty State */}
          {!loading && orders.length === 0 && (
            <div style={{ textAlign: 'center', padding: '48px 24px', background: 'white', borderRadius: '12px' }}>
              <AlertCircle size={48} style={{ margin: '0 auto 16px', color: '#d1d5db' }} />
              <p style={{ color: '#6b7280', fontSize: '14px', margin: 0 }}>No imaging orders ready for {statusConfig[filterStatus].label.toLowerCase()}</p>
            </div>
          )}

          {/* Orders Grid */}
          {!loading && orders.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '16px' }}>
              {orders.map((order) => (
                <div
                  key={order.id}
                  style={{
                    background: 'white',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                    transition: 'all 0.3s ease',
                    cursor: 'pointer',
                    border: '2px solid transparent',
                    hover: 'transform: translateY(-2px), boxShadow: 0 8px 12px rgba(0,0,0,0.15)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.boxShadow = '0 8px 12px rgba(0,0,0,0.15)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)'
                  }}
                >
                  {/* Card Header */}
                  <div style={{ background: statusConfig[order.status]?.color || '#6b7280', color: 'white', padding: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                      <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '700' }}>{order.test_name}</h3>
                      <span style={{ background: 'rgba(255,255,255,0.3)', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' }}>
                        {statusConfig[order.status]?.label}
                      </span>
                    </div>
                    <div style={{ fontSize: '12px', opacity: 0.9 }}>
                      {statusConfig[order.status]?.icon} Ready for processing
                    </div>
                  </div>

                  {/* Card Body */}
                  <div style={{ padding: '16px' }}>
                    <div style={{ marginBottom: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: '#374151', fontSize: '13px' }}>
                        <User size={14} />
                        <strong>{order.patient?.first_name} {order.patient?.last_name}</strong>
                      </div>
                      {order.patient?.medical_record_number && (
                        <div style={{ fontSize: '12px', color: '#9ca3af' }}>MRN: {order.patient.medical_record_number}</div>
                      )}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px', paddingBottom: '12px', borderBottom: '1px solid #e5e7eb' }}>
                      <div>
                        <div style={{ fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', fontWeight: '600', marginBottom: '2px' }}>Ordered</div>
                        <div style={{ fontSize: '13px', color: '#374151' }}>
                          <Clock size={12} style={{ display: 'inline-block', marginRight: '4px' }} />
                          {new Date(order.created_at).toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', fontWeight: '600', marginBottom: '2px' }}>Amount</div>
                        <div style={{ fontSize: '13px', color: '#374151', fontWeight: '600' }}>${(order.price_cents / 100).toFixed(2)}</div>
                      </div>
                    </div>

                    {order.encounter && (
                      <div style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '12px' }}>
                        <Stethoscope size={12} style={{ display: 'inline-block', marginRight: '4px' }} />
                        Encounter #{order.encounter.id}
                      </div>
                    )}
                  </div>

                  {/* Card Footer */}
                  <div style={{ padding: '12px 16px', background: '#f9fafb', borderTop: '1px solid #e5e7eb' }}>
                    <button
                      onClick={() => {
                        setSelectedOrder(order)
                        setResultForm({ findings: '', impression: '' })
                        setError('')
                      }}
                      style={{
                        width: '100%',
                        padding: '10px 16px',
                        borderRadius: '8px',
                        border: 'none',
                        background: '#667eea',
                        color: 'white',
                        fontWeight: '600',
                        cursor: 'pointer',
                        fontSize: '13px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        transition: 'all 0.3s ease'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#5a67d8'
                        e.currentTarget.style.transform = 'scale(1.02)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#667eea'
                        e.currentTarget.style.transform = 'scale(1)'
                      }}
                    >
                      <FileText size={14} />
                      {order.status === 'ordered' ? 'Enter Result' : 'View Result'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <style>{`
            @keyframes spin {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      </div>
    )
  }

  // Result Entry Form
  return (
    <div style={{ background: '#f3f4f6', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ background: 'white', borderBottom: '1px solid #e5e7eb' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', maxWidth: '1000px', margin: '0 auto', padding: '24px' }}>
          <button className="btn btn-icon" onClick={() => setSelectedOrder(null)} title="Back" style={{ background: '#f3f4f6', border: 'none' }}>
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 style={{ margin: '0 0 4px 0', fontSize: '24px', fontWeight: '700', color: '#1f2937' }}>Imaging Result Entry</h1>
            <p style={{ margin: 0, fontSize: '13px', color: '#6b7280' }}>{selectedOrder.test_name}</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: '24px', maxWidth: '1000px', margin: '0 auto' }}>
        {error && (
          <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', color: '#991b1b', padding: '12px 16px', borderRadius: '8px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={18} />
            {error}
          </div>
        )}
        {success && (
          <div style={{ background: '#dcfce7', border: '1px solid #86efac', color: '#166534', padding: '12px 16px', borderRadius: '8px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle size={18} />
            {success}
          </div>
        )}

        {/* Patient Info Panel */}
        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', marginBottom: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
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
        <form onSubmit={handleSubmitResult} style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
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
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                fontFamily: 'monospace',
                fontSize: '13px',
                fontWeight: '400',
                lineHeight: '1.6',
                boxSizing: 'border-box',
                transition: 'all 0.3s ease'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#667eea'
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)'
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = '#d1d5db'
                e.currentTarget.style.boxShadow = 'none'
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
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                fontFamily: 'monospace',
                fontSize: '13px',
                fontWeight: '400',
                lineHeight: '1.6',
                boxSizing: 'border-box',
                transition: 'all 0.3s ease'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#667eea'
                e.currentTarget.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)'
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = '#d1d5db'
                e.currentTarget.style.boxShadow = 'none'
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
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                background: 'white',
                color: '#374151',
                fontWeight: '600',
                cursor: 'pointer',
                fontSize: '13px',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#f3f4f6'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'white'
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !resultForm.findings.trim()}
              style={{
                padding: '10px 20px',
                borderRadius: '8px',
                border: 'none',
                background: !resultForm.findings.trim() ? '#d1d5db' : '#667eea',
                color: 'white',
                fontWeight: '600',
                cursor: !resultForm.findings.trim() ? 'not-allowed' : 'pointer',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                if (!submitting && resultForm.findings.trim()) {
                  e.currentTarget.style.background = '#5a67d8'
                  e.currentTarget.style.transform = 'scale(1.02)'
                }
              }}
              onMouseLeave={(e) => {
                if (!submitting && resultForm.findings.trim()) {
                  e.currentTarget.style.background = '#667eea'
                  e.currentTarget.style.transform = 'scale(1)'
                }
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
