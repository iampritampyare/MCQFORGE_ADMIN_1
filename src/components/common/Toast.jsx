import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from "lucide-react";
import { useToastContext } from "../../context/ToastContext";

const STYLE_MAP = {
  success: {
    container: "border-emerald-200 bg-white text-slate-900",
    iconWrap: "text-emerald-600 bg-emerald-50",
    Icon: CheckCircle2,
  },
  error: {
    container: "border-rose-200 bg-white text-slate-900",
    iconWrap: "text-rose-600 bg-rose-50",
    Icon: AlertCircle,
  },
  warning: {
    container: "border-amber-200 bg-white text-slate-900",
    iconWrap: "text-amber-600 bg-amber-50",
    Icon: AlertTriangle,
  },
  info: {
    container: "border-indigo-200 bg-white text-slate-900",
    iconWrap: "text-indigo-600 bg-indigo-50",
    Icon: Info,
  },
};

export function ToastContainer() {
  const { toasts, removeToast } = useToastContext();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2.5 w-full max-w-sm pointer-events-none px-4 sm:px-0">
      {toasts.map((item) => {
        const cfg = STYLE_MAP[item.type] || STYLE_MAP.info;
        const Icon = cfg.Icon;
        return (
          <div
            key={item.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lg ${cfg.container}`}
          >
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${cfg.iconWrap}`}>
              <Icon className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              {item.title && <p className="text-xs font-semibold text-slate-900">{item.title}</p>}
              {item.message && <p className="text-xs text-slate-600 mt-0.5 break-words">{item.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => removeToast(item.id)}
              className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
