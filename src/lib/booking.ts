import { z } from "zod";

export type BookingStatus = "pending" | "confirmed";

export const bookingStatusLabel: Record<BookingStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
};

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: "Choose a date" });

/** Rules for a booking request: real dates from today onwards, at least one night, guests within the stay's limit, a reachable phone. */
export function bookingSchema(maxGuests: number, today: string) {
  return z
    .object({
      guestName: z
        .string()
        .trim()
        .min(1, { message: "Enter your name" })
        .max(100, { message: "Name must be under 100 characters" }),
      phone: z
        .string()
        .trim()
        .regex(/^\+?[0-9][0-9\s-]{6,18}$/, { message: "Enter a valid phone number" })
        .refine((value) => value.replace(/\D/g, "").length >= 10, {
          message: "Phone number needs at least 10 digits",
        }),
      checkIn: isoDate,
      checkOut: isoDate,
      guests: z
        .number({ message: "Enter the number of guests" })
        .int({ message: "Guests must be a whole number" })
        .min(1, { message: "At least 1 guest" })
        .max(maxGuests, { message: `This stay hosts at most ${maxGuests} guests` }),
    })
    .refine((value) => value.checkIn >= today, {
      message: "Check-in cannot be in the past",
      path: ["checkIn"],
    })
    .refine((value) => value.checkOut > value.checkIn, {
      message: "Check-out must be after check-in",
      path: ["checkOut"],
    });
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  const start = Date.parse(`${checkIn}T00:00:00Z`);
  const end = Date.parse(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return 0;
  return Math.max(0, Math.round((end - start) / 86_400_000));
}

export function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}
