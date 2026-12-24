import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";

import { SampleBadge } from "@/components/route-error";
import { formatRupees } from "@/lib/format";
import { stayImage } from "@/lib/stay-images";
import type { Stay } from "@/lib/stays";

export function StayCard({ stay, priority }: { stay: Stay; priority: boolean }) {
  const shown = stay.activities.slice(0, 3);
  const extra = stay.activities.length - shown.length;
  return (
    <Link
      to="/stays/$slug"
      params={{ slug: stay.slug }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-transform hover:-translate-y-0.5 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <img
          src={stayImage(stay.slug)}
          alt={`${stay.name} in ${stay.place}`}
          width={1200}
          height={900}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {stay.is_sample ? <SampleBadge className="absolute left-3 top-3 shadow-soft" /> : null}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0">
          {stay.stay_type ? (
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              {stay.stay_type}
            </p>
          ) : null}
          <h3 className="text-lg font-semibold leading-snug text-card-foreground">{stay.name}</h3>
          <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" />
            <span className="truncate">
              {stay.place}, {stay.district}
            </span>
          </p>
        </div>
        <ul className="flex flex-wrap gap-1.5">
          {shown.map((activity) => (
            <li
              key={activity}
              className="rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground"
            >
              {activity}
            </li>
          ))}
          {extra > 0 ? (
            <li className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
              +{extra} more
            </li>
          ) : null}
        </ul>
        <p className="mt-auto pt-1 text-sm text-muted-foreground">
          <span className="text-lg font-bold text-clay">{formatRupees(stay.price_per_night)}</span>{" "}
          / night
        </p>
      </div>
    </Link>
  );
}
