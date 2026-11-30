import { getCurrentUser } from "@/lib/auth";
import HeaderClient from "./HeaderClient";

// Server-rendered header: the signed-in state comes from the session cookie
// on the server, so the header never flashes the signed-out state on reload.
export default async function Header() {
  const user = await getCurrentUser();
  return (
    <HeaderClient
      me={
        user
          ? { id: user.id, name: user.name, role: user.role, points: user.points }
          : null
      }
    />
  );
}
