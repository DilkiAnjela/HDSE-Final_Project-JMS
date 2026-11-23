import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../../api/authApi';
import { useAuth } from '../../context/AuthContext';
import { Smartphone, AlertCircle, Copy, CheckCircle2 } from 'lucide-react';

export default function Setup2FA() {
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [setupLoading, setSetupLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const { mfaChallenge, checkChallengeStatus } = useAuth();
  const navigate = useNavigate();

  const fetchSetup = useCallback(async () => {
    try {
      const { data } = await authApi.setupMfa();
      if (data.success) {
        setQrCodeUrl(data.data.qrCodeUrl);
        setSecret(data.data.secret);
      }
    } catch (err) {
      setError(err.message || 'Failed to generate QR code. Please try again.');
    } finally {
      setSetupLoading(false);
    }
  }, []);

  useEffect(() => {
    async function initSetup() {
      let activeChallenge = mfaChallenge;
      if (!activeChallenge || !activeChallenge.pendingMfaSetup) {
        if (checkChallengeStatus) {
          const res = await checkChallengeStatus();
          if (res?.hasChallenge && res.pendingMfaSetup) {
            activeChallenge = res;
          }
        }
      }

      if (!activeChallenge || !activeChallenge.pendingMfaSetup) {
        navigate('/login', { replace: true });
        return;
      }

      fetchSetup();
    }

    initSetup();
  }, [mfaChallenge, checkChallengeStatus, navigate, fetchSetup]);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await authApi.verifyMfaSetup(code.trim());
      if (data.success && data.recoveryCodes) {
        setRecoveryCodes(data.recoveryCodes);
      }
    } catch (err) {
      setError(err.message || 'Invalid code. Please check Google Authenticator and try again.');
    } finally {
      setLoading(false);
    }
  };

  const copyRecoveryCodes = () => {
    navigator.clipboard.writeText(recoveryCodes.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Recovery codes screen
  if (recoveryCodes) {
    return (
      <div className="min-h-screen bg-[#F4F7F9] flex items-center justify-center p-4">
        <div className="w-full max-w-[480px]">
          <div className="bg-white rounded-2xl border border-[#D9E2E8] p-8 shadow-[0_10px_40px_rgba(18,48,74,0.08)]">
            <div className="text-center mb-6">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-emerald-600 mb-4">
                <CheckCircle2 size={24} className="text-white" />
              </div>
              <h1 className="text-xl font-bold text-[#12304A]">Account Activated!</h1>
              <p className="text-sm text-[#667085] mt-1">Save your emergency recovery codes securely</p>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-5 text-sm text-amber-800">
              <strong>Important:</strong> These codes are shown only once. Each code is single-use. Store them safely.
            </div>

            <div className="bg-[#F4F7F9] rounded-lg p-4 mb-5 grid grid-cols-2 gap-2">
              {recoveryCodes.map((rc, i) => (
                <div key={i} className="font-mono text-sm text-[#12304A] bg-white px-3 py-1.5 rounded border border-[#D9E2E8] text-center">
                  {rc}
                </div>
              ))}
            </div>

            <button onClick={copyRecoveryCodes} className="w-full py-2 bg-gray-100 text-[#12304A] rounded-lg font-medium text-sm hover:bg-gray-200 flex items-center justify-center gap-2 transition-colors mb-4">
              {copied ? <><CheckCircle2 size={16} className="text-emerald-600" /> Copied!</> : <><Copy size={16} /> Copy Recovery Codes</>}
            </button>

            <button
              onClick={() => navigate('/login', { replace: true })}
              className="w-full py-2.5 bg-[#12304A] text-white rounded-lg font-semibold text-sm hover:bg-[#1E5A7A] transition-colors"
            >
              Continue to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7F9] flex items-center justify-center p-4">
      <div className="w-full max-w-[440px]">
        <div className="bg-white rounded-2xl border border-[#D9E2E8] p-8 shadow-[0_10px_40px_rgba(18,48,74,0.08)]">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-[#12304A] mb-4">
              <Smartphone size={24} className="text-[#6FB8C8]" />
            </div>
            <h1 className="text-xl font-bold text-[#12304A]">Setup Google Authenticator</h1>
            <p className="text-sm text-[#667085] mt-1">Scan the QR code with Google Authenticator</p>
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-5 text-sm">
              <AlertCircle size={16} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {setupLoading ? (
            <div className="flex justify-center py-10">
              <div className="w-8 h-8 border-3 border-[#D9E2E8] border-t-[#12304A] rounded-full animate-spin" />
            </div>
          ) : (
            <>
              <div className="bg-[#FAFCFD] border border-[#D9E2E8] rounded-xl p-4 text-center mb-5">
                <p className="text-xs text-[#667085] mb-3">1. Open Google Authenticator and tap the + icon</p>
                {qrCodeUrl && <img src={qrCodeUrl} alt="Google Authenticator QR Code" className="w-48 h-48 mx-auto" />}
                <p className="text-xs text-[#667085] mt-3">Or enter this key manually:</p>
                <code className="text-xs font-mono text-[#12304A] bg-white px-3 py-1 rounded border border-[#D9E2E8] inline-block mt-1 break-all select-all">{secret}</code>
              </div>

              <form onSubmit={handleVerify}>
                <div className="mb-5">
                  <label className="block text-sm font-semibold text-[#12304A] mb-1.5">
                    2. Enter the 6-digit code from Google Authenticator
                  </label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full px-3.5 py-3 border border-[#D9E2E8] rounded-lg bg-[#FAFCFD] text-center text-lg font-mono tracking-[0.3em] text-[#12304A] focus:border-[#6FB8C8] focus:ring-2 focus:ring-[#6FB8C8]/20 transition-all"
                    placeholder="000000"
                    maxLength={6}
                    autoFocus
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || code.length !== 6}
                  className="w-full py-2.5 bg-[#12304A] text-white rounded-lg font-semibold text-sm hover:bg-[#1E5A7A] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
                >
                  {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Verify & Activate Account'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
