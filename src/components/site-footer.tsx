import { Link } from "@tanstack/react-router";

import logo from "@/assets/farmstay-logo.png";
import { useAuth } from "@/hooks/use-auth";

const linkClass =
  "text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline";

export function SiteFooter() {
  const { user, isHost } = useAuth();
  return (
    <footer className="border-t border-border bg-secondary/50">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-14">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <img src={logo} alt="" width={32} height={32} loading="lazy" className="size-8 rounded-lg" />
            <span className="font-display text-lg font-semibold">FarmStay AI</span>
          </div>
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">
            Farm stays and village tourism in Karnataka. Send a booking request and the host
            confirms it. No payment is taken on this site.
          </p>
        </div>

        <nav aria-label="Explore" className="flex flex-col gap-2">
          <p className="text-sm font-semibold">Explore</p>
          <Link to="/" className={linkClass}>
            All farm stays
          </Link>
          <Link to="/assistant" className={linkClass}>
            Ask the AI assistant
          </Link>
        </nav>

        <nav aria-label="Account" className="flex flex-col gap-2">
          <p className="text-sm font-semibold">Account</p>
          {user ? (
            <Link to="/bookings" className={linkClass}>
              My Bookings
            </Link>
          ) : (
            <Link to="/auth" className={linkClass}>
              Sign in or create an account
            </Link>
          )}
          {isHost ? (
            <Link to="/host" className={linkClass}>
              Host dashboard
            </Link>
          ) : null}
        </nav>
      </div>
      <p className="border-t border-border px-4 py-4 text-center text-xs text-muted-foreground">
        © FarmStay AI · Listings marked “Sample listing” are examples, not real properties.
      </p>
    </footer>
  );
}
