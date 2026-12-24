import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { ArrowLeft, Check, MapPin, Users } from "lucide-react";

import { BookingForm } from "@/components/booking-form";
import { SampleBadge } from "@/components/route-error";
import { formatRupees } from "@/lib/format";
import { stayImage } from "@/lib/stay-images";
import { stayQueryOptions } from "@/lib/stays";

export const Route = createFileRoute("/stays/$slug")({
  loader: async ({ context, params }) => {
    const stay = await context.queryClient.ensureQueryData(stayQueryOptions(params.slug));
    if (!stay) throw notFound();
    return { name: stay.name, place: stay.place, district: stay.district };
  },
  head: ({ loaderData }) =>
    loaderData
      ? {
          meta: [
            { title: `${loaderData.name} — FarmStay AI` },
            {
              name: "description",
              content: `Farm stay in ${loaderData.place}, ${loaderData.district}, Karnataka. See activities and send a booking request.`,
            },
            { property: "og:title", content: `${loaderData.name} — FarmStay AI` },
            {
              property: "og:description",
              content: `Farm stay in ${loaderData.place}, ${loaderData.district}, Karnataka.`,
            },
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary_large_image" },
          ],
        }
      : { meta: [{ title: "Farm stay — FarmStay AI" }, { name: "robots", content: "noindex" }] },
  component: StayPage,
  notFoundComponent: () => (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-2xl font-semibold">Stay not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">This farm stay is not on our list.</p>
      <Link to="/" className="mt-6 inline-block font-semibold text-primary underline">
        See all stays
      </Link>
    </div>
  ),
  errorComponent: ({ error }: ErrorComponentProps) => (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-xl font-semibold">This stay could not be loaded</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {error instanceof Error ? error.message : "Please refresh the page."}
      </p>
    </div>
  ),
});

function StayPage() {
  const { slug } = Route.useParams();
  const { data: stay } = useSuspenseQuery(stayQueryOptions(slug));
  if (!stay) return null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        All stays
      </Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-muted sm:aspect-[16/10]">
            <img
              src={stayImage(stay.slug)}
              alt={`${stay.name} in ${stay.place}`}
              width={1200}
              height={900}
              fetchPriority="high"
              className="size-full object-cover"
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            {stay.is_sample ? <SampleBadge /> : null}
            {stay.stay_type ? (
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                {stay.stay_type}
              </span>
            ) : null}
          </div>
          <h1 className="mt-2 text-3xl font-semibold leading-tight sm:text-4xl">{stay.name}</h1>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <MapPin className="size-4" />
              {stay.place}, {stay.district}
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="size-4" />
              Up to {stay.max_guests} guests
            </span>
            <span>Hosted by {stay.host_name}</span>
          </div>

          {stay.is_sample ? (
            <p className="mt-5 max-w-2xl rounded-xl border border-border bg-secondary px-4 py-3 text-sm text-secondary-foreground">
              This is a sample listing that shows how the site works. It is not a real property, and
              its name, price and host are examples.
            </p>
          ) : null}

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-foreground">
            {stay.description}
          </p>

          {stay.facilities.length > 0 ? (
            <>
              <h2 className="mt-8 text-xl font-semibold">Facilities</h2>
              <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                {stay.facilities.map((facility) => (
                  <li key={facility} className="flex items-center gap-2">
                    <Check className="size-4 shrink-0 text-primary" />
                    {facility}
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          <h2 className="mt-8 text-xl font-semibold">Activities</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {stay.activities.map((activity) => (
              <li
                key={activity}
                className="rounded-full bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground"
              >
                {activity}
              </li>
            ))}
          </ul>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <p className="text-sm text-muted-foreground">
              <span className="text-2xl font-bold text-clay">
                {formatRupees(stay.price_per_night)}
              </span>{" "}
              / night
            </p>
            <h2 className="mt-4 text-lg font-semibold">Request a booking</h2>
            <div className="mt-4">
              <BookingForm stay={stay} />
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
