"use client";

import { useAuth } from "@/context/AuthContext";
import { inr } from "@/utils/format";
import { form } from "@/utils/modalHelpers";
import { Btn } from "@/components/ui/Button";
import { DataGrid } from "@/components/ui/DataGrid";

export function AdminCoursesView() {
  const { data } = useAuth();
  if (!data) return null;

  const courses = data.courses || [];

  return (
    <div className="space-y-5">
      <div className="between title">
        <div>
          <small>Owner workspace · Course Configuration</small>
          <h1>Courses</h1>
        </div>
      </div>

      <DataGrid
        rows={courses}
        cols={{
          Course: "name",
          Type: "kind",
          Fee: (x) => inr(x.price),
          Minutes: "minutes",
          Practical: (x) => x.credits?.Practical ?? 0,
          Theory: (x) => x.credits?.Theory ?? 0,
          Simulator: (x) => x.credits?.Simulator ?? 0,
        }}
        actions={(x) => (
          <Btn
            onClick={() =>
              form(
                x.name,
                "course",
                [
                  "price:number",
                  "minutes:number",
                  ...Object.keys(x.credits || {}).map((k) => `${k}:number`),
                ],
                { ...x, ...x.credits },
              )
            }
          >
            Configure
          </Btn>
        )}
      />
    </div>
  );
}
