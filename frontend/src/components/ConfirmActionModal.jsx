import { createPortal } from "react-dom";
import { AlertTriangle, X } from "lucide-react";

export function ConfirmActionModal({
  isOpen,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Go Back",
  tone = "danger",
  isProcessing = false,
  onConfirm,
  onCancel,
}) {
  if (!isOpen) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[3px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-action-title"
    >
      <div className="modal-enter w-full max-w-sm liquid-glass-modal rounded-[28px] p-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-rose-300/25 bg-rose-500/15 text-rose-200">
              <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <h2
              id="confirm-action-title"
              className="text-base font-semibold tracking-tight text-white"
            >
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={isProcessing}
            aria-label="Close confirmation dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl text-zinc-300 hover:bg-white/10 hover:text-white transition-[background-color,color,transform] duration-150 active:scale-[0.96]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-zinc-200/90 mb-6">
          {description}
        </p>

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={isProcessing}
            className="cta-secondary rounded-2xl min-h-[42px] px-4 py-2 text-xs font-medium"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isProcessing}
            className={
              tone === "danger"
                ? "cta-danger rounded-2xl min-h-[42px] px-4 py-2 text-xs font-semibold disabled:opacity-50"
                : "cta-primary rounded-2xl min-h-[42px] px-4 py-2 text-xs font-semibold disabled:opacity-50"
            }
          >
            {isProcessing ? "Please wait..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
