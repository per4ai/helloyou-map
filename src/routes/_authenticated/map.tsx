import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, HelpButton } from "@/components/app/AppShell";
import { lazy, Suspense } from "react";

const PeopleMap = lazy(() => import("@/components/app/PeopleMap"));

export const Route = createFileRoute("/_authenticated/map")({
  ssr: false,
  head: () => ({ meta: [{ title: "Map — Together" }] }),
  component: MapPage,
});

function MapPage() {
  const { data } = useQuery({
    queryKey: ["map-data"],
    queryFn: async () => {
      const [contactsRes, profileRes] = await Promise.all([
        supabase.from("contacts").select("id, display_name, photo_url, lat, lng, address, phone"),
        supabase.from("profiles").select("home_lat, home_lng").maybeSingle(),
      ]);
      return {
        contacts: contactsRes.data ?? [],
        home: profileRes.data,
      };
    },
  });

  return (
    <AppShell title="Map">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-lg text-muted-foreground">Your people around you.</p>
        <HelpButton text="This map shows your people. Tap a picture on the map to see who it is and send a message or call." />
      </div>
      <div className="h-[70dvh] overflow-hidden rounded-3xl border-2 border-border shadow-xl">
        <Suspense fallback={<div className="p-6">Loading map...</div>}>
          <PeopleMap
            contacts={data?.contacts ?? []}
            home={data?.home ? { lat: data.home.home_lat, lng: data.home.home_lng } : null}
          />
        </Suspense>
      </div>
    </AppShell>
  );
}