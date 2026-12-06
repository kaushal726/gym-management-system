import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { PiCheckBold, PiWarningCircleBold } from "react-icons/pi";

interface ToastItem {
  id: number;
  text: string;
  tone: "success" | "error";
}

const ToastContext = createContext<(text: string, tone?: ToastItem["tone"]) => void>(() => undefined);
const TOAST_MIN_MS = 3200;
const TOAST_MAX_MS = 7000;
const TOAST_MS_PER_CHAR = 45;

/** A longer message stays long enough to be read. */
const visibleFor = (text: string) => Math.min(TOAST_MAX_MS, Math.max(TOAST_MIN_MS, text.length * TOAST_MS_PER_CHAR));
let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const show = useCallback((text: string, tone: ToastItem["tone"] = "success") => {
    const id = nextId++;
    setItems((list) => [...list.slice(-2), { id, text, tone }]);
    window.setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), visibleFor(text));
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast${t.tone === "error" ? " toast--error" : ""}`}>
            <span className="toast__icon" aria-hidden>
              {t.tone === "error" ? <PiWarningCircleBold /> : <PiCheckBold />}
            </span>
            <span className="toast__text">{t.text}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
