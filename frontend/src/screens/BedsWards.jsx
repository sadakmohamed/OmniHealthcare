import React, { useState, useEffect } from 'react'
import {
  BedDouble,
  CheckCircle,
  AlertTriangle,
  X,
  Building,
  Activity,
  Layers,
  Plus,
  DollarSign,
  Trash2
} from 'lucide-react'
import {
  getWards,
  getBeds,
  createWard,
  deleteWard,
  createBed,
  deleteBed,
  updateBed,
  setBedActive
} from '../api'

export default function BedsWards() {
  const [wards, setWards] = useState([])
  const [beds, setBeds] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Modal states
  const [rateBed, setRateBed] = useState(null)
  const [rateAmount, setRateAmount] = useState('')
  const [showWardModal, setShowWardModal] = useState(false)
  const [showBedModal, setShowBedModal] = useState(false)
  const [wardForm, setWardForm] = useState({ name: '', location: '' })
  const [bedForm, setBedForm] = useState({ ward: '', label: '', daily_rate: '0.00' })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    setError('')
    try {
      const [wRes, bRes] = await Promise.all([
        getWards(),
        getBeds()
      ])

      setWards(wRes.data?.results || wRes.data || [])
      setBeds(bRes.data?.results || bRes.data || [])
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load wards and beds.')
    } finally {
      setLoading(false)
    }
  }

  function openRateModal(bed) {
    setRateBed(bed)
    setRateAmount(((bed.daily_rate_cents || 0) / 100).toFixed(2))
  }

  async function handleSetRate() {
    if (!rateBed || !rateAmount) return
    setSubmitting(true)
    setError('')
    try {
      const rateCents = Math.round(parseFloat(rateAmount) * 100)
      await updateBed(rateBed.id, { daily_rate_cents: rateCents })
      setSuccess(`Bed rate updated to $${rateAmount}`)
      setRateBed(null)
      await loadData()
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to set bed rate.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleAddWard() {
    if (!wardForm.name.trim()) {
      setError('Ward name is required')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await createWard({ name: wardForm.name, location: wardForm.location })
      setSuccess('Ward created successfully!')
      setWardForm({ name: '', location: '' })
      setShowWardModal(false)
      await loadData()
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create ward')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleAddBed() {
    if (!bedForm.ward || !bedForm.label.trim()) {
      setError('Ward and bed label are required')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const rateCents = Math.round(parseFloat(bedForm.daily_rate) * 100)
      await createBed({
        ward: bedForm.ward,
        label: bedForm.label,
        daily_rate_cents: rateCents
      })
      setSuccess('Bed created successfully!')
      setBedForm({ ward: '', label: '', daily_rate: '0.00' })
      setShowBedModal(false)
      await loadData()
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create bed')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDeleteWard(ward) {
    if (!confirm(`Delete ward "${ward.name}"? All beds will be deleted.`)) return
    setError('')
    try {
      await deleteWard(ward.id)
      setSuccess('Ward deleted successfully!')
      await loadData()
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to delete ward')
    }
  }

  async function handleDeleteBed(bed) {
    if (!confirm(`Delete bed "${bed.label}"?`)) return
    setError('')
    try {
      await deleteBed(bed.id)
      setSuccess('Bed deleted successfully!')
      await loadData()
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to delete bed')
    }
  }

  async function handleSetActive(bed) {
    setError('')
    try {
      await setBedActive(bed.id, bed.status === 'inactive')
      setSuccess(`Bed ${bed.label} ${bed.status === 'inactive' ? 'activated' : 'inactivated'}!`)
      await loadData()
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update bed status')
    }
  }

  if (loading) {
    return <div className="ward-screen"><p>Loading...</p></div>
  }

  const totalBeds = beds.length
  const occupiedBeds = beds.filter(b => b.status === 'occupied').length
  const availableBeds = beds.filter(b => b.status === 'available').length
  const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0

  return (
    <div className="ward-screen">
      <div className="page-heading">
        <h1>Beds & Wards Management</h1>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setShowWardModal(true)}>
            <Plus size={18} /> Create ward
          </button>
          <button type="button" className="btn btn-primary" onClick={() => {
            setBedForm({ ward: '', label: '', daily_rate: '0.00' })
            setShowBedModal(true)
          }}>
            <Plus size={18} /> Add bed
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          <button className="alert-close" onClick={() => setError('')}>&times;</button>
          <strong>Error:</strong> {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          <button className="alert-close" onClick={() => setSuccess('')}>&times;</button>
          <strong>Success!</strong> {success}
        </div>
      )}

      <div className="stat-grid" style={{ marginBottom: '20px' }}>
        <div className="stat-card">
          <div className="stat-icon blue"><Layers size={24} /></div>
          <div>
            <div className="stat-label">Total Licensed Beds</div>
            <div className="stat-value">{totalBeds}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon red"><BedDouble size={24} /></div>
          <div>
            <div className="stat-label">Occupied Beds</div>
            <div className="stat-value">{occupiedBeds}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><CheckCircle size={24} /></div>
          <div>
            <div className="stat-label">Available Clean Beds</div>
            <div className="stat-value">{availableBeds}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon amber"><Activity size={24} /></div>
          <div>
            <div className="stat-label">Facility Occupancy Rate</div>
            <div className="stat-value">{occupancyRate}%</div>
          </div>
        </div>
      </div>

      <div className="wards-container">
        {wards.map(w => {
          const wardBeds = beds.filter(b => b.ward === w.id)
          return (
            <div key={w.id} className="panel">
              <div className="panel-header">
                <div>
                  <h3>{w.name}</h3>
                  {w.location && <p className="text-muted">{w.location}</p>}
                </div>
                <span className="badge badge-gray">{wardBeds.length} Beds</span>
                <button type="button" className="btn btn-danger btn-xs" onClick={() => handleDeleteWard(w)}>
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="panel-body">
                {wardBeds.length === 0 ? (
                  <p className="text-muted">No beds in this ward</p>
                ) : (
                  wardBeds.map(bed => {
                    const isOccupied = bed.status === 'occupied'
                    const isInactive = bed.status === 'inactive'
                    return (
                      <div key={bed.id} className="bed-item">
                        <div className="bed-info">
                          <strong>{bed.label}</strong>
                          <span className={`badge ${isOccupied ? 'badge-red' : isInactive ? 'badge-gray' : 'badge-green'}`}>
                            {bed.status}
                          </span>
                        </div>
                        {isOccupied && bed.patient && (
                          <div className="bed-patient">
                            <span>{bed.patient.first_name} {bed.patient.last_name}</span>
                            <span className="text-small">MRN: {bed.patient.mrn}</span>
                          </div>
                        )}
                        <div className="bed-rate">
                          <DollarSign size={16} />
                          {bed.daily_rate_cents ? (
                            <span>${(bed.daily_rate_cents / 100).toFixed(2)} / 24h</span>
                          ) : (
                            <span>Rate not set</span>
                          )}
                          <button type="button" className="btn btn-secondary btn-xs" onClick={() => openRateModal(bed)}>
                            Set rate
                          </button>
                        </div>
                        <div className="bed-actions">
                          {!isOccupied && (
                            <>
                              {isInactive ? (
                                <button type="button" className="btn btn-secondary btn-xs" onClick={() => handleSetActive(bed)}>
                                  Activate bed
                                </button>
                              ) : (
                                <button type="button" className="btn btn-secondary btn-xs" onClick={() => handleSetActive(bed)}>
                                  Inactivate bed
                                </button>
                              )}
                            </>
                          )}
                          <button type="button" className="btn btn-danger btn-xs" onClick={() => handleDeleteBed(bed)}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Ward Modal */}
      {showWardModal && (
        <div className="modal-overlay" onClick={() => setShowWardModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="panel-header">
              <h2>Create New Ward</h2>
              <button type="button" className="btn-close" onClick={() => setShowWardModal(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); handleAddWard() }} className="panel-body">
              <div className="form-group">
                <label>Ward Name *</label>
                <input
                  type="text"
                  placeholder="e.g., ICU, Ward A"
                  value={wardForm.name}
                  onChange={(e) => setWardForm({ ...wardForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Location</label>
                <input
                  type="text"
                  placeholder="e.g., Building 1, Floor 2"
                  value={wardForm.location}
                  onChange={(e) => setWardForm({ ...wardForm, location: e.target.value })}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowWardModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Ward'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bed Modal */}
      {showBedModal && (
        <div className="modal-overlay" onClick={() => setShowBedModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="panel-header">
              <h2>Add New Bed</h2>
              <button type="button" className="btn-close" onClick={() => setShowBedModal(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); handleAddBed() }} className="panel-body">
              <div className="form-group">
                <label>Ward *</label>
                <select
                  value={bedForm.ward}
                  onChange={(e) => setBedForm({ ...bedForm, ward: e.target.value })}
                >
                  <option value="">Select Ward</option>
                  {wards.map(w => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Bed Label *</label>
                <input
                  type="text"
                  placeholder="e.g., Bed 101"
                  value={bedForm.label}
                  onChange={(e) => setBedForm({ ...bedForm, label: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Daily Rate ($)</label>
                <input
                  type="number"
                  placeholder="e.g., 50.00"
                  value={bedForm.daily_rate}
                  onChange={(e) => setBedForm({ ...bedForm, daily_rate: e.target.value })}
                  min="0"
                  step="0.01"
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowBedModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Bed'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rate Modal */}
      {rateBed && (
        <div className="modal-overlay" onClick={() => setRateBed(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="panel-header">
              <h2>Set Bed Rate</h2>
              <button type="button" className="btn-close" onClick={() => setRateBed(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="panel-body">
              <p className="form-hint" style={{ marginBottom: '15px' }}>
                <strong>Bed:</strong> {rateBed.label}
              </p>
              <div className="form-group">
                <label>Daily Rate ($)</label>
                <input
                  type="number"
                  placeholder="0.00"
                  value={rateAmount}
                  onChange={(e) => setRateAmount(e.target.value)}
                  min="0"
                  step="0.01"
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setRateBed(null)}>
                  Cancel
                </button>
                <button type="button" className="btn btn-primary" onClick={handleSetRate} disabled={submitting}>
                  {submitting ? 'Saving...' : 'Save Rate'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
