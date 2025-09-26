// GET /api/ping — simple healthcheck
export default function handler(req, res) {
  res.status(200).json({
    ok: true,
    method: req.method,
    origin: req.headers.origin || null,
    now: Date.now()
  });
}
