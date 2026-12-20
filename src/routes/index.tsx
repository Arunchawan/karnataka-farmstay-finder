import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { MessageCircle, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";

import { StayCard } from "@/components/stay-card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { formatRupees } from "@/lib/format";
import { filterStays, parseActivities } from "@/lib/stay-filters";
import { staysQueryOptions } from "@/lib/stays";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  district: z.string().optional(),
  maxPrice: z.number().optional(),
  activities: z.string().optional(),
});

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  validateSearch: searchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(staysQueryOptions),
  head: () => ({
    meta: [
      { title: "FarmStay AI — Farm stays and village tourism in Karnataka" },
      {
        name: "description",
        content:
          "Browse farm stays across Karnataka, filter by location, price and activities, or ask the AI assistant to find the right one for you.",
      },
      { property: "og:title", content: "FarmStay AI — Farm stays in Karnataka" },
      {
        property: "og:description",
        content: "Coffee estates, paddy fields and village homes across Karnataka, picked with AI.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
  errorComponent: ({ error }: ErrorComponentProps) => (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-xl font-semibold">The stays could not be loaded</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {error instanceof Error ? error.message : "Please refresh the page."}
      </p>
    </div>
  ),
  notFoundComponent: () => <div className="p-10 text-center">Page not found</div>,
});

function Index() {
  const { data: stays } = useSuspenseQuery(staysQueryOptions);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const districts = useMemo(
    () => Array.from(new Set(stays.map((stay) => stay.district))).sort(),
    [stays],
  );
  const allActivities = useMemo(
    () => Array.from(new Set(stays.flatMap((stay) => stay.activities))).sort(),
    [stays],
  );
  const prices = stays.map((stay) => stay.price_per_night);
  const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
  const topPrice = prices.length > 0 ? Math.max(...prices) : 0;

  const selectedActivities = parseActivities(search.activities);
  const maxPrice = Math.min(Math.max(search.maxPrice ?? topPrice, minPrice), topPrice);
  const [sliderValue, setSliderValue] = useState(maxPrice);
  useEffect(() => setSliderValue(maxPrice), [maxPrice]);

  const filtered = filterStays(stays, {
    ...(search.district ? { district: search.district } : {}),
    maxPrice,
    activities: selectedActivities,
  });
  const hasFilters =
    search.district !== undefined || search.maxPrice !== undefined || selectedActivities.length > 0;

  function toggleActivity(activity: string) {
    const next = selectedActivities.includes(activity)
      ? selectedActivities.filter((item) => item !== activity)
      : [...selectedActivities, activity];
    void navigate({
      to: ".",
      replace: true,
      resetScroll: false,
      search: (prev) => {
        const { activities: _removed, ...rest } = prev;
        return next.length > 0 ? { ...rest, activities: next.join(",") } : rest;
      },
    });
  }

  return (
    <main>
      <section className="border-b border-border bg-leaf-soft">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          <p className="text-sm font-semibold uppercase tracking-wider text-clay">
            Village tourism in Karnataka
          </p>
          <h1 className="mt-2 max-w-2xl text-3xl font-semibold leading-tight text-foreground sm:text-5xl">
            Stay on a working farm. Live the village life.
          </h1>
          <p className="mt-4 max-w-xl text-base text-muted-foreground">
            Coffee estates in Coorg, paddy fields by Hampi, spice gardens in Sirsi. Browse the stays
            below or tell our AI assistant what kind of trip you want.
          </p>
          <Button asChild size="lg" className="mt-6">
            <Link to="/assistant">
              <MessageCircle className="size-4" />
              Ask the AI assistant
            </Link>
          </Button>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <SlidersHorizontal className="size-4 text-primary" />
              Filter stays
            </h2>
            {hasFilters ? (
              <Button asChild variant="ghost" size="sm">
                <Link to="/" replace resetScroll={false}>
                  <X className="size-4" />
                  Clear
                </Link>
              </Button>
            ) : null}
          </div>

          <div className="mt-4 grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="district" className="text-sm font-medium">
                Location
              </label>
              <Select
                value={search.district ?? "all"}
                onValueChange={(value) =>
                  void navigate({
                    to: ".",
                    replace: true,
                    resetScroll: false,
                    search: (prev) => {
                      const { district: _removed, ...rest } = prev;
                      return value === "all" ? rest : { ...rest, district: value };
                    },
                  })
                }
              >
                <SelectTrigger id="district" className="w-full">
                  <SelectValue placeholder="All locations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All locations</SelectItem>
                  {districts.map((district) => (
                    <SelectItem key={district} value={district}>
                      {district}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div className="flex items-baseline justify-between text-sm">
                <span id="price-label" className="font-medium">
                  Price per night
                </span>
                <span className="text-muted-foreground">
                  {formatRupees(minPrice)} – {formatRupees(sliderValue)}
                </span>
              </div>
              <Slider
                aria-labelledby="price-label"
                className="py-2.5"
                min={minPrice}
                max={topPrice}
                step={100}
                value={[sliderValue]}
                onValueChange={(value) => setSliderValue(value[0] ?? topPrice)}
                onValueCommit={(value) => {
                  const picked = value[0] ?? topPrice;
                  void navigate({
                    to: ".",
                    replace: true,
                    resetScroll: false,
                    search: (prev) => {
                      const { maxPrice: _removed, ...rest } = prev;
                      return picked >= topPrice ? rest : { ...rest, maxPrice: picked };
                    },
                  });
                }}
              />
            </div>
          </div>

          <div className="mt-5 space-y-2">
            <p className="text-sm font-medium">Activities</p>
            <div className="flex flex-wrap gap-2">
              {allActivities.map((activity) => {
                const active = selectedActivities.includes(activity);
                return (
                  <button
                    key={activity}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleActivity(activity)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-foreground hover:bg-accent",
                    )}
                  >
                    {activity}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">
          {filtered.length} of {stays.length} farm stays
        </p>

        {filtered.length > 0 ? (
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {filtered.map((stay, index) => (
              <StayCard key={stay.id} stay={stay} priority={index < 2} />
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-border p-10 text-center">
            <p className="font-semibold">No stays match these filters</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try a higher price, fewer activities or another location.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
