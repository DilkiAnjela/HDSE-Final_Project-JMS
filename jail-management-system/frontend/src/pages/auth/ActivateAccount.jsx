import { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../../api/authApi';
import { useAuth } from '../../context/AuthContext';
import { Eye, EyeOff, KeyRound, AlertCircle, CheckCircle2, Check, X } from 'lucide-react';

// Must match backend PASSWORD_POLICY (12 chars minimum)
const MIN_LENGTH = 12;
const SPECIAL_CHARS = /[@$!%*?&#^~_\-+=[\]{}|:;,.]/;

export default function ActivateAccount() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const { setMfaChallenge } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(() => (!token ? 'No activation token found. Please use the link from your activation email.' : ''));
  const [loading, setLoading] = useState(false);

  // Password requirement checks (matches backend Zod schema)
  const rules = useMemo(() => ({
    length: password.length >= MIN_LENGTH,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: SPECIAL_CHARS.test(password),
    match: Boolean(password && confirmPassword && password === confirmPassword)
  }), [password, confirmPassword]);

  // Strength score 0-5
  const strength = [rules.length, rules.uppercase, rules.lowercase, rules.number, rules.special].filter(Boolean).length;
  const strengthLabels = ['', 'Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
  const strengthColors = ['', 'bg-red-400', 'bg-orange-400', 'bg-yellow-400', 'bg-blue-400', 'bg-emerald-500'];

  const isFormValid = rules.length && rules.uppercase && rules.lowercase && rules.number && rules.special && rules.match;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!rules.length) { setError(`Password must be at least ${MIN_LENGTH} characters long.`); return; }
    if (!rules.uppercase || !rules.lowercase) { setError('Password must include both uppercase and lowercase letters.'); return; }
    if (!rules.number) { setError('Password must include at least one number.'); return; }
    if (!rules.special) { setError('Password must include at least one special character (@$!%*?&#^~_-+=[]{}|:;,.).'); return; }
    if (!rules.match) { setError('Passwords do not match.'); return; }

    setLoading(true);
    try {
      const { data } = await authApi.activateAccount(token, password, confirmPassword);
      if (data.success) {
        if (setMfaChallenge) {
          setMfaChallenge({
            username: data.user?.username,
            role: data.user?.role,
            fullName: data.user?.fullName,
            pendingMfaSetup: true
          });
        }
        navigate('/setup-2fa', { replace: true });
      }
    } catch (err) {
      // Extract cleanest possible message from API error response
      const msg = err.message || 'Failed to activate account. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7F9] flex items-center justify-center p-4">
      <div className="w-full max-w-[440px]">
        <div className="bg-white rounded-2xl border border-[#D9E2E8] p-8 shadow-[0_10px_40px_rgba(18,48,74,0.08)]">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-[#12304A] mb-4">
              <KeyRound size={24} className="text-[#6FB8C8]" />
            </div>
            <h1 className="text-xl font-bold text-[#12304A]">Create Your Password</h1>
            <p className="text-sm text-[#667085] mt-1">Set a strong password for your account</p>
          </div>

          {error && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 text-sm">
              <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-5">
              <label className="block text-sm font-semibold text-[#12304A] mb-1.5">New Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-10 border border-[#D9E2E8] rounded-lg bg-[#FAFCFD] text-sm focus:border-[#6FB8C8] focus:ring-2 focus:ring-[#6FB8C8]/20 transition-all"
                  placeholder="Min 12 chars, upper, lower, number, special"
                  required
                  autoFocus
                  autoComplete="new-password"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#12304A]">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {password && (
                <div className="mt-2">
                  <div className="flex gap-1 mb-1">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= strength ? strengthColors[strength] : 'bg-gray-200'}`} />
                    ))}
                  </div>
                  <p className="text-xs text-[#667085]">Strength: {strengthLabels[strength]}</p>
                </div>
              )}
            </div>

            <div className="mb-5">
              <label className="block text-sm font-semibold text-[#12304A] mb-1.5">Confirm Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#D9E2E8] rounded-lg bg-[#FAFCFD] text-sm focus:border-[#6FB8C8] focus:ring-2 focus:ring-[#6FB8C8]/20 transition-all"
                placeholder="Re-enter your password"
                required
                autoComplete="new-password"
              />
              {confirmPassword && password !== confirmPassword && (
                <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
              )}
              {confirmPassword && password === confirmPassword && (
                <p className="flex items-center gap-1 text-xs text-emerald-600 mt-1">
                  <CheckCircle2 size={12} /> Passwords match
                </p>
              )}
            </div>

            {/* Requirements checklist — matches backend policy exactly */}
            <div className="bg-[#F4F7F9] rounded-lg p-3 mb-6 text-xs text-[#667085] space-y-1.5">
              <p className="font-semibold text-[#12304A]">Password Requirements:</p>
              {[
                { met: rules.length,    text: `Minimum ${MIN_LENGTH} characters` },
                { met: rules.uppercase, text: 'At least one uppercase letter' },
                { met: rules.lowercase, text: 'At least one lowercase letter' },
                { met: rules.number,    text: 'At least one number' },
                { met: rules.special,   text: 'At least one special character' },
              ].map(({ met, text }) => (
                <p key={text} className={`flex items-center gap-1.5 transition-colors ${met ? 'text-emerald-600' : ''}`}>
                  {met
                    ? <Check size={12} className="text-emerald-600 flex-shrink-0" />
                    : <X size={12} className="text-slate-400 flex-shrink-0" />}
                  {text}
                </p>
              ))}
            </div>

            <button
              type="submit"
              disabled={loading || !isFormValid || !token}
              className="w-full py-2.5 bg-[#12304A] text-white rounded-lg font-semibold text-sm hover:bg-[#1E5A7A] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Continue to 2FA Setup'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
