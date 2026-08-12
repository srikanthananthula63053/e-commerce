import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { dismissToast, type Toast } from '../../store/slices/uiSlice';

const VARIANT_CLASSES: Record<Toast['variant'], string> = {
  success: 'bg-green-600',
  error: 'bg-red-600',
  info: 'bg-slate-900',
};

const AUTO_DISMISS_MS = 4000;

function ToastItem({ toast }: { toast: Toast }) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const timer = setTimeout(() => dispatch(dismissToast(toast.id)), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [toast.id, dispatch]);

  return (
    <div
      role="status"
      className={`rounded-md px-4 py-2 text-sm text-white shadow-lg ${VARIANT_CLASSES[toast.variant]}`}
    >
      {toast.message}
    </div>
  );
}

export function ToastViewport() {
  const toasts = useAppSelector((state) => state.ui.toasts);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <ToastItem toast={toast} />
        </div>
      ))}
    </div>
  );
}
