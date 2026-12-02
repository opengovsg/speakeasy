interface ToastButton {
  title: string;
  onClick: () => void;
}

interface Toast {
  id: number;
  tone: "error" | "warning";
  title: string;
  description?: string;
  button?: ToastButton;
}

interface ToastInput {
  title: string;
  description?: string;
  button?: ToastButton;
}

let toasts: Toast[] = [];
const listeners = new Set<() => void>();
let nextId = 0;

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function push(tone: Toast["tone"], input: ToastInput) {
  const id = nextId + 1;
  nextId = id;
  toasts = [...toasts, { id, tone, ...input }];
  emit();
  window.setTimeout(() => {
    toasts = toasts.filter((toast) => toast.id !== id);
    emit();
  }, 5000);
}

export const sileo = {
  error: (input: ToastInput) => {
    push("error", input);
  },
  warning: (input: Omit<ToastInput, "button">) => {
    push("warning", input);
  },
};

export function subscribeToasts(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function getToasts(): readonly Toast[] {
  return toasts;
}
