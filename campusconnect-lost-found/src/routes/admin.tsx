import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Check, X, Trash2, ShieldCheck, Box, FileSearch, HandHeart } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

export const Route = createFileRoute("/admin")({ component: AdminPage });

function AdminPage() {
  const { user, isAdmin, loading } = useAuth();
  const nav = useNavigate();
  const qc = useQueryClient();

  const { data: items } = useQuery({
    queryKey: ["admin-items"], enabled: isAdmin,
    queryFn: async () => (await supabase.from("items").select("*").order("created_at", { ascending: false })).data ?? [],
  });
  const { data: claims } = useQuery({
    queryKey: ["admin-claims"], enabled: isAdmin,
    queryFn: async () => (await supabase.from("claims").select("*, items(name, type)").order("created_at", { ascending: false })).data ?? [],
  });

  if (loading) return <div className="container mx-auto px-4 py-20 text-center">Loading…</div>;
  if (!user) { nav({ to: "/login" }); return null; }
  if (!isAdmin) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <ShieldCheck className="h-12 w-12 mx-auto text-muted-foreground" />
        <h2 className="font-display text-2xl mt-4">Admin access required</h2>
        <p className="text-muted-foreground mt-2">
          Ask a project administrator to grant your account the <code className="bg-muted px-1 rounded">admin</code> role.
        </p>
      </div>
    );
  }

  const totals = {
    items: items?.length ?? 0,
    open: items?.filter((i) => i.status === "open").length ?? 0,
    returned: items?.filter((i) => i.status === "returned").length ?? 0,
    pending: claims?.filter((c) => c.status === "pending").length ?? 0,
  };

  const chartData = ["electronics", "id_cards", "bags", "accessories", "books", "keys", "others"].map((c) => ({
    category: c.replace("_", " "),
    lost: items?.filter((i) => i.category === c && i.type === "lost").length ?? 0,
    found: items?.filter((i) => i.category === c && i.type === "found").length ?? 0,
  }));

  const updateClaim = async (id: string, status: "approved" | "rejected") => {
    const { error } = await supabase.from("claims").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(`Claim ${status}`);
    qc.invalidateQueries({ queryKey: ["admin-claims"] });
  };

  const deleteItem = async (id: string) => {
    if (!confirm("Delete this listing?")) return;
    const { error } = await supabase.from("items").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    qc.invalidateQueries({ queryKey: ["admin-items"] });
  };

  const markReturned = async (id: string) => {
    await supabase.from("items").update({ status: "returned" }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-items"] });
  };

  return (
    <div className="container mx-auto px-4 py-10 animate-fade-in">
      <h1 className="font-display text-4xl font-semibold mb-2">Admin dashboard</h1>
      <p className="text-muted-foreground mb-8">Oversee reports, claims, and campus activity.</p>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Total items", value: totals.items, icon: Box },
          { label: "Active reports", value: totals.open, icon: FileSearch },
          { label: "Returned", value: totals.returned, icon: HandHeart },
          { label: "Pending claims", value: totals.pending, icon: ShieldCheck },
        ].map((s, i) => (
          <Card key={i} className="border-border/60">
            <CardContent className="pt-6 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-secondary flex items-center justify-center">
                <s.icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-display font-semibold">{s.value}</div>
                <div className="text-xs text-muted-foreground">{s.label}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mb-8 border-border/60">
        <CardHeader><CardTitle className="font-display">Items by category</CardTitle></CardHeader>
        <CardContent>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.85 0.02 110)" />
                <XAxis dataKey="category" stroke="currentColor" fontSize={12} />
                <YAxis stroke="currentColor" fontSize={12} />
                <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12 }} />
                <Bar dataKey="lost" fill="oklch(0.55 0.18 25)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="found" fill="oklch(0.34 0.06 150)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="claims">
        <TabsList>
          <TabsTrigger value="claims">Claims</TabsTrigger>
          <TabsTrigger value="items">Items</TabsTrigger>
        </TabsList>
        <TabsContent value="claims" className="mt-6 space-y-3">
          {claims?.map((c: any) => (
            <div key={c.id} className="bg-card rounded-2xl border border-border/60 p-4 flex flex-wrap items-center gap-4">
              <div className="flex-1 min-w-[200px]">
                <Link to="/item/$id" params={{ id: c.item_id }} className="font-medium hover:underline">
                  {c.items?.name}
                </Link>
                <div className="text-xs text-muted-foreground">{format(new Date(c.created_at), "MMM d, yyyy p")}</div>
                {c.message && <p className="text-sm text-muted-foreground mt-1">"{c.message}"</p>}
              </div>
              <Badge variant={c.status === "approved" ? "default" : c.status === "rejected" ? "destructive" : "secondary"}>
                {c.status}
              </Badge>
              {c.status === "pending" && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => updateClaim(c.id, "approved")}><Check className="h-4 w-4" /></Button>
                  <Button size="sm" variant="destructive" onClick={() => updateClaim(c.id, "rejected")}><X className="h-4 w-4" /></Button>
                </div>
              )}
            </div>
          ))}
          {(!claims || claims.length === 0) && <EmptyState text="No claims to review." />}
        </TabsContent>
        <TabsContent value="items" className="mt-6 space-y-3">
          {items?.map((i) => (
            <div key={i.id} className="bg-card rounded-2xl border border-border/60 p-4 flex flex-wrap items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-muted overflow-hidden flex-shrink-0">
                {i.image_url && <img src={i.image_url} alt="" className="w-full h-full object-cover" />}
              </div>
              <div className="flex-1 min-w-[200px]">
                <Link to="/item/$id" params={{ id: i.id }} className="font-medium hover:underline">{i.name}</Link>
                <div className="text-xs text-muted-foreground capitalize">{i.type} · {i.category.replace("_", " ")}</div>
              </div>
              <Badge variant="outline" className="capitalize">{i.status}</Badge>
              <Button size="sm" variant="outline" onClick={() => markReturned(i.id)}>Mark returned</Button>
              <Button size="sm" variant="ghost" onClick={() => deleteItem(i.id)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="bg-muted/30 rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">{text}</div>;
}
