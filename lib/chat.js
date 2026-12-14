const { SYSTEM_PROMPT } = require('./system-prompt');

const MODEL = 'claude-haiku-4-5-20251001';
const MAX_TOKENS = 1500;
const MAX_MESSAGES = 30;
const MAX_MESSAGE_CHARS = 4000;
const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 30;

const hits = new Map();

function clientIp(req) {
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) return realIp.trim();
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    const parts = forwarded.split(',').map((part) => part.trim()).filter(Boolean);
    return parts[parts.length - 1] || 'unknown';
  }
  return req.socket?.remoteAddress || 'unknown';
}

function allowRequest(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    const oldest = hits.keys().next().value;
    hits.delete(oldest);
  }
  return true;
}

function reply(status, text) {
  return {
    status,
    body: { content: [{ type: 'text', text }] }
  };
}

function readBody(req) {
  const body = req.body;
  if (body && typeof body === 'object') return body;
  if (typeof body === 'string') {
    try {
      return JSON.parse(body);
    } catch (error) {
      return null;
    }
  }
  return null;
}

function normalizeMessages(input) {
  if (!Array.isArray(input) || input.length === 0 || input.length > MAX_MESSAGES) return null;
  const messages = [];
  for (const message of input) {
    if (!message || (message.role !== 'user' && message.role !== 'assistant')) return null;
    if (typeof message.content !== 'string') return null;
    const content = message.content.trim();
    if (!content || content.length > MAX_MESSAGE_CHARS) return null;
    messages.push({ role: message.role, content });
  }
  if (messages[messages.length - 1].role !== 'user') return null;
  return messages;
}

async function handleChat(req) {
  if (!allowRequest(clientIp(req))) {
    return reply(429, '**Too many questions at once.** Wait a minute and try again.');
  }

  const messages = normalizeMessages(readBody(req)?.messages);
  if (!messages) {
    return reply(400, '**That question could not be sent.** Try a shorter message.');
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return reply(
      200,
      '**Chat is offline right now.** The page is up. Answers come back once the assistant is connected.'
    );
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        system: SYSTEM_PROMPT,
        messages
      })
    });
    const data = await response.json();
    if (!response.ok || !Array.isArray(data.content)) {
      return reply(200, '**Chat is unavailable right now.** Please try again in a moment.');
    }
    return { status: 200, body: data };
  } catch (error) {
    return reply(200, '**Connection issue.** Please try again.');
  }
}

module.exports = { handleChat };
