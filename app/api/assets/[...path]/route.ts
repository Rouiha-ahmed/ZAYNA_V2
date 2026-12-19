import { serveMedia } from "@/lib/serve-media";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  return serveMedia((await params).path, true);
}
