import { AlertTriangle } from 'lucide-react';

interface ConfirmActionModalProps {
  open: boolean;
  title: string;
  message: string;
  warning?: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmActionModal({
  open,
  title,
  message,
  warning,
  confirmLabel = 'Delete',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmActionModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        className="bg-white border border-[#D4CFC4] max-w-md w-full p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="p-2 bg-[#FEF2F2] text-[#991B1B] shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-lg font-semibold text-[#171C19]">{title}</h3>
            <p className="text-xs text-[#3F4842] leading-relaxed">{message}</p>
          </div>
        </div>

        {warning && (
          <div className="bg-[#FDF8EC] border border-[#E6D5A8] px-3.5 py-2.5 text-xs text-[#7C5808]">
            {warning}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#ECE9E1]">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold border border-[#D4CFC4] text-[#3F4842] hover:bg-[#FAF9F6] cursor-pointer disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onConfirm()}
            className="px-4 py-2 text-xs font-semibold bg-[#991B1B] text-white hover:bg-[#7F1D1D] cursor-pointer disabled:opacity-60"
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
