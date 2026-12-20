import { describe, expect, it } from "vitest";

import { bookingSchema, nightsBetween } from "@/lib/booking";
import { filterStays } from "@/lib/stay-filters";

const valid = {
  guestName: "Asha",
  phone: "+91 98765 43210",
  checkIn: "2027-01-10",
  checkOut: "2027-01-12",
  guests: 2,
};

describe("booking request rules", () => {
  const schema = bookingSchema(4, "2027-01-01");

  it("accepts a request with dates, guests and phone", () => {
    expect(schema.safeParse(valid).success).toBe(true);
  });

  it("rejects a check-out that is not after check-in", () => {
    expect(schema.safeParse({ ...valid, checkOut: "2027-01-10" }).success).toBe(false);
  });

  it("rejects a check-in in the past", () => {
    expect(schema.safeParse({ ...valid, checkIn: "2026-12-31" }).success).toBe(false);
  });

  it("rejects more guests than the stay hosts", () => {
    expect(schema.safeParse({ ...valid, guests: 5 }).success).toBe(false);
  });

  it("rejects a phone number that is too short", () => {
    expect(schema.safeParse({ ...valid, phone: "12345" }).success).toBe(false);
  });

  it("counts nights between the dates", () => {
    expect(nightsBetween("2027-01-10", "2027-01-12")).toBe(2);
  });
});

describe("stay filters", () => {
  const stays = [
    { name: "A", district: "Kodagu", price_per_night: 3200, activities: ["Trekking", "Campfire"] },
    { name: "B", district: "Mandya", price_per_night: 1800, activities: ["Cycling"] },
    { name: "C", district: "Kodagu", price_per_night: 5000, activities: ["Trekking"] },
  ];

  it("filters by location", () => {
    expect(filterStays(stays, { district: "Kodagu" }).map((s) => s.name)).toEqual(["A", "C"]);
  });

  it("filters by price range", () => {
    expect(filterStays(stays, { maxPrice: 3200 }).map((s) => s.name)).toEqual(["A", "B"]);
  });

  it("keeps only stays offering every chosen activity", () => {
    expect(filterStays(stays, { activities: ["Trekking", "Campfire"] }).map((s) => s.name)).toEqual([
      "A",
    ]);
  });
});
