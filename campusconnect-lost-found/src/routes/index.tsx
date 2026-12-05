import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, ArrowRight, Sparkles, ShieldCheck, HandHeart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ItemCard } from "@/components/item-card";
import { supabase } from "@/integrations/supabase/client";
import heroImg from "@/assets/hero.jpg";

export const Route = createFileRoute("/")({
  component: HomePage,
  head: () => ({
    meta: [
      { title: "CampusConnect — Reconnect People with Their Belongings" },
      { name: "description", content: "Search, report and claim lost & found items across your college campus." },
    ],
  }),
});

const categories = [
  { key: "electronics", label: "Electronics", icon: "💻" },
  { key: "id_cards", label: "ID Cards", icon: "🪪" },
  { key: "bags", label: "Bags", icon: "🎒" },
  { key: "accessories", label: "Accessories", icon: "👓" },
  { key: "books", label: "Books", icon: "📚" },
  { key: "keys", label: "Keys", icon: "🔑" },
  { key: "others", label: "Others", icon: "✨" },
];

function HomePage() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const { data: stats } = useQuery({
    queryKey: ["home-stats"],
    queryFn: async () => {
      const [found, returned, active] = await Promise.all([
        supabase.from("items").select("*", { count: "exact", head: true }).eq("type", "found"),
        supabase.from("items").select("*", { count: "exact", head: true }).eq("status", "returned"),
        supabase.from("items").select("*", { count: "exact", head: true }).eq("status", "open"),
      ]);
      return {
        found: found.count ?? 0,
        returned: returned.count ?? 0,
        active: active.count ?? 0,
      };
    },
  });

  const { data: recent } = useQuery({
    queryKey: ["home-recent"],
    queryFn: async () => {
      const { data } = await supabase
        .from("items")
        .select("*")
        .eq("status", "open")
        .order("created_at", { ascending: false })
        .limit(6);
      return data ?? [];
    },
  });

  const goSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    navigate({ to: "/browse", search: { q: q || undefined } as never });
  };

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-hero">
        <div className="container mx-auto grid lg:grid-cols-2 gap-12 px-4 py-16 md:py-24 items-center">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-background/60 px-3 py-1 text-xs font-medium text-primary backdrop-blur">
              <Sparkles className="h-3 w-3" /> A campus community platform
            </span>
            <h1 className="font-display text-5xl md:text-6xl font-semibold leading-[1.05] text-foreground">
              Reconnect people <br />with their <span className="text-primary italic">belongings</span>.
            </h1>
            <p className="text-lg text-muted-foreground max-w-lg">
              Lost something on campus? Found something that doesn't belong to you?
              Report it in seconds and let us bridge the gap.
            </p>
            <form onSubmit={goSearch} className="flex flex-col sm:flex-row gap-3 max-w-xl">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search lost or found items…"
                  className="pl-11 h-12 bg-background/90 backdrop-blur border-border/60"
                />
              </div>
              <Button type="submit" size="lg" className="h-12 px-6">
                Search <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </form>
            <div className="flex gap-3 pt-2">
              <Link to="/report/lost">
                <Button variant="outline" size="lg">Report Lost</Button>
              </Link>
              <Link to="/report/found">
                <Button variant="default" size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90">
                  Report Found
                </Button>
              </Link>
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-4 bg-primary/10 rounded-[2rem] blur-3xl" />
            <img
              src={heroImg}
              alt="Lost backpack on a sunlit campus bench"
              width={1536}
              height={1024}
              className="relative rounded-[2rem] shadow-glow w-full"
            />
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="container mx-auto px-4 -mt-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: "Items Found", value: stats?.found ?? "—", icon: HandHeart, color: "text-accent" },
            { label: "Items Returned", value: stats?.returned ?? "—", icon: ShieldCheck, color: "text-primary" },
            { label: "Active Reports", value: stats?.active ?? "—", icon: Sparkles, color: "text-olive" },
          ].map((s, i) => (
            <div key={i} className="bg-card rounded-2xl p-6 shadow-soft border border-border/60 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-secondary flex items-center justify-center">
                <s.icon className={`h-5 w-5 ${s.color}`} />
              </div>
              <div>
                <div className="font-display text-3xl font-semibold">{s.value}</div>
                <div className="text-sm text-muted-foreground">{s.label}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="container mx-auto px-4 mt-20">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="font-display text-3xl font-semibold">Browse by category</h2>
            <p className="text-muted-foreground mt-1">Find your stuff faster.</p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
          {categories.map((c) => (
            <Link
              key={c.key}
              to="/browse"
              search={{ category: c.key } as never}
              className="group bg-card rounded-2xl p-5 border border-border/60 hover:border-primary/40 hover:shadow-soft transition-all text-center"
            >
              <div className="text-3xl mb-2 transition-transform group-hover:scale-110">{c.icon}</div>
              <div className="text-sm font-medium">{c.label}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent */}
      <section className="container mx-auto px-4 mt-20">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="font-display text-3xl font-semibold">Recent activity</h2>
            <p className="text-muted-foreground mt-1">Latest items reported on campus.</p>
          </div>
          <Link to="/browse" className="text-sm font-medium text-primary hover:underline">View all →</Link>
        </div>
        {recent && recent.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recent.map((it) => <ItemCard key={it.id} item={it as never} />)}
          </div>
        ) : (
          <div className="bg-muted/30 rounded-2xl border border-dashed border-border p-12 text-center">
            <div className="text-5xl mb-3">🌿</div>
            <h3 className="font-display text-xl">No reports yet</h3>
            <p className="text-muted-foreground mt-1">Be the first to help your campus community.</p>
            <Link to="/report/lost"><Button className="mt-4">Report an item</Button></Link>
          </div>
        )}
      </section>
    </div>
  );
}
