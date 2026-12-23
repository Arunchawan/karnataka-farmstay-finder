import { Link, useRouter } from "@tanstack/react-router";
import { TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Error state for a page whose data could not be loaded, with a retry. */
export function RouteError({ title, reset }: { title: string; reset: () => void }) {
  const router = useRouter();
  return (
    <div role="alert" className="mx-auto max-w-md px-4 py-20 text-center">
      <TriangleAlert className="mx-auto size-10 text-clay" />
      <h1 className="mt-4 text-xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Check your internet connection and try again.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          Try again
        </Button>
        <Button asChild variant="outline">
          <Link to="/">Go to home</Link>
        </Button>
      </div>
    </div>
  );
}

export function SampleBadge({ className }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full bg-clay px-2.5 py-1 text-xs font-semibold text-clay-foreground ${className ?? ""}`}
    >
      Sample listing
    </span>
  );
}
