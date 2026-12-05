import LoginForm from "@/components/LoginForm";

// Server component: decides whether the Google button is shown, from the
// server-side env vars (the client must never read them directly).
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ passwordReset?: string }>;
}) {
  const { passwordReset } = await searchParams;
  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
  );
  return (
    <LoginForm
      googleEnabled={googleEnabled}
      passwordReset={passwordReset === "1"}
    />
  );
}
