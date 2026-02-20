import { create } from "zustand";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastState {
  toasts: ToastItem[];
  addToast: (type: ToastType, message: string) => void;
  removeToast: (id: string) => void;
}

export const useToastStore = create<ToastState>()((set) => ({
  toasts: [],
  addToast: (type, message) =>
    set((state) => ({
      toasts: [
        ...state.toasts,
        { id: crypto.randomUUID(), type, message },
      ],
    })),
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));

// Standalone helper — usable outside React components (e.g. in store actions)
export const toast = {
  success: (message: string) =>
    useToastStore.getState().addToast("success", message),
  error: (message: string) =>
    useToastStore.getState().addToast("error", message),
  warning: (message: string) =>
    useToastStore.getState().addToast("warning", message),
  info: (message: string) =>
    useToastStore.getState().addToast("info", message),
};
