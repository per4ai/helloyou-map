import { createFileRoute, Link } from "@tanstack/react-router";
import { Users, Map, MessageCircle, Settings, Dog } from "lucide-react";
import { AppShell, HelpButton } from "@/components/app/AppShell";

export const Route = createFileRoute("/_authenticated/home")({
  head: () => ({ meta: [{ title: "Home — Together" }] }),
  component: Home,
});

const tiles = [
  { to: "/pupsen", label: "Pupsen", desc: "Talk with your dog friend", icon: Dog, color: "bg-primary text-primary-foreground" },
  { to: "/people", label: "My people", desc: "See your friends and family", icon: Users, color: "bg-primary text-primary-foreground" },
  { to: "/map", label: "Map", desc: "Where your people are", icon: Map, color: "bg-accent text-accent-foreground" },
  { to: "/messages", label: "Messages", desc: "Read and send messages", icon: MessageCircle, color: "bg-secondary text-secondary-foreground" },
  { to: "/settings", label: "Settings", desc: "Your profile and preferences", icon: Settings, color: "bg-card text-card-foreground" },
] as const;

function Home() {
  return (
    <AppShell title="Together" showHome={false}>
      <div className="mb-6 flex items-center justify-between gap-3">
        <p className="text-lg text-muted-foreground">Welcome back! Choose what you'd like to do.</p>
        <HelpButton text="Welcome back. Choose what you would like to do. You can see your people, open the map, read your messages, or change your settings. Hold the round button at the bottom to talk to me." />
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {tiles.map((t) => (
          <Link
            key={t.to}
            to={t.to}
            className={`flex min-h-40 flex-col justify-between rounded-3xl p-6 shadow-lg transition hover:brightness-95 ${t.color}`}
          >
            <t.icon className="h-12 w-12" aria-hidden />
            <div>
              <div className="text-2xl font-bold">{t.label}</div>
              <div className="text-base opacity-90">{t.desc}</div>
            </div>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}