export interface StayFilters {
  query?: string;
  district?: string;
  stayType?: string;
  maxPrice?: number;
  activities?: string[];
  facilities?: string[];
}

interface FilterableStay {
  name: string;
  place: string;
  district: string;
  stay_type: string | null;
  price_per_night: number;
  activities: string[];
  facilities: string[];
}

/**
 * A stay matches when every word of the search text appears in its name, place or district,
 * it is in the chosen district, is of the chosen type, costs at most maxPrice
 * and offers every chosen activity and facility.
 */
export function filterStays<T extends FilterableStay>(stays: T[], filters: StayFilters): T[] {
  const words = (filters.query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const activities = filters.activities ?? [];
  const facilities = filters.facilities ?? [];
  return stays.filter((stay) => {
    const haystack = `${stay.name} ${stay.place} ${stay.district}`.toLowerCase();
    if (!words.every((word) => haystack.includes(word))) return false;
    if (filters.district && stay.district !== filters.district) return false;
    if (filters.stayType && stay.stay_type !== filters.stayType) return false;
    if (filters.maxPrice !== undefined && stay.price_per_night > filters.maxPrice) return false;
    if (!facilities.every((facility) => stay.facilities.includes(facility))) return false;
    return activities.every((activity) => stay.activities.includes(activity));
  });
}

export function parseList(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

/** Link that opens a stay's position, or its town when it has no coordinates, in Google Maps. */
export function googleMapsLink(stay: {
  place: string;
  district: string;
  latitude: number | null;
  longitude: number | null;
}): string {
  const query =
    stay.latitude !== null && stay.longitude !== null
      ? `${stay.latitude},${stay.longitude}`
      : `${stay.place}, ${stay.district}, Karnataka, India`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
