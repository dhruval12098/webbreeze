import AdminGate from "./AdminGate";
import { privatePage } from "../lib/site";

export const metadata = privatePage("Admin");

export default function AdminRootLayout({ children }) {
  return <AdminGate>{children}</AdminGate>;
}
