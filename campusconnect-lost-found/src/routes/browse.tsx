import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ItemCard } from "@/components/item-card";
import { EmptyState } from "@/components/empty-state";
import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";

const searchSchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  type: z.enum(["lost", "found", "all"]).optional(),
});

export const Route = createFileRoute("/browse")({
  component: BrowsePage,
  validateSearch: searchSchema,
});

const categories = [
  { v: "all", l: "All categories" },
  { v: "electronics", l: "Electronics" },
  { v: "id_cards", l: "ID Cards" },
  { v: "bags", l: "Bags" },
  { v: "accessories", l: "Accessories" },
  { v: "books", l: "Books" },
  { v: "keys", l: "Keys" },
  { v: "others", l: "Others" },
];

function BrowsePage() {
  const initial = Route.useSearch();
  const [q, setQ] = useState(initial.q ?? "");
  const [category, setCategory] = useState(initial.category ?? "all");
  const [type, setType] = useState<"lost" | "found" | "all">(initial.type ?? "all");
  const [location, setLocation] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["browse", q, category, type, location],
    queryFn: async () => {
      let query = supabase.from("items").select("*").order("created_at", { ascending: false }).limit(60);
      if (q) query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%`);
      if (category !== "all") query = query.eq("category", category as never);
      if (type !== "all") query = query.eq("type", type);
      if (location) query = query.ilike("location", `%${location}%`);
      const { data } = await query;
      return data ?? [];
    },
  });

  return (
    <div className="container mx-auto px-4 py-10 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold">Browse items</h1>
          <p className="text-muted-foreground mt-1">Search across all lost and found reports on campus.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/report/lost"><Button variant="outline">Report Lost</Button></Link>
          <Link to="/report/found"><Button>Report Found</Button></Link>
        </div>
      </div>

      <div className="bg-card rounded-2xl border border-border/60 p-4 shadow-soft mb-8">
        <div className="grid md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or description…" className="pl-9" />
          </div>
          <div className="md:col-span-2">
            <Select value={type} onValueChange={(v) => setType(v as never)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="lost">Lost</SelectItem>
                <SelectItem value="found">Found</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-3">
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {categories.map((c) => <SelectItem key={c.v} value={c.v}>{c.l}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-[4/3] bg-muted rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : data && data.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.map((it) => <ItemCard key={it.id} item={it as never} />)}
        </div>
      ) : (
        <EmptyState
          illustration="search"
          title={q || location ? "No matches found" : "Nothing here yet"}
          description={
            q || location
              ? "Try different keywords, broaden the category, or clear your filters."
              : "Be the first to report an item — your post may help someone today."
          }
          action={
            <Button variant="outline" onClick={() => { setQ(""); setCategory("all"); setType("all"); setLocation(""); }}>
              <SlidersHorizontal className="mr-2 h-4 w-4" /> Clear filters
            </Button>
          }
        />
      )}
    </div>
  );
}
