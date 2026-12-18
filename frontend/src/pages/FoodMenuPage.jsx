import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Minus,
  Search,
  Pencil,
  Trash2,
  Clock,
  Award,
  ShoppingCart,
  Eye,
  Sparkles,
  ShoppingBag,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useCurrency } from '../hooks/useCurrency';
import StatusBadge from '../components/StatusBadge';
import FoodImage from '../components/FoodImage';
import VegBadge from '../components/VegBadge';
import FoodDetailModal from '../components/FoodDetailModal';
import CartDrawer from '../components/CartDrawer';

export default function FoodMenuPage() {
  const { isManagerOrAdmin } = useAuth();
  const { addItem, updateQuantity, getItemQuantity, totalCount, subtotal } = useCart();
  const { showToast } = useToast();
  const { formatCurrency } = useCurrency();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [vegFilter, setVegFilter] = useState('');
  const [availFilter, setAvailFilter] = useState('');
  const [bestsellerOnly, setBestsellerOnly] = useState(false);
  const [sort, setSort] = useState('bestseller:desc');
  const [detailFood, setDetailFood] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [error, setError] = useState('');

  const loadMenu = async () => {
    setLoading(true);
    setError('');
    try {
      const [catRes, menuRes] = await Promise.all([
        api.get('/categories'),
        api.get('/menu', { params: { size: 200, sortBy: 'id', sortDir: 'asc' } }),
      ]);
      setCategories(catRes.data || []);
      setItems(menuRes.data?.content || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load food catalogue');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMenu();
  }, []);

  const categoryCounts = useMemo(() => {
    const map = {};
    for (const it of items) {
      map[it.categoryId] = (map[it.categoryId] || 0) + 1;
    }
    return map;
  }, [items]);

  const bestsellers = useMemo(
    () => items.filter((i) => i.isBestseller && i.isAvailable).slice(0, 8),
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((it) => {
      if (categoryId && String(it.categoryId) !== categoryId) return false;
      if (vegFilter === 'true' && !it.isVeg) return false;
      if (vegFilter === 'false' && it.isVeg) return false;
      if (availFilter === 'true' && !it.isAvailable) return false;
      if (availFilter === 'false' && it.isAvailable) return false;
      if (bestsellerOnly && !it.isBestseller) return false;
      if (q) {
        const hay = `${it.name} ${it.description || ''} ${it.categoryName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const [field, dir] = sort.split(':');
    return [...list].sort((a, b) => {
      if (field === 'price') {
        return dir === 'asc' ? Number(a.price) - Number(b.price) : Number(b.price) - Number(a.price);
      }
      if (field === 'bestseller') {
        if (Boolean(b.isBestseller) !== Boolean(a.isBestseller)) {
          return b.isBestseller ? 1 : -1;
        }
        return a.name.localeCompare(b.name);
      }
      if (field === 'prep') {
        return a.preparationTimeMinutes - b.preparationTimeMinutes;
      }
      return dir === 'desc' ? b.name.localeCompare(a.name) : a.name.localeCompare(b.name);
    });
  }, [items, categoryId, vegFilter, availFilter, bestsellerOnly, search, sort]);

  const handleAddToCart = (item) => {
    addItem(item);
    showToast(`Added ${item.name} (${formatCurrency(item.price)}) to cart`, 'success');
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name}" from menu?`)) return;
    try {
      await api.delete(`/menu/${item.id}`);
      showToast(`Deleted ${item.name}`, 'info');
      loadMenu();
    } catch (err) {
      showToast(err.response?.data?.message || 'Cannot delete dish referenced in existing orders', 'error');
    }
  };

  return (
    <div className="space-y-5 pb-16">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl bg-[#101D32] px-6 py-5 text-white shadow-elevated sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B]/20 px-3 py-0.5 text-[11px] font-semibold text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            {items.length} Live Database Dishes • {categories.length} Cuisines & Categories
          </div>
          <h1 className="mt-1.5 font-heading text-2xl font-bold">Food Catalogue & Digital Menu</h1>
          <p className="text-xs text-slate-300">
            Browse chef specials, filter by category or dietary preference, add items to cart, or inspect dish recipes
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {totalCount > 0 && (
            <button type="button" onClick={() => setCartOpen(true)} className="btn-accent text-xs">
              <ShoppingBag className="h-4 w-4" />
              View Cart ({totalCount}) • {formatCurrency(subtotal)}
            </button>
          )}
          {isManagerOrAdmin && (
            <button type="button" onClick={() => navigate('/menu/new')} className="btn-secondary border-white/15 bg-white/10 text-xs text-white hover:bg-white/20">
              <Plus className="h-4 w-4 text-[#F59E0B]" />
              Add Food Item
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}

      {/* Bestseller Spotlight Strip */}
      {!loading && bestsellers.length > 0 && !categoryId && !search && !bestsellerOnly && (
        <div className="card p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-[#F59E0B]" />
              <h2 className="font-heading text-base font-bold text-[#101D32]">Chef Bestsellers</h2>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                MOST ORDERED
              </span>
            </div>
            <button
              type="button"
              onClick={() => setBestsellerOnly(true)}
              className="text-xs font-semibold text-[#F59E0B] hover:underline"
            >
              View All Bestsellers →
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {bestsellers.slice(0, 4).map((item) => {
              const qty = getItemQuantity(item.id);
              return (
                <div
                  key={`best-${item.id}`}
                  className="group flex items-center gap-3 rounded-xl border border-amber-200/70 bg-amber-50/35 p-2.5 transition hover:border-[#F59E0B] hover:bg-white hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => setDetailFood(item)}
                    className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200"
                  >
                    <FoodImage src={item.imageUrl} alt={item.name} category={item.categoryName} className="h-full w-full transition-transform duration-300 group-hover:scale-105" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <VegBadge isVeg={item.isVeg} showLabel={false} />
                      <p
                        onClick={() => setDetailFood(item)}
                        className="cursor-pointer truncate font-heading text-xs font-bold text-[#101D32] hover:text-[#F59E0B]"
                      >
                        {item.name}
                      </p>
                    </div>
                    <p className="text-[11px] text-[#64748B]">{item.categoryName}</p>
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="font-heading text-xs font-bold text-[#101D32]">
                        {formatCurrency(item.price)}
                      </span>
                      {qty > 0 ? (
                        <div className="inline-flex items-center gap-1 rounded-lg bg-[#101D32] px-1.5 py-0.5 text-white">
                          <button type="button" onClick={() => updateQuantity(item.id, -1)} className="p-0.5 hover:text-[#F59E0B]">
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="px-1 text-[11px] font-bold">{qty}</span>
                          <button type="button" onClick={() => updateQuantity(item.id, 1)} className="p-0.5 hover:text-[#F59E0B]">
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAddToCart(item)}
                          className="rounded-lg bg-[#F59E0B] px-2 py-1 text-[11px] font-bold text-[#101D32] hover:bg-amber-400"
                        >
                          + Add
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search, Category Navigation & Filters */}
      <div className="card space-y-3.5 p-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategoryId('')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              categoryId === '' ? 'bg-[#101D32] text-white shadow-sm' : 'bg-slate-100 text-[#64748B] hover:bg-slate-200'
            }`}
          >
            All ({items.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryId(String(cat.id))}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                categoryId === String(cat.id)
                  ? 'bg-[#F59E0B] text-[#101D32] shadow-sm'
                  : 'bg-slate-100 text-[#64748B] hover:bg-slate-200'
              }`}
            >
              {cat.name} ({categoryCounts[cat.id] || 0})
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-6">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search 88+ dishes, paneer, dosa, momos..."
              className="input-field pl-10"
            />
          </div>

          <select value={vegFilter} onChange={(e) => setVegFilter(e.target.value)} className="input-field">
            <option value="">All Dietary</option>
            <option value="true">Vegetarian Only</option>
            <option value="false">Non-Vegetarian</option>
          </select>

          <select value={availFilter} onChange={(e) => setAvailFilter(e.target.value)} className="input-field">
            <option value="">All Status</option>
            <option value="true">Available Now</option>
            <option value="false">Unavailable</option>
          </select>

          <button
            type="button"
            onClick={() => setBestsellerOnly((b) => !b)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              bestsellerOnly
                ? 'border-[#F59E0B] bg-amber-50 text-amber-800'
                : 'border-slate-200 bg-white text-[#64748B] hover:bg-slate-50'
            }`}
          >
            <Award className="h-3.5 w-3.5 text-[#F59E0B]" />
            Bestsellers Only
          </button>

          <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-field">
            <option value="bestseller:desc">Sort: Bestsellers First</option>
            <option value="price:asc">Price: Low to High</option>
            <option value="price:desc">Price: High to Low</option>
            <option value="name:asc">Name: A to Z</option>
            <option value="prep:asc">Fastest Prep Time</option>
          </select>
        </div>
      </div>

      {/* Catalogue Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="card h-80 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="card p-12 text-center text-sm text-[#64748B]">
          No dishes match your search or filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredItems.map((item) => {
            const qty = getItemQuantity(item.id);
            return (
              <div
                key={item.id}
                className="group card flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elevated"
              >
                <div
                  onClick={() => setDetailFood(item)}
                  className="relative h-44 cursor-pointer overflow-hidden bg-slate-100"
                >
                  <FoodImage
                    src={item.imageUrl}
                    alt={item.name}
                    category={item.categoryName}
                    className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
                    <VegBadge isVeg={item.isVeg} />
                    {item.isBestseller && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F59E0B] px-2 py-0.5 text-[10px] font-bold text-[#101D32] shadow-sm">
                        <Award className="h-3 w-3" />
                        Bestseller
                      </span>
                    )}
                  </div>
                  <div className="absolute right-2.5 top-2.5">
                    <StatusBadge status={item.isAvailable ? 'AVAILABLE' : 'CANCELLED'} />
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#F59E0B]">
                        {item.categoryName}
                      </span>
                      <h3
                        onClick={() => setDetailFood(item)}
                        className="cursor-pointer truncate font-heading text-base font-bold text-[#101D32] hover:text-[#F59E0B]"
                      >
                        {item.name}
                      </h3>
                    </div>
                    <span className="shrink-0 font-heading text-base font-bold text-[#101D32]">
                      {formatCurrency(item.price)}
                    </span>
                  </div>

                  <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-[#64748B]">
                    {item.description || 'Crafted fresh to order by FoodSphere culinary team.'}
                  </p>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-[#64748B]">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Clock className="h-3.5 w-3.5 text-[#F59E0B]" />
                      {item.preparationTimeMinutes} min
                    </span>
                    <button
                      type="button"
                      onClick={() => setDetailFood(item)}
                      className="inline-flex items-center gap-1 font-semibold text-[#101D32] hover:text-[#F59E0B]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </button>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    {!item.isAvailable ? (
                      <span className="flex-1 rounded-xl bg-slate-100 py-2 text-center text-xs font-semibold text-slate-400">
                        Unavailable
                      </span>
                    ) : qty > 0 ? (
                      <div className="flex flex-1 items-center justify-between rounded-xl bg-[#101D32] px-3 py-1.5 text-white">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, -1)}
                          className="rounded-lg bg-white/15 p-1 hover:bg-white/25"
                          aria-label={`Decrease quantity of ${item.name}`}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="text-xs font-bold">{qty} in Cart</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, 1)}
                          className="rounded-lg bg-[#F59E0B] p-1 text-[#101D32] hover:bg-amber-400"
                          aria-label={`Increase quantity of ${item.name}`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleAddToCart(item)}
                        className="btn-accent flex-1 py-2 text-xs font-bold"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        Add to Cart
                      </button>
                    )}

                    {isManagerOrAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => navigate(`/menu/edit/${item.id}`)}
                          className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                          title="Edit"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="rounded-xl border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Cart Summary Bar */}
      {totalCount > 0 && (
        <div className="no-print fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-4 rounded-2xl border border-amber-400/40 bg-[#101D32] px-5 py-3 text-white shadow-2xl">
          <div className="text-xs">
            <span className="font-bold text-[#F59E0B]">{totalCount} item(s)</span> in Cart • Subtotal{' '}
            <strong className="font-heading text-sm">{formatCurrency(subtotal)}</strong>
          </div>
          <button type="button" onClick={() => setCartOpen(true)} className="btn-accent py-1.5 text-xs">
            Checkout / Create Order →
          </button>
        </div>
      )}

      <FoodDetailModal food={detailFood} onClose={() => setDetailFood(null)} />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}
