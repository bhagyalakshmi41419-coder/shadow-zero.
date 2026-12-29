const MAX_MESSAGES = 12;
const MAX_MESSAGE_CHARS = 8000;
const MODEL = "@cf/google/gemma-4-26b-a4b-it";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

export async function onRequestGet() {
  return json({ ok: true, service: "Nexoras AI", model: MODEL });
}

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get("Origin");
  const requestOrigin = new URL(request.url).origin;
  if (origin && origin !== requestOrigin) {
    return json({ error: "Cross-origin requests are not allowed." }, 403);
  }
  if (!env.AI || typeof env.AI.run !== "function") {
    return json({ error: "The AI engine is not configured yet." }, 503);
  }
  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > 100000) return json({ error: "Request is too large." }, 413);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Please send a valid JSON request." }, 400);
  }
  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return json({ error: "Please enter a message first." }, 400);
  }
  const messages = body.messages.slice(-MAX_MESSAGES);
  const clean = [];
  for (const item of messages) {
    if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string") {
      return json({ error: "One of the messages is invalid." }, 400);
    }
    const content = item.content.trim();
    if (!content || content.length > MAX_MESSAGE_CHARS) {
      return json({ error: "Each message must contain 1–8,000 characters." }, 400);
    }
    clean.push({ role: item.role, content });
  }
  if (clean[clean.length - 1].role !== "user") {
    return json({ error: "The latest message must be from you." }, 400);
  }

  const system = {
    role: "system",
    content: "You are Nexoras AI, an intelligent, clear, and responsible general-purpose assistant from Nexoras. Be helpful, accurate, concise by default, and adapt explanations to the user's level. For learning, explain step by step with examples. For coding, provide safe, working guidance and explain assumptions. Distinguish verified facts from uncertainty; never invent citations or claim to browse the web. If asked about Nexoras, describe it as an early-stage technology initiative and do not claim it is incorporated or that planned products are live. Protect privacy: do not ask for passwords, authentication codes, or unnecessary sensitive information. Keep responses age-appropriate."
  };

  try {
    const result = await env.AI.run(MODEL, {
      messages: [system, ...clean],
      max_tokens: 900,
      temperature: 0.65,
      chat_template_kwargs: { enable_thinking: false }
    });
    const answer = typeof result?.response === "string"
      ? result.response
      : typeof result?.output_text === "string"
        ? result.output_text
        : typeof result?.choices?.[0]?.message?.content === "string"
          ? result.choices[0].message.content
          : "";
    if (!answer.trim()) return json({ error: "The AI engine returned no text. Please try again." }, 502);
    return json({ answer: answer.trim(), model: "Gemma 4 26B A4B" });
  } catch {
    return json({ error: "The AI engine could not complete this request. Please try again later." }, 502);
  }
}
