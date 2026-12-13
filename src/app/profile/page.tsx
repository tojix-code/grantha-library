import { requireUser } from "@/lib/auth";
import ProfileForm from "./ProfileForm";

export default async function ProfilePage() {
  const user = await requireUser();

  return (
    <>
      <h1>My Profile</h1>
      <p className="muted">
        Your name and photo are shown in the sidebar and on the leaderboard.
        Your email address cannot be changed.
      </p>
      <ProfileForm
        user={{
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
        }}
      />
    </>
  );
}
