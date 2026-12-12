import { NextRequest } from "next/server";
import {
  handleChatPost,
  handleChatStatusGet,
} from "@/backend/services/chatService";

/**
 * Thin Next.js App Router wrapper delegating `/api/chat` to the backend service layer.
 */
export async function GET() {
  return handleChatStatusGet();
}

export async function POST(req: NextRequest) {
  return handleChatPost(req);
}
