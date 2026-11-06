import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/session";
import { getUserProfile } from "@/modules/user-profile/service";
import { UserProfileClient } from "@/components/user-profile/user-profile-client";
export default async function ProfilePage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  return <UserProfileClient initial={await getUserProfile(session.user.id)} />;
}
