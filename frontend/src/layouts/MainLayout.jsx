import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  UtensilsCrossed,
  ShoppingBag,
  PlusCircle,
  Grid2x2,
  CalendarClock,
  ReceiptIndianRupee,
  Boxes,
  Users,
  UserCog,
  TrendingUp,
  Sparkles,
  Bot,
  FileBarChart2,
  Settings,
  UserCircle,
  LogOut,
  Menu,
  X,
  ShoppingCart,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import CartDrawer from '../components/CartDrawer';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function MainLayout() {
  const { user, logout, isAdmin, isManagerOrAdmin } = useAuth();
  const { totalCount } = useCart();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [lowStockCount, setLowStockCount] = useState(0);

  useEffect(() => {
    api
      .get('/inventory/ingredients/low-stock')
      .then((res) => setLowStockCount((res.data || []).length))
      .catch(() => {});
  }, []);

  const navSections = [
    {
      label: 'Operations',
      items: [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, show: true },
        { to: '/menu', label: 'Food Catalogue', icon: UtensilsCrossed, show: true },
        { to: '/orders/new', label: 'POS Order Builder', icon: PlusCircle, show: true },
        { to: '/orders', label: 'Orders Queue', icon: ShoppingBag, show: true },
        { to: '/billing', label: 'Billing & Invoices', icon: ReceiptIndianRupee, show: true },
        { to: '/tables', label: 'Table Floor Map', icon: Grid2x2, show: true },
        { to: '/reservations', label: 'Reservations', icon: CalendarClock, show: true },
      ],
    },
    {
      label: 'Supply & People',
      items: [
        { to: '/inventory', label: 'Inventory & Stock', icon: Boxes, show: true, badge: lowStockCount > 0 ? lowStockCount : null },
        { to: '/customers', label: 'Customers CRM', icon: Users, show: true },
        { to: '/staff', label: 'Staff & Payroll', icon: UserCog, show: isManagerOrAdmin },
      ],
    },
    {
      label: 'Intelligence & Reports',
      items: [
        { to: '/analytics', label: 'Sales Analytics', icon: TrendingUp, show: isManagerOrAdmin },
        { to: '/ai-insights', label: 'AI Insights', icon: Sparkles, show: isManagerOrAdmin },
        { to: '/ai-assistant', label: 'FoodSphere AI', icon: Bot, show: isManagerOrAdmin },
        { to: '/reports', label: 'Reports & Export', icon: FileBarChart2, show: isManagerOrAdmin },
      ],
    },
    {
      label: 'Account & System',
      items: [
        { to: '/settings', label: 'Settings & Access', icon: Settings, show: isAdmin },
        { to: '/profile', label: 'User Profile', icon: UserCircle, show: true },
      ],
    },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-[#101D32] text-slate-200">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
        <BrandLogo variant="dark" size={36} showText={true} showTagline={true} />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-3.5">
        {navSections.map((sec) => {
          const visible = sec.items.filter((i) => i.show);
          if (visible.length === 0) return null;
          return (
            <div key={sec.label}>
              <p className="mb-1 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400/80">
                {sec.label}
              </p>
              <div className="space-y-0.5">
                {visible.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/menu' || item.to === '/orders'}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `group flex items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium transition-all ${
                          isActive
                            ? 'bg-[#F59E0B] text-[#101D32] shadow-sm font-semibold'
                            : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`
                      }
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0 transition-transform group-hover:scale-105" />
                        <span>{item.label}</span>
                      </span>
                      {item.badge && (
                        <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3.5">
        <div className="mb-2.5 flex items-center gap-2.5 rounded-xl bg-white/5 px-3 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F59E0B] font-heading text-xs font-bold text-[#101D32]">
            {(user?.fullName || user?.username || 'U')[0].toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">{user?.fullName}</p>
            <p className="truncate text-[10px] font-semibold text-emerald-400">
              {(user?.role || '').replace('ROLE_', '')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-rose-500/20 hover:text-rose-200"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 lg:block">{renderSidebarContent()}</aside>

      {sidebarOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72">{renderSidebarContent()}</div>
          <div className="flex-1 bg-black/50" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#101D32]">
                FoodSphere Workspace
              </span>
              <p className="text-[11px] text-[#64748B]">Smarter Dining. Better Management.</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#101D32] shadow-sm transition hover:border-[#F59E0B]"
            >
              <ShoppingCart className="h-4 w-4 text-[#F59E0B]" />
              <span>Cart</span>
              {totalCount > 0 && (
                <span className="rounded-full bg-[#10B981] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {totalCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate('/orders/new')}
              className="btn-accent py-2 text-xs"
            >
              <PlusCircle className="h-4 w-4" />
              New Order
            </button>
            {isManagerOrAdmin && (
              <button
                type="button"
                onClick={() => navigate('/ai-assistant')}
                className="btn-primary py-2 text-xs"
              >
                <Bot className="h-4 w-4 text-[#F59E0B]" />
                <span className="hidden sm:inline">FoodSphere AI</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-[#101D32] hover:bg-slate-100"
            >
              {user?.username}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-5">
          <Outlet />
        </main>
      </div>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}
