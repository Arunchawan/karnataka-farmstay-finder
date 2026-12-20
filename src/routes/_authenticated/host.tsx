import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Check, Phone, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/host")({
  head: () => ({
    meta: [
      { title: "Host dashboard — FarmStay AI" },
      { name: "description", content: "View and confirm booking requests." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: HostPage,
});

type Filter = "pending" | "confirmed" | "all";

function HostPage() {
  const { isHost, isHostLoading } = useAuth();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Filter>("pending");

  const bookingsQuery = useQuery({
    queryKey: ["bookings", "host"],
    enabled: isHost,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select(
          "id, guest_name, phone, check_in, check_out, guests, status, created_at, farm_stays(name, place)",
        )
        .order("created_at", { ascending: false })
        .order("id", { ascending: true })
        .limit(200);
      if (error) throw new Error(error.message);
      return data;
    },
  });

  const confirmMutation = useMutation({
    mutationFn: async (bookingId: string) => {
      const { error } = await supabase
        .from("bookings")
        .update({ status: "confirmed" })
        .eq("id", bookingId)
        .select("id")
        .single();
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      toast.success("Booking confirmed");
      await queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
    onError: () => toast.error("Could not confirm this booking"),
  });

  if (isHostLoading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="h-40 animate-pulse rounded-2xl bg-muted" aria-hidden />
      </main>
    );
  }

  if (!isHost) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-semibold">This page is for hosts</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your account is a guest account, so it cannot see booking requests from other guests.
        </p>
        <Button asChild className="mt-6">
          <Link to="/bookings">Go to My Bookings</Link>
        </Button>
      </main>
    );
  }

  const all = bookingsQuery.data ?? [];
  const pendingCount = all.filter((booking) => booking.status === "pending").length;
  const shown = filter === "all" ? all : all.filter((booking) => booking.status === filter);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-3xl font-semibold">Host dashboard</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {pendingCount} {pendingCount === 1 ? "request is" : "requests are"} waiting for you.
      </p>

      <Tabs value={filter} onValueChange={(value) => setFilter(value as Filter)} className="mt-5">
        <TabsList>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="confirmed">Confirmed</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>
      </Tabs>

      {bookingsQuery.isPending ? (
        <div className="mt-5 h-28 animate-pulse rounded-2xl bg-muted" aria-hidden />
      ) : bookingsQuery.isError ? (
        <p className="mt-5 rounded-xl border border-destructive/40 p-4 text-sm text-destructive">
          Booking requests could not be loaded. Please refresh the page.
        </p>
      ) : shown.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="font-semibold">Nothing here yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            New booking requests from guests will appear in this list.
          </p>
        </div>
      ) : (
        <ul className="mt-5 space-y-3">
          {shown.map((booking) => (
            <li key={booking.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-semibold">
                    {booking.farm_stays.name}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {booking.guest_name} · {booking.farm_stays.place}
                  </p>
                </div>
                <StatusBadge status={booking.status} />
              </div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="size-3.5 text-primary" />
                  {formatDate(booking.check_in)} – {formatDate(booking.check_out)}
                </span>
                <span className="flex items-center gap-1.5">
                  <Users className="size-3.5 text-primary" />
                  {booking.guests} {booking.guests === 1 ? "guest" : "guests"}
                </span>
                <a
                  href={`tel:${booking.phone.replace(/[^0-9+]/g, "")}`}
                  className="flex items-center gap-1.5 font-medium text-primary underline-offset-2 hover:underline"
                >
                  <Phone className="size-3.5" />
                  {booking.phone}
                </a>
              </div>
              {booking.status === "pending" ? (
                <Button
                  className="mt-4 w-full sm:w-auto"
                  disabled={confirmMutation.isPending}
                  onClick={() => confirmMutation.mutate(booking.id)}
                >
                  <Check className="size-4" />
                  Confirm booking
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
