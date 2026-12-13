import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api/authApi';
import logoImg from '../../assets/logo.png';
import {
  Eye,
  EyeOff,
  Shield,
  Users,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Lock,
  User,
  Briefcase,
  KeyRound,
  CheckCircle2
} from 'lucide-react';

export default function Login({ defaultPortal = null }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();

  // Determine initial portal based on props, URL path, or search query
  const searchParams = new URLSearchParams(location.search);
  const portalParam = searchParams.get('portal');

  const getInitialPortal = useCallback(() => {
    if (defaultPortal) return defaultPortal;
    if (location.pathname.includes('/login/admin') || portalParam === 'admin') return 'ADMIN';
    if (location.pathname.includes('/login/staff') || portalParam === 'staff') return 'STAFF';
    return null; // Landing selector
  }, [defaultPortal, location.pathname, portalParam]);

  const [activePortal, setActivePortal] = useState(getInitialPortal);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [designation, setDesignation] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [designationsList, setDesignationsList] = useState([]);
  const [loadingDesignations, setLoadingDesignations] = useState(false);
  const [error, setError] = useState(() => {
    // Show session-expired notice when redirected from expired session
    const reason = new URLSearchParams(window.location.search).get('reason');
    return reason === 'session_expired'
      ? 'Your session has expired. Please sign in again to continue.'
      : '';
  });
  const [loading, setLoading] = useState(false);
  const submittingRef = useRef(false);

  // Sync state if route changes
  useEffect(() => {
    let mounted = true;
    const updated = getInitialPortal();
    Promise.resolve().then(() => {
      if (!mounted) return;
      setActivePortal(updated);
      setError('');
    });
    return () => { mounted = false; };
  }, [getInitialPortal]);

  // Fetch staff designations from backend API
  useEffect(() => {
    let isMounted = true;
    async function loadDesignations() {
      try {
        setLoadingDesignations(true);
        const res = await authApi.getStaffDesignations();
        if (isMounted && res.data?.success) {
          setDesignationsList(res.data.data || []);
        }
      } catch (err) {
        console.warn('Failed to load designations from API, using defaults:', err.message);
        if (isMounted) {
          setDesignationsList([
            { value: 'PRISON_OFFICER', label: 'Prison Officer' },
            { value: 'MEDICAL_OFFICER', label: 'Medical Officer' },
            { value: 'LEGAL_OFFICER', label: 'Legal Officer' },
            { value: 'REHABILITATION_OFFICER', label: 'Rehabilitation Officer' }
          ]);
        }
      } finally {
        if (isMounted) setLoadingDesignations(false);
      }
    }

    loadDesignations();
    return () => { isMounted = false; };
  }, []);

  const handleSelectPortal = (portal) => {
    setActivePortal(portal);
    setError('');
    setPassword('');
    if (portal === 'ADMIN') {
      navigate('/login/admin', { replace: true });
    } else if (portal === 'STAFF') {
      navigate('/login/staff', { replace: true });
    } else {
      navigate('/login', { replace: true });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current || loading) {
      return;
    }
    setError('');

    // Frontend validation before submitting to backend
    if (!username.trim()) {
      setError('Please enter your username or email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    if (activePortal === 'STAFF' && !designation) {
      setError('Please select your assigned staff designation.');
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    try {
      const result = await login(
        username.trim(),
        password,
        activePortal,
        activePortal === 'STAFF' ? designation : null
      );

      if (result.require2FA) {
        if (result.pendingMfaSetup) {
          navigate('/setup-2fa');
        } else {
          navigate('/verify-2fa');
        }
      } else {
        navigate(result.dashboardRoute || '/admin/dashboard');
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Authentication failed. Please verify your credentials.';
      setError(msg);
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7F9] flex flex-col justify-between p-4 sm:p-6 lg:p-8 font-sans">
      {/* Top Government / Institutional Brand Bar */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between py-2 border-b border-[#D9E2E8]/60">
        <div className="flex items-center gap-3">
          <img
            src={logoImg}
            alt="Smart Jail Management System"
            className="h-14 w-auto object-contain flex-shrink-0"
            style={{ maxWidth: '160px' }}
          />
        </div>

        <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-white rounded-full border border-[#D9E2E8] shadow-xs">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="text-xs font-semibold text-[#12304A]">Institutional Security Active</span>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="w-full max-w-5xl mx-auto my-auto py-8">
        
        {/* Landing Portal Selector (Dual Option View) */}
        {!activePortal && (
          <div className="space-y-8 animate-fadeIn">
            {/* Title & Subtitle */}
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase bg-[#12304A]/5 text-[#12304A] border border-[#12304A]/10">
                Official Access Gateway
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#12304A] tracking-tight">
                Centralized Correctional Authentication Portal
              </h2>
              <p className="text-sm sm:text-base text-[#667085] leading-relaxed">
                Secure centralized institutional management platform. Select your authorized portal to authenticate.
              </p>
            </div>

            {/* Two Clearly Separated Portal Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
              
              {/* Card 1: System Administrator */}
              <div className="bg-white rounded-2xl border border-[#D9E2E8] p-7 sm:p-8 shadow-[0_8px_30px_rgba(18,48,74,0.06)] hover:shadow-[0_12px_40px_rgba(18,48,74,0.12)] hover:border-[#12304A]/30 transition-all duration-200 flex flex-col justify-between group">
                <div className="space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#12304A] text-[#6FB8C8] flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                    <Shield size={28} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xl font-bold text-[#12304A]">System Administrator</h3>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#12304A]/10 text-[#12304A]">
                        Tier 1 Access
                      </span>
                    </div>
                    <p className="text-sm text-[#667085] mt-2 leading-relaxed">
                      Authorized access for institutional IT administration, role provisioning, security settings, and centralized correctional oversight.
                    </p>
                  </div>

                  <ul className="space-y-2 pt-2 border-t border-gray-100 text-xs text-[#52606D]">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-[#6FB8C8]" />
                      <span>Full administrative privilege management</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-[#6FB8C8]" />
                      <span>Staff account & MFA policy control</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-[#6FB8C8]" />
                      <span>Institution-wide audit logging & monitoring</span>
                    </li>
                  </ul>
                </div>

                <div className="pt-6 mt-6 border-t border-gray-100">
                  <button
                    onClick={() => handleSelectPortal('ADMIN')}
                    className="w-full py-3 px-4 rounded-xl bg-[#12304A] hover:bg-[#1b4366] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-sm group-hover:shadow"
                  >
                    <span>Administrator Login</span>
                    <ArrowRight size={16} className="text-[#6FB8C8] group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>

              {/* Card 2: Staff Login */}
              <div className="bg-white rounded-2xl border border-[#D9E2E8] p-7 sm:p-8 shadow-[0_8px_30px_rgba(18,48,74,0.06)] hover:shadow-[0_12px_40px_rgba(18,48,74,0.12)] hover:border-[#6FB8C8]/60 transition-all duration-200 flex flex-col justify-between group">
                <div className="space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#6FB8C8]/20 text-[#12304A] flex items-center justify-center shadow-md group-hover:scale-105 transition-transform border border-[#6FB8C8]/40">
                    <Users size={28} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xl font-bold text-[#12304A]">Staff Portal</h3>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#6FB8C8]/20 text-[#12304A]">
                        Departmental
                      </span>
                    </div>
                    <p className="text-sm text-[#667085] mt-2 leading-relaxed">
                      Secure access for authorized correctional personnel across custody operations, legal case tracking, healthcare, and rehabilitation services.
                    </p>
                  </div>

                  <ul className="space-y-2 pt-2 border-t border-gray-100 text-xs text-[#52606D]">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-[#12304A]" />
                      <span>Prison Officers & Inmate Custody</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-[#12304A]" />
                      <span>Medical & Healthcare Personnel</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-[#12304A]" />
                      <span>Legal Officers & Court Affairs</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-[#12304A]" />
                      <span>Rehabilitation & Vocational Specialists</span>
                    </li>
                  </ul>
                </div>

                <div className="pt-6 mt-6 border-t border-gray-100">
                  <button
                    onClick={() => handleSelectPortal('STAFF')}
                    className="w-full py-3 px-4 rounded-xl bg-white hover:bg-gray-50 text-[#12304A] border-2 border-[#12304A] text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-sm group-hover:bg-[#12304A] group-hover:text-white"
                  >
                    <span>Staff Login</span>
                    <ArrowRight size={16} className="text-[#6FB8C8] group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Dedicated Login Form (System Administrator or Staff Portal) */}
        {activePortal && (
          <div className="max-w-[460px] mx-auto animate-fadeIn">
            {/* Back button */}
            <div className="mb-4">
              <button
                type="button"
                onClick={() => handleSelectPortal(null)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#12304A] hover:text-[#1b4366] transition-colors py-1 px-2.5 rounded-lg hover:bg-white/80"
              >
                <ArrowLeft size={14} />
                <span>Return to Portal Selection</span>
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-[#D9E2E8] p-7 sm:p-9 shadow-[0_12px_40px_rgba(18,48,74,0.08)]">
              
              {/* Form Portal Header */}
              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#12304A] text-[#6FB8C8] mb-3 shadow-md">
                  {activePortal === 'ADMIN' ? <Shield size={28} /> : <Users size={28} />}
                </div>
                <h2 className="text-xl font-bold text-[#12304A] tracking-tight">
                  {activePortal === 'ADMIN' ? 'System Administrator Login' : 'Staff Portal Login'}
                </h2>
                <p className="text-xs text-[#667085] mt-1 max-w-xs mx-auto">
                  {activePortal === 'ADMIN'
                    ? 'Authorized access for administrative control and security monitoring.'
                    : 'Select your assigned designation and enter your official credentials.'}
                </p>

                {/* Sub-toggle to quickly switch between Admin and Staff */}
                <div className="flex rounded-xl bg-[#F4F7F9] p-1 mt-4 border border-[#D9E2E8]/80 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => handleSelectPortal('ADMIN')}
                    className={`flex-1 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                      activePortal === 'ADMIN'
                        ? 'bg-white text-[#12304A] shadow-xs font-bold'
                        : 'text-[#667085] hover:text-[#12304A]'
                    }`}
                  >
                    <Shield size={13} />
                    <span>Administrator</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectPortal('STAFF')}
                    className={`flex-1 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                      activePortal === 'STAFF'
                        ? 'bg-white text-[#12304A] shadow-xs font-bold'
                        : 'text-[#667085] hover:text-[#12304A]'
                    }`}
                  >
                    <Users size={13} />
                    <span>Staff Portal</span>
                  </button>
                </div>
              </div>

              {/* Error Alert Box */}
              {error && (
                <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-5 text-xs shadow-xs animate-fadeIn">
                  <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                  <span className="leading-relaxed font-medium">{error}</span>
                </div>
              )}

              {/* Login Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                
                {/* Field 1: Username or Email */}
                <div>
                  <label className="block text-xs font-bold text-[#12304A] uppercase tracking-wider mb-1.5">
                    {activePortal === 'ADMIN' ? 'Administrator Username or Email' : 'Staff Username or Email'}
                  </label>
                  <div className="relative">
                    <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      id="login-username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2.5 border border-[#D9E2E8] rounded-xl bg-[#FAFCFD] text-[#1F2933] text-sm focus:border-[#6FB8C8] focus:ring-2 focus:ring-[#6FB8C8]/20 transition-all focus:outline-none"
                      placeholder={activePortal === 'ADMIN' ? 'admin@prisons.gov.lk or username' : 'officer@prisons.gov.lk or username'}
                      required
                      autoFocus
                      autoComplete="username"
                    />
                  </div>
                </div>

                {/* Field 2: Staff Designation Dropdown (Only for Staff Portal) */}
                {activePortal === 'STAFF' && (
                  <div>
                    <label className="block text-xs font-bold text-[#12304A] uppercase tracking-wider mb-1.5">
                      Assigned Staff Designation
                    </label>
                    <div className="relative">
                      <Briefcase size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                      <select
                        id="staff-designation"
                        value={designation}
                        onChange={(e) => setDesignation(e.target.value)}
                        required
                        disabled={loadingDesignations}
                        className="w-full pl-10 pr-8 py-2.5 border border-[#D9E2E8] rounded-xl bg-[#FAFCFD] text-[#1F2933] text-sm focus:border-[#6FB8C8] focus:ring-2 focus:ring-[#6FB8C8]/20 transition-all focus:outline-none appearance-none"
                      >
                        <option value="">-- Select Assigned Designation --</option>
                        {designationsList.map((d) => (
                          <option key={d.value} value={d.value}>
                            {d.label} ({d.value})
                          </option>
                        ))}
                      </select>
                      <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 text-xs">
                        ▼
                      </div>
                    </div>
                    <p className="text-[11px] text-[#667085] mt-1">
                      Role authorization is strictly validated against database records.
                    </p>
                  </div>
                )}

                {/* Field 3: Password with Show/Hide toggle */}
                <div>
                  <label className="block text-xs font-bold text-[#12304A] uppercase tracking-wider mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 border border-[#D9E2E8] rounded-xl bg-[#FAFCFD] text-[#1F2933] text-sm focus:border-[#6FB8C8] focus:ring-2 focus:ring-[#6FB8C8]/20 transition-all focus:outline-none"
                      placeholder="Enter your institutional password"
                      required
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#12304A] transition-colors focus:outline-none"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {/* Remember Me (Admin) & Forgot Password */}
                <div className="flex items-center justify-between text-xs pt-1">
                  {activePortal === 'ADMIN' ? (
                    <label className="flex items-center gap-2 cursor-pointer text-[#52606D]">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border-[#D9E2E8] text-[#12304A] focus:ring-[#6FB8C8]"
                      />
                      <span>Remember session</span>
                    </label>
                  ) : (
                    <div></div>
                  )}

                  <Link
                    to="/forgot-password"
                    className="font-semibold text-[#1E5A7A] hover:text-[#12304A] hover:underline transition-colors ml-auto"
                  >
                    Forgot Password?
                  </Link>
                </div>

                {/* Submit Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#12304A] hover:bg-[#1b4366] text-white text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <span className="inline-flex items-center gap-2">
                        <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                        </svg>
                        <span>Authenticating...</span>
                      </span>
                    ) : (
                      <>
                        <KeyRound size={16} className="text-[#6FB8C8]" />
                        <span>
                          {activePortal === 'ADMIN' ? 'Sign In as Administrator' : 'Sign In to Staff Portal'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Security Directive Notice */}
              <div className="mt-6 pt-4 border-t border-gray-100 text-[11px] text-[#667085] text-center space-y-1">
                <p className="flex items-center justify-center gap-1 font-semibold text-[#12304A]">
                  <Shield size={12} className="text-[#6FB8C8]" />
                  Two-Factor Authentication Protected
                </p>
                <p>
                  Google Authenticator (TOTP) verification is enforced following credential validation.
                </p>
              </div>

            </div>
          </div>
        )}

      </main>

      {/* Professional Institutional Footer */}
      <footer className="w-full max-w-5xl mx-auto py-4 border-t border-[#D9E2E8]/60 text-center text-xs text-[#667085] space-y-1">
        <p className="font-semibold text-[#12304A]">
          Authorized Personnel Only | Smart Jail Management System (JMS)
        </p>
        <p className="text-[11px] text-[#8492A6]">
          Protected under Official Correctional Security Directives &copy; {new Date().getFullYear()} Department of Prisons. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
