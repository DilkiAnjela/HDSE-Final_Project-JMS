import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X, ShieldCheck, Building2, UserCheck, Users, Calendar, Clock } from 'lucide-react';

const STATUS_BADGE_MAP = {
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CHECKED_IN: 'bg-blue-50 text-blue-700 border-blue-200',
  COMPLETED: 'bg-slate-100 text-slate-700 border-slate-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200'
};

const ID_TYPE_LABELS = {
  NIC: 'National Identity Card (NIC)',
  PASSPORT: 'Passport',
  DRIVING_LICENCE: 'Driving Licence'
};

export default function VisitorPassModal({ passData, onClose }) {
  useEffect(() => {
    if (!passData) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const cleanupPrint = () => {
      document.body.classList.remove('jms-printing-pass');
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('afterprint', cleanupPrint);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('afterprint', cleanupPrint);
      cleanupPrint();
    };
  }, [passData, onClose]);

  if (!passData) return null;

  const handlePrint = () => {
    document.body.classList.add('jms-printing-pass');
    window.print();
    setTimeout(() => {
      document.body.classList.remove('jms-printing-pass');
    }, 500);
  };

  const statusStyle = STATUS_BADGE_MAP[passData.visit_status] || 'bg-slate-100 text-slate-700 border-slate-200';
  const idTypeLabel = ID_TYPE_LABELS[passData.identification_type] || passData.identification_type || 'NIC';

  return createPortal(
    <div
      id="jms-visitor-pass-modal"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        id="jms-printable-visitor-pass"
        className="bg-white rounded-2xl border-2 border-[#12304A] w-full max-w-2xl shadow-2xl overflow-hidden my-4"
      >
        {/* Official Sri Lanka Department of Prisons Header */}
        <div className="bg-[#12304A] text-white px-6 py-4 flex items-start justify-between border-b-4 border-[#6FB8C8]">
          <div>
            <div className="flex items-center gap-2 text-[#6FB8C8] text-[11px] font-bold uppercase tracking-widest">
              <ShieldCheck size={15} />
              Department of Prisons — Democratic Socialist Republic of Sri Lanka
            </div>
            <h2 className="text-lg font-bold tracking-tight mt-1">
              OFFICIAL PRISON VISITOR GATE PASS
            </h2>
            <p className="text-xs text-slate-200 mt-0.5 flex items-center gap-1.5">
              <Building2 size={13} /> {passData.prison_name || 'Department of Prisons Facility'}
              {passData.prison_district ? ` (${passData.prison_district} District)` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close visitor pass"
            className="pass-no-print text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Pass Serial Banner */}
        <div className="bg-[#F4F7F9] px-6 py-3.5 border-b border-[#D9E2EC] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">
              Visitor Pass Number
            </div>
            <div className="text-xl font-mono font-extrabold text-[#12304A] tracking-wide">
              {passData.visitor_pass_number || 'NOT ISSUED'}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Visit ID</div>
              <div className="text-xs font-mono font-bold text-[#1E5A7A]">{passData.visit_id}</div>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${statusStyle}`}>
              {passData.visit_status}
            </span>
          </div>
        </div>

        {/* Pass Body Details */}
        <div className="p-6 space-y-5 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Visitor Details */}
            <div className="rounded-xl border border-[#D9E2EC] p-4 bg-[#FAFCFD] space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E5A7A] flex items-center gap-1.5 border-b border-[#D9E2EC] pb-1.5">
                <UserCheck size={14} /> Visitor Particulars
              </div>
              <div>
                <div className="text-[10px] uppercase text-[#667085] font-semibold">Visitor Name</div>
                <div className="text-sm font-bold text-[#1F2933]">{passData.visitor_name}</div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="text-[10px] uppercase text-[#667085] font-semibold">Visitor Number</div>
                  <div className="font-mono font-semibold text-[#12304A]">{passData.visitor_number}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-[#667085] font-semibold">Relationship</div>
                  <div className="font-semibold text-[#1F2933]">{passData.relationship_to_inmate || '—'}</div>
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[#667085] font-semibold">Identification Type</div>
                <div className="font-semibold text-[#1F2933]">{idTypeLabel}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[#667085] font-semibold">Identification Number</div>
                <div className="font-mono font-bold text-[#12304A]">{passData.identification_number}</div>
              </div>
            </div>

            {/* Inmate & Visit Details */}
            <div className="rounded-xl border border-[#D9E2EC] p-4 bg-[#FAFCFD] space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#1E5A7A] flex items-center gap-1.5 border-b border-[#D9E2EC] pb-1.5">
                <Users size={14} /> Inmate & Visit Authorization
              </div>
              <div>
                <div className="text-[10px] uppercase text-[#667085] font-semibold">Inmate Name</div>
                <div className="text-sm font-bold text-[#1F2933]">{passData.inmate_name}</div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="text-[10px] uppercase text-[#667085] font-semibold">Inmate Number</div>
                  <div className="font-mono font-semibold text-[#12304A]">{passData.inmate_number}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-[#667085] font-semibold">Visit Type</div>
                  <div className="font-semibold text-[#1E5A7A]">{passData.visit_type}</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="text-[10px] uppercase text-[#667085] font-semibold flex items-center gap-1">
                    <Calendar size={11} /> Visit Date
                  </div>
                  <div className="font-mono font-bold text-[#12304A]">{passData.visit_date}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-[#667085] font-semibold flex items-center gap-1">
                    <Clock size={11} /> Visit Time
                  </div>
                  <div className="font-mono font-bold text-[#12304A]">{passData.visit_time}</div>
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[#667085] font-semibold">Facility / Prison</div>
                <div className="font-semibold text-[#1F2933]">{passData.prison_name}</div>
              </div>
            </div>
          </div>

          {/* Gate Timestamps & Official Notice */}
          <div className="rounded-xl border border-[#D9E2EC] p-3.5 bg-white grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <span className="text-[10px] uppercase font-semibold text-[#667085] block">Booked At</span>
              <span className="font-mono text-[#1F2933]">{passData.booking_date || '—'}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-semibold text-[#667085] block">Gate Check-In</span>
              <span className="font-mono text-[#1F2933]">{passData.check_in_time || 'Pending Check-In'}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-semibold text-[#667085] block">Gate Check-Out</span>
              <span className="font-mono text-[#1F2933]">{passData.check_out_time || 'Pending Check-Out'}</span>
            </div>
          </div>

          <div className="border-t border-dashed border-[#D9E2EC] pt-3 text-[11px] text-[#667085] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              Present this pass with your original identification document at the Main Security Gate.
            </span>
            <span className="font-semibold text-[#12304A]">
              Verification: {passData.visitor_verification_status || 'PENDING'}
            </span>
          </div>
        </div>

        {/* Footer Actions (Hidden on Print) */}
        <div className="pass-no-print bg-[#F4F7F9] px-6 py-3.5 border-t border-[#D9E2EC] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#D9E2EC] bg-white text-[#1F2933] hover:bg-slate-50 text-xs font-semibold"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#12304A] hover:bg-[#1E5A7A] text-white text-xs font-bold shadow-sm transition-colors"
          >
            <Printer size={15} /> Print Visitor Pass
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
