import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { CalendarCheck, LayoutDashboard, LogOut, MessageCircle, UserRound } from "lucide-react";

import logo from "@/assets/farmstay-logo.png";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export function SiteHeader() {
  const { user, isHost, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    queryClient.setQueryData(["auth", "user"], null);
    await navigate({ to: "/", replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto grid h-16 max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4">
        <Link to="/" className="flex min-w-0 items-center gap-2.5">
          <img src={logo} alt="" width={36} height={36} className="size-9 shrink-0 rounded-lg" />
          <span className="truncate font-display text-base font-semibold text-foreground sm:text-lg">
            FarmStay AI
          </span>
        </Link>

        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link
              to="/"
              activeOptions={{ exact: true, includeSearch: false }}
              activeProps={{ className: "bg-accent text-accent-foreground" }}
            >
              Stays
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link
              to="/assistant"
              aria-label="Ask AI"
              activeProps={{ className: "bg-accent text-accent-foreground" }}
            >
              <MessageCircle className="size-4" />
              <span className="hidden sm:inline">Ask AI</span>
            </Link>
          </Button>

          {isLoading ? (
            <div className="h-8 w-20" aria-hidden />
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" aria-label="Account menu">
                  <UserRound className="size-4" />
                  <span className="hidden sm:inline">Account</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate font-normal text-muted-foreground">
                  {user.email}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/bookings">
                    <CalendarCheck className="size-4" />
                    My Bookings
                  </Link>
                </DropdownMenuItem>
                {isHost ? (
                  <DropdownMenuItem asChild>
                    <Link to="/host">
                      <LayoutDashboard className="size-4" />
                      Host dashboard
                    </Link>
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void handleSignOut()}>
                  <LogOut className="size-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild size="sm">
              <Link to="/auth">Sign in</Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
