import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, User, Sparkles, ShieldCheck, BarChart3, Utensils } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Please enter both username and password.');
      return;
    }
    setSubmitting(true);
    try {
      await login(username.trim(), password);
      navigate('/dashboard');
    } catch (err) {
      const status = err.response?.status;
      const serverMsg = err.response?.data?.message;
      if (!err.response || err.code === 'ECONNABORTED' || status >= 502) {
        setError(serverMsg || 'Backend server (port 8080) is unavailable. Ensure MySQL and Spring Boot are running.');
      } else if (status === 500) {
        setError('Server error during authentication. Please check that Spring Boot and MySQL are healthy.');
      } else {
        setError(serverMsg || 'Authentication failed. Check your credentials.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Left Brand Showcase Panel (Dark Variant Logo) */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-[#101D32] p-12 text-white lg:flex">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#F59E0B]/10 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#10B981]/10 blur-3xl" />

        <div className="relative z-10">
          <BrandLogo variant="dark" size={52} showText={true} showTagline={true} />
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-xs font-semibold text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Powered Restaurant Operations Suite
          </div>
          <h1 className="font-heading text-4xl font-bold leading-tight text-white">
            Smarter Dining. <span className="text-[#F59E0B]">Better Management.</span>
          </h1>
          <p className="text-base leading-relaxed text-slate-300">
            Unify table floor operations, POS billing, automated recipe inventory deduction, customer loyalty, and Scikit-learn demand forecasting in one intelligent workspace.
          </p>

          <div className="grid grid-cols-3 gap-4 pt-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <Utensils className="mb-2 h-5 w-5 text-[#F59E0B]" />
              <p className="font-heading text-sm font-semibold">Live POS & Tables</p>
              <p className="mt-1 text-xs text-slate-400">Real-time floor map & GST invoicing</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <BarChart3 className="mb-2 h-5 w-5 text-[#10B981]" />
              <p className="font-heading text-sm font-semibold">Auto Inventory</p>
              <p className="mt-1 text-xs text-slate-400">Recipe-linked stock depletion & alerts</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <ShieldCheck className="mb-2 h-5 w-5 text-sky-400" />
              <p className="font-heading text-sm font-semibold">FoodSphere AI</p>
              <p className="mt-1 text-xs text-slate-400">Sales forecast, CF engine & AI assistant</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          FoodSphere Enterprise Restaurant OS • JWT + BCrypt Secured
        </p>
      </div>

      {/* Right Login Card (Light Variant Logo) */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-elevated sm:p-10">
          <div className="mb-8 flex flex-col items-start">
            <BrandLogo variant="light" size={46} showText={true} showTagline={true} />
            <h2 className="mt-6 font-heading text-2xl font-bold text-[#101D32]">Sign in to Workspace</h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Authorized Admin, Manager, and Staff portal access
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Username or Email
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  autoComplete="username"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="input-field pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-2.5 rounded-lg p-1 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-sm font-semibold">
              {submitting ? 'Authenticating...' : 'Sign In to FoodSphere'}
            </button>
          </form>

          <div className="mt-6 rounded-2xl border border-slate-100 bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
            <p className="font-semibold text-[#101D32]">Role-Based Access Control Active</p>
            <p className="mt-1">
              Supports <span className="font-medium text-[#1E293B]">Admin</span>,{' '}
              <span className="font-medium text-[#1E293B]">Manager</span>, and{' '}
              <span className="font-medium text-[#1E293B]">Staff</span> workspaces secured with stateless JWT tokens.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
