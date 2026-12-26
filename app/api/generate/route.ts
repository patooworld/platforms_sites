import { Configuration, OpenAIApi } from "openai-edge";
import { OpenAIStream, StreamingTextResponse } from "ai";

// MOCKED — in-memory KV/rate-limit stub (data lost on container sleep)
const kvStore = new Map<string, number>();
function checkRateLimit(ip: string | null) {
  const key = `platforms_ratelimit_${ip ?? "anon"}`;
  const count = (kvStore.get(key) ?? 0) + 1;
  kvStore.set(key, count);
  return { success: count <= 50, limit: 50, reset: Date.now() + 86400000, remaining: Math.max(0, 50 - count) };
}

const config = new Configuration({
  apiKey: process.env.OPENAI_API_KEY,
});
const openai = new OpenAIApi(config);

export async function POST(req: Request): Promise<Response> {
  if (!process.env.OPENAI_API_KEY) {
    return new Response("Missing OPENAI_API_KEY in environment.", {
      status: 503,
    });
  }

  if (process.env.NODE_ENV !== "development") {
    const ip = req.headers.get("x-forwarded-for");
    const { success, limit, reset, remaining } = checkRateLimit(ip);

    if (!success) {
      return new Response("You have reached your request limit for the day.", {
        status: 429,
        headers: {
          "X-RateLimit-Limit": limit.toString(),
          "X-RateLimit-Remaining": remaining.toString(),
          "X-RateLimit-Reset": reset.toString(),
        },
      });
    }
  }

  let { prompt: content } = await req.json();

  // remove trailing slash,
  // slice the content from the end to prioritize later characters
  content = content.replace(/\/$/, "").slice(-5000);

  const response = await openai.createChatCompletion({
    model: "gpt-3.5-turbo",
    messages: [
      {
        role: "system",
        content:
          "You are an AI writing assistant that continues existing text based on context from prior text. " +
          "Give more weight/priority to the later characters than the beginning ones. " +
          "Limit your response to no more than 200 characters, but make sure to construct complete sentences.",
      },
      {
        role: "user",
        content,
      },
    ],
    temperature: 0.7,
    top_p: 1,
    frequency_penalty: 0,
    presence_penalty: 0,
    stream: true,
    n: 1,
  });

  // Convert the response into a friendly text-stream
  const stream = OpenAIStream(response);

  // Respond with the stream
  return new StreamingTextResponse(stream);
}
