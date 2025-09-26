// POST /api/generate
// Body: { prompt: string, type?: "Story"|"Bug"|"Investigation" }
// Returns: { text: string }

export default async function handler(req, res) {
  // --- CORS: allow your live site (and handle preflight) ---
  const origin = req.headers.origin || "";
  const allowedOrigins = [
    "https://joelittle-sage.github.io", // GitHub Pages origin (domain only)
    "http://localhost:3000"             // (optional) for local dev
  ];
  if (allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.status(204).end();
  // ----------------------------------------------------------

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // Read JSON body safely
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const { prompt, type } = raw ? JSON.parse(raw) : {};

    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "Missing 'prompt' (string)" });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "Server missing OPENAI_API_KEY" });
    }

    const system = `You reformat input into a structured HTML ticket.
Type can be: Story, Bug, Investigation.
Return ONLY the HTML fragment (no code fences, no backticks, no explanations).`;

    const resp = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.2,
        messages: [
          { role: "system", content: system },
          { role: "user", content: `Type: ${type || "Story"}\n\nInput:\n${prompt}` }
        ]
      })
    });

    if (!resp.ok) {
      const errText = await resp.text();
      return res.status(resp.status).json({ error: errText });
    }

    const data = await resp.json();
    let text = data?.choices?.[0]?.message?.content ?? "";

    // Remove stray ```html fences if the model added them anyway
    const m = text.match(/^```(?:html)?\n?([\s\S]*?)\n```$/);
    if (m) text = m[1];

    return res.status(200).json({ text });
  } catch (e) {
    return res.status(500).json({ error: e?.message || "Unknown error" });
  }
}
