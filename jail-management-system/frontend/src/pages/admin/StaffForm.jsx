import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { staffApi } from '../../api/staffApi';
import { prisonApi } from '../../api/prisonApi';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  ArrowLeft, Save, AlertCircle,
  CheckCircle2, ShieldCheck, Info
} from 'lucide-react';
import {
  DEPARTMENT_OPTIONS, DESIGNATION_OPTIONS, GENDER_OPTIONS,
  EMPLOYMENT_STATUS_OPTIONS, ROLE_OPTIONS
} from '../../utils/constants';
import FieldError from '../../components/common/FieldError';
import { validateEmail, validatePhone } from '../../utils/validation';

export default function StaffForm() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const [formData, setFormData] = useState(() => ({
    staff_number: isEditMode ? '' : `STF-${Math.floor(1000 + Math.random() * 9000)}`,
    full_name: '',
    NIC: '',
    date_of_birth: '',
    gender: 'MALE',
    designation: DESIGNATION_OPTIONS[3] || 'Prison Officer',
    department: DEPARTMENT_OPTIONS[1] || 'Operations',
    prison_id: 'PRN001',
    phone: '',
    email: '',
    date_joined: new Date().toISOString().split('T')[0],
    status: 'ACTIVE',
    // Account options
    createAccount: false,
    username: '',
    role: 'PRISON_OFFICER'
  }));

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(isEditMode);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [prisons, setPrisons] = useState([]);

  useEffect(() => {
    let ignore = false;
    prisonApi.getAll({ status: 'ACTIVE', limit: 100 })
      .then((res) => {
        if (!ignore && res.data?.success && Array.isArray(res.data.data)) {
          setPrisons(res.data.data);
        }
      })
      .catch(() => {});
    return () => { ignore = true; };
  }, []);

  useEffect(() => {
    if (!isEditMode) return;
    let ignore = false;
    staffApi.getById(id)
      .then((res) => {
        if (!ignore && res.data.success && res.data.data) {
          const s = res.data.data;
          setFormData({
            staff_number: s.staff_number,
            full_name: s.full_name,
            NIC: s.NIC,
            date_of_birth: s.date_of_birth ? s.date_of_birth.split('T')[0] : '',
            gender: s.gender,
            designation: s.designation,
            department: s.department,
            prison_id: s.prison_id || 'PRN001',
            phone: s.phone || '',
            email: s.email || '',
            date_joined: s.date_joined ? s.date_joined.split('T')[0] : '',
            status: s.employment_status || s.status || 'ACTIVE',
            createAccount: false,
            username: '',
            role: 'PRISON_OFFICER'
          });
        }
      })
      .catch((err) => {
        if (!ignore) setError(err.message || 'Failed to retrieve staff details');
      })
      .finally(() => {
        if (!ignore) setInitialLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [id, isEditMode]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setFieldErrors({});

    const errors = {};
    if (!formData.full_name?.trim()) errors.full_name = 'Full legal name is required.';
    if (!formData.NIC?.trim()) errors.NIC = 'National Identity Card (NIC) is required.';
    if (!formData.date_of_birth) errors.date_of_birth = 'Date of birth is required.';
    if (formData.phone) {
      const phoneErr = validatePhone(formData.phone);
      if (phoneErr) errors.phone = phoneErr;
    }
    if (formData.email) {
      const emailErr = validateEmail(formData.email);
      if (emailErr) errors.email = emailErr;
    }
    if (formData.createAccount) {
      if (!formData.username?.trim()) errors.username = 'Username is required for user account creation.';
      if (!formData.role) errors.role = 'Security role is required.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError('Please resolve the highlighted field errors before submitting.');
      return;
    }

    setLoading(true);

    try {
      if (isEditMode) {
        await staffApi.update(id, {
          full_name: formData.full_name,
          NIC: formData.NIC,
          date_of_birth: formData.date_of_birth,
          gender: formData.gender,
          designation: formData.designation,
          department: formData.department,
          prison_id: formData.prison_id || 'PRN001',
          phone: formData.phone || null,
          email: formData.email || null,
          status: formData.status
        });
        setSuccess('Staff record updated successfully');
        setTimeout(() => navigate('/admin/staff'), 1200);
      } else {
        await staffApi.create({
          staff_number: formData.staff_number,
          full_name: formData.full_name,
          NIC: formData.NIC,
          date_of_birth: formData.date_of_birth,
          gender: formData.gender,
          designation: formData.designation,
          department: formData.department,
          prison_id: formData.prison_id || 'PRN001',
          phone: formData.phone || null,
          email: formData.email || null,
          date_joined: formData.date_joined,
          status: formData.status,
          createAccount: formData.createAccount,
          username: formData.createAccount ? formData.username : undefined,
          role: formData.createAccount ? formData.role : undefined
        });
        setSuccess(
          formData.createAccount
            ? 'Staff member and login account created! Activation instructions prepared.'
            : 'Staff member registered successfully'
        );
        setTimeout(() => navigate('/admin/staff'), 1500);
      }
    } catch (err) {
      setError(err.message || 'An error occurred while saving the staff member');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <DashboardLayout>
        <div className="py-20">
          <LoadingSpinner text="Loading staff record..." />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      {/* Top Bar */}
      <div className="flex items-center gap-3 mb-6">
        <Link
          to="/admin/staff"
          className="p-2 rounded-lg border border-[#D9E2E8] bg-white text-[#12304A] hover:bg-gray-50 transition-colors"
        >
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-[#12304A]">
            {isEditMode ? 'Edit Staff Member' : 'Register New Staff Member'}
          </h1>
          <p className="text-sm text-[#667085]">
            {isEditMode
              ? `Updating personnel profile for ${formData.staff_number}`
              : 'Add an officer or institutional personnel to the system'}
          </p>
        </div>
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

      <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
        {/* Basic Personal Information Card */}
        <div className="bg-white rounded-xl border border-[#D9E2E8] p-6 shadow-sm">
          <h2 className="text-base font-semibold text-[#12304A] mb-4 pb-2 border-b border-[#F4F7F9]">
            Personal & Identification Details
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase tracking-wide">
                Staff Service Number *
              </label>
              <input
                type="text"
                name="staff_number"
                value={formData.staff_number}
                onChange={handleChange}
                disabled={isEditMode}
                className="w-full px-3.5 py-2.5 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] font-mono text-[#12304A] disabled:bg-gray-100 disabled:cursor-not-allowed focus:border-[#6FB8C8] focus:ring-2 focus:ring-[#6FB8C8]/20"
                placeholder="e.g. STF-1024"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase tracking-wide">
                NIC / Identification Number *
              </label>
              <input
                type="text"
                name="NIC"
                value={formData.NIC}
                onChange={handleChange}
                className={`w-full px-3.5 py-2.5 border rounded-lg text-sm bg-[#FAFCFD] text-[#12304A] focus:border-[#6FB8C8] focus:ring-2 focus:ring-[#6FB8C8]/20 ${fieldErrors.NIC ? 'border-red-400' : 'border-[#D9E2E8]'}`}
                placeholder="e.g. 199012345678 or 901234567V"
                required
              />
              <FieldError error={fieldErrors.NIC} />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase tracking-wide">
                Full Legal Name *
              </label>
              <input
                type="text"
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                className={`w-full px-3.5 py-2.5 border rounded-lg text-sm bg-[#FAFCFD] text-[#12304A] focus:border-[#6FB8C8] focus:ring-2 focus:ring-[#6FB8C8]/20 ${fieldErrors.full_name ? 'border-red-400' : 'border-[#D9E2E8]'}`}
                placeholder="e.g. Bandara K. D. M."
                required
              />
              <FieldError error={fieldErrors.full_name} />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase tracking-wide">
                Date of Birth *
              </label>
              <input
                type="date"
                name="date_of_birth"
                value={formData.date_of_birth}
                onChange={handleChange}
                className={`w-full px-3.5 py-2.5 border rounded-lg text-sm bg-[#FAFCFD] text-[#12304A] focus:border-[#6FB8C8] focus:ring-2 focus:ring-[#6FB8C8]/20 ${fieldErrors.date_of_birth ? 'border-red-400' : 'border-[#D9E2E8]'}`}
                required
              />
              <FieldError error={fieldErrors.date_of_birth} />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase tracking-wide">
                Gender *
              </label>
              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] text-[#12304A] focus:border-[#6FB8C8]"
              >
                {GENDER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Institutional Employment Card */}
        <div className="bg-white rounded-xl border border-[#D9E2E8] p-6 shadow-sm">
          <h2 className="text-base font-semibold text-[#12304A] mb-4 pb-2 border-b border-[#F4F7F9]">
            Department & Employment Placement
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase tracking-wide">
                Department *
              </label>
              <select
                name="department"
                value={formData.department}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] text-[#12304A] focus:border-[#6FB8C8]"
              >
                {DEPARTMENT_OPTIONS.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase tracking-wide">
                Designation / Rank *
              </label>
              <select
                name="designation"
                value={formData.designation}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] text-[#12304A] focus:border-[#6FB8C8]"
              >
                {DESIGNATION_OPTIONS.map((desig) => (
                  <option key={desig} value={desig}>{desig}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase tracking-wide">
                Assigned Prison Facility *
              </label>
              <select
                name="prison_id"
                value={formData.prison_id}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] text-[#12304A] focus:border-[#6FB8C8]"
              >
                {prisons.length > 0 ? (
                  prisons.map((p) => (
                    <option key={p.prison_id} value={p.prison_id}>
                      {p.prison_name} ({p.prison_code})
                    </option>
                  ))
                ) : (
                  <>
                    <option value="PRN001">Welikada Maximum Security Prison</option>
                    <option value="PRN002">Colombo Central Remand Prison</option>
                    <option value="PRN003">Bogambara Correctional Facility</option>
                    <option value="PRN004">Mahara Central Prison</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase tracking-wide">
                Date Joined Service *
              </label>
              <input
                type="date"
                name="date_joined"
                value={formData.date_joined}
                onChange={handleChange}
                disabled={isEditMode}
                className="w-full px-3.5 py-2.5 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] text-[#12304A] disabled:bg-gray-100 disabled:cursor-not-allowed focus:border-[#6FB8C8]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase tracking-wide">
                Employment Status *
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 border border-[#D9E2E8] rounded-lg text-sm bg-[#FAFCFD] text-[#12304A] focus:border-[#6FB8C8]"
              >
                {EMPLOYMENT_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase tracking-wide">
                Official Email Address
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className={`w-full px-3.5 py-2.5 border rounded-lg text-sm bg-[#FAFCFD] text-[#12304A] focus:border-[#6FB8C8] ${fieldErrors.email ? 'border-red-400' : 'border-[#D9E2E8]'}`}
                placeholder="officer@jail.gov.lk"
              />
              <FieldError error={fieldErrors.email} />
              <p className="text-[11px] text-[#667085] mt-1">Required if you intend to send account activation invitations.</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase tracking-wide">
                Phone Number
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className={`w-full px-3.5 py-2.5 border rounded-lg text-sm bg-[#FAFCFD] text-[#12304A] focus:border-[#6FB8C8] ${fieldErrors.phone ? 'border-red-400' : 'border-[#D9E2E8]'}`}
                placeholder="07X XXXXXXX"
              />
              <FieldError error={fieldErrors.phone} />
            </div>
          </div>
        </div>

        {/* Optional Account Creation Card (Only when adding) */}
        {!isEditMode && (
          <div className="bg-white rounded-xl border border-[#D9E2E8] p-6 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-[#F4F7F9]">
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-[#1E5A7A]" />
                <h2 className="text-base font-semibold text-[#12304A]">
                  System Access Credentials
                </h2>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="createAccount"
                  checked={formData.createAccount}
                  onChange={handleChange}
                  className="w-4 h-4 rounded text-[#12304A] focus:ring-[#6FB8C8]"
                />
                <span className="text-sm font-medium text-[#12304A]">Provision user account</span>
              </label>
            </div>

            {formData.createAccount ? (
              <div className="mt-4 space-y-4">
                <div className="bg-[#6FB8C8]/10 border border-[#6FB8C8]/30 rounded-lg p-3 text-xs text-[#1E5A7A] flex items-start gap-2">
                  <Info size={16} className="mt-0.5 flex-shrink-0 text-[#1E5A7A]" />
                  <span>
                    The staff member will be sent an account activation link via email to self-create their password and enroll in mandatory Google Authenticator 2FA.
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase tracking-wide">
                      Desired Username *
                    </label>
                    <input
                      type="text"
                      name="username"
                      value={formData.username}
                      onChange={handleChange}
                      className={`w-full px-3.5 py-2.5 border rounded-lg text-sm bg-[#FAFCFD] font-mono text-[#12304A] focus:border-[#6FB8C8] ${fieldErrors.username ? 'border-red-400' : 'border-[#D9E2E8]'}`}
                      placeholder="e.g. kbandara"
                      required={formData.createAccount}
                    />
                    <FieldError error={fieldErrors.username} />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#12304A] mb-1.5 uppercase tracking-wide">
                      Assigned Security Role *
                    </label>
                    <select
                      name="role"
                      value={formData.role}
                      onChange={handleChange}
                      className={`w-full px-3.5 py-2.5 border rounded-lg text-sm bg-[#FAFCFD] text-[#12304A] focus:border-[#6FB8C8] ${fieldErrors.role ? 'border-red-400' : 'border-[#D9E2E8]'}`}
                      required={formData.createAccount}
                    >
                      {ROLE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                    <FieldError error={fieldErrors.role} />
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#667085] mt-3">
                Check the box above if this staff member needs login access to the Smart Jail Management platform.
              </p>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            to="/admin/staff"
            className="px-5 py-2.5 rounded-lg border border-[#D9E2E8] text-sm font-medium text-[#667085] hover:bg-gray-50 transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#12304A] text-white rounded-lg text-sm font-semibold hover:bg-[#1E5A7A] disabled:opacity-60 transition-colors shadow-sm"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <Save size={16} />
                {isEditMode ? 'Update Staff Member' : 'Register Staff Member'}
              </>
            )}
          </button>
        </div>
      </form>
    </DashboardLayout>
  );
}
