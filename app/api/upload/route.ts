import { nanoid } from "nanoid";
import { NextResponse } from "next/server";

// MOCKED — in-memory blob storage stub (data lost on container sleep)
const blobStore = new Map<string, { contentType: string; size: number }>();

export async function POST(req: Request) {
  const contentType = req.headers.get("content-type") || "text/plain";
  const filename = `${nanoid()}.${contentType.split("/")[1] || "bin"}`;
  const url = `https://public.blob.vercel-storage.com/mock/${filename}`;

  const body = await req.arrayBuffer().catch(() => new ArrayBuffer(0));
  blobStore.set(filename, { contentType, size: body.byteLength });

  return NextResponse.json({
    url,
    pathname: filename,
    contentType,
  });
}
