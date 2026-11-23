import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../../api/authApi';
import { ensureCsrfToken } from '../../api/axiosClient';
import { Mail, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [csrfReady, setCsrfReady] = useState(false);

  useEffect(() => {
    // Pre-fetch fresh CSRF token and verify server session state
    let isMounted = true;
    ensureCsrfToken(true)
      .then(() => {
        if (isMounted) setCsrfReady(true);
      })
      .catch(() => {
        if (isMounted) setCsrfReady(true);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;

    setError('');
    setLoading(true);

    try {
      await authApi.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(err.message || 'Unable to process your request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="min-h-screen bg-[#F4F7F9] flex items-center justify-center p-4">
        <div className="w-full max-w-[460px]">
          <div className="bg-white rounded-2xl border border-[#D9E2E8] p-8 shadow-[0_10px_40px_rgba(18,48,74,0.08)] text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-emerald-600 mb-4 shadow-sm">
              <CheckCircle2 size={26} className="text-white" />
            </div>
            <h1 className="text-xl font-bold text-[#12304A]">Check Your Inbox</h1>
            <div className="mt-3 text-sm text-[#475569] leading-relaxed bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
              If an account exists with this email address, you will receive a password reset link shortly.
            </div>
            <p className="text-xs text-[#64748B] mt-4">
              The reset link will expire in <strong>15 minutes</strong>. If you do not see the email, please check your spam folder.
            </p>

            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 mt-6 w-full py-2.5 bg-[#12304A] text-white rounded-lg font-semibold text-sm hover:bg-[#1E5A7A] transition-colors"
            >
              <ArrowLeft size={16} />
              Return to Login
            </Link>
          </div>
          <p className="text-center text-xs text-[#667085] mt-6">
            Department of Prisons, Sri Lanka &mdash; Secure Access Portal
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7F9] flex items-center justify-center p-4">
      <div className="w-full max-w-[440px]">
        <div className="bg-white rounded-2xl border border-[#D9E2E8] p-8 shadow-[0_10px_40px_rgba(18,48,74,0.08)]">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-[#12304A] mb-3 shadow-sm">
              <Mail size={24} className="text-[#6FB8C8]" />
            </div>
            <h1 className="text-xl font-bold text-[#12304A] tracking-tight">Forgot Password</h1>
            <p className="text-sm text-[#667085] mt-1">Enter your registered email address</p>
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 text-sm">
              <AlertCircle size={16} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-6">
              <label htmlFor="reset-email" className="block text-sm font-semibold text-[#12304A] mb-1.5">
                Registered Email Address
              </label>
              <div className="relative">
                <input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#D9E2E8] rounded-lg bg-[#FAFCFD] text-[#1F2933] text-sm focus:border-[#6FB8C8] focus:ring-2 focus:ring-[#6FB8C8]/20 transition-all"
                  placeholder="e.g. officer@jail.gov.lk or name@gmail.com"
                  required
                  autoFocus
                  autoComplete="email"
                />
              </div>
              <p className="text-xs text-[#64748B] mt-2">
                We will send a one-time secure password reset link valid for 15 minutes.
              </p>
            </div>

            <button
              id="submit-forgot-password"
              type="submit"
              disabled={loading || !email.trim() || !csrfReady}
              className="w-full py-2.5 bg-[#12304A] text-white rounded-lg font-semibold text-sm hover:bg-[#1E5A7A] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : !csrfReady ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Preparing...</span>
                </div>
              ) : (
                'Send Reset Link'
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#E2E8F0] text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm text-[#1E5A7A] font-medium hover:text-[#12304A] hover:underline transition-colors"
            >
              <ArrowLeft size={15} />
              Back to Sign In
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
