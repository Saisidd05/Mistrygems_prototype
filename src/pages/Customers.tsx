import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import { useAppData } from '../context/AppDataContext'
import { CustomerCard } from '../components/ui/CustomerCard'
import { EmptyState } from '../components/ui/EmptyState'
import { Modal } from '../components/ui/Modal'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { CustomerForm } from '../components/forms/CustomerForm'
import { useToast } from '../components/ui/Toast'
import type { Customer } from '../lib/data'

export function Customers() {
  const navigate = useNavigate()
  const { customers, addCustomer, updateCustomer, deleteCustomer } = useAppData()
  const { showToast } = useToast()

  const handleOpenChat = async (cust: Customer) => {
    let peerId = cust.industryCompanyId || cust.id
    let peerName = cust.name || cust.company || 'Customer'
    try {
      const saved = sessionStorage.getItem('mistry-auth') ?? localStorage.getItem('mistry-auth')
      const token = saved ? (JSON.parse(saved)?.token ?? '') : ''
      if (token && !cust.industryCompanyId && cust.email) {
        const res = await fetch(
          `/api/chat?resolveCustomer=1&email=${encodeURIComponent(cust.email)}&customerId=${encodeURIComponent(cust.id)}&name=${encodeURIComponent(peerName)}`,
          { headers: { Authorization: `Bearer ${token}` } }
        )
        if (res.ok) {
          const data = await res.json()
          if (data?.peerId) peerId = data.peerId
          if (data?.peerName) peerName = data.peerName
        }
      }
    } catch {
      // fall back to customer id
    }
    navigate(`/workshop/chats?customerId=${encodeURIComponent(peerId)}&customerName=${encodeURIComponent(peerName)}`)
  }

  const [search, setSearch] = useState('')
  const [openModal, setOpenModal] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const filtered = customers.filter(
    c =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.company.toLowerCase().includes(search.toLowerCase()) ||
      c.city.toLowerCase().includes(search.toLowerCase())
  )

  const handleFormSubmit = async (data: Omit<Customer, 'id'>) => {
    if (editingCustomer) {
      updateCustomer(editingCustomer.id, data)
      showToast(`Customer ${data.name} updated successfully!`, 'success')
    } else {
      await addCustomer(data)
      showToast('New customer added successfully!', 'success')
    }
    setOpenModal(false)
    setEditingCustomer(null)
  }

  const handleDelete = () => {
    if (deletingId) {
      deleteCustomer(deletingId)
      showToast('Customer deleted.', 'warning')
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h2 className="page-title">Customers</h2>
          <p className="page-subtitle">Directory of client companies, project histories, and contact profiles.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingCustomer(null)
            setOpenModal(true)
          }}
          className="mg-btn-primary"
        >
          <Plus size={16} strokeWidth={2} />
          Add Customer
        </button>
      </div>

      {/* Search */}
      <div className="mg-card p-4">
        <div className="relative max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--mg-muted)]" />
          <input
            className="mg-input !rounded-full pl-10"
            placeholder="Search by name, company, or city…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Customer Cards Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No customers found"
          description="Add your first industrial customer to track jobs, quotations, and lifetime revenue."
          action={
            <button
              type="button"
              onClick={() => {
                setEditingCustomer(null)
                setOpenModal(true)
              }}
              className="mg-btn-primary"
            >
              <Plus size={15} /> Add Customer
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((cust, idx) => (
            <CustomerCard
              key={cust.id}
              name={cust.name}
              company={cust.company}
              status={cust.status}
              email={cust.email}
              phone={cust.phone}
              city={cust.city}
              totalJobs={cust.totalJobs}
              totalRevenue={cust.totalRevenue}
              delay={Math.min(idx * 0.05, 0.3)}
              onChat={() => void handleOpenChat(cust)}
              onEdit={() => {
                setEditingCustomer(cust)
                setOpenModal(true)
              }}
              onDelete={() => setDeletingId(cust.id)}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal
        open={openModal}
        onClose={() => {
          setOpenModal(false)
          setEditingCustomer(null)
        }}
        title={editingCustomer ? 'Edit Customer' : 'Add New Customer'}
      >
        <CustomerForm
          initial={editingCustomer || undefined}
          onSubmit={handleFormSubmit}
          onCancel={() => {
            setOpenModal(false)
            setEditingCustomer(null)
          }}
        />
      </Modal>

      {/* Confirm Delete */}
      <ConfirmDialog
        open={!!deletingId}
        onClose={() => setDeletingId(null)}
        onConfirm={handleDelete}
        title="Delete Customer"
        message="Are you sure you want to delete this customer? This action cannot be undone."
      />
    </div>
  )
}
