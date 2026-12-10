import { createContext, useCallback, useContext, useMemo, useState, ReactNode } from "react";

export type ToastKind = "success" | "error" | "info";

interface ToastItem {
    id: number;
    message: string;
    kind: ToastKind;
}

type ShowToast = (message: string, kind?: ToastKind) => void;

const ToastContext = createContext<ShowToast>(() => { });

export function useToast(): ShowToast {
    return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
    const [items, setItems] = useState<ToastItem[]>([]);

    const show = useCallback<ShowToast>((message, kind = "info") => {
        const id = Date.now() + Math.random();
        setItems((prev) => [...prev, { id, message, kind }]);
        setTimeout(() => {
            setItems((prev) => prev.filter((item) => item.id !== id));
        }, 4000);
    }, []);

    const value = useMemo(() => show, [show]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div className="toast-stack" role="status" aria-live="polite">
                {items.map((item) => (
                    <div key={item.id} className={`toast toast-${item.kind}`}>
                        {item.message}
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}
