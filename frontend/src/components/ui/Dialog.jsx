"use client";

import { useEffect, useRef } from "react";
import { X, CheckCircle2 } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { Btn } from "@/components/ui/Button";

export function Dialog() {
  const modal = useAppStore((s) => s.modal);
  const toastMessage = useAppStore((s) => s.toast);
  const setModal = useAppStore((s) => s.setModal);
  const ref = useRef(null);

  useEffect(() => {
    if (modal && ref.current && !ref.current.open) {
      ref.current.showModal();
    }
  }, [modal]);

  const handleClose = () => setModal(null);

  return (
    <>
      {modal && (
        <dialog
          key={modal.key}
          aria-label={modal.title}
          ref={ref}
          onCancel={handleClose}
          onClick={(e) => {
            if (e.target === ref.current) handleClose();
          }}
        >
          <div className="between">
            <h2>{modal.title}</h2>
            <Btn aria-label="Close" onClick={handleClose}>
              <X />
            </Btn>
          </div>
          {modal.content}
        </dialog>
      )}
      {toastMessage && (
        <div className="toast flex items-center gap-2.5" role="status">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </>
  );
}
