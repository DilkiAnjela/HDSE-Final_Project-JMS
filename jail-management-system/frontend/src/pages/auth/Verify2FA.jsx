import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ShieldCheck, AlertCircle } from 'lucide-react';

export default function Verify2FA() {
  const [code, setCode] = useState('');
  const [useRecovery, setUseRecovery] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const submittingRef = useRef(false);
  const { verifyMfa, mfaChallenge, checkChallengeStatus } = useAuth();
  const [checkingChallenge, setCheckingChallenge] = useState(!mfaChallenge);
  const navigate = useNavigate();

  useEffect(() => {
    async function verifyChallenge() {
      let activeChallenge = mfaChallenge;
      if (!activeChallenge) {
        if (checkChallengeStatus) {
          const res = await checkChallengeStatus();
          if (res?.hasChallenge) {
            activeChallenge = res;
          }
        }
      }

      if (!activeChallenge) {
        navigate('/login', { replace: true });
        return;
      }

      if (activeChallenge.pendingMfaSetup) {
        navigate('/setup-2fa', { replace: true });
        return;
      }

      setCheckingChallenge(false);
    }

    verifyChallenge();
  }, [mfaChallenge, checkChallengeStatus, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current || loading) return;
    submittingRef.current = true;
    setError('');
    setLoading(true);
    try {
      const result = await verifyMfa(code.trim(), useRecovery);
      if (result.success && result.dashboardRoute) {
        navigate(result.dashboardRoute, { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Verification failed.');
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  if (checkingChallenge) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#F4F7F9] flex items-center justify-center p-4">
      <div className="w-full max-w-[420px]">
        <div className="bg-white rounded-2xl border border-[#D9E2E8] p-8 shadow-[0_10px_40px_rgba(18,48,74,0.08)]">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-[#12304A] mb-4">
              <ShieldCheck size={24} className="text-[#6FB8C8]" />
            </div>
            <h1 className="text-xl font-bold text-[#12304A]">Two-Factor Authentication</h1>
            <p className="text-sm text-[#667085] mt-1">
              {useRecovery
                ? 'Enter one of your single-use recovery codes'
                : 'Enter the 6-digit code from Google Authenticator'}
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 text-sm">
              <AlertCircle size={16} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-6">
              <label className="block text-sm font-semibold text-[#12304A] mb-1.5">
                {useRecovery ? 'Recovery Code' : 'Verification Code'}
              </label>
              <input
                id="mfa-code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3.5 py-3 border border-[#D9E2E8] rounded-lg bg-[#FAFCFD] text-center text-lg font-mono tracking-[0.3em] text-[#12304A] focus:border-[#6FB8C8] focus:ring-2 focus:ring-[#6FB8C8]/20 transition-all"
                placeholder={useRecovery ? 'XXXX-XXXX' : '000000'}
                maxLength={useRecovery ? 9 : 6}
                autoFocus
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading || !code.trim()}
              className="w-full py-2.5 bg-[#12304A] text-white rounded-lg font-semibold text-sm hover:bg-[#1E5A7A] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Verify & Sign In'
              )}
            </button>
          </form>

          <div className="mt-5 text-center">
            <button
              onClick={() => { setUseRecovery(!useRecovery); setCode(''); setError(''); }}
              className="text-sm text-[#1E5A7A] hover:underline"
            >
              {useRecovery ? 'Use authenticator code instead' : 'Use a recovery code'}
            </button>
          </div>

          <button
            onClick={() => navigate('/login')}
            className="block w-full text-center mt-3 text-sm text-[#667085] hover:text-[#12304A] transition-colors"
          >
            Cancel and return to login
          </button>
        </div>
      </div>
    </div>
  );
}
