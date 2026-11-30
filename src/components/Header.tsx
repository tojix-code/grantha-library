import { getCurrentUser } from "@/lib/auth";
import HeaderClient, { type HeaderMe } from "./HeaderClient";

// Server-rendered header: the signed-in state comes from the session cookie
// on the server, so the header never flashes the signed-out state on reload.
export default function Header({ me }: { me: HeaderMe }) {
  return <HeaderClient me={me} />;
}
