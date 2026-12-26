/* eslint-disable @next/next/no-img-element */

import { truncate } from "@/lib/utils";
import { ImageResponse } from "next/og";
import prisma from "@/lib/prisma";
import { readFile } from "node:fs/promises";
import path from "node:path";

export default async function PostOG({
  params,
}: {
  params: { domain: string; slug: string };
}) {
  const domain = decodeURIComponent(params.domain);
  const slug = decodeURIComponent(params.slug);

  const subdomain = domain.endsWith(`.${process.env.NEXT_PUBLIC_ROOT_DOMAIN}`)
    ? domain.replace(`.${process.env.NEXT_PUBLIC_ROOT_DOMAIN}`, "")
    : null;

  const post = await prisma.post.findFirst({
    where: {
      site: subdomain ? { subdomain } : { customDomain: domain },
      slug,
    },
    include: {
      site: {
        include: {
          user: true,
        },
      },
    },
  });

  if (!post) {
    return new Response("Not found", { status: 404 });
  }

  const clashData = await readFile(
    path.join(process.cwd(), "styles/CalSans-SemiBold.otf"),
  );

  const authorName = post.site?.user?.name ?? "";
  const authorImage = post.site?.user?.image ?? "";

  return new ImageResponse(
    (
      <div tw="flex flex-col items-center w-full h-full bg-white">
        <div tw="flex flex-col items-center justify-center mt-8">
          <h1 tw="text-6xl font-bold text-gray-900 leading-none tracking-tight">
            {post.title}
          </h1>
          <p tw="mt-4 text-xl text-gray-600 max-w-xl text-center">
            {truncate(post.description || "", 120)}
          </p>
          <div tw="flex items-center justify-center">
            {authorImage && (
              <img
                tw="w-12 h-12 rounded-full mr-4"
                src={authorImage}
                alt={authorName}
              />
            )}
            <p tw="text-xl font-medium text-gray-900">by {authorName}</p>
          </div>
          {post.image && (
            <img
              tw="mt-4 w-5/6 rounded-2xl border border-gray-200 shadow-md"
              src={post.image}
              alt={post.title || ""}
            />
          )}
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 600,
      fonts: [
        {
          name: "Clash",
          data: clashData,
        },
      ],
      emoji: "blobmoji",
    },
  );
}
