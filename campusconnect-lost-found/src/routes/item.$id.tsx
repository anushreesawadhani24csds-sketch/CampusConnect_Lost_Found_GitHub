import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Calendar, MapPin, ArrowLeft, Loader2, Phone, User as UserIcon } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export const Route = createFileRoute("/item/$id")({ component: ItemDetail });

function ItemDetail() {
  const { id } = Route.useParams();
  const { user, isAdmin } = useAuth();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [claimMsg, setClaimMsg] = useState("");
  const [claimOpen, setClaimOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { data: item, isLoading } = useQuery({
    queryKey: ["item", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("items").select("*").eq("id", id).single();
      if (error) throw error;
      return data;
    },
  });

  const { data: owner } = useQuery({
    queryKey: ["item-owner", item?.user_id],
    enabled: !!item?.user_id,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("full_name, usn, phone").eq("id", item!.user_id).single();
      return data;
    },
  });

  const submitClaim = async () => {
    if (!user) { nav({ to: "/login" }); return; }
    setSubmitting(true);
    const { error } = await supabase.from("claims").insert({
      item_id: id, claimant_id: user.id, message: claimMsg || null,
    });
    setSubmitting(false);
    if (error) return toast.error(error.message);
    toast.success("Claim submitted! The owner and admins will review it.");
    setClaimOpen(false);
    setClaimMsg("");
  };

  const updateStatus = async (status: "open" | "claimed" | "returned" | "closed") => {
    const { error } = await supabase.from("items").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Status updated");
    qc.invalidateQueries({ queryKey: ["item", id] });
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-20 flex justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!item) return <div className="container mx-auto px-4 py-20 text-center">Item not found.</div>;

  const isOwner = user?.id === item.user_id;
  const canManage = isOwner || isAdmin;

  return (
    <div className="container mx-auto px-4 py-10 animate-fade-in">
      <button onClick={() => window.history.back()} className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="h-4 w-4 mr-1" /> Back
      </button>

      <div className="grid lg:grid-cols-2 gap-10">
        <div className="bg-card rounded-3xl overflow-hidden border border-border/60 shadow-soft">
          {item.image_url ? (
            <img src={item.image_url} alt={item.name} className="w-full aspect-square object-cover" />
          ) : (
            <div className="w-full aspect-square flex items-center justify-center text-9xl bg-gradient-card">🌿</div>
          )}
        </div>

        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline" className={`uppercase ${item.type === "lost" ? "bg-destructive/15 text-destructive border-destructive/30" : "bg-primary text-primary-foreground"}`}>
              {item.type}
            </Badge>
            <Badge variant="secondary" className="uppercase">{item.category.replace("_", " ")}</Badge>
            <Badge variant="outline" className="uppercase">{item.status}</Badge>
          </div>

          <h1 className="font-display text-4xl font-semibold">{item.name}</h1>

          {item.description && (
            <p className="text-muted-foreground leading-relaxed">{item.description}</p>
          )}

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="bg-muted/50 rounded-xl p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Date</div>
              <div className="mt-1 font-medium flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                {format(new Date(item.date_event), "MMM d, yyyy")}
              </div>
            </div>
            <div className="bg-muted/50 rounded-xl p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Location</div>
              <div className="mt-1 font-medium flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                {item.location || "—"}
              </div>
            </div>
          </div>

          {owner && (
            <div className="bg-secondary/40 rounded-xl p-4 border border-border/60">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
                {item.type === "lost" ? "Reported by" : "Found by"}
              </div>
              <div className="flex items-center gap-2 font-medium">
                <UserIcon className="h-4 w-4" /> {owner.full_name || "Anonymous"} <span className="text-muted-foreground text-sm">({owner.usn})</span>
              </div>
              {(item.contact || owner.phone) && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                  <Phone className="h-3 w-3" /> {item.contact || owner.phone}
                </div>
              )}
            </div>
          )}

          {!isOwner && item.status === "open" && (
            <Dialog open={claimOpen} onOpenChange={setClaimOpen}>
              <DialogTrigger asChild>
                <Button size="lg" className="w-full">
                  {item.type === "found" ? "Claim this item" : "I think I found this"}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Submit a claim</DialogTitle>
                  <DialogDescription>
                    Describe identifying details (color, contents, marks) so the owner can verify it's yours.
                  </DialogDescription>
                </DialogHeader>
                <Textarea rows={5} placeholder="My wallet has my ID and a blue keychain…" value={claimMsg} onChange={(e) => setClaimMsg(e.target.value)} />
                <DialogFooter>
                  <Button variant="outline" onClick={() => setClaimOpen(false)}>Cancel</Button>
                  <Button onClick={submitClaim} disabled={submitting}>
                    {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Submit claim
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}

          {canManage && (
            <div className="space-y-2">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Manage status</div>
              <div className="flex flex-wrap gap-2">
                {(["open", "claimed", "returned", "closed"] as const).map((s) => (
                  <Button key={s} size="sm" variant={item.status === s ? "default" : "outline"} onClick={() => updateStatus(s)}>
                    {s}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
