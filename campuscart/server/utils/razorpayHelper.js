const https = require('https');
const crypto = require('crypto');

const isRazorpayConfigured = () => {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
};

const isTestMode = () => {
  return String(process.env.RAZORPAY_KEY_ID || '').startsWith('rzp_test_');
};

/**
 * Create a Razorpay order via official Razorpay REST API v1/orders.
 * Never invents credentials or fakes payment orders.
 */
const createRazorpayOrder = ({ amountInPaise, currency = 'INR', receipt, notes = {} }) => {
  return new Promise((resolve, reject) => {
    if (!isRazorpayConfigured()) {
      const err = new Error(
        'Razorpay gateway is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your environment variables.'
      );
      err.statusCode = 503;
      return reject(err);
    }

    const payload = JSON.stringify({
      amount: Math.round(amountInPaise),
      currency,
      receipt,
      notes,
    });

    const auth = Buffer.from(
      `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
    ).toString('base64');

    const options = {
      hostname: 'api.razorpay.com',
      port: 443,
      path: '/v1/orders',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
        Authorization: `Basic ${auth}`,
      },
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body || '{}');
          if (res.statusCode >= 200 && res.statusCode < 300) {
            return resolve(parsed);
          }
          const msg = parsed?.error?.description || `Razorpay API error (${res.statusCode})`;
          const err = new Error(msg);
          err.statusCode = res.statusCode;
          return reject(err);
        } catch (parseErr) {
          return reject(parseErr);
        }
      });
    });

    req.on('error', (err) => reject(err));
    req.write(payload);
    req.end();
  });
};

/**
 * Verify Razorpay checkout payment signature using HMAC-SHA256.
 */
const verifyRazorpaySignature = ({ orderId, paymentId, signature }) => {
  if (!isRazorpayConfigured() || !orderId || !paymentId || !signature) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(String(signature), 'utf8');

  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
};

/**
 * Verify Razorpay webhook signature using RAZORPAY_WEBHOOK_SECRET.
 */
const verifyWebhookSignature = (rawBody, signature) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !rawBody || !signature) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(String(signature), 'utf8');

  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
};

module.exports = {
  isRazorpayConfigured,
  isTestMode,
  createRazorpayOrder,
  verifyRazorpaySignature,
  verifyWebhookSignature,
};
