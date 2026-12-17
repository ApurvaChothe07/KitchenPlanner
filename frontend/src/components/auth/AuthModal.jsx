import React, { useState } from 'react';
import { authService } from '../../services/authService';
import {
  ChefHat,
  Lock,
  Mail,
  User,
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Ruler,
  Box,
  Sparkles,
  ShieldCheck
} from 'lucide-react';

export const AuthModal = ({ onSuccess }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const switchMode = (registerMode) => {
    setIsRegister(registerMode);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isRegister) {
        await authService.register({ fullName, email, password });
      } else {
        await authService.login({ email, password });
      }
      onSuccess();
    } catch (err) {
      console.error('Auth failure:', err);
      setError(
        err.response?.data?.message ||
          'Unable to verify credentials. Please check your email and password.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex flex-col lg:flex-row relative overflow-hidden">
      {/* Subtle Architectural Backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148, 163, 184, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.08) 1px, transparent 1px)',
          backgroundSize: '40px 40px'
        }}
      />
      <div className="pointer-events-none absolute -top-40 -left-40 w-[28rem] h-[28rem] rounded-full bg-emerald-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-[28rem] h-[28rem] rounded-full bg-sky-500/10 blur-3xl" />

      {/* Left Architectural Brand Showcase (Desktop) */}
      <div className="hidden lg:flex lg:w-7/12 relative z-10 flex-col justify-between p-12 xl:p-16 border-r border-slate-800/70 bg-gradient-to-br from-slate-950 via-slate-900/60 to-slate-950">
        <div className="flex items-center space-x-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-lg shadow-emerald-950/30">
            <ChefHat className="w-6 h-6" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white block leading-none">
              KitchenCraft
            </span>
            <span className="text-[11px] text-slate-400 tracking-wide mt-1 block">
              Architectural Interior Planner
            </span>
          </div>
        </div>

        <div className="max-w-xl space-y-8">
          <div className="space-y-4">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-[11px] font-medium text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Modular Kitchen Design Studio</span>
            </div>
            <h1 className="text-4xl xl:text-5xl font-bold tracking-tight text-white leading-[1.15]">
              Precision planning from 2D CAD to photorealistic 3D.
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed max-w-lg">
              Draft millimetre-accurate cabinetry, inspect clearances in real-time 3D, visualize
              finishes against actual site photos, and generate client quotations in one workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                icon: Ruler,
                title: '2D CAD Layout',
                desc: 'Collision-checked modular runs & custom millimetre sizing.'
              },
              {
                icon: Box,
                title: 'Realistic 3D Studio',
                desc: 'Site wall projection, glass, tambour & appliance modules.'
              },
              {
                icon: Sparkles,
                title: 'AI & Quotations',
                desc: 'Engineered layout scoring, BOQ estimates & PDF exports.'
              }
            ].map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="bg-slate-900/70 border border-slate-800/80 rounded-xl p-4 space-y-2 backdrop-blur-sm"
              >
                <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-emerald-400">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="text-xs font-semibold text-slate-100">{title}</div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-800/70 pt-6">
          <span>KitchenCraft CAD & Estimator Platform</span>
          <span>Millimetre Precision Studio</span>
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div className="flex-1 relative z-10 flex items-center justify-center p-5 sm:p-8 lg:p-12">
        <div className="w-full max-w-md">
          {/* Mobile Brand Header */}
          <div className="flex lg:hidden items-center justify-center space-x-2.5 mb-7">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <span className="text-base font-bold text-white block leading-none">
                KitchenCraft
              </span>
              <span className="text-[11px] text-slate-400">Interior Planner</span>
            </div>
          </div>

          <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl shadow-black/50">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-950/80 border border-slate-800 rounded-xl mb-6">
              <button
                type="button"
                onClick={() => switchMode(false)}
                className={`py-2 rounded-lg text-xs font-semibold transition ${
                  !isRegister
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode(true)}
                className={`py-2 rounded-lg text-xs font-semibold transition ${
                  isRegister
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="mb-6">
              <h2 className="text-xl font-bold tracking-tight text-white">
                {isRegister ? 'Create your workspace account' : 'Sign in to your workspace'}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {isRegister
                  ? 'Enter your details below to start designing modular kitchens.'
                  : 'Enter your email and password to access saved kitchen projects.'}
              </p>
            </div>

            {error && (
              <div className="mb-5 p-3 bg-red-950/50 border border-red-800/70 rounded-xl flex items-start space-x-2.5 text-red-200 text-xs">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {isRegister && (
                <div>
                  <label
                    htmlFor="auth-full-name"
                    className="block text-slate-300 font-medium mb-1.5"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      id="auth-full-name"
                      name="fullName"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="Enter your full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full bg-slate-950/80 border border-slate-700/80 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-slate-300 font-medium mb-1.5"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950/80 border border-slate-700/80 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-slate-300 font-medium mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    placeholder={isRegister ? 'Minimum 6 characters' : 'Enter your password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-950/80 border border-slate-700/80 rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300 transition p-0.5"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 bg-gradient-to-r from-emerald-600 to-brand-600 hover:from-emerald-500 hover:to-brand-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold py-2.5 px-4 rounded-xl flex items-center justify-center space-x-2 transition shadow-lg shadow-emerald-950/50"
              >
                <span>
                  {loading
                    ? isRegister
                      ? 'Creating account...'
                      : 'Signing in...'
                    : isRegister
                    ? 'Create Account'
                    : 'Sign In'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
              <span className="flex items-center space-x-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Encrypted JWT session</span>
              </span>
              <button
                type="button"
                onClick={() => switchMode(!isRegister)}
                className="text-emerald-400 hover:text-emerald-300 font-medium transition"
              >
                {isRegister ? 'Have an account? Sign in' : 'Need an account? Register'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
