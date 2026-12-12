import { handleLogoutPost } from "@/backend/services/authService";

export async function POST() {
  return handleLogoutPost();
}
