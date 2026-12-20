import { CheckCircle2, Clock } from "lucide-react";

import { bookingStatusLabel, type BookingStatus } from "@/lib/booking";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: BookingStatus }) {
  const confirmed = status === "confirmed";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        confirmed ? "bg-primary text-primary-foreground" : "bg-clay text-clay-foreground",
      )}
    >
      {confirmed ? <CheckCircle2 className="size-3.5" /> : <Clock className="size-3.5" />}
      {bookingStatusLabel[status]}
    </span>
  );
}
