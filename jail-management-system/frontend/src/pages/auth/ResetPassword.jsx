import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/authApi';
import { ensureCsrfToken } from '../../api/axiosClient';
import { KeyRound, Eye, EyeOff, AlertCircle, CheckCircle2, Check, X, ArrowLeft, ShieldAlert } from 'lucide-react';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  // Token validation state
  const [isValidatingToken, setIsValidatingToken] = useState(true);
  const [tokenError, setTokenError] = useState('');
  const [tokenInfo, setTokenInfo] = useState(null);

  useEffect(() => {
    // Ensure CSRF token is primed
    ensureCsrfToken().catch(() => {});

    // Validate the token upon page arrival
    if (!token) {
      setTokenError('No password reset token provided. Please request a new link.');
      setIsValidatingToken(false);
      return;
    }

    let isMounted = true;
    authApi.validateResetToken(token)
      .then((res) => {
        if (!isMounted) return;
        if (res.data?.valid) {
          setTokenInfo(res.data);
        } else {
          setTokenError(res.data?.error || 'Invalid or expired password reset link.');
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setTokenError(err.message || 'This password reset link is invalid or has expired.');
      })
      .finally(() => {
        if (isMounted) setIsValidatingToken(false);
      });

    return () => {
      isMounted = false;
    };
  }, [token]);

  // Password requirement checks
  const rules = useMemo(() => ({
    length: password.length >= 12,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[@$!%*?&#^~_\-+=\[\]{}|:;,.]/.test(password),
    match: Boolean(password && confirmPassword && password === confirmPassword)
  }), [password, confirmPassword]);

  // Strength score: 0 to 4
  const strengthScore = useMemo(() => {
    let score = 0;
    if (rules.length) score++;
    if (rules.uppercase && rules.lowercase) score++;
    if (rules.number) score++;
    if (rules.special) score++;
    return score;
  }, [rules]);

  const strengthMeta = useMemo(() => {
    switch (strengthScore) {
      case 1:
        return { label: 'Weak', color: 'bg-red-500', width: 'w-1/4', textColor: 'text-red-600' };
      case 2:
        return { label: 'Fair', color: 'bg-amber-500', width: 'w-2/4', textColor: 'text-amber-600' };
      case 3:
        return { label: 'Good', color: 'bg-blue-500', width: 'w-3/4', textColor: 'text-blue-600' };
      case 4:
        return { label: 'Strong', color: 'bg-emerald-600', width: 'w-full', textColor: 'text-emerald-600' };
      default:
        return { label: 'Too Short', color: 'bg-slate-300', width: 'w-0', textColor: 'text-slate-400' };
    }
  }, [strengthScore]);

  const isFormValid =
    rules.length &&
    rules.uppercase &&
    rules.lowercase &&
    rules.number &&
    rules.special &&
    rules.match;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!rules.length) {
      setError('Password must be at least 12 characters long.');
      return;
    }
    if (!rules.uppercase || !rules.lowercase || !rules.number || !rules.special) {
      setError('Password must contain uppercase, lowercase, number, and special character.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const { data } = await authApi.resetPassword(token, password, confirmPassword);
      if (data.success) {
        setSuccess(true);
      }
    } catch (err) {
      setError(err.message || 'Failed to reset password. The link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  // State 1: Token verification spinner
  if (isValidatingToken) {
    return (
      <div className="min-h-screen bg-[#F4F7F9] flex items-center justify-center p-4">
        <div className="w-full max-w-[420px] bg-white rounded-2xl border border-[#D9E2E8] p-10 text-center shadow-[0_10px_40px_rgba(18,48,74,0.08)]">
          <div className="w-12 h-12 border-4 border-[#12304A]/20 border-t-[#12304A] rounded-full animate-spin mx-auto mb-4" />
          <h2 className="text-lg font-bold text-[#12304A]">Verifying Security Token</h2>
          <p className="text-sm text-[#667085] mt-1">Validating your password reset request...</p>
        </div>
      </div>
    );
  }

  // State 2: Invalid or expired token
  if (tokenError) {
    return (
      <div className="min-h-screen bg-[#F4F7F9] flex items-center justify-center p-4">
        <div className="w-full max-w-[460px]">
          <div className="bg-white rounded-2xl border border-[#D9E2E8] p-8 shadow-[0_10px_40px_rgba(18,48,74,0.08)] text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-red-100 text-red-600 mb-4">
              <ShieldAlert size={28} />
            </div>
            <h1 className="text-xl font-bold text-[#12304A]">Invalid or Expired Link</h1>
            <p className="text-sm text-[#64748B] mt-2 leading-relaxed">
              {tokenError}
            </p>
            <div className="mt-6 space-y-3">
              <Link
                to="/forgot-password"
                className="w-full py-2.5 bg-[#12304A] text-white rounded-lg font-semibold text-sm hover:bg-[#1E5A7A] transition-colors inline-block"
              >
                Request a New Reset Link
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-sm text-[#1E5A7A] hover:underline"
              >
                <ArrowLeft size={14} />
                Return to Login
              </Link>
            </div>
          </div>
          <p className="text-center text-xs text-[#667085] mt-6">
            Department of Prisons, Sri Lanka &mdash; Secure Access Portal
          </p>
        </div>
      </div>
    );
  }

  // State 3: Reset success
  if (success) {
    return (
      <div className="min-h-screen bg-[#F4F7F9] flex items-center justify-center p-4">
        <div className="w-full max-w-[440px]">
          <div className="bg-white rounded-2xl border border-[#D9E2E8] p-8 shadow-[0_10px_40px_rgba(18,48,74,0.08)] text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-emerald-600 text-white mb-4 shadow-sm">
              <CheckCircle2 size={26} />
            </div>
            <h1 className="text-xl font-bold text-[#12304A]">Password Reset Complete</h1>
            <div className="mt-3 text-sm text-[#334155] leading-relaxed bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
              Your password has been successfully reset. You can now log in using your new password.
            </div>
            <button
              onClick={() => navigate('/login')}
              className="mt-6 w-full py-2.5 bg-[#12304A] text-white rounded-lg font-semibold text-sm hover:bg-[#1E5A7A] transition-colors shadow-sm"
            >
              Sign In with New Password
            </button>
          </div>
          <p className="text-center text-xs text-[#667085] mt-6">
            Department of Prisons, Sri Lanka &mdash; Secure Access Portal
          </p>
        </div>
      </div>
    );
  }

  // State 4: Reset password form
  return (
    <div className="min-h-screen bg-[#F4F7F9] flex items-center justify-center p-4">
      <div className="w-full max-w-[460px]">
        <div className="bg-white rounded-2xl border border-[#D9E2E8] p-8 shadow-[0_10px_40px_rgba(18,48,74,0.08)]">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-[#12304A] mb-3 shadow-sm">
              <KeyRound size={24} className="text-[#6FB8C8]" />
            </div>
            <h1 className="text-xl font-bold text-[#12304A] tracking-tight">Create New Password</h1>
            <p className="text-sm text-[#667085] mt-1">
              {tokenInfo?.username ? (
                <>Resetting password for account: <strong className="text-[#12304A]">{tokenInfo.username}</strong></>
              ) : (
                'Choose a strong, compliant password for your account'
              )}
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-5 text-sm">
              <AlertCircle size={16} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* New Password Field */}
            <div className="mb-4">
              <label htmlFor="reset-new-password" className="block text-sm font-semibold text-[#12304A] mb-1.5">
                New Password
              </label>
              <div className="relative">
                <input
                  id="reset-new-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-10 border border-[#D9E2E8] rounded-lg bg-[#FAFCFD] text-[#1F2933] text-sm focus:border-[#6FB8C8] focus:ring-2 focus:ring-[#6FB8C8]/20 transition-all"
                  placeholder="Enter at least 12 characters"
                  required
                  autoFocus
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#12304A] transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {/* Visual Strength Meter */}
              {password && (
                <div className="mt-2.5">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-[#64748B]">Strength:</span>
                    <span className={`font-semibold ${strengthMeta.textColor}`}>{strengthMeta.label}</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#E2E8F0] rounded-full overflow-hidden">
                    <div className={`h-full transition-all duration-300 ${strengthMeta.color} ${strengthMeta.width}`} />
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password Field */}
            <div className="mb-5">
              <label htmlFor="reset-confirm-password" className="block text-sm font-semibold text-[#12304A] mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  id="reset-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-10 border border-[#D9E2E8] rounded-lg bg-[#FAFCFD] text-[#1F2933] text-sm focus:border-[#6FB8C8] focus:ring-2 focus:ring-[#6FB8C8]/20 transition-all"
                  placeholder="Re-enter your new password"
                  required
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#12304A] transition-colors"
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Institutional Security Checklist */}
            <div className="mb-6 p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-xs space-y-2">
              <p className="font-semibold text-[#12304A] mb-1 uppercase tracking-wide text-[11px]">
                Password Requirements
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <RequirementItem met={rules.length} text="Minimum 12 characters" />
                <RequirementItem met={rules.uppercase} text="One uppercase letter (A-Z)" />
                <RequirementItem met={rules.lowercase} text="One lowercase letter (a-z)" />
                <RequirementItem met={rules.number} text="One numeric digit (0-9)" />
                <RequirementItem met={rules.special} text="One special character" />
                <RequirementItem met={rules.match} text="Passwords must match" />
              </div>
            </div>

            <button
              id="submit-reset-password"
              type="submit"
              disabled={loading || !isFormValid}
              className="w-full py-2.5 bg-[#12304A] text-white rounded-lg font-semibold text-sm hover:bg-[#1E5A7A] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Reset Password'
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#E2E8F0] text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm text-[#1E5A7A] font-medium hover:text-[#12304A] hover:underline transition-colors"
            >
              <ArrowLeft size={15} />
              Cancel and Return to Sign In
            </Link>
          </div>
        </div>

        <p className="text-center text-xs text-[#667085] mt-6">
          Department of Prisons, Sri Lanka &mdash; Secure Access Portal
        </p>
      </div>
    </div>
  );
}

function RequirementItem({ met, text }) {
  return (
    <div className={`flex items-center gap-1.5 transition-colors ${met ? 'text-emerald-700' : 'text-[#64748B]'}`}>
      {met ? (
        <Check size={13} className="text-emerald-600 flex-shrink-0" />
      ) : (
        <X size={13} className="text-slate-400 flex-shrink-0" />
      )}
      <span>{text}</span>
    </div>
  );
}
