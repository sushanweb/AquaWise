import { NextRequest } from "next/server";
import { handleSessionGet } from "@/backend/services/authService";

export async function GET(req: NextRequest) {
  return handleSessionGet(req);
}
