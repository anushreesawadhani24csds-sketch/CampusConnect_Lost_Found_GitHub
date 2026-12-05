import { Link } from "@tanstack/react-router";
import { Calendar, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export interface ItemSummary {
  id: string;
  type: "lost" | "found";
  status: "open" | "claimed" | "returned" | "closed";
  name: string;
  description: string | null;
  category: string;
  location: string | null;
  date_event: string;
  image_url: string | null;
  created_at: string;
}

const categoryEmoji: Record<string, string> = {
  electronics: "💻", id_cards: "🪪", bags: "🎒", accessories: "👓",
  books: "📚", keys: "🔑", others: "✨",
};

const statusVariant: Record<string, string> = {
  open: "bg-accent/20 text-accent-foreground border-accent/40",
  claimed: "bg-secondary text-secondary-foreground",
  returned: "bg-primary/15 text-primary border-primary/30",
  closed: "bg-muted text-muted-foreground",
};

export function ItemCard({ item }: { item: ItemSummary }) {
  return (
    <Link
      to="/item/$id"
      params={{ id: item.id }}
      className="group bg-card rounded-2xl border border-border/60 overflow-hidden shadow-soft hover:shadow-glow hover:-translate-y-1 transition-all duration-300 animate-rise"
    >
      <div className="aspect-[4/3] overflow-hidden bg-muted relative">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center text-6xl bg-gradient-card">
            {categoryEmoji[item.category] ?? "✨"}
          </div>
        )}
        <div className="absolute top-3 left-3 flex gap-2">
          <Badge
            className={`uppercase tracking-wider text-[10px] ${
              item.type === "lost"
                ? "bg-destructive/15 text-destructive border-destructive/30"
                : "bg-primary text-primary-foreground"
            }`}
            variant="outline"
          >
            {item.type}
          </Badge>
          <Badge variant="outline" className={`uppercase tracking-wider text-[10px] ${statusVariant[item.status]}`}>
            {item.status}
          </Badge>
        </div>
      </div>
      <div className="p-5">
        <h3 className="font-display text-lg font-semibold leading-tight">{item.name}</h3>
        {item.description && (
          <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{item.description}</p>
        )}
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {item.location && (
            <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{item.location}</span>
          )}
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />{format(new Date(item.date_event), "MMM d, yyyy")}
          </span>
        </div>
      </div>
    </Link>
  );
}
