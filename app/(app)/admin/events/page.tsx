import { redirect } from "next/navigation";

/** Alias admin → gestion événements existante. */
export default function AdminEventsAlias() {
  redirect("/events");
}
