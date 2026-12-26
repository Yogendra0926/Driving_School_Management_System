import { create } from "zustand";

// Always initialize dark=false so SSR HTML matches first client render (prevents hydration mismatch).
// Theme preference is hydrated from localStorage inside Providers on mount.
export const useAppStore = create((set) => ({
  modal: null,
  toast: "",
  dark: false,
  hydrated: false,
  hydrateTheme: () => {
    if (typeof window === "undefined") return;
    try {
      const isDark = window.localStorage.getItem("theme") === "dark";
      document.documentElement.classList.toggle("dark", isDark);
      set({ dark: isDark, hydrated: true });
    } catch {
      set({ hydrated: true });
    }
  },
  toggleTheme: () =>
    set((s) => {
      const next = !s.dark;
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem("theme", next ? "dark" : "light");
        } catch {}
        document.documentElement.classList.toggle("dark", next);
      }
      return { dark: next };
    }),
  setModal: (modal) => set({ modal }),
  setToast: (toast) => set({ toast }),
}));
