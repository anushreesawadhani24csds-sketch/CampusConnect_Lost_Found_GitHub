import { createFileRoute } from "@tanstack/react-router";
import { ItemForm } from "@/components/item-form";

export const Route = createFileRoute("/report/found")({
  component: () => <ItemForm type="found" />,
  head: () => ({ meta: [{ title: "Report a found item — CampusConnect" }] }),
});
