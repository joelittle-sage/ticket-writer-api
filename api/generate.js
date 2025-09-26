export default async function handler(req, res) {
  // --- CORS (prod site origin only) ---
  const origin = req.headers.origin || "";
  const allowedOrigins = ["https://joelittle-sage.github.io"];
  if (allowedOrigins.includes(origin)) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.status(204).end();
  // ------------------------------------

  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    // Read JSON body reliably on Vercel
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const { prompt, type } = raw ? JSON.parse(raw) : {};

    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "Missing 'prompt' (string)" });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: "Server missing OPENAI_API_KEY" });

    const system = `You reformat input into a structured HTML ticket.
Type can be: Story, Bug, Investigation.
Return clean, minimal HTML with headings and sections.`;

    const resp = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.2,
        messages: [
          { role: "system", content: system },
          { role: "user", content: `Type: ${type || "Story"}\n\nInput:\n${prompt}` }
        ]
      })
    });

    if (!resp.ok) return res.status(resp.status).json({ error: await resp.text() });

    const data = await resp.json();
    return res.status(200).json({ text: data?.choices?.[0]?.message?.content ?? "" });
  } catch (e) {
    return res.status(500).json({ error: e?.message || "Unknown error" });
  }
}
