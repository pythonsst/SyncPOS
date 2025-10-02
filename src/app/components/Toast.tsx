import { signal } from "@preact/signals";

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'printer';

export type Toast = { 
  id: string; 
  text: string; 
  type: ToastType;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
};

const toasts = signal<Toast[]>([]);

export function notify(text: string, type: ToastType = 'info', duration = 1600, action?: Toast['action']) {
  const id = crypto.randomUUID();
  const toast: Toast = { id, text, type, duration, action };
  toasts.value = [...toasts.value, toast];
  
  setTimeout(() => { 
    toasts.value = toasts.value.filter(t => t.id !== id); 
  }, duration);
  
  return id;
}

export function notifyPrinterSuccess(printerName: string, _jobType: string) {
  return notify(
    `✅ Printed on ${printerName}`,
    'success',
    3000
  );
}

export function notifyPrinterError(printerName: string, error: string) {
  return notify(
    `❌ Print failed on ${printerName}: ${error}`,
    'error',
    5000
  );
}

export function notifyPrinterQueue(printerName: string, queueLength: number) {
  return notify(
    `🖨️ ${printerName} has ${queueLength} jobs in queue`,
    'printer',
    2000
  );
}

export function notifyPrinterSelection(_printers: string[]) {
  return notify(
    `🖨️ Select printer for print job`,
    'info',
    0, // Don't auto-dismiss
    {
      label: 'Choose Printer',
      onClick: () => {
        // This will be handled by the printer selection component
        console.log('Open printer selection');
      }
    }
  );
}

export function removeToast(id: string) {
  toasts.value = toasts.value.filter(t => t.id !== id);
}

export default function ToastHost() {
  return (
    <div class="toast-host">
      {toasts.value.map(t => (
        <div 
          class={`toast toast-${t.type}`} 
          key={t.id}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            minWidth: '300px',
            maxWidth: '400px'
          }}
        >
          <span style={{ flex: 1 }}>{t.text}</span>
          {t.action && (
            <button 
              class="toast-action-btn"
              onClick={t.action.onClick}
              style={{
                background: 'var(--accent)',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              {t.action.label}
            </button>
          )}
          <button 
            class="toast-close"
            onClick={() => removeToast(t.id)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '4px',
              fontSize: '16px',
              lineHeight: 1
            }}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
