// Receives feedback form submissions and forwards to rob@chadakoindigital.com via Resend.
// Set RESEND_API_KEY in Vercel environment variables.

// 5 submissions per IP per 15 minutes
const rateLimitMap = new Map();
function checkRateLimit(ip) {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const limit = 5;
  const entry = rateLimitMap.get(ip) ?? { count: 0, start: now };
  if (now - entry.start > windowMs) { entry.count = 0; entry.start = now; }
  entry.count++;
  rateLimitMap.set(ip, entry);
  return entry.count > limit;
}

const TYPE_LABELS = {
  general:    'General feedback',
  bug:        'Bug or issue',
  suggestion: 'Suggestion',
  correction: 'Correction',
  business:   'Featured Placement inquiry',
  event:      'Event Boost inquiry',
  team:       'Featured Team inquiry',
  // Business inquiry form (Dec 2026). The keys above stay for older builds.
  advertise:      'Advertising or sponsorship inquiry',
  story:          'Business Story inquiry',
  listing_update: 'Business information update',
  business_other: 'Other business inquiry',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const contentType = req.headers['content-type'] ?? '';
  if (!contentType.includes('application/json')) {
    return res.status(415).json({ error: 'Content-Type must be application/json' });
  }

  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() ?? 'unknown';
  if (checkRateLimit(ip)) {
    return res.status(429).json({ error: 'Too many submissions. Try again later.' });
  }

  const { type, message, replyTo, appVersion } = req.body ?? {};

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    return res.status(400).json({ error: 'Message is required' });
  }
  if (message.length > 1500) {
    return res.status(400).json({ error: 'Message too long' });
  }
  if (replyTo && (typeof replyTo !== 'string' || replyTo.length > 200 || !EMAIL_RE.test(replyTo))) {
    return res.status(400).json({ error: 'Invalid reply-to address' });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'Email service not configured' });
  }

  // Only the message is free text. type and appVersion come from the app's
  // own code, so anything unexpected is a hand-made request: don't let it
  // carry text past the message cap.
  const typeLabel = Object.hasOwn(TYPE_LABELS, type) ? TYPE_LABELS[type] : TYPE_LABELS.general;
  const version   = typeof appVersion === 'string' && /^[\w.-]{1,20}$/.test(appVersion) ? appVersion : '—';
  const subject   = `[Chadakoin Now] ${typeLabel}`;
  const textBody  = [
    `Type: ${typeLabel}`,
    `Version: ${version}`,
    `Time: ${new Date().toISOString()}`,
    replyTo ? `Reply-to: ${replyTo}` : 'Reply-to: (not provided)',
    '',
    message.trim(),
  ].join('\n');

  const emailPayload = {
    from:    'Chadakoin Now <feedback@chadakoindigital.com>',
    to:      ['rob@chadakoindigital.com'],
    subject,
    text:    textBody,
    ...(replyTo ? { reply_to: replyTo } : {}),
  };

  const sendRes = await fetch('https://api.resend.com/emails', {
    method:  'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body:    JSON.stringify(emailPayload),
  });

  if (!sendRes.ok) {
    const err = await sendRes.text();
    console.error('Resend error:', err);
    return res.status(502).json({ error: 'Email delivery failed' });
  }

  return res.status(200).json({ ok: true });
}
