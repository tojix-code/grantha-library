import { requireUser } from "@/lib/auth";
import ProfileForm from "./ProfileForm";

export default async function ProfilePage() {
  const user = await requireUser();

  return (
    <div className="profile-wrap">
      <div className="card profile-card">
        <div className="profile-banner" aria-hidden="true" />
        <ProfileForm
          user={{
            id: user.id,
            name: user.name,
            email: user.email,
            image: user.image,
            role: user.role,
            points: user.points,
          }}
        />
      </div>
      <p className="small muted" style={{ textAlign: "center" }}>
        Your name and photo are shown in the sidebar and on the leaderboard.
        Your email address cannot be changed.
      </p>
    </div>
  );
}
