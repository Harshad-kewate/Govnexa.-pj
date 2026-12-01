import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import { Modal } from '../components/common/Modal';
import {
  Shield,
  UserCheck,
  BarChart3,
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  CheckCircle2,
} from 'lucide-react';
import { Role } from '../types';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, demoLogin, isLoading, isAuthenticated } = useAuth();

  const fromPath = (location.state as { from?: string } | null)?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotStatus, setForgotStatus] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(fromPath, { replace: true });
    }
  }, [isAuthenticated, navigate, fromPath]);

  const validateForm = (): boolean => {
    const errs: { email?: string; password?: string } = {};
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Enter a valid official email address.';
    }
    if (!password || password.length < 4) {
      errs.password = 'Enter your account password.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validateForm()) return;

    try {
      await login(email.trim(), password);
      navigate(fromPath, { replace: true });
    } catch (err: any) {
      setError(
        err?.response?.data?.detail || 'Incorrect email or password. Please check and try again.'
      );
    }
  };

  const handleDemo = async (role: Role) => {
    setError(null);
    try {
      await demoLogin(role);
      navigate(fromPath, { replace: true });
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Role login failed.');
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) return;
    try {
      const res = await apiClient.post('/auth/forgot-password', { email: forgotEmail.trim() });
      setForgotStatus(res.data.message);
    } catch {
      setForgotStatus('Enter a valid email address.');
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF3D6] flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="mx-auto w-full max-w-md space-y-5">
        {/* GOVNEXA Logo & Title */}
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#FFD92F] border-2 border-[#222222] shadow-[3px_3px_0px_#222222] flex items-center justify-center text-[#171717] font-black text-2xl mx-auto">
            G
          </div>
          <h1 className="mt-3 text-2xl font-black text-[#171717] tracking-tight">GOVNEXA</h1>
          <p className="text-xs text-[#525252] mt-0.5 font-medium">
            Predict. Prevent. Transform. • Sign in to continue
          </p>
        </div>

        {/* Clean Warm Card */}
        <div className="bg-[#FFFCF3] p-6 sm:p-7 rounded-2xl border-2 border-[#222222] shadow-[4px_4px_0px_#222222]">
          {error && (
            <div
              role="alert"
              className="mb-4 p-3 bg-[#E9542F]/15 border-2 border-[#E9542F] rounded-xl flex items-start gap-2 text-xs text-[#171717]"
            >
              <AlertCircle className="w-4 h-4 text-[#E9542F] shrink-0 mt-0.5" />
              <span className="font-bold">{error}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit} noValidate>
            <div>
              <label htmlFor="login-email" className="block text-xs font-bold text-[#171717] mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-2.5 text-[#525252]" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: undefined });
                  }}
                  placeholder="name@govnexa.mp.gov.in"
                  className="w-full pl-9 pr-3 py-2 text-xs border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#FFD92F]"
                />
              </div>
              {fieldErrors.email && (
                <p className="text-[11px] text-[#171717] bg-[#E9542F]/20 border border-[#E9542F] px-2 py-0.5 rounded mt-1 font-semibold">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="login-password" className="block text-xs font-bold text-[#171717]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(email);
                    setForgotStatus(null);
                    setIsForgotOpen(true);
                  }}
                  className="text-[11px] font-bold text-[#E9542F] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-2.5 text-[#525252]" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: undefined });
                  }}
                  placeholder="Enter password"
                  className="w-full pl-9 pr-10 py-2 text-xs border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#FFD92F]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#525252] hover:text-[#171717] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-[11px] text-[#171717] bg-[#E9542F]/20 border border-[#E9542F] px-2 py-0.5 rounded mt-1 font-semibold">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#FFD92F] hover:bg-[#F5CC18] text-[#171717] border-2 border-[#222222] shadow-[2px_2px_0px_#222222] font-black text-xs py-2.5 px-4 rounded-xl transition-all hover:-translate-y-0.5 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isLoading ? 'Signing in...' : 'Login'}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* Evaluator Role Session Access */}
        <div className="bg-[#FFFCF3] rounded-2xl border-2 border-[#222222] p-4 shadow-[3px_3px_0px_#222222]">
          <div className="text-[11px] font-black text-[#525252] uppercase tracking-wide mb-2">
            Quick Role Demo Session
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleDemo('admin')}
              disabled={isLoading}
              className="p-2.5 rounded-xl bg-[#FFF3D6] hover:bg-[#FFD92F] border-2 border-[#222222] text-center cursor-pointer transition-colors"
            >
              <Shield className="w-4 h-4 mx-auto text-[#171717] mb-1" />
              <div className="font-bold text-xs text-[#171717]">Admin</div>
            </button>

            <button
              type="button"
              onClick={() => handleDemo('officer')}
              disabled={isLoading}
              className="p-2.5 rounded-xl bg-[#FFF3D6] hover:bg-[#FFD92F] border-2 border-[#222222] text-center cursor-pointer transition-colors"
            >
              <UserCheck className="w-4 h-4 mx-auto text-[#171717] mb-1" />
              <div className="font-bold text-xs text-[#171717]">Officer</div>
            </button>

            <button
              type="button"
              onClick={() => handleDemo('analyst')}
              disabled={isLoading}
              className="p-2.5 rounded-xl bg-[#FFF3D6] hover:bg-[#FFD92F] border-2 border-[#222222] text-center cursor-pointer transition-colors"
            >
              <BarChart3 className="w-4 h-4 mx-auto text-[#171717] mb-1" />
              <div className="font-bold text-xs text-[#171717]">Analyst</div>
            </button>
          </div>
        </div>

        <div className="text-center">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-xs text-[#525252] hover:text-[#171717] font-bold cursor-pointer"
          >
            ← Back to Home
          </button>
        </div>
      </div>

      <Modal
        isOpen={isForgotOpen}
        onClose={() => setIsForgotOpen(false)}
        title="Password Assistance"
        maxWidth="sm"
      >
        <form onSubmit={handleForgotSubmit} className="space-y-3 text-xs">
          {forgotStatus && (
            <div className="p-3 rounded-lg bg-[#FFF3D6] border border-[#222222] text-[#171717] flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-[#E9542F] shrink-0" />
              <span>{forgotStatus}</span>
            </div>
          )}
          <input
            type="email"
            required
            value={forgotEmail}
            onChange={(e) => setForgotEmail(e.target.value)}
            placeholder="name@govnexa.mp.gov.in"
            className="w-full p-2 border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-[#171717]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsForgotOpen(false)}
              className="px-3 py-1.5 text-[#525252] font-bold cursor-pointer"
            >
              Close
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-[#FFD92F] border-2 border-[#222222] text-[#171717] font-bold rounded-lg cursor-pointer"
            >
              Request Reset
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
