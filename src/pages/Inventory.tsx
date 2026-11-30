
import React, { useState } from 'react'
import {
  Package, Layers, AlertTriangle, Plus, Search,
  Minus, Pencil, Trash2
} from 'lucide-react'
import { GlassCard } from '../components/ui/GlassCard'
import { GlowButton } from '../components/ui/GlowButton'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useToast } from '../components/ui/Toast'
import { formatCurrency } from '../lib/utils'
import { useAppData } from '../context/AppDataContext'
import { Modal } from '../components/ui/Modal'

export function Inventory() {
  const { showToast } = useToast()

  const {
    rawMaterials,
    finishedGoods,
    addRawMaterial,
    updateRawMaterial,
    deleteRawMaterial
  } = useAppData()

  const [tab, setTab] = useState<'raw' | 'finished'>('raw')
  const [search, setSearch] = useState('')
  const [stockModal, setStockModal] = useState<'in' | 'out' | null>(null)
  const [addModal, setAddModal] = useState(false)
  const [selectedMaterial, setSelectedMaterial] = useState('')
  const [adjustment, setAdjustment] = useState<number | ''>('')
  const [editingMaterial, setEditingMaterial] =
    useState<typeof rawMaterials[number] | null>(null)
  const [deletingMaterial, setDeletingMaterial] =
    useState<typeof rawMaterials[number] | null>(null)

  const [newMaterial, setNewMaterial] = useState({
    name: '',
    unit: 'pcs',
    currentStock: '' as number | '',
    reorderLevel: '' as number | '',
    unitCost: '' as number | ''
  })

  const filteredRaw = rawMaterials.filter(
    r =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.sku.toLowerCase().includes(search.toLowerCase())
  )

  const filteredFinished = finishedGoods.filter(
    f =>
      f.name.toLowerCase().includes(search.toLowerCase()) ||
      f.sku.toLowerCase().includes(search.toLowerCase())
  )

  const applyStockUpdate = (mode: 'in' | 'out') => {
    const material = rawMaterials.find(
      item => item.id === selectedMaterial
    )

    if (!material || !adjustment || adjustment <= 0) {
      showToast('Select a material and enter a quantity.', 'warning')
      return
    }

    const currentStock =
      mode === 'in'
        ? material.currentStock + adjustment
        : Math.max(0, material.currentStock - adjustment)

    updateRawMaterial(material.id, { currentStock })

    setStockModal(null)
    setAdjustment('')
    setSelectedMaterial('')

    showToast(`${material.name} stock updated successfully.`, 'success')
  }

  const createMaterial = () => {
    if (!newMaterial.name.trim()) {
      showToast('Material name is required.', 'warning')
      return
    }

    const sku = `RM-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 5)
      .toUpperCase()}`

    addRawMaterial({
      ...newMaterial,
      name: newMaterial.name.trim(),
      sku,
      currentStock: Number(newMaterial.currentStock) || 0,
      reorderLevel: Number(newMaterial.reorderLevel) || 0,
      unitCost: Number(newMaterial.unitCost) || 0
    })

    setNewMaterial({
      name: '',
      unit: 'pcs',
      currentStock: '',
      reorderLevel: '',
      unitCost: ''
    })

    setAddModal(false)
    showToast('New material added to inventory.', 'success')
  }

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Inventory Tracking</h1>
          <p className="page-subtitle">
            Real-time stock management for raw stock materials and finished component goods.
          </p>
        </div>

        <div className="flex gap-2">
          <GlowButton
            size="sm"
            variant="outline"
            icon={<Plus size={16} />}
            onClick={() => setAddModal(true)}
          >
            Add Material
          </GlowButton>

          <GlowButton
            size="sm"
            icon={<Pencil size={16} />}
            onClick={() => setStockModal('in')}
          >
            Update Stock
          </GlowButton>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-3 border-b border-glass/10 pb-2">
        <button
          onClick={() => setTab('raw')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${tab === 'raw'
              ? 'bg-[#323232] text-[#DDD0C8] border border-[#323232]'
              : 'text-glass-dim hover:text-[#323232]'
            }`}
        >
          Raw Materials ({rawMaterials.length})
        </button>

        <button
          onClick={() => setTab('finished')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${tab === 'finished'
              ? 'bg-[#323232] text-[#DDD0C8] border border-[#323232]'
              : 'text-glass-dim hover:text-[#323232]'
            }`}
        >
          Finished Goods ({finishedGoods.length})
        </button>
      </div>

      {/* Search */}
      <GlassCard className="p-4">
        <div className="relative max-w-md">
          <input
            className="glass-input pl-10"
            placeholder="Search material or product SKU..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <Search
            size={16}
            className="absolute left-3.5 top-3.5 text-glass-dim"
          />
        </div>
      </GlassCard>

      {/* Inventory Table */}
      <GlassCard className="p-4 overflow-x-auto">

        {tab === 'raw' ? (
          <table className="glass-table w-full">

            <thead>
              <tr>
                <th>SKU</th>
                <th>Material Name</th>
                <th>Current Stock</th>
                <th>Reorder Level</th>
                <th>Unit Cost</th>
                <th>Status</th>

                {/* UPDATE HEADER */}
                <th className="min-w-[260px]">
                  <div className="grid grid-cols-[120px_48px_70px] items-center">
                    <span className="text-center">
                      UPDATE
                    </span>
                    <span />
                    <span />
                  </div>
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredRaw.map(rm => (
                <tr key={rm.id}>

                  <td className="font-mono text-xs text-accent font-semibold">
                    {rm.sku}
                  </td>

                  <td className="text-highlight font-medium">
                    {rm.name}
                  </td>

                  <td className="font-bold text-highlight">
                    {rm.currentStock}
                  </td>

                  <td className="text-xs">
                    {rm.reorderLevel}
                  </td>

                  <td className="text-xs">
                    {formatCurrency(rm.unitCost)}
                  </td>

                  <td>
                    <StatusBadge status={rm.status} dot />
                  </td>

                  {/* ACTIONS ALIGNED UNDER UPDATE */}
                  <td className="min-w-[260px]">
                    <div className="grid grid-cols-[120px_48px_70px] items-center">

                      <button
                        onClick={() => {
                          setSelectedMaterial(rm.id)
                          setStockModal('in')
                        }}
                        className="text-xs text-accent hover:text-highlight text-center whitespace-nowrap"
                      >
                        Stock In / Out
                      </button>

                      <button
                        onClick={() => setEditingMaterial(rm)}
                        className="text-xs text-accent hover:text-highlight text-center"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        aria-label={`Delete ${rm.name}`}
                        title={`Delete ${rm.name}`}
                        onClick={() => setDeletingMaterial(rm)}
                        className="text-xs text-red-400 hover:text-red-300 whitespace-nowrap"
                      >
                        <Trash2 size={13} className="mr-1 inline" />
                        Delete
                      </button>

                    </div>
                  </td>

                </tr>
              ))}

              {!filteredRaw.length && (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 text-center text-glass-dim"
                  >
                    No raw materials yet. Add your first material.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

        ) : (

          <table className="glass-table w-full">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Product Name</th>
                <th>Current Stock</th>
                <th>Last Updated</th>
              </tr>
            </thead>

            <tbody>
              {filteredFinished.map(fg => (
                <tr key={fg.id}>
                  <td className="font-mono text-xs text-accent font-semibold">
                    {fg.sku}
                  </td>

                  <td className="text-highlight font-medium">
                    {fg.name}
                  </td>

                  <td className="font-bold text-emerald-400">
                    {fg.currentStock} {fg.unit}
                  </td>

                  <td className="text-xs">
                    {fg.lastUpdated}
                  </td>
                </tr>
              ))}

              {!filteredFinished.length && (
                <tr>
                  <td
                    colSpan={4}
                    className="py-10 text-center text-glass-dim"
                  >
                    No finished goods available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </GlassCard>

      {/* Stock Update Modal */}
      <Modal
        open={Boolean(stockModal)}
        onClose={() => setStockModal(null)}
        title={stockModal === 'out' ? 'Stock Out' : 'Update Stock'}
      >
        <div className="space-y-4">

          <select
            className="glass-select"
            value={selectedMaterial}
            onChange={event => setSelectedMaterial(event.target.value)}
          >
            <option value="">Select material</option>

            {rawMaterials.map(material => (
              <option key={material.id} value={material.id}>
                {material.name} ({material.currentStock} {material.unit})
              </option>
            ))}
          </select>

          <input
            type="number"
            min="1"
            className="glass-input"
            value={adjustment}
            onChange={event =>
              setAdjustment(
                event.target.value === ''
                  ? ''
                  : Number(event.target.value)
              )
            }
            placeholder="Quantity"
          />

          <div className="flex gap-2">
            <GlowButton
              className="flex-1"
              icon={<Plus size={15} />}
              onClick={() => applyStockUpdate('in')}
            >
              Stock In
            </GlowButton>

            <GlowButton
              className="flex-1"
              variant="outline"
              icon={<Minus size={15} />}
              onClick={() => applyStockUpdate('out')}
            >
              Stock Out
            </GlowButton>
          </div>
        </div>
      </Modal>

      {/* Add Material Modal */}
      <Modal
        open={addModal}
        onClose={() => setAddModal(false)}
        title="Add Raw Material"
      >
        <div className="grid grid-cols-2 gap-3">

          <label className="col-span-2 text-xs text-glass-dim">
            Material Name
            <input
              className="glass-input mt-1"
              placeholder="e.g. Drill Bit"
              value={newMaterial.name}
              onChange={event =>
                setNewMaterial({
                  ...newMaterial,
                  name: event.target.value
                })
              }
            />
          </label>

          <p className="col-span-2 text-[10px] text-glass-dim">
            Material code is generated automatically.
          </p>

          <label className="text-xs text-glass-dim">
            Opening Stock
            <input
              type="number"
              className="glass-input mt-1"
              placeholder="e.g. 50"
              value={newMaterial.currentStock}
              onChange={event =>
                setNewMaterial({
                  ...newMaterial,
                  currentStock: event.target.value === ''
                    ? ''
                    : Number(event.target.value)
                })
              }
            />
          </label>

          <label className="text-xs text-glass-dim">
            Reorder Level
            <input
              type="number"
              className="glass-input mt-1"
              placeholder="e.g. 10"
              value={newMaterial.reorderLevel}
              onChange={event =>
                setNewMaterial({
                  ...newMaterial,
                  reorderLevel: event.target.value === ''
                    ? ''
                    : Number(event.target.value)
                })
              }
            />
          </label>

          <label className="col-span-2 text-xs text-glass-dim">
            Unit Cost (₹)
            <input
              type="number"
              className="glass-input mt-1"
              placeholder="e.g. 250"
              value={newMaterial.unitCost}
              onChange={event =>
                setNewMaterial({
                  ...newMaterial,
                  unitCost: event.target.value === ''
                    ? ''
                    : Number(event.target.value)
                })
              }
            />
          </label>

          <GlowButton
            className="col-span-2"
            onClick={createMaterial}
          >
            Add Material
          </GlowButton>
        </div>
      </Modal>

      {/* Edit Material Modal */}
      <Modal
        open={!!editingMaterial}
        onClose={() => setEditingMaterial(null)}
        title="Edit Raw Material"
      >
        {editingMaterial && (
          <div className="grid grid-cols-2 gap-3">

            <label className="col-span-2 text-xs text-glass-dim">
              Material Name
              <input
                className="glass-input mt-1"
                value={editingMaterial.name}
                onChange={event =>
                  setEditingMaterial({
                    ...editingMaterial,
                    name: event.target.value
                  })
                }
              />
            </label>

            <label className="text-xs text-glass-dim">
              SKU
              <input
                className="glass-input mt-1"
                value={editingMaterial.sku}
                onChange={event =>
                  setEditingMaterial({
                    ...editingMaterial,
                    sku: event.target.value
                  })
                }
              />
            </label>

            <label className="text-xs text-glass-dim">
              Current Stock
              <input
                type="number"
                className="glass-input mt-1"
                value={editingMaterial.currentStock}
                onChange={event =>
                  setEditingMaterial({
                    ...editingMaterial,
                    currentStock: Number(event.target.value)
                  })
                }
              />
            </label>

            <label className="text-xs text-glass-dim">
              Reorder Level
              <input
                type="number"
                className="glass-input mt-1"
                value={editingMaterial.reorderLevel}
                onChange={event =>
                  setEditingMaterial({
                    ...editingMaterial,
                    reorderLevel: Number(event.target.value)
                  })
                }
              />
            </label>

            <label className="col-span-2 text-xs text-glass-dim">
              Unit Cost
              <input
                type="number"
                className="glass-input mt-1"
                value={editingMaterial.unitCost}
                onChange={event =>
                  setEditingMaterial({
                    ...editingMaterial,
                    unitCost: Number(event.target.value)
                  })
                }
              />
            </label>

            <GlowButton
              className="col-span-2"
              onClick={() => {
                updateRawMaterial(editingMaterial.id, editingMaterial)
                setEditingMaterial(null)
                showToast('Material updated successfully.', 'success')
              }}
            >
              Save Changes
            </GlowButton>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={!!deletingMaterial}
        onClose={() => setDeletingMaterial(null)}
        title="Delete Material"
      >
        {deletingMaterial && (
          <div className="space-y-4">

            <p className="text-sm text-glass">
              Are you sure you want to delete{' '}
              <span className="text-highlight font-semibold">
                {deletingMaterial.name}
              </span>
              ? This cannot be undone.
            </p>

            <div className="flex gap-2">
              <GlowButton
                variant="outline"
                className="flex-1"
                onClick={() => setDeletingMaterial(null)}
              >
                Cancel
              </GlowButton>

              <button
                onClick={() => {
                  deleteRawMaterial(deletingMaterial.id)
                  setDeletingMaterial(null)
                  showToast('Material deleted.', 'success')
                }}
                className="flex-1 px-4 py-2 rounded-xl text-sm font-semibold bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30 transition-all"
              >
                Delete
              </button>
            </div>

          </div>
        )}
      </Modal>

    </div>
  )
}
