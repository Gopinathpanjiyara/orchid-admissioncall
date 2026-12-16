export default function handler(_req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ ok: true, service: 'admission-call-tracker' });
}
