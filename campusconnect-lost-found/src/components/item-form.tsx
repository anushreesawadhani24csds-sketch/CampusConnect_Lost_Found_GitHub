import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Upload, ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).optional(),
  category: z.enum(["electronics", "id_cards", "bags", "accessories", "books", "keys", "others"]),
  location: z.string().trim().max(200).optional(),
  date_event: z.string(),
  contact: z.string().trim().max(200).optional(),
});

const categories = [
  { v: "electronics", l: "Electronics" },
  { v: "id_cards", l: "ID Cards" },
  { v: "bags", l: "Bags" },
  { v: "accessories", l: "Accessories" },
  { v: "books", l: "Books" },
  { v: "keys", l: "Keys" },
  { v: "others", l: "Others" },
];

export function ItemForm({ type }: { type: "lost" | "found" }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "others",
    location: "",
    date_event: new Date().toISOString().slice(0, 10),
    contact: "",
  });

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h2 className="font-display text-2xl">Please sign in to report an item.</h2>
        <Button className="mt-4" onClick={() => nav({ to: "/login" })}>Sign in</Button>
      </div>
    );
  }

  const handleFile = (f: File | null) => {
    setFile(f);
    if (f) setPreview(URL.createObjectURL(f));
    else setPreview(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setLoading(true);
    try {
      let image_url: string | null = null;
      if (file) {
        const path = `${user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
        const { error: upErr } = await supabase.storage.from("items").upload(path, file);
        if (upErr) throw upErr;
        image_url = supabase.storage.from("items").getPublicUrl(path).data.publicUrl;
      }
      const { data, error } = await supabase.from("items").insert({
        user_id: user.id,
        type,
        ...parsed.data,
        image_url,
      }).select("id").single();
      if (error) throw error;
      toast.success(`${type === "lost" ? "Lost" : "Found"} item reported!`);
      nav({ to: "/item/$id", params: { id: data.id } });
    } catch (err: any) {
      toast.error(err.message ?? "Failed to submit");
    } finally {
      setLoading(false);
    }
  };

  const isLost = type === "lost";

  return (
    <div className="container mx-auto px-4 py-12 animate-fade-in">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider mb-3 ${
            isLost ? "bg-destructive/15 text-destructive" : "bg-primary text-primary-foreground"
          }`}>{type}</span>
          <h1 className="font-display text-4xl font-semibold">Report a {type} item</h1>
          <p className="text-muted-foreground mt-2">
            {isLost ? "Tell us what you've lost. We'll match it with found reports." : "Help return what doesn't belong to you."}
          </p>
        </div>

        <form onSubmit={submit} className="bg-card rounded-3xl border border-border/60 p-6 md:p-8 shadow-soft space-y-5">
          <div className="grid md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <Label>Item name *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Black wallet" required />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{categories.map((c) => <SelectItem key={c.v} value={c.v}>{c.l}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Distinguishing details, color, brand, contents…" rows={4} />
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <Label>Date {isLost ? "lost" : "found"}</Label>
              <Input type="date" value={form.date_event} onChange={(e) => setForm({ ...form, date_event: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Location {isLost ? "last seen" : "found at"}</Label>
              <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Library, 2nd floor" />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Contact details</Label>
            <Input value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })}
              placeholder="Phone or email (optional, falls back to your profile)" />
          </div>

          <div className="space-y-2">
            <Label>Photo</Label>
            <label className="flex items-center justify-center gap-3 h-40 rounded-2xl border-2 border-dashed border-border bg-muted/30 hover:bg-muted/60 cursor-pointer transition-colors overflow-hidden relative">
              {preview ? (
                <img src={preview} alt="preview" className="absolute inset-0 h-full w-full object-cover" />
              ) : (
                <div className="text-center text-muted-foreground">
                  <ImageIcon className="h-8 w-8 mx-auto mb-1" />
                  <div className="text-sm">Click to upload an image</div>
                </div>
              )}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e.target.files?.[0] ?? null)} />
            </label>
          </div>

          <Button type="submit" className="w-full h-12" disabled={loading}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
            Submit report
          </Button>
        </form>
      </div>
    </div>
  );
}
