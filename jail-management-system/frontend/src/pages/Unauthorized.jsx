import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Unauthorized() {
  const { getDashboardRoute } = useAuth();

  return (
    <div className="min-h-screen bg-[#F4F7F9] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#D9E2E8] p-8 shadow-sm text-center">
        <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert size={32} />
        </div>
        <h1 className="text-xl font-bold text-[#12304A]">Access Restricted</h1>
        <p className="text-sm text-[#667085] mt-2">
          Your current institutional account role does not have permission to view this section of the Smart Jail Management platform.
        </p>
        <Link
          to={getDashboardRoute()}
          className="inline-flex items-center gap-2 mt-6 px-6 py-2.5 bg-[#12304A] text-white rounded-lg text-sm font-semibold hover:bg-[#1E5A7A] transition-colors"
        >
          <ArrowLeft size={16} /> Return to My Dashboard
        </Link>
      </div>
    </div>
  );
}
