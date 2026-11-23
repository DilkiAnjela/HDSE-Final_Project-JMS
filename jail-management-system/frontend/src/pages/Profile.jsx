import { useState, useEffect } from 'react';
import { profileApi } from '../api/dashboardApi';
import DashboardLayout from '../components/layout/DashboardLayout';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StatusBadge from '../components/common/StatusBadge';
import {
  Mail, Phone, Save,
  AlertCircle, CheckCircle2, BadgeCheck
} from 'lucide-react';
import { ROLE_LABELS } from '../utils/constants';

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    phone: '',
    email: ''
  });

  useEffect(() => {
    let ignore = false;
    profileApi.getProfile()
      .then((res) => {
        if (!ignore && res.data.success && res.data.data) {
          const p = res.data.data;
          setProfile(p);
          setFormData({
            phone: p.phone || '',
            email: p.email || ''
          });
        }
      })
      .catch((err) => {
        if (!ignore) setError(err.message || 'Failed to retrieve profile');
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const res = await profileApi.updateProfile({
        phone: formData.phone || null,
        email: formData.email || null
      });
      if (res.data.success) {
        setSuccess('Contact information updated successfully.');
        setProfile(res.data.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="py-20">
          <LoadingSpinner text="Retrieving personnel profile..." />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#12304A]">My Personnel Profile</h1>
          <p className="text-sm text-[#667085] mt-1">
            Institutional prison officer credentials and contact information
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

        {/* Profile Card */}
        <div className="bg-white rounded-2xl border border-[#D9E2E8] p-6 sm:p-8 shadow-sm mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pb-6 border-b border-[#F4F7F9]">
            <div className="w-20 h-20 rounded-2xl bg-[#12304A] flex items-center justify-center text-white text-2xl font-bold">
              {profile?.full_name?.charAt(0) || 'U'}
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-xl font-bold text-[#12304A]">{profile?.full_name}</h2>
                <StatusBadge status={profile?.account_status || 'ACTIVE'} />
              </div>
              <p className="text-sm text-[#667085] mt-1">
                {profile?.designation} · {profile?.department}
              </p>
              <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-[#667085]">
                <span>Staff No: <strong className="font-mono text-[#12304A]">{profile?.staff_number}</strong></span>
                <span>NIC: <strong className="text-[#12304A]">{profile?.NIC}</strong></span>
                <span>Role: <strong className="text-[#1E5A7A]">{ROLE_LABELS[profile?.role] || profile?.role}</strong></span>
              </div>
            </div>
          </div>

          {/* Read-Only Institutional Record */}
          <div className="py-6 border-b border-[#F4F7F9]">
            <h3 className="text-sm font-semibold text-[#12304A] mb-4">Official Institutional Records</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#FAFCFD] border border-[#D9E2E8] rounded-xl p-3.5">
                <span className="text-xs text-[#667085] block">Username</span>
                <span className="font-mono font-semibold text-sm text-[#12304A]">{profile?.username}</span>
              </div>
              <div className="bg-[#FAFCFD] border border-[#D9E2E8] rounded-xl p-3.5">
                <span className="text-xs text-[#667085] block">Date Joined</span>
                <span className="font-semibold text-sm text-[#12304A]">
                  {profile?.date_joined ? new Date(profile.date_joined).toLocaleDateString() : 'N/A'}
                </span>
              </div>
              <div className="bg-[#FAFCFD] border border-[#D9E2E8] rounded-xl p-3.5">
                <span className="text-xs text-[#667085] block">2FA Status</span>
                <span className="inline-flex items-center gap-1 font-semibold text-sm text-emerald-700">
                  <BadgeCheck size={16} /> Enabled (TOTP)
                </span>
              </div>
            </div>
          </div>

          {/* Editable Contact Information Form */}
          <form onSubmit={handleSubmit} className="pt-6">
            <h3 className="text-sm font-semibold text-[#12304A] mb-4">Contact Details (Editable)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase">
                  Official Email Address
                </label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full pl-10 pr-3.5 py-2.5 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] text-[#12304A] focus:border-[#6FB8C8]"
                    placeholder="email@jail.gov.lk"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase">
                  Contact Phone
                </label>
                <div className="relative">
                  <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full pl-10 pr-3.5 py-2.5 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] text-[#12304A] focus:border-[#6FB8C8]"
                    placeholder="07X XXXXXXX"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#12304A] text-white rounded-lg text-sm font-semibold hover:bg-[#1E5A7A] disabled:opacity-60 transition-colors shadow-sm"
              >
                {saving ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Save size={16} /> Save Changes
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
