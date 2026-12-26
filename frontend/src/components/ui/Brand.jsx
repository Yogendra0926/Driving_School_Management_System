"use client";

import Link from "next/link";
import { BRAND_NAME } from "@/config/env";

export function Brand({ href = "/", subtitle = false }) {
  return (
    <Link className="brand" href={href}>
      <img src="/logo/mark.svg" width={36} height={36} alt="FirstGear Drivora logo" />
      <span className="flex flex-col leading-none">
        <span>{BRAND_NAME}</span>
        {subtitle && (
          <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
            FirstGear Pune
          </span>
        )}
      </span>
    </Link>
  );
}
