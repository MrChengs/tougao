import { redirect } from "next/navigation";

export default function ChannelsLegacyRedirect() {
  redirect("/admin/channels");
}
