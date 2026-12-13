import {
  Scale, Calendar, ScrollText, Users, X, Download, Eye,
  CheckCircle2, AlertTriangle, Edit3, Plus, Upload, FileText, ShieldAlert
} from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  CASE_TYPE_OPTIONS, CASE_CATEGORY_OPTIONS, CASE_STATUS_OPTIONS,
  LEGAL_STATUS_OPTIONS, BAIL_STATUS_OPTIONS, PRIORITY_OPTIONS,
  HEARING_TYPE_OPTIONS, HEARING_STATUS_OPTIONS, ATTENDANCE_MODE_OPTIONS,
  DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS,
  formatDate, formatFileSize, formatEnumLabel,
  getCaseStatusBadge, getPriorityBadge, getHearingStatusBadge, getDocumentStatusBadge
} from './legalConstants';

export function CaseFormModal({
  isOpen,
  isEdit,
  formData,
  setFormData,
  inmatesList,
  submitting,
  onClose,
  onSubmit
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl max-h-[92vh] overflow-y-auto border border-[#D9E2EC]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-[#D9E2EC]">
          <h3 className="font-bold text-base text-[#12304A] flex items-center gap-2">
            <Scale size={18} className="text-[#1E5A7A]" />
            {isEdit ? `Edit Legal Case — ${formData.case_number}` : 'Register New Legal Case'}
          </h3>
          <button type="button" onClick={onClose} className="text-[#667085] hover:text-[#12304A]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {!isEdit ? (
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Authorized Inmate *</label>
                <select
                  required
                  value={formData.inmate_id}
                  onChange={(e) => setFormData({ ...formData, inmate_id: e.target.value })}
                  className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg bg-white text-[#1F2933] focus:outline-none focus:border-[#6FB8C8]"
                >
                  <option value="">-- Select Prison Inmate --</option>
                  {inmatesList.map((inm) => (
                    <option key={inm.inmate_id} value={inm.inmate_id}>
                      {inm.inmate_number} — {inm.full_name} ({inm.legal_status})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block font-semibold text-[#12304A] mb-1">Inmate</label>
                <input
                  type="text"
                  disabled
                  value={`${formData.inmate_name || ''} (${formData.inmate_number || formData.inmate_id})`}
                  className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg bg-[#F4F7F9] text-[#667085]"
                />
              </div>
            )}

            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Case Reference Number *</label>
              <input
                type="text"
                required
                disabled={isEdit}
                placeholder="e.g. HC-COL-2026-902"
                value={formData.case_number}
                onChange={(e) => setFormData({ ...formData, case_number: e.target.value })}
                className={`w-full px-3 py-2 border border-[#D9E2EC] rounded-lg ${
                  isEdit ? 'bg-[#F4F7F9] text-[#667085]' : 'bg-white text-[#1F2933]'
                } focus:outline-none focus:border-[#6FB8C8]`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Court Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. High Court of Colombo"
                value={formData.court_name}
                onChange={(e) => setFormData({ ...formData, court_name: e.target.value })}
                className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg focus:outline-none focus:border-[#6FB8C8]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Court Location</label>
              <input
                type="text"
                placeholder="e.g. Hulftsdorp, Colombo 12"
                value={formData.court_location}
                onChange={(e) => setFormData({ ...formData, court_location: e.target.value })}
                className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg focus:outline-none focus:border-[#6FB8C8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Court / Case Type</label>
              <select
                value={formData.case_type}
                onChange={(e) => setFormData({ ...formData, case_type: e.target.value })}
                className="w-full px-2.5 py-2 border border-[#D9E2EC] rounded-lg bg-white"
              >
                {CASE_TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Case Category</label>
              <select
                value={formData.case_category}
                onChange={(e) => setFormData({ ...formData, case_category: e.target.value })}
                className="w-full px-2.5 py-2 border border-[#D9E2EC] rounded-lg bg-white"
              >
                {CASE_CATEGORY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Prosecuting Agency</label>
              <input
                type="text"
                placeholder="e.g. Sri Lanka Police / AG Dept"
                value={formData.prosecuting_agency}
                onChange={(e) => setFormData({ ...formData, prosecuting_agency: e.target.value })}
                className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#12304A] mb-1">Offence / Charges *</label>
            <input
              type="text"
              required
              placeholder="e.g. Penal Code Section 380 - Theft / Statutory Indictment"
              value={formData.offence}
              onChange={(e) => setFormData({ ...formData, offence: e.target.value })}
              className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg focus:outline-none focus:border-[#6FB8C8]"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#12304A] mb-1">Case Description & Summary</label>
            <textarea
              rows="2"
              placeholder="Summary of charges, case particulars, and legal instructions..."
              value={formData.case_description}
              onChange={(e) => setFormData({ ...formData, case_description: e.target.value })}
              className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg focus:outline-none focus:border-[#6FB8C8]"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Case Status</label>
              <select
                value={formData.case_status}
                onChange={(e) => setFormData({ ...formData, case_status: e.target.value })}
                className="w-full px-2.5 py-2 border border-[#D9E2EC] rounded-lg bg-white"
              >
                {CASE_STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Legal Status</label>
              <select
                value={formData.legal_status}
                onChange={(e) => setFormData({ ...formData, legal_status: e.target.value })}
                className="w-full px-2.5 py-2 border border-[#D9E2EC] rounded-lg bg-white"
              >
                {LEGAL_STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Priority</label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                className="w-full px-2.5 py-2 border border-[#D9E2EC] rounded-lg bg-white"
              >
                {PRIORITY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Next Hearing Date</label>
              <input
                type="date"
                value={formData.next_hearing_date}
                onChange={(e) => setFormData({ ...formData, next_hearing_date: e.target.value })}
                className="w-full px-2.5 py-2 border border-[#D9E2EC] rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Bail Status</label>
              <select
                value={formData.bail_status}
                onChange={(e) => setFormData({ ...formData, bail_status: e.target.value })}
                className="w-full px-2.5 py-2 border border-[#D9E2EC] rounded-lg bg-white"
              >
                {BAIL_STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Bail Amount (LKR)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.bail_amount}
                onChange={(e) => setFormData({ ...formData, bail_amount: e.target.value })}
                className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Filing Date</label>
              <input
                type="date"
                value={formData.filing_date}
                onChange={(e) => setFormData({ ...formData, filing_date: e.target.value })}
                className="w-full px-2.5 py-2 border border-[#D9E2EC] rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Sentence Details (If Convicted)</label>
              <input
                type="text"
                placeholder="e.g. 2 Years Rigorous Imprisonment"
                value={formData.sentence_details}
                onChange={(e) => setFormData({ ...formData, sentence_details: e.target.value })}
                className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Official Remarks</label>
              <input
                type="text"
                placeholder="Registry remarks or legal action notes..."
                value={formData.remarks}
                onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#D9E2EC]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[#D9E2EC] rounded-lg font-semibold text-[#667085] hover:bg-[#F4F7F9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-[#12304A] hover:bg-[#1E5A7A] disabled:opacity-60 text-white rounded-lg font-semibold"
            >
              {submitting ? 'Saving...' : isEdit ? 'Save Case Changes' : 'Register Case File'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CaseDossierModal({
  caseData,
  loading,
  onClose,
  onEditCase,
  onScheduleHearing,
  onUploadDocument,
  onPreviewDocument,
  onDownloadDocument
}) {
  if (!caseData && !loading) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-xl max-h-[92vh] overflow-y-auto text-xs border border-[#D9E2EC]"
        onClick={(e) => e.stopPropagation()}
      >
        {loading || !caseData ? (
          <div className="py-12">
            <LoadingSpinner text="Loading case dossier..." />
          </div>
        ) : (
          <>
            <div className="flex justify-between items-start gap-4 mb-4 pb-3 border-b border-[#D9E2EC]">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-sm font-bold text-[#1E5A7A]">{caseData.case_number}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getCaseStatusBadge(caseData.case_status)}`}>
                    {formatEnumLabel(caseData.case_status)}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getPriorityBadge(caseData.priority)}`}>
                    {caseData.priority}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#12304A] mt-1">{caseData.offence}</h3>
              </div>
              <button type="button" onClick={onClose} className="text-[#667085] hover:text-[#12304A]">
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F4F7F9] p-4 rounded-xl border border-[#D9E2EC] mb-5">
              <div>
                <span className="text-[#667085] block">Inmate Client</span>
                <strong className="text-[#12304A] text-sm">{caseData.inmate_name}</strong>
                <span className="font-mono text-[11px] text-[#667085] block">
                  {caseData.inmate_number} · NIC: {caseData.NIC || 'Not Recorded'}
                </span>
              </div>
              <div>
                <span className="text-[#667085] block">Court Jurisdiction</span>
                <strong className="text-[#12304A]">{caseData.court_name}</strong>
                <span className="text-[11px] text-[#667085] block">
                  {formatEnumLabel(caseData.case_type)} · {caseData.court_location || 'Jurisdiction'}
                </span>
              </div>
              <div>
                <span className="text-[#667085] block">Legal & Bail Status</span>
                <span className="font-semibold text-[#12304A]">{formatEnumLabel(caseData.legal_status)}</span>
                <span className="text-[#667085]"> · Bail: {formatEnumLabel(caseData.bail_status)}</span>
                {Number(caseData.bail_amount) > 0 && (
                  <span className="text-[#1E5A7A] font-mono"> (LKR {Number(caseData.bail_amount).toLocaleString()})</span>
                )}
              </div>
              <div>
                <span className="text-[#667085] block">Filing / Next Hearing</span>
                <span className="font-medium text-[#12304A]">
                  Filed: {formatDate(caseData.filing_date)} · Next: {formatDate(caseData.next_hearing_date)}
                </span>
                <span className="text-[11px] text-[#667085] block">
                  Prosecution: {caseData.prosecuting_agency || 'Sri Lanka Police'}
                </span>
              </div>
            </div>

            {(caseData.case_description || caseData.sentence_details || caseData.remarks) && (
              <div className="space-y-2 mb-5">
                {caseData.case_description && (
                  <div>
                    <h4 className="font-bold text-[#12304A] mb-1">Case Particulars</h4>
                    <p className="text-[#1F2933] bg-white p-3 rounded-lg border border-[#D9E2EC]">{caseData.case_description}</p>
                  </div>
                )}
                {caseData.sentence_details && (
                  <div>
                    <h4 className="font-bold text-[#12304A] mb-1">Sentence Directive</h4>
                    <p className="text-[#1F2933] bg-indigo-50/50 p-3 rounded-lg border border-indigo-200">{caseData.sentence_details}</p>
                  </div>
                )}
                {caseData.remarks && (
                  <div>
                    <h4 className="font-bold text-[#12304A] mb-1">Officer Remarks</h4>
                    <p className="text-[#667085] bg-white p-2.5 rounded-lg border border-[#D9E2EC]">{caseData.remarks}</p>
                  </div>
                )}
              </div>
            )}

            {/* Associated Court Hearings */}
            <div className="mb-5">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-bold text-[#12304A] flex items-center gap-1.5">
                  <Calendar size={14} className="text-[#1E5A7A]" /> Associated Court Hearings ({caseData.hearings?.length || 0})
                </h4>
                <button
                  type="button"
                  onClick={() => onScheduleHearing(caseData)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E5A7A] hover:underline"
                >
                  <Plus size={12} /> Schedule Hearing
                </button>
              </div>
              {(!caseData.hearings || caseData.hearings.length === 0) ? (
                <p className="text-[#667085] py-4 text-center border border-[#D9E2EC] rounded-xl bg-[#F4F7F9]/50">
                  No court hearings recorded for this case yet.
                </p>
              ) : (
                <div className="divide-y divide-[#D9E2EC] border border-[#D9E2EC] rounded-xl overflow-hidden">
                  {caseData.hearings.map((h) => (
                    <div key={h.hearing_id} className="p-3 bg-[#F4F7F9]/40 flex justify-between items-start gap-3">
                      <div>
                        <div className="font-semibold text-[#12304A]">
                          <span className="font-mono">{formatDate(h.hearing_date)}</span> at {h.hearing_time || '—'} · {h.court_name}
                        </div>
                        <div className="text-[11px] text-[#667085]">
                          {formatEnumLabel(h.hearing_type)} {h.judge_name ? `· ${h.judge_name}` : ''}
                        </div>
                        {h.outcome && <p className="text-[11px] text-[#1F2933] mt-1">Outcome: {h.outcome}</p>}
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getHearingStatusBadge(h.hearing_status, Number(h.is_overdue) === 1)}`}>
                        {Number(h.is_overdue) === 1 ? 'Overdue' : formatEnumLabel(h.hearing_status)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Associated Legal Documents */}
            <div className="mb-5">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-bold text-[#12304A] flex items-center gap-1.5">
                  <ScrollText size={14} className="text-[#1E5A7A]" /> Linked Legal Documents ({caseData.documents?.length || 0})
                </h4>
                <button
                  type="button"
                  onClick={() => onUploadDocument(caseData)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E5A7A] hover:underline"
                >
                  <Plus size={12} /> Attach Document
                </button>
              </div>
              {(!caseData.documents || caseData.documents.length === 0) ? (
                <p className="text-[#667085] py-4 text-center border border-[#D9E2EC] rounded-xl bg-[#F4F7F9]/50">
                  No documents linked to this case yet.
                </p>
              ) : (
                <div className="divide-y divide-[#D9E2EC] border border-[#D9E2EC] rounded-xl overflow-hidden">
                  {caseData.documents.map((d) => (
                    <div key={d.document_id} className="p-3 bg-white flex justify-between items-center gap-3">
                      <div>
                        <div className="font-semibold text-[#12304A]">{d.title}</div>
                        <div className="text-[11px] text-[#667085]">
                          {d.document_reference} · {formatEnumLabel(d.document_type)} · {formatDate(d.created_at)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getDocumentStatusBadge(d.verification_status)}`}>
                          {formatEnumLabel(d.verification_status)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onPreviewDocument(d)}
                          className="p-1.5 rounded border border-[#D9E2EC] text-[#12304A] hover:bg-[#F4F7F9]"
                          title="Preview Document"
                        >
                          <Eye size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDownloadDocument(d)}
                          className="p-1.5 rounded border border-[#D9E2EC] text-[#1E5A7A] hover:bg-[#F4F7F9]"
                          title="Download Document"
                        >
                          <Download size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-[#D9E2EC]">
              <button
                type="button"
                onClick={() => onEditCase(caseData)}
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#1E5A7A] text-[#1E5A7A] hover:bg-[#1E5A7A] hover:text-white rounded-lg font-semibold transition-colors"
              >
                <Edit3 size={14} /> Edit Case Details
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg font-semibold"
              >
                Close Dossier
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function HearingFormModal({
  isOpen,
  isEdit,
  formData,
  setFormData,
  casesList,
  submitting,
  onClose,
  onSubmit
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl max-h-[92vh] overflow-y-auto border border-[#D9E2EC]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-[#D9E2EC]">
          <h3 className="font-bold text-base text-[#12304A] flex items-center gap-2">
            <Calendar size={18} className="text-[#1E5A7A]" />
            {isEdit ? `Edit Hearing / Outcome — ${formData.hearing_code || formData.hearing_id}` : 'Schedule Court Hearing'}
          </h3>
          <button type="button" onClick={onClose} className="text-[#667085] hover:text-[#12304A]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3.5 text-xs">
          {!isEdit ? (
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Authorized Court Case *</label>
              <select
                required
                value={formData.case_id}
                onChange={(e) => {
                  const chosen = casesList.find(c => c.case_id === e.target.value);
                  setFormData({
                    ...formData,
                    case_id: e.target.value,
                    court_name: chosen?.court_name || formData.court_name
                  });
                }}
                className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg bg-white text-[#1F2933] focus:outline-none focus:border-[#6FB8C8]"
              >
                <option value="">-- Select Registered Case --</option>
                {casesList.map((c) => (
                  <option key={c.case_id} value={c.case_id}>
                    {c.case_number} — {c.inmate_name} ({c.court_name})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="bg-[#F4F7F9] px-3 py-2 rounded-lg border border-[#D9E2EC] text-[#12304A]">
              <strong>Case:</strong> {formData.case_number} · <strong>Inmate:</strong> {formData.inmate_name}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Hearing Date *</label>
              <input
                type="date"
                required
                value={formData.hearing_date}
                onChange={(e) => setFormData({ ...formData, hearing_date: e.target.value })}
                className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Hearing Time *</label>
              <input
                type="time"
                required
                value={formData.hearing_time}
                onChange={(e) => setFormData({ ...formData, hearing_time: e.target.value })}
                className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Court Name *</label>
              <input
                type="text"
                required
                value={formData.court_name}
                onChange={(e) => setFormData({ ...formData, court_name: e.target.value })}
                className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Court Room</label>
              <input
                type="text"
                value={formData.court_room}
                onChange={(e) => setFormData({ ...formData, court_room: e.target.value })}
                className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Hearing Type</label>
              <select
                value={formData.hearing_type}
                onChange={(e) => setFormData({ ...formData, hearing_type: e.target.value })}
                className="w-full px-2.5 py-2 border border-[#D9E2EC] rounded-lg bg-white"
              >
                {HEARING_TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Hearing Status</label>
              <select
                value={formData.hearing_status}
                onChange={(e) => setFormData({ ...formData, hearing_status: e.target.value })}
                className="w-full px-2.5 py-2 border border-[#D9E2EC] rounded-lg bg-white"
              >
                {HEARING_STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Attendance Mode</label>
              <select
                value={formData.attendance_required}
                onChange={(e) => setFormData({ ...formData, attendance_required: e.target.value })}
                className="w-full px-2.5 py-2 border border-[#D9E2EC] rounded-lg bg-white"
              >
                {ATTENDANCE_MODE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Presiding Judge / Magistrate</label>
              <input
                type="text"
                placeholder="e.g. Hon. Justice K. M. Senanayake"
                value={formData.judge_name}
                onChange={(e) => setFormData({ ...formData, judge_name: e.target.value })}
                className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Next Adjourned Hearing Date</label>
              <input
                type="date"
                value={formData.next_hearing_date}
                onChange={(e) => setFormData({ ...formData, next_hearing_date: e.target.value })}
                className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#12304A] mb-1">
              Proceeding Outcome {isEdit && formData.hearing_status === 'COMPLETED' ? '*' : ''}
            </label>
            <textarea
              rows="2"
              required={isEdit && formData.hearing_status === 'COMPLETED'}
              placeholder="Record court directive, bail verdict, or proceeding outcome..."
              value={formData.outcome}
              onChange={(e) => setFormData({ ...formData, outcome: e.target.value })}
              className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="inline-flex items-center gap-2 text-[#12304A] font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(formData.escort_required)}
                onChange={(e) => setFormData({ ...formData, escort_required: e.target.checked })}
                className="rounded border-[#D9E2EC]"
              />
              Prison Escort & Production Required
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#D9E2EC]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[#D9E2EC] rounded-lg font-semibold text-[#667085] hover:bg-[#F4F7F9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-[#12304A] hover:bg-[#1E5A7A] disabled:opacity-60 text-white rounded-lg font-semibold"
            >
              {submitting ? 'Saving...' : isEdit ? 'Save Hearing Update' : 'Schedule Hearing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function HearingDetailModal({ hearing, loading, onClose, onEditHearing, onOpenCase }) {
  if (!hearing && !loading) return null;
  const isOverdue = hearing && Number(hearing.is_overdue) === 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl border border-[#D9E2EC] text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        {loading || !hearing ? (
          <div className="py-10">
            <LoadingSpinner text="Loading hearing details..." />
          </div>
        ) : (
          <>
            <div className="flex justify-between items-start gap-3 mb-4 pb-3 border-b border-[#D9E2EC]">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-bold text-[#1E5A7A]">{hearing.hearing_code || hearing.hearing_id}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getHearingStatusBadge(hearing.hearing_status, isOverdue)}`}>
                    {isOverdue ? 'Overdue Hearing' : formatEnumLabel(hearing.hearing_status)}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#12304A] mt-1">{hearing.court_name}</h3>
              </div>
              <button type="button" onClick={onClose} className="text-[#667085] hover:text-[#12304A]">
                <X size={18} />
              </button>
            </div>

            {isOverdue && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center gap-2">
                <AlertTriangle size={16} className="flex-shrink-0" />
                <span>This scheduled court hearing date has passed and requires outcome logging or rescheduling.</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 bg-[#F4F7F9] p-4 rounded-xl border border-[#D9E2EC] mb-4">
              <div>
                <span className="text-[#667085] block">Hearing Date & Time</span>
                <strong className="text-[#12304A] font-mono">
                  {formatDate(hearing.hearing_date)} · {hearing.hearing_time || '09:30:00'}
                </strong>
              </div>
              <div>
                <span className="text-[#667085] block">Court Room / Type</span>
                <strong className="text-[#12304A]">{hearing.court_room || 'Room 01'}</strong>
                <span className="text-[#667085]"> ({formatEnumLabel(hearing.hearing_type)})</span>
              </div>
              <div>
                <span className="text-[#667085] block">Case Reference</span>
                <strong className="font-mono text-[#1E5A7A]">{hearing.case_number}</strong>
                <span className="block text-[11px] text-[#667085] truncate">{hearing.offence}</span>
              </div>
              <div>
                <span className="text-[#667085] block">Inmate</span>
                <strong className="text-[#12304A]">{hearing.inmate_name}</strong>
                <span className="block font-mono text-[11px] text-[#667085]">{hearing.inmate_number}</span>
              </div>
              <div>
                <span className="text-[#667085] block">Presiding Judge</span>
                <span className="text-[#12304A] font-medium">{hearing.judge_name || 'Not Assigned'}</span>
              </div>
              <div>
                <span className="text-[#667085] block">Production / Escort</span>
                <span className="text-[#12304A] font-medium">
                  {formatEnumLabel(hearing.attendance_required)} · Escort: {hearing.escort_required ? 'Required' : 'Not Required'}
                </span>
              </div>
            </div>

            {hearing.outcome && (
              <div className="mb-3">
                <h4 className="font-bold text-[#12304A] mb-1">Recorded Judicial Outcome</h4>
                <p className="p-3 rounded-lg border border-[#D9E2EC] bg-white text-[#1F2933]">{hearing.outcome}</p>
              </div>
            )}
            {hearing.remarks && (
              <div className="mb-4">
                <h4 className="font-bold text-[#12304A] mb-1">Remarks</h4>
                <p className="p-2.5 rounded-lg border border-[#D9E2EC] bg-white text-[#667085]">{hearing.remarks}</p>
              </div>
            )}

            <div className="flex flex-wrap justify-between items-center gap-2 pt-3 border-t border-[#D9E2EC]">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onEditHearing(hearing)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1E5A7A] hover:bg-[#12304A] text-white rounded-lg font-semibold"
                >
                  <Edit3 size={13} /> Edit / Update Outcome
                </button>
                <button
                  type="button"
                  onClick={() => onOpenCase(hearing.case_id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D9E2EC] text-[#12304A] hover:bg-[#F4F7F9] rounded-lg font-semibold"
                >
                  View Linked Case
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-[#D9E2EC] text-[#667085] hover:bg-[#F4F7F9] rounded-lg font-semibold"
              >
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function DocumentUploadModal({
  isOpen,
  formData,
  setFormData,
  selectedFile,
  onFileChange,
  fileError,
  inmatesList,
  casesList,
  submitting,
  onClose,
  onSubmit
}) {
  if (!isOpen) return null;

  const filteredCases = formData.inmate_id
    ? casesList.filter(c => c.inmate_id === formData.inmate_id)
    : casesList;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-[#D9E2EC] max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-[#D9E2EC]">
          <h3 className="font-bold text-base text-[#12304A] flex items-center gap-2">
            <ScrollText size={18} className="text-[#1E5A7A]" /> Upload & Archive Legal Document
          </h3>
          <button type="button" onClick={onClose} className="text-[#667085] hover:text-[#12304A]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-[#12304A] mb-1">Authorized Inmate *</label>
            <select
              required
              value={formData.inmate_id}
              onChange={(e) => setFormData({ ...formData, inmate_id: e.target.value, case_id: '' })}
              className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg bg-white text-[#1F2933]"
            >
              <option value="">-- Select Prison Inmate --</option>
              {inmatesList.map((inm) => (
                <option key={inm.inmate_id} value={inm.inmate_id}>
                  {inm.inmate_number} — {inm.full_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#12304A] mb-1">Related Court Case (Optional)</label>
            <select
              value={formData.case_id}
              onChange={(e) => setFormData({ ...formData, case_id: e.target.value })}
              className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg bg-white text-[#1F2933]"
            >
              <option value="">-- General Inmate Legal Document (No Specific Case) --</option>
              {filteredCases.map((c) => (
                <option key={c.case_id} value={c.case_id}>
                  {c.case_number} — {c.court_name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Document Type *</label>
              <select
                value={formData.document_type}
                onChange={(e) => setFormData({ ...formData, document_type: e.target.value })}
                className="w-full px-2.5 py-2 border border-[#D9E2EC] rounded-lg bg-white"
              >
                {DOCUMENT_TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#12304A] mb-1">Initial Verification Status</label>
              <select
                value={formData.verification_status}
                onChange={(e) => setFormData({ ...formData, verification_status: e.target.value })}
                className="w-full px-2.5 py-2 border border-[#D9E2EC] rounded-lg bg-white"
              >
                {DOCUMENT_STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#12304A] mb-1">Document Title / Headline *</label>
            <input
              type="text"
              required
              placeholder="e.g. Certified Production Warrant - HC/COL/891"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#12304A] mb-1">
              Attachment File (PDF, DOC, DOCX, JPG, PNG · Max 10 MB)
            </label>
            <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-[#D9E2EC] hover:border-[#6FB8C8] rounded-xl cursor-pointer bg-[#F4F7F9]/60 transition-colors">
              <Upload size={20} className="text-[#1E5A7A] mb-1" />
              <span className="font-medium text-[#12304A]">
                {selectedFile ? selectedFile.name : 'Click to attach scanned order or digital filing'}
              </span>
              {selectedFile && (
                <span className="text-[11px] text-[#667085] mt-0.5">{formatFileSize(selectedFile.size)}</span>
              )}
              <input
                type="file"
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                onChange={onFileChange}
                className="hidden"
              />
            </label>
            {fileError && (
              <p className="mt-1 text-[11px] text-red-600 flex items-center gap-1">
                <ShieldAlert size={12} /> {fileError}
              </p>
            )}
          </div>

          <div>
            <label className="block font-semibold text-[#12304A] mb-1">Registry Remarks</label>
            <textarea
              rows="2"
              placeholder="Court seal verification, clerk notes..."
              value={formData.remarks}
              onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
              className="w-full px-3 py-2 border border-[#D9E2EC] rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#D9E2EC]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[#D9E2EC] rounded-lg font-semibold text-[#667085] hover:bg-[#F4F7F9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || Boolean(fileError)}
              className="px-5 py-2 bg-[#12304A] hover:bg-[#1E5A7A] disabled:opacity-60 text-white rounded-lg font-semibold"
            >
              {submitting ? 'Uploading...' : 'Archive Document'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DocumentPreviewModal({
  doc,
  previewState,
  onClose,
  onDownload,
  onRequestVerify
}) {
  if (!doc) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-xl border border-[#D9E2EC] max-h-[92vh] overflow-y-auto text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-start gap-3 mb-4 pb-3 border-b border-[#D9E2EC]">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono font-bold text-[#1E5A7A]">{doc.document_reference}</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getDocumentStatusBadge(doc.verification_status)}`}>
                {formatEnumLabel(doc.verification_status)}
              </span>
            </div>
            <h3 className="text-base font-bold text-[#12304A] mt-1">{doc.title}</h3>
            <p className="text-[#667085] mt-0.5">
              {formatEnumLabel(doc.document_type)} · Inmate: <strong className="text-[#12304A]">{doc.inmate_name}</strong>
              {doc.case_number ? ` · Case: ${doc.case_number}` : ''} · {formatFileSize(doc.file_size)}
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-[#667085] hover:text-[#12304A]">
            <X size={18} />
          </button>
        </div>

        <div className="border border-[#D9E2EC] rounded-xl bg-[#F4F7F9] overflow-hidden mb-4 min-h-[260px] flex items-center justify-center">
          {previewState.loading ? (
            <LoadingSpinner text="Loading authorized document preview..." />
          ) : previewState.error ? (
            <div className="p-6 text-center text-red-600">{previewState.error}</div>
          ) : previewState.type === 'pdf' && previewState.url ? (
            <iframe title={doc.title} src={previewState.url} className="w-full h-[420px] bg-white" />
          ) : previewState.type === 'image' && previewState.url ? (
            <img src={previewState.url} alt={doc.title} className="max-h-[420px] object-contain p-2" />
          ) : previewState.text ? (
            <pre className="w-full p-4 text-xs font-mono text-[#1F2933] whitespace-pre-wrap bg-white">{previewState.text}</pre>
          ) : (
            <div className="p-8 text-center text-[#667085]">
              <FileText size={32} className="mx-auto mb-2 text-[#667085]" />
              <p>Preview is unavailable for this binary format ({doc.original_name || doc.mime_type}). Use Download Certified Copy below.</p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap justify-between items-center gap-2 pt-3 border-t border-[#D9E2EC]">
          <div className="flex flex-wrap gap-2">
            {doc.verification_status !== 'VERIFIED' && (
              <button
                type="button"
                onClick={() => onRequestVerify(doc, 'VERIFIED')}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold"
              >
                <CheckCircle2 size={14} /> Verify Document
              </button>
            )}
            {doc.verification_status !== 'REJECTED' && (
              <button
                type="button"
                onClick={() => onRequestVerify(doc, 'REJECTED')}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-red-200 text-red-700 hover:bg-red-50 rounded-lg font-semibold"
              >
                <AlertTriangle size={14} /> Reject
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onDownload(doc)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1E5A7A] hover:bg-[#12304A] text-white rounded-lg font-semibold"
            >
              <Download size={14} /> Download Certified Copy
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[#D9E2EC] text-[#667085] hover:bg-[#F4F7F9] rounded-lg font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function InmateDossierModal({
  dossier,
  loading,
  onClose,
  onOpenCase,
  onPreviewDocument,
  onDownloadDocument
}) {
  if (!dossier && !loading) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-xl border border-[#D9E2EC] max-h-[92vh] overflow-y-auto text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        {loading || !dossier ? (
          <div className="py-12">
            <LoadingSpinner text="Loading inmate legal dossier..." />
          </div>
        ) : (
          <>
            <div className="flex justify-between items-start gap-3 mb-4 pb-3 border-b border-[#D9E2EC]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#12304A]/10 text-[#12304A] flex items-center justify-center">
                  <Users size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#12304A]">{dossier.inmate.full_name}</h3>
                  <p className="font-mono text-[11px] text-[#1E5A7A]">
                    {dossier.inmate.inmate_number} · NIC: {dossier.inmate.NIC || 'Not Recorded'} · {dossier.inmate.prison_name}
                  </p>
                </div>
              </div>
              <button type="button" onClick={onClose} className="text-[#667085] hover:text-[#12304A]">
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F4F7F9] p-3.5 rounded-xl border border-[#D9E2EC] mb-5">
              <div>
                <span className="text-[#667085] block">Legal Classification</span>
                <strong className="text-[#12304A]">{formatEnumLabel(dossier.inmate.legal_status)}</strong>
              </div>
              <div>
                <span className="text-[#667085] block">Custody Status</span>
                <strong className="text-[#12304A]">{formatEnumLabel(dossier.inmate.inmate_status)}</strong>
              </div>
              <div>
                <span className="text-[#667085] block">Admission Date</span>
                <strong className="text-[#12304A]">{formatDate(dossier.inmate.admission_date)}</strong>
              </div>
              <div>
                <span className="text-[#667085] block">Gender / Nationality</span>
                <strong className="text-[#12304A]">{dossier.inmate.gender} · {dossier.inmate.nationality}</strong>
              </div>
            </div>

            {/* Associated Cases */}
            <div className="mb-5">
              <h4 className="font-bold text-[#12304A] mb-2 flex items-center gap-1.5">
                <Scale size={14} className="text-[#1E5A7A]" /> Associated Court Cases ({dossier.cases.length})
              </h4>
              {dossier.cases.length === 0 ? (
                <p className="text-[#667085] p-4 border border-[#D9E2EC] rounded-xl text-center">No court cases recorded.</p>
              ) : (
                <div className="divide-y divide-[#D9E2EC] border border-[#D9E2EC] rounded-xl overflow-hidden">
                  {dossier.cases.map((c) => (
                    <div key={c.case_id} className="p-3 bg-white flex justify-between items-center gap-3">
                      <div>
                        <div className="font-semibold text-[#12304A]">
                          <span className="font-mono text-[#1E5A7A]">{c.case_number}</span> · {c.court_name}
                        </div>
                        <div className="text-[11px] text-[#667085]">{c.offence}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getCaseStatusBadge(c.case_status)}`}>
                          {formatEnumLabel(c.case_status)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenCase(c.case_id);
                          }}
                          className="px-2.5 py-1 bg-[#F4F7F9] hover:bg-[#D9E2EC] text-[#12304A] rounded font-semibold"
                        >
                          Case Dossier
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Court Hearing History */}
            <div className="mb-5">
              <h4 className="font-bold text-[#12304A] mb-2 flex items-center gap-1.5">
                <Calendar size={14} className="text-[#1E5A7A]" /> Court Hearing History ({dossier.hearings.length})
              </h4>
              {dossier.hearings.length === 0 ? (
                <p className="text-[#667085] p-4 border border-[#D9E2EC] rounded-xl text-center">No hearing history recorded.</p>
              ) : (
                <div className="divide-y divide-[#D9E2EC] border border-[#D9E2EC] rounded-xl overflow-hidden">
                  {dossier.hearings.map((h) => (
                    <div key={h.hearing_id} className="p-3 bg-[#F4F7F9]/40 flex justify-between items-start gap-3">
                      <div>
                        <div className="font-semibold text-[#12304A]">
                          <span className="font-mono">{formatDate(h.hearing_date)}</span> · {h.court_name} ({h.case_number})
                        </div>
                        <div className="text-[11px] text-[#667085]">{formatEnumLabel(h.hearing_type)}</div>
                        {h.outcome && <div className="text-[11px] text-[#1F2933] mt-0.5">Outcome: {h.outcome}</div>}
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getHearingStatusBadge(h.hearing_status, Number(h.is_overdue) === 1)}`}>
                        {Number(h.is_overdue) === 1 ? 'Overdue' : formatEnumLabel(h.hearing_status)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Related Documents */}
            <div className="mb-4">
              <h4 className="font-bold text-[#12304A] mb-2 flex items-center gap-1.5">
                <ScrollText size={14} className="text-[#1E5A7A]" /> Related Legal Documents ({dossier.documents.length})
              </h4>
              {dossier.documents.length === 0 ? (
                <p className="text-[#667085] p-4 border border-[#D9E2EC] rounded-xl text-center">No legal documents archived for this inmate.</p>
              ) : (
                <div className="divide-y divide-[#D9E2EC] border border-[#D9E2EC] rounded-xl overflow-hidden">
                  {dossier.documents.map((d) => (
                    <div key={d.document_id} className="p-3 bg-white flex justify-between items-center gap-3">
                      <div>
                        <div className="font-semibold text-[#12304A]">{d.title}</div>
                        <div className="text-[11px] text-[#667085]">
                          {d.document_reference} · {formatEnumLabel(d.document_type)} · {formatDate(d.created_at)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getDocumentStatusBadge(d.verification_status)}`}>
                          {formatEnumLabel(d.verification_status)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onPreviewDocument(d)}
                          className="p-1.5 rounded border border-[#D9E2EC] text-[#12304A] hover:bg-[#F4F7F9]"
                          title="Preview Document"
                        >
                          <Eye size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDownloadDocument(d)}
                          className="p-1.5 rounded border border-[#D9E2EC] text-[#1E5A7A] hover:bg-[#F4F7F9]"
                          title="Download Document"
                        >
                          <Download size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-[#D9E2EC]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-[#12304A] hover:bg-[#1E5A7A] text-white rounded-lg font-semibold"
              >
                Close Dossier
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
