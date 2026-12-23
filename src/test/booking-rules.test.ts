import { describe, expect, it } from "vitest";

import { bookingSchema, nightsBetween } from "@/lib/booking";
import { filterStays, googleMapsLink } from "@/lib/stay-filters";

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
  const base = { stay_type: null, facilities: [] as string[] };
  const stays = [
    { ...base, name: "A", place: "Madikeri", district: "Kodagu", price_per_night: 3200, activities: ["Trekking", "Campfire"], stay_type: "Coffee estate", facilities: ["Home-cooked meals", "Campfire area"] },
    { ...base, name: "B", place: "Srirangapatna", district: "Mandya", price_per_night: 1800, activities: ["Cycling"], stay_type: "Village home", facilities: ["Bicycles"] },
    { ...base, name: "C", place: "Virajpet", district: "Kodagu", price_per_night: 5000, activities: ["Trekking"] },
  ];
  const names = (filters: Parameters<typeof filterStays>[1]) =>
    filterStays(stays, filters).map((stay) => stay.name);

  it("filters by district", () => {
    expect(names({ district: "Kodagu" })).toEqual(["A", "C"]);
  });

  it("filters by price range", () => {
    expect(names({ maxPrice: 3200 })).toEqual(["A", "B"]);
  });

  it("keeps only stays offering every chosen activity", () => {
    expect(names({ activities: ["Trekking", "Campfire"] })).toEqual(["A"]);
  });

  it("searches place and district without caring about case", () => {
    expect(names({ query: "madikeri" })).toEqual(["A"]);
    expect(names({ query: "  KODAGU " })).toEqual(["A", "C"]);
    expect(names({ query: "goa" })).toEqual([]);
  });

  it("filters by farm stay type", () => {
    expect(names({ stayType: "Village home" })).toEqual(["B"]);
  });

  it("keeps only stays with every chosen facility", () => {
    expect(names({ facilities: ["Home-cooked meals", "Campfire area"] })).toEqual(["A"]);
    expect(names({ facilities: ["Bicycles", "Campfire area"] })).toEqual([]);
  });
});

describe("Google Maps link", () => {
  it("uses coordinates when the stay has them, otherwise the town", () => {
    const town = { place: "Sirsi", district: "Uttara Kannada", latitude: null, longitude: null };
    expect(googleMapsLink(town)).toContain(encodeURIComponent("Sirsi, Uttara Kannada, Karnataka"));
    expect(googleMapsLink({ ...town, latitude: 14.62, longitude: 74.83 })).toContain(
      encodeURIComponent("14.62,74.83"),
    );
  });
});
