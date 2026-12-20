export interface StayFilters {
  district?: string;
  maxPrice?: number;
  activities?: string[];
}

interface FilterableStay {
  district: string;
  price_per_night: number;
  activities: string[];
}

/** A stay matches when it is in the chosen district, costs at most maxPrice and offers every chosen activity. */
export function filterStays<T extends FilterableStay>(stays: T[], filters: StayFilters): T[] {
  const wanted = filters.activities ?? [];
  return stays.filter((stay) => {
    if (filters.district && stay.district !== filters.district) return false;
    if (filters.maxPrice !== undefined && stay.price_per_night > filters.maxPrice) return false;
    return wanted.every((activity) => stay.activities.includes(activity));
  });
}

export function parseActivities(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}
