import { NextRequest } from "next/server";
import { handleVerifyOtpPost } from "@/backend/services/authService";

export async function POST(req: NextRequest) {
  return handleVerifyOtpPost(req);
}
