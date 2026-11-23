import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard, Users, UserCog, User, Shield, LogOut, X, Building2,
  Scale, FileText, Calendar, ScrollText, Award, FileCheck, CheckSquare,
  BarChart3, Bell, AlertTriangle, ArrowRightLeft, UserCheck, UserPlus,
  ClipboardCheck, Clock, Stethoscope, HeartPulse, Activity, Pill,
  Ambulance, ClipboardList, History, BookOpen, GraduationCap, Briefcase, HeartHandshake
} from 'lucide-react';

const adminLinks = [
  { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/staff', icon: Users, label: 'Staff Management' },
  { to: '/admin/accounts', icon: UserCog, label: 'User Accounts' },
  { to: '/profile', icon: User, label: 'My Profile' },
  { to: '/security-settings', icon: Shield, label: 'Security Settings' },
];

const legalOfficerLinks = [
  { to: '/legal/dashboard', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { to: '/legal/dashboard?tab=records', icon: Users, label: 'Prisoner Legal Records' },
  { to: '/legal/dashboard?tab=cases', icon: Scale, label: 'Legal Case Management' },
  { to: '/legal/dashboard?tab=hearings', icon: Calendar, label: 'Court Hearings' },
  { to: '/legal/dashboard?tab=documents&filter=COURT_ORDER', icon: ScrollText, label: 'Court Orders' },
  { to: '/legal/dashboard?tab=sentences', icon: Award, label: 'Sentence Information' },
  { to: '/legal/dashboard?tab=documents', icon: FileText, label: 'Legal Documents' },
  { to: '/legal/dashboard?tab=legalaid', icon: FileCheck, label: 'Legal Aid / Representation' },
  { to: '/legal/dashboard?tab=updates', icon: Clock, label: 'Case Updates' },
  { to: '/legal/dashboard?tab=tasks', icon: CheckSquare, label: 'Pending Legal Tasks' },
  { to: '/legal/dashboard?tab=reports', icon: BarChart3, label: 'Reports' },
  { to: '/legal/dashboard?tab=notifications', icon: Bell, label: 'Notifications' },
  { to: '/profile', icon: User, label: 'My Profile' },
  { to: '/security-settings', icon: Shield, label: 'Security Settings' },
];

const prisonOfficerLinks = [
  { to: '/officer/dashboard', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { to: '/officer/dashboard?tab=prisoners', icon: Users, label: 'Prisoners Management' },
  { to: '/officer/dashboard?tab=admission', icon: UserPlus, label: 'Admission & Intake' },
  { to: '/officer/dashboard?tab=records', icon: FileText, label: 'Prisoner Records' },
  { to: '/officer/dashboard?tab=cells', icon: Building2, label: 'Cell & Accommodation' },
  { to: '/officer/dashboard?tab=transfers', icon: ArrowRightLeft, label: 'Transfers Management' },
  { to: '/officer/dashboard?tab=visitors', icon: UserCheck, label: 'Visitor Management' },
  { to: '/officer/dashboard?tab=rollcall', icon: CheckSquare, label: 'Daily Roll Call / Headcount' },
  { to: '/officer/dashboard?tab=incidents', icon: AlertTriangle, label: 'Incidents & Discipline' },
  { to: '/officer/dashboard?tab=rehabilitation', icon: Award, label: 'Rehabilitation Overview' },
  { to: '/officer/dashboard?tab=reports', icon: BarChart3, label: 'Operational Reports' },
  { to: '/officer/dashboard?tab=notifications', icon: Bell, label: 'Notifications' },
  { to: '/profile', icon: User, label: 'My Profile' },
  { to: '/security-settings', icon: Shield, label: 'Security Settings' },
];

const medicalOfficerLinks = [
  { to: '/medical/dashboard', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { to: '/medical/dashboard?tab=records', icon: Users, label: 'Prisoner Medical Records' },
  { to: '/medical/dashboard?tab=assessments', icon: ClipboardList, label: 'Health Assessments' },
  { to: '/medical/dashboard?tab=history', icon: History, label: 'Medical History' },
  { to: '/medical/dashboard?tab=appointments', icon: Calendar, label: 'Appointments' },
  { to: '/medical/dashboard?tab=medications', icon: Pill, label: 'Medication Management' },
  { to: '/medical/dashboard?tab=treatments', icon: HeartPulse, label: 'Treatment Records' },
  { to: '/medical/dashboard?tab=emergencies', icon: Ambulance, label: 'Emergency Cases' },
  { to: '/medical/dashboard?tab=referrals', icon: Building2, label: 'Hospital Referrals' },
  { to: '/medical/dashboard?tab=reports', icon: BarChart3, label: 'Medical Reports' },
  { to: '/medical/dashboard?tab=notifications', icon: Bell, label: 'Notifications' },
  { to: '/profile', icon: User, label: 'My Profile' },
  { to: '/security-settings', icon: Shield, label: 'Security Settings' },
];

const rehabilitationOfficerLinks = [
  { to: '/rehabilitation/dashboard', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { to: '/rehabilitation/dashboard?tab=profiles', icon: Users, label: 'Prisoner Rehabilitation Profiles' },
  { to: '/rehabilitation/dashboard?tab=programmes', icon: Award, label: 'Rehabilitation Programmes' },
  { to: '/rehabilitation/dashboard?tab=counselling', icon: HeartHandshake, label: 'Counselling Management' },
  { to: '/rehabilitation/dashboard?tab=assessments', icon: ClipboardList, label: 'Behavioural Assessments' },
  { to: '/rehabilitation/dashboard?tab=educational', icon: BookOpen, label: 'Educational Programmes' },
  { to: '/rehabilitation/dashboard?tab=vocational', icon: Briefcase, label: 'Vocational Training' },
  { to: '/rehabilitation/dashboard?tab=attendance', icon: ClipboardCheck, label: 'Attendance & Participation' },
  { to: '/rehabilitation/dashboard?tab=progress', icon: Activity, label: 'Progress Monitoring' },
  { to: '/rehabilitation/dashboard?tab=reintegration', icon: CheckSquare, label: 'Reintegration Planning' },
  { to: '/rehabilitation/dashboard?tab=reports', icon: BarChart3, label: 'Rehabilitation Reports' },
  { to: '/rehabilitation/dashboard?tab=notifications', icon: Bell, label: 'Notifications' },
  { to: '/profile', icon: User, label: 'My Profile' },
  { to: '/security-settings', icon: Shield, label: 'Security Settings' },
];

const staffLinks = [
  { to: '', icon: LayoutDashboard, label: 'Dashboard', dynamic: true },
  { to: '/profile', icon: User, label: 'My Profile' },
  { to: '/security-settings', icon: Shield, label: 'Security Settings' },
];

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout, getDashboardRoute } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  let links;
  if (user?.role === 'SYSTEM_ADMIN') {
    links = adminLinks;
  } else if (user?.role === 'LEGAL_OFFICER') {
    links = legalOfficerLinks;
  } else if (user?.role === 'MEDICAL_OFFICER') {
    links = medicalOfficerLinks;
  } else if (user?.role === 'REHABILITATION_OFFICER') {
    links = rehabilitationOfficerLinks;
  } else if (user?.role === 'PRISON_OFFICER') {
    links = prisonOfficerLinks;
  } else {
    links = staffLinks.map(link =>
      link.dynamic ? { ...link, to: getDashboardRoute() } : link
    );
  }

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const currentPathWithSearch = `${location.pathname}${location.search}`;

  return (
    <aside className={`
      fixed top-0 left-0 z-40 w-64 h-screen bg-[#12304A] text-white flex flex-col
      transform transition-transform duration-200 ease-in-out
      ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      lg:translate-x-0
    `}>
      {/* Logo / Title */}
      <div className="flex items-center justify-between h-16 px-5 border-b border-white/10 flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#6FB8C8] flex items-center justify-center">
            {user?.role === 'LEGAL_OFFICER' ? (
              <Scale size={18} className="text-[#12304A]" />
            ) : user?.role === 'MEDICAL_OFFICER' ? (
              <Stethoscope size={18} className="text-[#12304A]" />
            ) : user?.role === 'REHABILITATION_OFFICER' ? (
              <Award size={18} className="text-[#12304A]" />
            ) : (
              <Building2 size={18} className="text-white" />
            )}
          </div>
          <div>
            <h1 className="text-sm font-bold leading-tight tracking-wide">SMART JAIL</h1>
            <p className="text-[10px] text-[#6FB8C8] tracking-widest uppercase">
              {user?.role === 'LEGAL_OFFICER' ? 'LEGAL DIVISION' : user?.role === 'MEDICAL_OFFICER' ? 'HEALTHCARE DIVISION' : user?.role === 'REHABILITATION_OFFICER' ? 'REHABILITATION DIVISION' : 'MANAGEMENT SYSTEM'}
            </p>
          </div>
        </div>
        <button onClick={onClose} className="lg:hidden text-white/60 hover:text-white">
          <X size={20} />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {links.map((link) => {
          const isCurrentActive = link.to.includes('?')
            ? currentPathWithSearch === link.to
            : location.pathname === link.to && !location.search;

          return (
            <NavLink
              key={link.to + link.label}
              to={link.to}
              onClick={onClose}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 ${
                isCurrentActive
                  ? 'bg-[#6FB8C8]/20 text-[#6FB8C8] font-semibold'
                  : 'text-white/70 hover:bg-white/8 hover:text-white'
              }`}
            >
              <link.icon size={16} />
              <span className="truncate">{link.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="px-3 pb-4 border-t border-white/10 pt-3 flex-shrink-0">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-xs font-medium text-white/70 hover:bg-red-500/15 hover:text-red-300 transition-all duration-150"
        >
          <LogOut size={16} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
