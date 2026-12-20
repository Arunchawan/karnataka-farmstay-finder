import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { bookingSchema, nightsBetween, todayIso } from "@/lib/booking";
import { formatRupees } from "@/lib/format";
import type { Stay } from "@/lib/stays";

type FieldErrors = Partial<Record<"guestName" | "phone" | "checkIn" | "checkOut" | "guests", string>>;

export function BookingForm({ stay }: { stay: Stay }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  const queryClient = useQueryClient();
  const userId = user?.id;

  const [guestName, setGuestName] = useState("");
  const [phone, setPhone] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState("2");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sent, setSent] = useState(false);

  const profileQuery = useQuery({
    queryKey: ["profile", userId],
    enabled: userId !== undefined,
    queryFn: async () => {
      if (userId === undefined) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, phone")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
  });

  const profile = profileQuery.data;
  useEffect(() => {
    if (!profile) return;
    setGuestName((current) => (current === "" ? profile.full_name : current));
    setPhone((current) => (current === "" ? profile.phone : current));
  }, [profile]);

  const today = todayIso();
  const nights = nightsBetween(checkIn, checkOut);

  const mutation = useMutation({
    mutationFn: async (input: {
      guestName: string;
      phone: string;
      checkIn: string;
      checkOut: string;
      guests: number;
    }) => {
      if (userId === undefined) throw new Error("Please sign in to request a booking.");
      const { error } = await supabase.from("bookings").insert({
        stay_id: stay.id,
        user_id: userId,
        guest_name: input.guestName,
        phone: input.phone,
        check_in: input.checkIn,
        check_out: input.checkOut,
        guests: input.guests,
      });
      if (error) throw new Error(error.message);
      const { error: profileError } = await supabase
        .from("profiles")
        .upsert({ id: userId, full_name: input.guestName, phone: input.phone });
      if (profileError) console.error("Could not save contact details for next time");
    },
    onSuccess: async () => {
      setSent(true);
      toast.success("Booking request sent");
      await queryClient.invalidateQueries({ queryKey: ["bookings"] });
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not send the request");
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = bookingSchema(stay.max_guests, today).safeParse({
      guestName,
      phone,
      checkIn,
      checkOut,
      guests: Number(guests),
    });
    if (!result.success) {
      const next: FieldErrors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0];
        if (
          (field === "guestName" ||
            field === "phone" ||
            field === "checkIn" ||
            field === "checkOut" ||
            field === "guests") &&
          next[field] === undefined
        ) {
          next[field] = issue.message;
        }
      }
      setErrors(next);
      return;
    }
    setErrors({});
    mutation.mutate(result.data);
  }

  if (isLoading) {
    return <div className="h-40 animate-pulse rounded-xl bg-muted" aria-hidden />;
  }

  if (!user) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Sign in with your email to send a booking request and follow its status.
        </p>
        <Button asChild className="w-full">
          <Link to="/auth" search={{ redirect: location.href }}>
            Sign in to request a booking
          </Link>
        </Button>
      </div>
    );
  }

  if (sent) {
    return (
      <div className="space-y-3 text-center">
        <CheckCircle2 className="mx-auto size-10 text-primary" />
        <p className="font-semibold text-card-foreground">Request sent — status: Pending</p>
        <p className="text-sm text-muted-foreground">
          The host will review it. You can follow the status in My Bookings.
        </p>
        <Button asChild className="w-full">
          <Link to="/bookings">View My Bookings</Link>
        </Button>
        <Button variant="ghost" className="w-full" onClick={() => setSent(false)}>
          Send another request
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="check-in">Check-in</Label>
          <Input
            id="check-in"
            type="date"
            min={today}
            value={checkIn}
            onChange={(event) => setCheckIn(event.target.value)}
            aria-invalid={errors.checkIn !== undefined}
          />
          {errors.checkIn ? <p className="text-xs text-destructive">{errors.checkIn}</p> : null}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="check-out">Check-out</Label>
          <Input
            id="check-out"
            type="date"
            min={checkIn || today}
            value={checkOut}
            onChange={(event) => setCheckOut(event.target.value)}
            aria-invalid={errors.checkOut !== undefined}
          />
          {errors.checkOut ? <p className="text-xs text-destructive">{errors.checkOut}</p> : null}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="guests">Guests (up to {stay.max_guests})</Label>
        <Input
          id="guests"
          type="number"
          inputMode="numeric"
          min={1}
          max={stay.max_guests}
          value={guests}
          onChange={(event) => setGuests(event.target.value)}
          aria-invalid={errors.guests !== undefined}
        />
        {errors.guests ? <p className="text-xs text-destructive">{errors.guests}</p> : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="guest-name">Your name</Label>
        <Input
          id="guest-name"
          autoComplete="name"
          maxLength={100}
          value={guestName}
          onChange={(event) => setGuestName(event.target.value)}
          aria-invalid={errors.guestName !== undefined}
        />
        {errors.guestName ? <p className="text-xs text-destructive">{errors.guestName}</p> : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="phone">Phone</Label>
        <Input
          id="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+91 98765 43210"
          maxLength={20}
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          aria-invalid={errors.phone !== undefined}
        />
        {errors.phone ? <p className="text-xs text-destructive">{errors.phone}</p> : null}
      </div>

      {nights > 0 ? (
        <p className="flex items-baseline justify-between rounded-lg bg-secondary px-3 py-2 text-sm text-secondary-foreground">
          <span>
            {nights} {nights === 1 ? "night" : "nights"} × {formatRupees(stay.price_per_night)}
          </span>
          <span className="font-bold">{formatRupees(nights * stay.price_per_night)}</span>
        </p>
      ) : null}

      <Button type="submit" className="w-full" disabled={mutation.isPending}>
        {mutation.isPending ? "Sending…" : "Request booking"}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        No payment now. The host confirms your request first.
      </p>
    </form>
  );
}
