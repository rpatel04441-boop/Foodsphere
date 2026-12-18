import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Upload, Save } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function FoodFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [form, setForm] = useState({
    categoryId: '',
    name: '',
    description: '',
    price: '',
    preparationTimeMinutes: '15',
    isAvailable: true,
    isVeg: true,
    isBestseller: false,
    calories: '',
    imageUrl: '',
  });
  const [recipes, setRecipes] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const init = async () => {
      try {
        const [catRes, ingRes] = await Promise.all([
          api.get('/categories'),
          api.get('/inventory/ingredients'),
        ]);
        setCategories(catRes.data || []);
        setIngredients(ingRes.data || []);

        if (isEdit) {
          const itemRes = await api.get(`/menu/${id}`);
          const d = itemRes.data;
          setForm({
            categoryId: String(d.categoryId),
            name: d.name,
            description: d.description || '',
            price: String(d.price),
            preparationTimeMinutes: String(d.preparationTimeMinutes),
            isAvailable: Boolean(d.isAvailable),
            isVeg: Boolean(d.isVeg),
            isBestseller: Boolean(d.isBestseller),
            calories: d.calories != null ? String(d.calories) : '',
            imageUrl: d.imageUrl || '',
          });
          setPreviewUrl(d.imageUrl || '');
          setRecipes(
            (d.recipes || []).map((r) => ({
              ingredientId: String(r.ingredientId),
              quantityRequired: String(r.quantityRequired),
            }))
          );
        } else if (catRes.data?.length) {
          setForm((f) => ({ ...f, categoryId: String(catRes.data[0].id) }));
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dish metadata');
      }
    };
    init();
  }, [id, isEdit]);

  const addRecipeRow = () => {
    if (!ingredients.length) return;
    setRecipes((prev) => [
      ...prev,
      { ingredientId: String(ingredients[0].id), quantityRequired: '0.100' },
    ]);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        categoryId: Number(form.categoryId),
        name: form.name,
        description: form.description,
        price: Number(form.price),
        preparationTimeMinutes: Number(form.preparationTimeMinutes || 15),
        isAvailable: form.isAvailable,
        isVeg: form.isVeg,
        isBestseller: form.isBestseller,
        calories: form.calories ? Number(form.calories) : null,
        imageUrl: form.imageUrl || null,
        recipes: recipes
          .filter((r) => r.ingredientId && Number(r.quantityRequired) > 0)
          .map((r) => ({
            ingredientId: Number(r.ingredientId),
            quantityRequired: Number(r.quantityRequired),
          })),
      };

      const saved = isEdit
        ? await api.put(`/menu/${id}`, payload)
        : await api.post('/menu', payload);

      const savedId = saved.data.id;
      if (imageFile) {
        const fd = new FormData();
        fd.append('file', imageFile);
        await api.post(`/menu/${savedId}/image`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      showToast(isEdit ? `Updated "${form.name}"` : `Added "${form.name}" to menu`, 'success');
      navigate('/menu');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save food item');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => navigate('/menu')} className="btn-secondary px-3 py-2">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#101D32]">
            {isEdit ? 'Edit Food Item' : 'Add New Food Item'}
          </h1>
          <p className="text-sm text-[#64748B]">
            Configure dish pricing, bestseller badge, upload photo, and link recipe ingredients
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="card grid grid-cols-1 gap-5 p-6 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-[#64748B]">Dish Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Truffle Paneer Tikka"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-[#64748B]">Category</label>
            <select
              required
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="input-field"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-[#64748B]">Price (₹)</label>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-[#64748B]">Prep Time (min)</label>
              <input
                type="number"
                min="1"
                required
                value={form.preparationTimeMinutes}
                onChange={(e) => setForm({ ...form, preparationTimeMinutes: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-[#64748B]">Calories</label>
              <input
                type="number"
                min="0"
                value={form.calories}
                onChange={(e) => setForm({ ...form, calories: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold uppercase text-[#64748B]">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Chef notes and ingredients summary..."
              className="input-field"
            />
          </div>

          <div className="flex flex-wrap items-center gap-6 md:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.isVeg}
                onChange={(e) => setForm({ ...form, isVeg: e.target.checked })}
                className="h-4 w-4 accent-emerald-600"
              />
              Vegetarian Dish
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.isAvailable}
                onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
                className="h-4 w-4 accent-[#101D32]"
              />
              Available for Ordering
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.isBestseller}
                onChange={(e) => setForm({ ...form, isBestseller: e.target.checked })}
                className="h-4 w-4 accent-[#F59E0B]"
              />
              Mark as Bestseller
            </label>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold uppercase text-[#64748B]">
              Food Image Upload (PNG, JPG, WEBP)
            </label>
            <div className="flex flex-wrap items-center gap-4">
              <label className="btn-secondary cursor-pointer">
                <Upload className="h-4 w-4" />
                Choose Image File
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFileChange} className="hidden" />
              </label>
              {previewUrl && (
                <img src={previewUrl} alt="Dish preview" className="h-20 w-28 rounded-xl border border-slate-200 object-cover" />
              )}
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-heading text-base font-bold text-[#101D32]">
                Ingredient Recipe Mapping
              </h2>
              <p className="text-xs text-[#64748B]">
                Automatically deducted per serving when an order reaches Completed status
              </p>
            </div>
            <button type="button" onClick={addRecipeRow} className="btn-secondary text-xs">
              <Plus className="h-4 w-4" />
              Add Ingredient
            </button>
          </div>

          {recipes.length === 0 ? (
            <p className="rounded-xl bg-slate-50 py-4 text-center text-xs text-[#64748B]">
              No recipe ingredients linked yet.
            </p>
          ) : (
            <div className="space-y-3">
              {recipes.map((row, idx) => {
                const ing = ingredients.find((i) => String(i.id) === row.ingredientId);
                return (
                  <div key={idx} className="flex flex-wrap items-center gap-3">
                    <select
                      value={row.ingredientId}
                      onChange={(e) => {
                        const copy = [...recipes];
                        copy[idx].ingredientId = e.target.value;
                        setRecipes(copy);
                      }}
                      className="input-field flex-1"
                    >
                      {ingredients.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name} ({i.unit})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.001"
                      min="0.001"
                      value={row.quantityRequired}
                      onChange={(e) => {
                        const copy = [...recipes];
                        copy[idx].quantityRequired = e.target.value;
                        setRecipes(copy);
                      }}
                      className="input-field w-36"
                    />
                    <span className="w-12 text-xs font-semibold text-[#64748B]">{ing?.unit || ''}</span>
                    <button
                      type="button"
                      onClick={() => setRecipes((prev) => prev.filter((_, i) => i !== idx))}
                      className="rounded-xl p-2 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate('/menu')} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : isEdit ? 'Update Dish' : 'Create Dish'}
          </button>
        </div>
      </form>
    </div>
  );
}
