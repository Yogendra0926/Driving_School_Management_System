"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Btn } from "@/components/ui/Button";

export function PickupMap({ pickup }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current) return;
    const map = L.map(ref.current).setView([18.5204, 73.8567], 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors",
    }).addTo(map);
    const coords = pickup?.match(/^(-?\d+\.\d+),\s*(-?\d+\.\d+)$/);
    if (coords) {
      const p = L.latLng(+coords[1], +coords[2]);
      map.setView(p, 16);
      L.circleMarker(p).addTo(map);
    }
    return () => {
      map.remove();
    };
  }, [pickup]);

  return (
    <div className="space-y-3">
      <p className="m-0 text-sm">
        {pickup || "Pickup not supplied"} · Pune area. A marker appears only for
        coordinate pairs.
      </p>
      <div ref={ref} style={{ height: 320, borderRadius: 12, overflow: "hidden" }} />
      <Btn asChild>
        <a
          target="_blank"
          rel="noreferrer"
          href={
            "https://www.openstreetmap.org/search?query=" +
            encodeURIComponent((pickup || "") + ", Pune")
          }
        >
          Search address on OpenStreetMap
        </a>
      </Btn>
    </div>
  );
}
