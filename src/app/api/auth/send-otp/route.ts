import { NextRequest } from "next/server";
import { handleSendOtpPost } from "@/backend/services/authService";

export async function POST(req: NextRequest) {
  return handleSendOtpPost(req);
}
