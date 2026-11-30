import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, UserCheck, BarChart3, Lock, Mail, ArrowRight, AlertCircle } from 'lucide-react';
import { Role } from '../types';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, demoLogin, isLoading } = useAuth();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Invalid email or password. Please try again.');
    }
  };

  const handleDemo = async (role: Role) => {
    setError(null);
    try {
      await demoLogin(role);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Demo login failed.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F3FF] flex flex-col justify-center py-12 px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#3730A3] flex items-center justify-center text-white font-black text-2xl mx-auto shadow-md">
          G
        </div>
        <h2 className="mt-4 text-2xl font-black text-[#17243A] tracking-tight">
          Sign In to GOVNEXA
        </h2>
        <p className="mt-1 text-xs text-[#7B8798]">
          Predictive Grievance Intelligence Platform • Madhya Pradesh
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        {/* Hackathon Evaluator Quick Access Box */}
        <div className="bg-[#EEF2FF] border border-[#C7D2FE] rounded-2xl p-5 mb-6 shadow-xs">
          <div className="flex items-center gap-2 mb-2 text-[#3730A3] font-bold text-xs">
            <Shield className="w-4 h-4 text-[#4568F5]" />
            HACKATHON EVALUATOR ONE-CLICK ACCESS
          </div>
          <p className="text-[11px] text-[#475569] mb-3">
            Select a role to explore GOVNEXA with pre-configured permissions:
          </p>

          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => handleDemo('admin')}
              disabled={isLoading}
              className="bg-white hover:bg-[#F8FAFC] border border-[#C7D2FE] hover:border-[#3730A3] p-2.5 rounded-xl text-center transition-all group shadow-xs cursor-pointer"
            >
              <Shield className="w-4 h-4 mx-auto text-[#3730A3] mb-1 group-hover:scale-110 transition-transform" />
              <div className="font-bold text-xs text-[#17243A]">Admin</div>
              <div className="text-[9px] text-[#7B8798]">Full Control</div>
            </button>

            <button
              onClick={() => handleDemo('officer')}
              disabled={isLoading}
              className="bg-white hover:bg-[#F8FAFC] border border-[#C7D2FE] hover:border-[#3730A3] p-2.5 rounded-xl text-center transition-all group shadow-xs cursor-pointer"
            >
              <UserCheck className="w-4 h-4 mx-auto text-[#13B8A6] mb-1 group-hover:scale-110 transition-transform" />
              <div className="font-bold text-xs text-[#17243A]">Officer</div>
              <div className="text-[9px] text-[#7B8798]">Interventions</div>
            </button>

            <button
              onClick={() => handleDemo('analyst')}
              disabled={isLoading}
              className="bg-white hover:bg-[#F8FAFC] border border-[#C7D2FE] hover:border-[#3730A3] p-2.5 rounded-xl text-center transition-all group shadow-xs cursor-pointer"
            >
              <BarChart3 className="w-4 h-4 mx-auto text-[#4568F5] mb-1 group-hover:scale-110 transition-transform" />
              <div className="font-bold text-xs text-[#17243A]">Analyst</div>
              <div className="text-[9px] text-[#7B8798]">AI & Reports</div>
            </button>
          </div>
        </div>

        {/* Standard Login Form */}
        <div className="bg-white py-8 px-6 shadow-sm rounded-2xl border border-[#E5E7F0] sm:px-8">
          {error && (
            <div className="mb-4 p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-xl flex items-center gap-2 text-xs text-[#991B1B]">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#F06449]" />
              <span>{error}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-bold text-[#17243A] mb-1">
                Official Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#94A3B8]">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@govnexa.mp.gov.in"
                  className="block w-full pl-9 pr-3 py-2 text-xs border border-[#E5E7F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3730A3] focus:border-transparent bg-[#F8FAFC]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#17243A] mb-1">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#94A3B8]">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full pl-9 pr-3 py-2 text-xs border border-[#E5E7F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3730A3] focus:border-transparent bg-[#F8FAFC]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#3730A3] hover:bg-[#2E2888] text-white font-bold text-xs py-2.5 px-4 rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 mt-2 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? 'Authenticating...' : 'Sign In with Credentials'}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-[#E5E7F0] text-center">
            <button
              onClick={() => navigate('/')}
              className="text-xs text-[#7B8798] hover:text-[#3730A3] font-medium"
            >
              ← Return to Landing Page
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
