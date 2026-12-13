import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Menu, ChevronDown, User, LogOut, Building2 } from 'lucide-react';
import { ROLE_LABELS } from '../../utils/constants';

export default function Header({ onMenuToggle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-20 bg-white border-b border-[#D9E2E8] px-4 md:px-6 h-16 flex items-center justify-between shadow-sm">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          aria-label="Toggle navigation menu"
          className="lg:hidden p-2 rounded-lg text-[#667085] hover:bg-[#F4F7F9] transition-colors"
        >
          <Menu size={20} />
        </button>
        <div className="hidden sm:flex items-center gap-3">
          <h2 className="text-sm font-semibold text-[#12304A]">
            Smart Jail Management System
          </h2>
          {user?.prisonName && (
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F4F7F9] border border-[#D9E2E8] text-[11px] font-medium text-[#1E5A7A]">
              <Building2 size={12} />
              {user.prisonName}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3" ref={menuRef}>
        <div className="relative pl-4 border-l border-[#D9E2E8]">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-2.5 py-1.5 px-2 rounded-lg hover:bg-[#F4F7F9] transition-colors text-left"
          >
            <div className="w-8 h-8 rounded-full bg-[#12304A] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="hidden md:block">
              <p className="text-sm font-medium text-[#12304A] leading-tight">
                {user?.fullName || user?.username || 'Authenticated Staff'}
              </p>
              <p className="text-xs text-[#667085]">
                {ROLE_LABELS[user?.role] || user?.role}
              </p>
            </div>
            <ChevronDown size={15} className="text-[#667085]" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl border border-[#D9E2EC] shadow-lg py-1.5 z-50">
              <div className="px-3.5 py-2 border-b border-[#D9E2EC] md:hidden">
                <p className="text-xs font-semibold text-[#12304A] truncate">
                  {user?.fullName || user?.username}
                </p>
                <p className="text-[11px] text-[#667085]">
                  {ROLE_LABELS[user?.role] || user?.role}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  navigate('/profile');
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#1F2933] hover:bg-[#F4F7F9] transition-colors"
              >
                <User size={14} className="text-[#1E5A7A]" />
                My Profile
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut size={14} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
