import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth/auth-options";
import { subscribeToUser, type UserRealtimeEvent } from "@/lib/realtime/user-events";

export const dynamic = "force-dynamic";

const encoder = new TextEncoder();

function encodeEvent(event: UserRealtimeEvent): Uint8Array {
  return encoder.encode(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const userId = session.user.id;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(`event: connected\ndata: {"userId":"${userId}"}\n\n`));

      const unsubscribe = subscribeToUser(userId, (event) => {
        controller.enqueue(encodeEvent(event));
      });

      const heartbeat = setInterval(() => {
        controller.enqueue(encoder.encode(`: heartbeat\n\n`));
      }, 15000);

      req.signal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        unsubscribe();
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
