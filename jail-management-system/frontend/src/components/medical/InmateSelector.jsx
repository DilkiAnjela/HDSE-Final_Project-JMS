import { useState, useEffect, useMemo, useRef } from 'react';
import { Search, UserCheck, AlertCircle, RefreshCw, ChevronDown, X } from 'lucide-react';

/**
 * Searchable inmate dropdown backed by real MySQL inmate records.
 * Supports client-side instant filtering + optional backend search callback
 * for large facilities, displays selected patient metadata, and validates empty states.
 */
export default function InmateSelector({
  inmates = [],
  value = '',
  onChange,
  loading = false,
  error = '',
  onRetry,
  onSearchRemote,
  placeholder = 'Search by inmate number or full name...',
  disabled = false
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);
  const onSearchRemoteRef = useRef(onSearchRemote);
  const lastRemoteQueryRef = useRef('');

  useEffect(() => {
    onSearchRemoteRef.current = onSearchRemote;
  }, [onSearchRemote]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!onSearchRemoteRef.current || !open) return undefined;
    const trimmed = query.trim();
    if (trimmed === lastRemoteQueryRef.current) return undefined;

    const timer = setTimeout(() => {
      lastRemoteQueryRef.current = trimmed;
      onSearchRemoteRef.current?.(trimmed);
    }, 300);
    return () => clearTimeout(timer);
  }, [query, open]);

  const selectedInmate = useMemo(
    () => inmates.find((inm) => inm.inmate_id === value) || null,
    [inmates, value]
  );

  const filteredInmates = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return inmates;
    return inmates.filter((inm) => {
      const hay = [
        inm.inmate_number,
        inm.full_name,
        inm.prison_name,
        inm.cell_number,
        inm.NIC
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [inmates, query]);

  const handleSelect = (inmate) => {
    onChange(inmate.inmate_id, inmate);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="space-y-2 relative">
      {/* Selector Trigger */}
      <div className="relative">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((prev) => !prev)}
          className={`w-full flex items-center justify-between px-3 py-2.5 text-left text-xs rounded-lg border transition ${
            disabled
              ? 'bg-slate-100 text-slate-500 border-slate-200 cursor-not-allowed'
              : open
                ? 'bg-white border-[#12304A] ring-2 ring-[#6FB8C8]/25'
                : 'bg-white border-slate-200 hover:border-[#6FB8C8]'
          }`}
        >
          {loading ? (
            <span className="text-slate-400">Loading inmates from facility database...</span>
          ) : selectedInmate ? (
            <span className="font-medium text-[#12304A] truncate">
              {selectedInmate.inmate_number} &mdash; {selectedInmate.full_name}
              {selectedInmate.prison_name ? ` (${selectedInmate.prison_name})` : ''}
            </span>
          ) : (
            <span className="text-slate-400">-- Select an inmate patient --</span>
          )}
          <span className="flex items-center gap-1 ml-2 flex-shrink-0">
            {value && !disabled && (
              <span
                role="button"
                tabIndex={0}
                title="Clear selection"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange('', null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.stopPropagation();
                    onChange('', null);
                  }
                }}
                className="p-0.5 text-slate-400 hover:text-red-600 rounded"
              >
                <X size={13} />
              </span>
            )}
            <ChevronDown size={15} className={`text-slate-400 transition ${open ? 'rotate-180' : ''}`} />
          </span>
        </button>

        {/* Searchable Dropdown Panel */}
        {open && !disabled && (
          <div className="absolute z-40 mt-1.5 w-full bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden">
            <div className="p-2 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
              <Search size={14} className="text-slate-400 flex-shrink-0" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={placeholder}
                className="w-full bg-transparent text-xs text-slate-800 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {error ? (
              <div className="p-3 text-xs text-red-700 bg-red-50 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <AlertCircle size={14} />
                  {error}
                </span>
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-red-200 font-semibold hover:bg-red-100"
                  >
                    <RefreshCw size={11} />
                    Retry
                  </button>
                )}
              </div>
            ) : loading ? (
              <div className="p-4 text-center text-xs text-slate-400">
                Retrieving inmates...
              </div>
            ) : filteredInmates.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500">
                {inmates.length === 0
                  ? 'No active inmates are currently assigned to your prison facility.'
                  : 'No inmates match your search query.'}
              </div>
            ) : (
              <ul className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                {filteredInmates.map((inm) => {
                  const isSelected = inm.inmate_id === value;
                  return (
                    <li key={inm.inmate_id}>
                      <button
                        type="button"
                        onClick={() => handleSelect(inm)}
                        className={`w-full text-left px-3 py-2 text-xs transition flex items-center justify-between gap-2 ${
                          isSelected ? 'bg-[#6FB8C8]/15 text-[#12304A]' : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[#12304A] truncate">
                            {inm.full_name}
                          </div>
                          <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-2">
                            <span className="font-mono font-medium text-[#1E5A7A]">{inm.inmate_number}</span>
                            {inm.prison_name && <span>&bull; {inm.prison_name}</span>}
                            {inm.cell_number && (
                              <span>
                                &bull; Cell {inm.cell_number}
                                {inm.block ? ` (${inm.block})` : ''}
                              </span>
                            )}
                          </div>
                        </div>
                        {isSelected && <UserCheck size={14} className="text-[#12304A] flex-shrink-0" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Selected Patient Confirmation Card */}
      {selectedInmate && (
        <div className="p-2.5 rounded-lg bg-[#F4F7F9] border border-[#D9E2EC] text-[11px] grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div>
            <span className="text-[#667085] block">Inmate No</span>
            <strong className="font-mono text-[#12304A]">{selectedInmate.inmate_number}</strong>
          </div>
          <div>
            <span className="text-[#667085] block">Facility</span>
            <strong className="text-[#1F2933] truncate block">{selectedInmate.prison_name || 'Assigned Facility'}</strong>
          </div>
          <div>
            <span className="text-[#667085] block">Cell / Block</span>
            <strong className="text-[#1F2933]">
              {selectedInmate.cell_number
                ? `${selectedInmate.cell_number}${selectedInmate.block ? ` (${selectedInmate.block})` : ''}`
                : 'Unassigned'}
            </strong>
          </div>
          <div>
            <span className="text-[#667085] block">Gender / DOB</span>
            <strong className="text-[#1F2933]">
              {selectedInmate.gender || 'N/A'} {selectedInmate.date_of_birth ? `· ${selectedInmate.date_of_birth}` : ''}
            </strong>
          </div>
        </div>
      )}
    </div>
  );
}
