import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Minus, Trash2, Sparkles, ShoppingCart, Search, ReceiptIndianRupee } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useCurrency } from '../hooks/useCurrency';
import FoodImage from '../components/FoodImage';
import VegBadge from '../components/VegBadge';

export default function CreateOrderPage() {
  const [searchParams] = useSearchParams();
  const initialTableId = searchParams.get('tableId') || '';

  const { publicSettings } = useAuth();
  const { items: cart, addItem, updateQuantity, removeItem, clearCart, subtotal } = useCart();
  const { showToast } = useToast();
  const { formatCurrency } = useCurrency();
  const navigate = useNavigate();

  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tables, setTables] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [aiData, setAiData] = useState(null);
  const [aiTab, setAiTab] = useState('recommended');

  const [selectedCategory, setSelectedCategory] = useState('');
  const [search, setSearch] = useState('');
  const [orderType, setOrderType] = useState('DINE_IN');
  const [tableId, setTableId] = useState(initialTableId);
  const [customerId, setCustomerId] = useState('');
  const [discountPercent, setDiscountPercent] = useState('0');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadInitial = async () => {
      try {
        const [catRes, menuRes, tabRes, custRes] = await Promise.all([
          api.get('/categories'),
          api.get('/menu', { params: { available: true, size: 200 } }),
          api.get('/tables'),
          api.get('/customers', { params: { size: 100 } }),
        ]);
        setCategories(catRes.data || []);
        setMenuItems(menuRes.data?.content || []);
        setTables(tabRes.data || []);
        setCustomers(custRes.data?.content || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load POS order builder data');
      }
    };
    loadInitial();
  }, []);

  useEffect(() => {
    const loadRecs = async () => {
      try {
        const params = { limit: 6 };
        if (customerId) params.customerId = customerId;
        const res = await api.get('/ai/recommendations', { params });
        setAiData(res.data || null);
      } catch {
        setAiData(null);
      }
    };
    loadRecs();
  }, [customerId]);

  const filteredMenu = useMemo(() => {
    return menuItems.filter((m) => {
      const catOk = !selectedCategory || String(m.categoryId) === selectedCategory;
      const q = search.trim().toLowerCase();
      const searchOk =
        !q ||
        m.name.toLowerCase().includes(q) ||
        (m.description || '').toLowerCase().includes(q) ||
        (m.categoryName || '').toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [menuItems, selectedCategory, search]);

  const handleAdd = (food) => {
    addItem(food);
    showToast(`Added ${food.name} to order`, 'success', 2000);
  };

  const handleAddCombo = (combo) => {
    const itemA = menuItems.find((m) => m.id === combo.primary_item_id);
    const itemB = menuItems.find((m) => m.id === combo.paired_item_id);
    if (itemA) addItem(itemA);
    if (itemB) addItem(itemB);
    showToast(`Added combo: ${combo.primary_name} + ${combo.paired_name}`, 'success');
  };

  const gstRate = Number(publicSettings?.gst_rate || 5);
  const discPct = Math.min(100, Math.max(0, Number(discountPercent) || 0));
  const discountAmount = (subtotal * discPct) / 100;
  const taxable = Math.max(0, subtotal - discountAmount);
  const taxAmount = (taxable * gstRate) / 100;
  const grandTotal = taxable + taxAmount;

  const submitOrder = async (goToBilling = false) => {
    setError('');
    if (cart.length === 0) {
      setError('Please add at least one food item to the order.');
      return;
    }
    if (orderType === 'DINE_IN' && !tableId) {
      setError('Please select a dining table for Dine-In orders.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/orders', {
        customerId: customerId ? Number(customerId) : null,
        tableId: tableId ? Number(tableId) : null,
        orderType,
        discountPercent: discPct,
        notes,
        items: cart.map((i) => ({ foodItemId: i.foodItemId, quantity: i.quantity })),
      });
      clearCart();
      showToast(`Order ${res.data.orderNumber} saved!`, 'success');
      if (goToBilling) {
        navigate(`/billing?orderId=${res.data.id}`);
      } else {
        navigate('/orders');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to place order');
    } finally {
      setSubmitting(false);
    }
  };

  const activeAiList =
    aiTab === 'veg'
      ? aiData?.vegetarian_dishes || []
      : aiTab === 'popular'
      ? aiData?.popular_dishes || []
      : aiData?.recommendations || [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#101D32]">POS Order Builder</h1>
        <p className="text-sm text-[#64748B]">
          Select from {menuItems.length} available dishes, leverage AI pairings & vegetarian picks, and calculate GST automatically
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Left: AI Recommendations + Food Catalogue */}
        <div className="space-y-4 xl:col-span-2">
          {aiData && (
            <div className="card border-amber-200/80 bg-gradient-to-r from-[#101D32] to-[#1B3154] p-4 text-white">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#F59E0B]" />
                  <h2 className="font-heading text-sm font-bold">FoodSphere AI Recommendations</h2>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'recommended', label: customerId ? 'For Guest (CF)' : 'Smart Picks' },
                    { id: 'popular', label: 'Popular' },
                    { id: 'veg', label: 'Vegetarian' },
                    { id: 'combos', label: 'Combos' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setAiTab(tab.id)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                        aiTab === tab.id ? 'bg-[#F59E0B] text-[#101D32]' : 'bg-white/10 text-slate-200 hover:bg-white/20'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {aiTab === 'combos' ? (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {(aiData.food_combinations || []).slice(0, 4).map((combo, idx) => (
                    <div key={idx} className="flex items-center justify-between rounded-xl bg-white/10 p-3">
                      <div className="min-w-0 pr-2">
                        <p className="truncate text-xs font-bold text-white">
                          {combo.primary_name} + {combo.paired_name}
                        </p>
                        <p className="text-[11px] text-slate-300">{combo.reason}</p>
                        <p className="mt-0.5 text-xs font-bold text-[#F59E0B]">
                          Combo: {formatCurrency(combo.suggested_combo_price)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddCombo(combo)}
                        className="shrink-0 rounded-lg bg-[#F59E0B] px-2.5 py-1.5 text-xs font-bold text-[#101D32] hover:bg-amber-400"
                      >
                        + Combo
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {activeAiList.slice(0, 4).map((rec) => {
                    const fullItem = menuItems.find((m) => m.id === rec.food_item_id);
                    return (
                      <div key={rec.food_item_id} className="flex items-center justify-between rounded-xl bg-white/10 p-2.5">
                        <div className="min-w-0 pr-2">
                          <p className="truncate text-xs font-bold text-white">{rec.name}</p>
                          <p className="truncate text-[11px] text-slate-300">{rec.reason}</p>
                          <p className="mt-0.5 text-xs font-bold text-[#F59E0B]">{formatCurrency(rec.price)}</p>
                        </div>
                        {fullItem && (
                          <button
                            type="button"
                            onClick={() => handleAdd(fullItem)}
                            className="shrink-0 rounded-lg bg-[#F59E0B] px-2.5 py-1.5 text-xs font-bold text-[#101D32] hover:bg-amber-400"
                          >
                            + Add
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="card space-y-3.5 p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategory('')}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  selectedCategory === '' ? 'bg-[#101D32] text-white' : 'bg-slate-100 text-[#64748B]'
                }`}
              >
                All
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCategory(String(c.id))}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                    selectedCategory === String(c.id)
                      ? 'bg-[#F59E0B] text-[#101D32]'
                      : 'bg-slate-100 text-[#64748B]'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Quick search dishes by name or cuisine..."
                className="input-field pl-10"
              />
            </div>

            <div className="grid max-h-[580px] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 md:grid-cols-3">
              {filteredMenu.map((food) => (
                <button
                  key={food.id}
                  type="button"
                  onClick={() => handleAdd(food)}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition hover:border-[#F59E0B] hover:shadow-md"
                >
                  <div className="relative h-24 w-full overflow-hidden">
                    <FoodImage
                      src={food.imageUrl}
                      alt={food.name}
                      category={food.categoryName}
                      className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute left-2 top-2">
                      <VegBadge isVeg={food.isVeg} showLabel={false} />
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#F59E0B]">{food.categoryName}</span>
                      <p className="line-clamp-1 font-heading text-xs font-bold text-[#101D32]">{food.name}</p>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-heading text-sm font-bold text-[#101D32]">
                        {formatCurrency(food.price)}
                      </span>
                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-[#101D32] group-hover:bg-[#F59E0B]">
                        + Add
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Order Ticket & Live Calculations */}
        <div className="card flex h-fit flex-col space-y-4 p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-[#F59E0B]" />
              <h2 className="font-heading text-lg font-bold text-[#101D32]">Order Ticket</h2>
            </div>
            {cart.length > 0 && (
              <button type="button" onClick={clearCart} className="text-xs font-semibold text-rose-600 hover:underline">
                Clear
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {['DINE_IN', 'TAKEAWAY', 'DELIVERY'].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setOrderType(type)}
                className={`rounded-xl py-2 text-xs font-semibold transition ${
                  orderType === type
                    ? 'bg-[#101D32] text-white'
                    : 'border border-slate-200 bg-slate-50 text-[#64748B]'
                }`}
              >
                {type.replace('_', ' ')}
              </button>
            ))}
          </div>

          {orderType === 'DINE_IN' && (
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Assign Table</label>
              <select
                value={tableId}
                onChange={(e) => setTableId(e.target.value)}
                className="input-field"
                required
              >
                <option value="">Select Dining Table...</option>
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.tableNumber} ({t.floorSection} • {t.seatingCapacity} seats • {t.status})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">
              Customer (Enables AI Personalization)
            </label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="input-field"
            >
              <option value="">Walk-in Guest</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} ({c.phone})
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-60 space-y-2 overflow-y-auto border-y border-slate-100 py-3">
            {cart.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#64748B]">
                Tap dishes on the left or from Food Catalogue to populate cart.
              </p>
            ) : (
              cart.map((item) => (
                <div key={item.foodItemId} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[#101D32]">{item.name}</p>
                    <p className="text-[11px] text-[#64748B]">
                      {formatCurrency(item.price)} × {item.quantity} = {formatCurrency(item.price * item.quantity)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.foodItemId, -1)}
                      className="rounded-lg bg-white p-1 shadow-sm hover:bg-slate-200"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-6 text-center text-xs font-bold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.foodItemId, 1)}
                      className="rounded-lg bg-white p-1 shadow-sm hover:bg-slate-200"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.foodItemId)}
                      className="ml-1 text-rose-500 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Discount %</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-[#64748B]">Kitchen Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Spice level, allergies..."
                className="input-field"
              />
            </div>
          </div>

          <div className="space-y-1.5 rounded-xl bg-[#F8FAFC] p-4 text-sm">
            <div className="flex justify-between text-[#64748B]">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#64748B]">
              <span>Discount ({discPct}%)</span>
              <span>-{formatCurrency(discountAmount)}</span>
            </div>
            <div className="flex justify-between text-[#64748B]">
              <span>GST ({gstRate}%)</span>
              <span>{formatCurrency(taxAmount)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 font-heading text-base font-bold text-[#101D32]">
              <span>Grand Total</span>
              <span>{formatCurrency(grandTotal)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitOrder(false)}
              className="btn-primary py-2.5 text-xs font-bold"
            >
              {submitting ? 'Saving...' : 'Place Order'}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitOrder(true)}
              className="btn-accent py-2.5 text-xs font-bold"
            >
              <ReceiptIndianRupee className="h-4 w-4" />
              Order & Bill
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
