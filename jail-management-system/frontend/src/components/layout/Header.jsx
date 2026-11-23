import { useAuth } from '../../context/AuthContext';
import { Menu, Bell } from 'lucide-react';
import { ROLE_LABELS } from '../../utils/constants';

export default function Header({ onMenuToggle }) {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-20 bg-white border-b border-[#D9E2E8] px-4 md:px-6 h-16 flex items-center justify-between shadow-sm">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          className="lg:hidden p-2 rounded-lg text-[#667085] hover:bg-[#F4F7F9] transition-colors"
        >
          <Menu size={20} />
        </button>
        <div className="hidden sm:block">
          <h2 className="text-sm font-semibold text-[#12304A]">
            Smart Jail Management System
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button className="relative p-2 rounded-lg text-[#667085] hover:bg-[#F4F7F9] transition-colors">
          <Bell size={18} />
        </button>

        <div className="flex items-center gap-3 pl-4 border-l border-[#D9E2E8]">
          <div className="w-8 h-8 rounded-full bg-[#12304A] flex items-center justify-center text-white text-xs font-bold">
            {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-medium text-[#12304A] leading-tight">{user?.fullName || 'User'}</p>
            <p className="text-xs text-[#667085]">{ROLE_LABELS[user?.role] || user?.role}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
