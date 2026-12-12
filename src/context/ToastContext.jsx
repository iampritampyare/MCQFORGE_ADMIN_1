import { createContext, useCallback, useContext, useState } from "react";

const ToastContext = createContext(null);

let toastIdCounter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    ({ type = "info", title, message, duration = 4000 }) => {
      const id = ++toastIdCounter;
      setToasts((prev) => [...prev, { id, type, title, message }]);
      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
      return id;
    },
    [removeToast]
  );

  const toast = useCallback(
    {
      success: (message, title = "Success") => addToast({ type: "success", title, message }),
      error: (message, title = "Error") => addToast({ type: "error", title, message, duration: 5500 }),
      warning: (message, title = "Warning") => addToast({ type: "warning", title, message }),
      info: (message, title = "Info") => addToast({ type: "info", title, message }),
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [addToast]
  );

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast, toast }}>
      {children}
    </ToastContext.Provider>
  );
}

export function useToastContext() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToastContext must be used within a ToastProvider");
  }
  return ctx;
}
