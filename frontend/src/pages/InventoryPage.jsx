import React, { useEffect, useState } from 'react';
import { Plus, AlertTriangle, ArrowUpDown, Truck, History, Boxes, IndianRupee } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCurrency } from '../hooks/useCurrency';
import StatusBadge from '../components/StatusBadge';
import StatCard from '../components/StatCard';
import Modal from '../components/Modal';

export default function InventoryPage() {
  const { isManagerOrAdmin } = useAuth();
  const { showToast } = useToast();
  const { formatCurrency } = useCurrency();

  const [tab, setTab] = useState('ingredients');
  const [ingredients, setIngredients] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [ingModal, setIngModal] = useState(false);
  const [stockModal, setStockModal] = useState(null);
  const [supModal, setSupModal] = useState(false);
  const [error, setError] = useState('');

  const [ingForm, setIngForm] = useState({
    name: '',
    unit: 'kg',
    currentStock: '10',
    minimumStockLevel: '5',
    unitCost: '100',
    supplierId: '',
  });
  const [stockForm, setStockForm] = useState({
    transactionType: 'RESTOCK',
    quantity: '5',
    notes: '',
  });
  const [supForm, setSupForm] = useState({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    gstNumber: '',
  });

  const loadAll = async () => {
    try {
      const [ingRes, supRes, txRes] = await Promise.all([
        api.get('/inventory/ingredients'),
        api.get('/suppliers'),
        api.get('/inventory/transactions', { params: { size: 40 } }),
      ]);
      setIngredients(ingRes.data || []);
      setSuppliers(supRes.data || []);
      setTransactions(txRes.data?.content || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load inventory data');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateIngredient = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/inventory/ingredients', {
        ...ingForm,
        supplierId: ingForm.supplierId ? Number(ingForm.supplierId) : null,
        currentStock: Number(ingForm.currentStock),
        minimumStockLevel: Number(ingForm.minimumStockLevel),
        unitCost: Number(ingForm.unitCost),
      });
      setIngModal(false);
      showToast(`Added ingredient "${ingForm.name}"`, 'success');
      setIngForm({ name: '', unit: 'kg', currentStock: '10', minimumStockLevel: '5', unitCost: '100', supplierId: '' });
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to create ingredient');
    }
  };

  const handleAdjustStock = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post(`/inventory/ingredients/${stockModal.id}/stock`, {
        transactionType: stockForm.transactionType,
        quantity: Number(stockForm.quantity),
        notes: stockForm.notes,
      });
      showToast(`Stock updated for ${stockModal.name}`, 'success');
      setStockModal(null);
      setStockForm({ transactionType: 'RESTOCK', quantity: '5', notes: '' });
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update stock');
    }
  };

  const handleCreateSupplier = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/suppliers', supForm);
      showToast(`Added supplier "${supForm.name}"`, 'success');
      setSupModal(false);
      setSupForm({ name: '', contactPerson: '', phone: '', email: '', address: '', gstNumber: '' });
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add supplier');
    }
  };

  const lowCount = ingredients.filter((i) => i.lowStock).length;
  const stockValue = ingredients.reduce(
    (sum, i) => sum + Number(i.currentStock || 0) * Number(i.unitCost || 0),
    0
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#101D32]">Inventory & Supply Chain</h1>
          <p className="text-sm text-[#64748B]">
            Real-time ingredient levels, stock valuation, suppliers, and order auto-deduction ledger
          </p>
        </div>
        {isManagerOrAdmin && (
          <div className="flex gap-2">
            <button type="button" onClick={() => setSupModal(true)} className="btn-secondary text-xs">
              <Truck className="h-4 w-4" />
              Add Supplier
            </button>
            <button type="button" onClick={() => setIngModal(true)} className="btn-accent text-xs">
              <Plus className="h-4 w-4" />
              Add Ingredient
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Tracked Ingredients" value={ingredients.length} icon={Boxes} accent="navy" />
        <StatCard title="Low Stock Alerts" value={lowCount} icon={AlertTriangle} accent={lowCount > 0 ? 'rose' : 'green'} />
        <StatCard title="Stock Valuation" value={formatCurrency(stockValue)} icon={IndianRupee} accent="orange" />
        <StatCard title="Active Suppliers" value={suppliers.length} icon={Truck} accent="blue" />
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}

      <div className="flex gap-2">
        {[
          { id: 'ingredients', label: `Ingredients (${ingredients.length})` },
          { id: 'transactions', label: `Transactions (${transactions.length})`, icon: History },
          { id: 'suppliers', label: `Suppliers (${suppliers.length})`, icon: Truck },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === t.id ? 'bg-[#101D32] text-white' : 'border border-slate-200 bg-white text-[#64748B]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'ingredients' && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Ingredient</th>
                  <th className="px-5 py-3">Supplier</th>
                  <th className="px-5 py-3">Stock Level</th>
                  <th className="px-5 py-3 text-right">Unit Cost</th>
                  <th className="px-5 py-3">Health</th>
                  {isManagerOrAdmin && <th className="px-5 py-3 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ingredients.map((i) => {
                  const ratio = Math.min(
                    100,
                    Math.round((Number(i.currentStock) / Math.max(Number(i.minimumStockLevel) * 2, 1)) * 100)
                  );
                  return (
                    <tr key={i.id} className={i.lowStock ? 'bg-rose-50/40' : 'hover:bg-slate-50/70'}>
                      <td className="px-5 py-3 font-semibold text-[#101D32]">{i.name}</td>
                      <td className="px-5 py-3 text-xs text-[#64748B]">{i.supplierName || 'Unassigned'}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-between text-xs">
                          <strong className="text-[#101D32]">{i.currentStock} {i.unit}</strong>
                          <span className="text-[#64748B]">Min: {i.minimumStockLevel}</span>
                        </div>
                        <div className="mt-1 h-1.5 w-36 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className={`h-full rounded-full ${i.lowStock ? 'bg-rose-500' : 'bg-[#10B981]'}`}
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right text-xs font-medium">{formatCurrency(i.unitCost)}</td>
                      <td className="px-5 py-3"><StatusBadge status={i.lowStock ? 'CRITICAL' : 'SAFE'} /></td>
                      {isManagerOrAdmin && (
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setStockModal(i)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#101D32] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1A2C4A]"
                          >
                            <ArrowUpDown className="h-3.5 w-3.5 text-[#F59E0B]" />
                            Update Stock
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'transactions' && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Ingredient</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3 text-right">Change</th>
                  <th className="px-5 py-3 text-right">Before → After</th>
                  <th className="px-5 py-3">Order Ref / Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="px-5 py-3 font-semibold text-[#101D32]">{tx.ingredientName}</td>
                    <td className="px-5 py-3"><StatusBadge status={tx.transactionType} /></td>
                    <td className={`px-5 py-3 text-right font-bold ${Number(tx.quantityChange) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {Number(tx.quantityChange) > 0 ? `+${tx.quantityChange}` : tx.quantityChange} {tx.unit}
                    </td>
                    <td className="px-5 py-3 text-right text-xs text-[#64748B]">
                      {tx.stockBefore} → {tx.stockAfter} {tx.unit}
                    </td>
                    <td className="px-5 py-3 text-xs text-[#64748B]">
                      {tx.referenceOrderNumber && (
                        <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-[#101D32]">
                          {tx.referenceOrderNumber}
                        </span>
                      )}
                      {tx.notes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'suppliers' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {suppliers.map((s) => (
            <div key={s.id} className="card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-heading text-base font-bold text-[#101D32]">{s.name}</h3>
                  <p className="text-xs text-[#64748B]">Contact: {s.contactPerson || 'N/A'} • {s.phone}</p>
                </div>
                <StatusBadge status={s.isActive ? 'ACTIVE' : 'CANCELLED'} />
              </div>
              <p className="mt-2 text-xs text-[#64748B]">{s.address}</p>
              <p className="mt-1 text-xs font-medium text-[#101D32]">GSTIN: {s.gstNumber || 'Unregistered'}</p>
            </div>
          ))}
        </div>
      )}

      <Modal open={ingModal} onClose={() => setIngModal(false)} title="Add Inventory Ingredient">
        <form onSubmit={handleCreateIngredient} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Name</label>
              <input type="text" required value={ingForm.name} onChange={(e) => setIngForm({ ...ingForm, name: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Unit</label>
              <select value={ingForm.unit} onChange={(e) => setIngForm({ ...ingForm, unit: e.target.value })} className="input-field">
                <option value="kg">kg</option>
                <option value="g">g</option>
                <option value="L">L</option>
                <option value="ml">ml</option>
                <option value="pcs">pcs</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Stock</label>
              <input type="number" step="0.001" min="0" required value={ingForm.currentStock} onChange={(e) => setIngForm({ ...ingForm, currentStock: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Min Level</label>
              <input type="number" step="0.001" min="0" required value={ingForm.minimumStockLevel} onChange={(e) => setIngForm({ ...ingForm, minimumStockLevel: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Unit Cost</label>
              <input type="number" step="0.01" min="0" required value={ingForm.unitCost} onChange={(e) => setIngForm({ ...ingForm, unitCost: e.target.value })} className="input-field" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Supplier</label>
            <select value={ingForm.supplierId} onChange={(e) => setIngForm({ ...ingForm, supplierId: e.target.value })} className="input-field">
              <option value="">Optional Supplier</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setIngModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create Ingredient</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(stockModal)} onClose={() => setStockModal(null)} title={`Update Stock: ${stockModal?.name || ''}`}>
        {stockModal && (
          <form onSubmit={handleAdjustStock} className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-3 text-xs text-[#64748B]">
              Current Balance: <strong className="text-[#101D32]">{stockModal.currentStock} {stockModal.unit}</strong>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Transaction Type</label>
              <select
                value={stockForm.transactionType}
                onChange={(e) => setStockForm({ ...stockForm, transactionType: e.target.value })}
                className="input-field"
              >
                <option value="RESTOCK">RESTOCK (Add Delivery)</option>
                <option value="WASTE">WASTE (Spoilage Deduction)</option>
                <option value="ADJUSTMENT">ADJUSTMENT (Set Exact Count)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">
                Quantity ({stockModal.unit})
              </label>
              <input
                type="number"
                step="0.001"
                min="0.001"
                required
                value={stockForm.quantity}
                onChange={(e) => setStockForm({ ...stockForm, quantity: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Notes</label>
              <input
                type="text"
                value={stockForm.notes}
                onChange={(e) => setStockForm({ ...stockForm, notes: e.target.value })}
                placeholder="Supplier invoice # or audit note"
                className="input-field"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setStockModal(null)} className="btn-secondary">Cancel</button>
              <button type="submit" className="btn-primary">Apply Stock Update</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={supModal} onClose={() => setSupModal(false)} title="Add Supplier">
        <form onSubmit={handleCreateSupplier} className="space-y-4">
          <input type="text" required placeholder="Supplier Company Name" value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} className="input-field" />
          <div className="grid grid-cols-2 gap-3">
            <input type="text" placeholder="Contact Person" value={supForm.contactPerson} onChange={(e) => setSupForm({ ...supForm, contactPerson: e.target.value })} className="input-field" />
            <input type="text" required placeholder="Phone" value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="email" placeholder="Email" value={supForm.email} onChange={(e) => setSupForm({ ...supForm, email: e.target.value })} className="input-field" />
            <input type="text" placeholder="GSTIN" value={supForm.gstNumber} onChange={(e) => setSupForm({ ...supForm, gstNumber: e.target.value })} className="input-field" />
          </div>
          <input type="text" placeholder="Address" value={supForm.address} onChange={(e) => setSupForm({ ...supForm, address: e.target.value })} className="input-field" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSupModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Supplier</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
