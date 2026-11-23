import { useState } from 'react';
import { authApi } from '../api/authApi';
import DashboardLayout from '../components/layout/DashboardLayout';
import {
  ShieldCheck, KeyRound, Eye, EyeOff, AlertCircle,
  CheckCircle2, Clock
} from 'lucide-react';

export default function SecuritySettings() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const getStrength = () => {
    let score = 0;
    if (newPassword.length >= 8) score++;
    if (/[A-Z]/.test(newPassword)) score++;
    if (/[a-z]/.test(newPassword)) score++;
    if (/[0-9]/.test(newPassword)) score++;
    if (/[^A-Za-z0-9]/.test(newPassword)) score++;
    return score;
  };

  const strengthLabels = ['', 'Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
  const strengthColors = ['', 'bg-red-400', 'bg-orange-400', 'bg-yellow-400', 'bg-blue-400', 'bg-emerald-500'];
  const strength = getStrength();

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.changePassword(currentPassword, newPassword, confirmPassword);
      if (res.data.success) {
        setSuccess('Password updated successfully.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      setError(err.message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#12304A]">Security & Authentication Settings</h1>
          <p className="text-sm text-[#667085] mt-1">
            Manage your credentials and view institutional security parameters
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2.5 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm mb-6">
            <AlertCircle size={18} className="flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-xl text-sm mb-6">
            <CheckCircle2 size={18} className="flex-shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Change Password Form */}
          <div className="md:col-span-2 bg-white rounded-2xl border border-[#D9E2E8] p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-3 pb-4 mb-6 border-b border-[#F4F7F9]">
              <div className="w-10 h-10 rounded-xl bg-[#12304A] flex items-center justify-center text-[#6FB8C8]">
                <KeyRound size={20} />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#12304A]">Change Account Password</h2>
                <p className="text-xs text-[#667085]">Ensure your password follows Department security protocols</p>
              </div>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase">
                  Current Password *
                </label>
                <div className="relative">
                  <input
                    type={showCurrent ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 pr-10 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] focus:border-[#6FB8C8]"
                    placeholder="Enter current password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent(!showCurrent)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085]"
                  >
                    {showCurrent ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase">
                  New Password *
                </label>
                <div className="relative">
                  <input
                    type={showNew ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 pr-10 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] focus:border-[#6FB8C8]"
                    placeholder="Min 8 chars, Upper, Lower, Number, Special"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew(!showNew)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085]"
                  >
                    {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                {newPassword && (
                  <div className="mt-2">
                    <div className="flex gap-1 mb-1">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <div
                          key={i}
                          className={`h-1.5 flex-1 rounded-full transition-colors ${i <= strength ? strengthColors[strength] : 'bg-gray-200'
                            }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-[#667085]">Strength: {strengthLabels[strength]}</p>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase">
                  Confirm New Password *
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] focus:border-[#6FB8C8]"
                  placeholder="Re-enter new password"
                  required
                />
              </div>

              <div className="bg-[#F4F7F9] rounded-lg p-3 text-xs text-[#667085] space-y-1">
                <p className="font-semibold text-[#12304A]">Institutional Requirements:</p>
                <p>• Minimum 8 characters in length</p>
                <p>• At least one uppercase letter (A-Z) and one lowercase (a-z)</p>
                <p>• At least one number (0-9) and one special character (!@#$%^&*...)</p>
              </div>

              <button
                type="submit"
                disabled={loading || !currentPassword || !newPassword || !confirmPassword}
                className="w-full py-2.5 bg-[#12304A] text-white rounded-lg text-sm font-semibold hover:bg-[#1E5A7A] disabled:opacity-60 transition-colors"
              >
                {loading ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>
          </div>

          {/* Security Information Cards */}
          <div className="space-y-6">
            {/* 2FA Status Card */}
            <div className="bg-white rounded-2xl border border-[#D9E2E8] p-6 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
                <ShieldCheck size={22} />
              </div>
              <h3 className="text-sm font-bold text-[#12304A]">Two-Factor Authentication</h3>
              <p className="text-xs text-emerald-700 font-semibold mt-1">STATUS: ENFORCED & ACTIVE</p>
              <p className="text-xs text-[#667085] mt-2 leading-relaxed">
                Your account is protected by time-based one-time passwords (TOTP) generated via Google Authenticator.
              </p>
              <div className="mt-4 pt-3 border-t border-[#F4F7F9] text-[11px] text-[#667085]">
                If you lose access to your authenticator, contact your System Administrator to initiate an MFA reset.
              </div>
            </div>

            {/* Session Security Card */}
            <div className="bg-white rounded-2xl border border-[#D9E2E8] p-6 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-[#1E5A7A]/10 text-[#1E5A7A] flex items-center justify-center mb-4">
                <Clock size={22} />
              </div>
              <h3 className="text-sm font-bold text-[#12304A]">Session Protection</h3>
              <p className="text-xs text-[#667085] mt-2 leading-relaxed">
                Sessions automatically refresh on user interaction and expire after 8 hours of inactivity to prevent unauthorized access on institutional workstations.
              </p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
