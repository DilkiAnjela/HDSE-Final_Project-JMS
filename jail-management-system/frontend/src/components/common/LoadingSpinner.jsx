import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ fullScreen = false, size = 24, text = '' }) {
  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-[#F4F7F9] flex items-center justify-center z-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="animate-spin text-[#12304A]" size={40} />
          <p className="text-sm text-[#667085]">{text || 'Loading...'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-8">
      <Loader2 className="animate-spin text-[#12304A]" size={size} />
      {text && <span className="ml-2 text-sm text-[#667085]">{text}</span>}
    </div>
  );
}
