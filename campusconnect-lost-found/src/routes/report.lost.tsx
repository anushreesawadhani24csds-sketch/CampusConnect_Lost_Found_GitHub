import { createFileRoute } from "@tanstack/react-router";
import { ItemForm } from "@/components/item-form";

export const Route = createFileRoute("/report/lost")({
  component: () => <ItemForm type="lost" />,
  head: () => ({ meta: [{ title: "Report a lost item — CampusConnect" }] }),
});
