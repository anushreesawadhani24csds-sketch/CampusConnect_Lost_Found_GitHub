import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { ItemCard } from "@/components/item-card";
import { EmptyState } from "@/components/empty-state";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/my-reports")({ component: MyReports });

function MyReports() {
  const { user, loading } = useAuth();
  const nav = useNavigate();

  const { data: items } = useQuery({
    queryKey: ["my-items", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("items").select("*").eq("user_id", user!.id).order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  const { data: claims } = useQuery({
    queryKey: ["my-claims", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("claims").select("*, items(name, image_url, type)").eq("claimant_id", user!.id).order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  if (loading) return <div className="container mx-auto px-4 py-20 text-center">Loading…</div>;
  if (!user) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h2 className="font-display text-2xl mb-3">Sign in to view your reports</h2>
        <Button onClick={() => nav({ to: "/login" })}>Sign in</Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-10 animate-fade-in">
      <h1 className="font-display text-4xl font-semibold mb-8">My reports</h1>
      <Tabs defaultValue="items">
        <TabsList>
          <TabsTrigger value="items">My Items ({items?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="claims">My Claims ({claims?.length ?? 0})</TabsTrigger>
        </TabsList>
        <TabsContent value="items" className="mt-6">
          {items && items.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((it) => <ItemCard key={it.id} item={it as never} />)}
            </div>
          ) : (
            <EmptyState
              illustration="reports"
              title="No reports yet"
              description="Lost something or found an unattended item? Posting takes less than a minute."
              action={
                <div className="flex gap-2 justify-center">
                  <Button variant="outline" onClick={() => nav({ to: "/report/lost" })}>Report Lost</Button>
                  <Button onClick={() => nav({ to: "/report/found" })}>Report Found</Button>
                </div>
              }
            />
          )}
        </TabsContent>
        <TabsContent value="claims" className="mt-6">
          {claims && claims.length > 0 ? (
            <div className="space-y-3">
              {claims.map((c: any) => (
                <Link key={c.id} to="/item/$id" params={{ id: c.item_id }} className="flex items-center gap-4 bg-card border border-border/60 rounded-2xl p-4 hover:shadow-soft transition">
                  <div className="h-16 w-16 rounded-xl bg-muted overflow-hidden flex-shrink-0">
                    {c.items?.image_url && <img src={c.items.image_url} alt="" className="w-full h-full object-cover" />}
                  </div>
                  <div className="flex-1">
                    <div className="font-medium">{c.items?.name}</div>
                    <div className="text-xs text-muted-foreground">Submitted {format(new Date(c.created_at), "MMM d, yyyy")}</div>
                  </div>
                  <Badge variant={c.status === "approved" ? "default" : c.status === "rejected" ? "destructive" : "secondary"}>{c.status}</Badge>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              illustration="sparkle"
              title="No claims submitted"
              description="When you find an item that looks like yours on Browse, submit a claim and we'll notify the owner."
              action={<Button onClick={() => nav({ to: "/browse" })}>Browse items</Button>}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
