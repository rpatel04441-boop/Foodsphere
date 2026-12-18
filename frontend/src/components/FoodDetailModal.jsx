import React from 'react';
import { Clock, Flame, Award, Calendar, Plus, Minus, ShoppingCart, Pencil } from 'lucide-react';
import Modal from './Modal';
import FoodImage from './FoodImage';
import VegBadge from './VegBadge';
import StatusBadge from './StatusBadge';
import { useCurrency } from '../hooks/useCurrency';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function FoodDetailModal({ food, onClose }) {
  const { formatCurrency } = useCurrency();
  const { addItem, updateQuantity, getItemQuantity } = useCart();
  const { showToast } = useToast();
  const { isManagerOrAdmin } = useAuth();
  const navigate = useNavigate();

  if (!food) return null;
  const qty = getItemQuantity(food.id);

  const handleAdd = () => {
    addItem(food);
    showToast(`Added ${food.name} to cart`, 'success');
  };

  return (
    <Modal open={Boolean(food)} onClose={onClose} title={food.name} maxWidth="max-w-2xl">
      <div className="space-y-5">
        <div className="relative overflow-hidden rounded-2xl border border-slate-200">
          <FoodImage src={food.imageUrl} alt={food.name} category={food.categoryName} className="h-64 w-full" />
          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            <VegBadge isVeg={food.isVeg} />
            {food.isBestseller && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F59E0B] px-2.5 py-0.5 text-[11px] font-bold text-[#101D32] shadow-sm">
                <Award className="h-3.5 w-3.5" />
                Bestseller
              </span>
            )}
          </div>
          <div className="absolute right-3 top-3">
            <StatusBadge status={food.isAvailable ? 'AVAILABLE' : 'CANCELLED'} />
          </div>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#F59E0B]">
              {food.categoryName}
            </span>
            <h2 className="font-heading text-2xl font-bold text-[#101D32]">{food.name}</h2>
          </div>
          <div className="text-right">
            <p className="text-xs text-[#64748B]">Menu Price</p>
            <p className="font-heading text-2xl font-bold text-[#101D32]">{formatCurrency(food.price)}</p>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-[#64748B]">
          {food.description || 'Prepared fresh to order in the FoodSphere kitchen.'}
        </p>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] text-[#64748B]">Prep Time</p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-sm font-bold text-[#101D32]">
              <Clock className="h-4 w-4 text-[#F59E0B]" />
              {food.preparationTimeMinutes} min
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] text-[#64748B]">Calories</p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-sm font-bold text-[#101D32]">
              <Flame className="h-4 w-4 text-rose-500" />
              {food.calories ? `${food.calories} kcal` : 'Standard'}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] text-[#64748B]">Item ID</p>
            <p className="mt-0.5 text-sm font-bold text-[#101D32]">#{food.id}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] text-[#64748B]">Added On</p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-[#101D32]">
              <Calendar className="h-3.5 w-3.5 text-[#10B981]" />
              {food.createdAt ? String(food.createdAt).slice(0, 10) : 'Catalog'}
            </p>
          </div>
        </div>

        {food.recipes && food.recipes.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#101D32]">
              Linked Inventory Ingredients ({food.recipes.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {food.recipes.map((r) => (
                <span key={r.id} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#1E293B]">
                  {r.ingredientName}: {r.quantityRequired} {r.unit}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          {isManagerOrAdmin && (
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate(`/menu/edit/${food.id}`);
              }}
              className="btn-secondary text-xs"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Dish
            </button>
          )}

          <div className="ml-auto flex items-center gap-3">
            {!food.isAvailable ? (
              <span className="rounded-xl bg-rose-50 px-4 py-2 text-xs font-bold text-rose-600">
                Currently Unavailable
              </span>
            ) : qty > 0 ? (
              <div className="inline-flex items-center gap-3 rounded-xl border border-[#101D32] bg-[#101D32] px-3 py-1.5 text-white">
                <button
                  type="button"
                  onClick={() => updateQuantity(food.id, -1)}
                  className="rounded-lg bg-white/15 p-1.5 hover:bg-white/25"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[20px] text-center text-sm font-bold">{qty}</span>
                <button
                  type="button"
                  onClick={() => updateQuantity(food.id, 1)}
                  className="rounded-lg bg-[#F59E0B] p-1.5 text-[#101D32] hover:bg-amber-400"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button type="button" onClick={handleAdd} className="btn-accent">
                <ShoppingCart className="h-4 w-4" />
                Add to Cart
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
