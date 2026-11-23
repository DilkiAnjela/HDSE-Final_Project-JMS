import { ACCOUNT_STATUS_LABELS } from '../../utils/constants';

const statusStyles = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING_ACTIVATION: 'bg-amber-50 text-amber-700 border-amber-200',
  PENDING_MFA_SETUP: 'bg-blue-50 text-blue-700 border-blue-200',
  DISABLED: 'bg-red-50 text-red-700 border-red-200',
  INACTIVE: 'bg-gray-100 text-gray-600 border-gray-200',
  SUSPENDED: 'bg-orange-50 text-orange-700 border-orange-200'
};

export default function StatusBadge({ status }) {
  const label = ACCOUNT_STATUS_LABELS[status] || status;
  const style = statusStyles[status] || 'bg-gray-100 text-gray-600 border-gray-200';

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}>
      {label}
    </span>
  );
}
