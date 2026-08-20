
const { admin } = require('../config/db');

async function sendPushToTokens(tokens, { title, body, data = {} }) {
  if (!tokens.length) return { sent: 0 };

  const message = {
    notification: { title, body },
    data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])),
    tokens,
  };

  try {
    const response = await admin.messaging().sendEachForMulticast(message);
    return { sent: response.successCount, failed: response.failureCount };
  } catch (err) {
    console.error('[push] send failed:', err.message);
    return { sent: 0, error: err.message };
  }
}

module.exports = { sendPushToTokens };