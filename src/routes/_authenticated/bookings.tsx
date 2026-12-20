import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, MapPin, Users } from "lucide-react";

import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { nightsBetween } from "@/lib/booking";
import { formatDate, formatRupees } from "@/lib/format";
import { stayImage } from "@/lib/stay-images";

export const Route = createFileRoute("/_authenticated/bookings")({
  head: () => ({
    meta: [
      { title: "My Bookings — FarmStay AI" },
      { name: "description", content: "Your farm stay booking requests and their status." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: BookingsPage,
});

function BookingsPage() {
  const { user } = Route.useRouteContext();

  const bookingsQuery = useQuery({
    queryKey: ["bookings", "mine", user.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select(
          "id, check_in, check_out, guests, status, created_at, farm_stays(slug, name, place, district, price_per_night)",
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .order("id", { ascending: true })
        .limit(100);
      if (error) throw new Error(error.message);
      return data;
    },
  });

  const bookings = bookingsQuery.data ?? [];

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-semibold">My Bookings</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Requests stay Pending until the host confirms them.
      </p>

      {bookingsQuery.isPending ? (
        <div className="mt-6 space-y-3" aria-hidden>
          <div className="h-28 animate-pulse rounded-2xl bg-muted" />
          <div className="h-28 animate-pulse rounded-2xl bg-muted" />
        </div>
      ) : bookingsQuery.isError ? (
        <p className="mt-6 rounded-xl border border-destructive/40 p-4 text-sm text-destructive">
          Your bookings could not be loaded. Please refresh the page.
        </p>
      ) : bookings.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="font-semibold">No booking requests yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Pick a farm stay and send your first request.
          </p>
          <Button asChild className="mt-4">
            <Link to="/">Browse stays</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {bookings.map((booking) => {
            const stay = booking.farm_stays;
            const nights = nightsBetween(booking.check_in, booking.check_out);
            return (
              <li
                key={booking.id}
                className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-4 rounded-2xl border border-border bg-card p-3 sm:grid-cols-[8rem_minmax(0,1fr)] sm:p-4"
              >
                <img
                  src={stayImage(stay.slug)}
                  alt=""
                  loading="lazy"
                  className="aspect-square w-full rounded-xl object-cover"
                />
                <div className="min-w-0">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                    <Link
                      to="/stays/$slug"
                      params={{ slug: stay.slug }}
                      className="truncate font-display text-lg font-semibold hover:underline"
                    >
                      {stay.name}
                    </Link>
                    <StatusBadge status={booking.status} />
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MapPin className="size-3.5 shrink-0" />
                    <span className="truncate">
                      {stay.place}, {stay.district}
                    </span>
                  </p>
                  <p className="mt-2 flex items-center gap-1.5 text-sm">
                    <CalendarDays className="size-3.5 shrink-0 text-primary" />
                    {formatDate(booking.check_in)} – {formatDate(booking.check_out)}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Users className="size-3.5" />
                      {booking.guests} {booking.guests === 1 ? "guest" : "guests"}
                    </span>
                    <span>
                      {nights} {nights === 1 ? "night" : "nights"} ·{" "}
                      {formatRupees(nights * stay.price_per_night)}
                    </span>
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
