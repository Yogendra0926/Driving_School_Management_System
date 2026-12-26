"use client";

import { useAppStore } from "@/lib/store";
import { DynamicForm } from "@/components/ui/DynamicForm";
import { Facts } from "@/components/ui/Facts";
import { ShieldCheck } from "lucide-react";
import { issueRecoveryCode } from "@/services/authService";

let toastTimer = null;

export function toast(message) {
  useAppStore.getState().setToast(message);
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    useAppStore.getState().setToast("");
  }, 3800);
}

export function close() {
  useAppStore.getState().setModal(null);
}

export function show(title, content) {
  useAppStore.getState().setModal({
    title,
    content,
    key: `${Date.now()}-${Math.random()}`,
  });
}

export function form(
  title,
  action,
  fields = [],
  defaults = {},
  done,
  button = "Save",
) {
  show(
    title,
    <DynamicForm
      action={action}
      fields={fields}
      defaults={defaults}
      done={done}
      button={button}
    />,
  );
}

export function confirm(title, action, payload = {}, done) {
  form(title, action, [], payload, done, "Confirm");
}

export function outcome(data) {
  show("Result", <Facts data={data} />);
}

export function openRecoveryCode(user) {
  form(
    `Identity verified for ${user.name}?`,
    async () => issueRecoveryCode(user.id),
    [],
    {},
    (r) =>
      show(
        "Single-use reset code",
        <div className="space-y-3">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
            <ShieldCheck />
          </div>
          <p>
            Give this code privately to {user.name}. It expires in 15 minutes
            and replaces earlier codes.
          </p>
          <code className="resetCode">{r.code}</code>
        </div>,
      ),
    "Issue code",
  );
}
