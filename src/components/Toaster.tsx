import { useSyncExternalStore } from "react";

import { getToasts, subscribeToasts } from "../lib/toast";

export const Toaster = ({ position = "bottom-right" }: { position?: "bottom-right" }) => {
  const items = useSyncExternalStore(subscribeToasts, getToasts, getToasts);

  if (items.length === 0) {
    return null;
  }

  return (
    <div
      data-position={position}
      className="fixed right-4 bottom-4 z-50 flex w-[min(100%-2rem,22rem)] flex-col gap-2"
    >
      {items.map((toast) => (
        <output
          key={toast.id}
          className="block rounded-lg bg-primary px-4 py-3 text-sm text-primary-foreground shadow-lg"
        >
          <p>{toast.title}</p>
          {toast.description !== undefined && toast.description !== "" ? (
            <p className="mt-1 text-muted-foreground">{toast.description}</p>
          ) : null}
          {toast.button ? (
            <button
              type="button"
              className="mt-2 text-sm font-medium underline"
              onClick={() => {
                toast.button?.onClick();
              }}
            >
              {toast.button.title}
            </button>
          ) : null}
        </output>
      ))}
    </div>
  );
};
