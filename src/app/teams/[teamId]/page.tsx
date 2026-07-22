import { redirect } from "next/navigation";

export default function OldTeamDetailPage({ params }: { params: Promise<{ teamId: string }> }) {
  redirect("/event");
}
