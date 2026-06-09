import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmModal({
  isOpen,
  title,
  message,
  confirmText = '确定',
  cancelText = '取消',
  type = 'warning',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!isOpen) return null;

  const typeStyles = {
    danger: {
      icon: <AlertTriangle size={32} className="text-red-500" />,
      headerBg: 'bg-gradient-to-r from-red-500 to-orange-500',
      confirmBtn: 'bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600',
    },
    warning: {
      icon: <AlertTriangle size={32} className="text-orange-500" />,
      headerBg: 'bg-gradient-to-r from-orange-500 to-amber-500',
      confirmBtn: 'bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600',
    },
    info: {
      icon: <AlertTriangle size={32} className="text-blue-500" />,
      headerBg: 'bg-gradient-to-r from-blue-500 to-cyan-500',
      confirmBtn: 'bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600',
    },
  };

  const styles = typeStyles[type];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onCancel}
        data-testid="confirm-modal-overlay"
      />
      <div
        className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl animate-scale-in"
        style={{
          animation: 'scaleIn 0.3s ease',
        }}
        data-testid="confirm-modal"
      >
        <div className={`${styles.headerBg} p-6 rounded-t-3xl`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
                {styles.icon}
              </div>
              <h2 className="text-xl font-bold text-white">{title}</h2>
            </div>
            <button
              onClick={onCancel}
              className="p-2 hover:bg-white/20 rounded-full transition-colors"
              data-testid="confirm-modal-close"
            >
              <X size={20} className="text-white" />
            </button>
          </div>
        </div>

        <div className="p-6">
          <p className="text-gray-600 text-center mb-6">{message}</p>

          <div className="flex gap-3">
            <button
              onClick={onCancel}
              className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-xl transition-colors"
              data-testid="confirm-modal-cancel"
            >
              {cancelText}
            </button>
            <button
              onClick={onConfirm}
              className={`flex-1 px-6 py-3 ${styles.confirmBtn} text-white font-medium rounded-xl shadow-lg hover:shadow-xl transition-all`}
              data-testid="confirm-modal-confirm"
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
