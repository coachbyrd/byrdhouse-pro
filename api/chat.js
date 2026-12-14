const { handleChat } = require('../lib/chat');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const result = await handleChat(req);
  res.status(result.status).json(result.body);
};
