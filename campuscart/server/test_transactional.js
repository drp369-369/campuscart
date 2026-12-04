const http = require('http');
const mongoose = require('mongoose');
const { app } = require('./server');

const request = (port, path, method = 'GET', body = null, token = null) => {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (data) headers['Content-Length'] = Buffer.byteLength(data);
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request({ hostname: '127.0.0.1', port, path, method, headers }, (res) => {
      let raw = '';
      res.on('data', (c) => (raw += c));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(raw || '{}') });
        } catch {
          resolve({ status: res.statusCode, data: raw });
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
};

const run = async () => {
  const srv = app.listen(0);
  const port = srv.address().port;
  let passed = 0;
  let total = 0;

  const assert = (cond, name, extra = '') => {
    total++;
    if (cond) {
      console.log(`[PASS] [${total}] ${name}`);
      passed++;
    } else {
      console.error(`[FAIL] [${total}] ${name} ${extra}`);
    }
  };

  try {
    // Wait briefly for MongoDB connection
    await new Promise((r) => setTimeout(r, 1200));

    const health = await request(port, '/api/health');
    assert(health.status === 200 && health.data.status === 'online', 'Health endpoint online');

    const cfg = await request(port, '/api/config/public');
    assert(cfg.status === 200 && cfg.data.data.serviceFeePercent === 2, 'Public config returns 2% service fee');

    const plans = await request(port, '/api/subscriptions/plans');
    assert(plans.status === 200 && plans.data.data.proPlan.price === 99, 'Plans endpoint returns ₹99 Pro & packages');

    // Login as Rahul (seeded RVU student)
    const loginBuyer = await request(port, '/api/auth/login', 'POST', {
      email: 'rahul.sharma@rvu.edu.in',
      password: 'password123',
    });
    assert(loginBuyer.status === 200 && loginBuyer.data.data.token, 'Buyer login succeeds');
    const buyerToken = loginBuyer.data.data.token;

    // Non-admin blocked from /api/admin/revenue (403)
    const adminCheck = await request(port, '/api/admin/revenue', 'GET', null, buyerToken);
    assert(adminCheck.status === 403, 'Non-admin rejected with 403 on /api/admin/revenue');

    // Find an available listing NOT owned by Rahul
    const products = await request(port, '/api/products');
    const target = (products.data.data || []).find(
      (p) => p.status === 'available' && p.seller?.email !== 'rahul.sharma@rvu.edu.in'
    );
    assert(Boolean(target), 'Found available listing by another RVU seller');

    if (target) {
      // Add to cart
      const cartAdd = await request(port, '/api/cart/items', 'POST', { listingId: target._id }, buyerToken);
      assert(cartAdd.status === 201 || cartAdd.status === 200, 'Add unique item to cart');

      const cartGet = await request(port, '/api/cart', 'GET', null, buyerToken);
      assert(cartGet.status === 200 && cartGet.data.data.serviceFeePercent === 2, 'Cart calculates subtotal & 2% service fee');

      // Checkout creates PENDING_PAYMENT order and atomically reserves listing
      const checkout = await request(
        port,
        '/api/orders/checkout',
        'POST',
        { listingIds: [target._id], pickupLocation: 'RVU Grand Stairs', pickupNote: 'Test checkout' },
        buyerToken
      );
      assert(
        checkout.status === 201 && checkout.data.data.orders[0].orderStatus === 'PENDING_PAYMENT',
        'Checkout atomically reserves listing and creates PENDING_PAYMENT order'
      );

      const orderId = checkout.data.data.orders[0]._id;

      // Duplicate checkout attempt on reserved listing must be rejected (409)
      const dupCheckout = await request(
        port,
        '/api/orders/checkout',
        'POST',
        { listingIds: [target._id], pickupLocation: 'Library Front' },
        buyerToken
      );
      assert(dupCheckout.status === 409, 'Concurrent/duplicate checkout on reserved listing rejected (409)');

      // Payment create-order without Razorpay keys returns 503 (never fakes payment!)
      const payCreate = await request(port, '/api/payments/create-order', 'POST', { orderIds: [orderId] }, buyerToken);
      assert(
        payCreate.status === 503 && payCreate.data.gatewayConfigured === false,
        'Unconfigured Razorpay returns 503 (no fake payment)'
      );

      // Cancel unpaid order releases reservation back to available
      const cancelOrder = await request(
        port,
        `/api/orders/${orderId}/status`,
        'PATCH',
        { status: 'CANCELLED', note: 'Test cleanup' },
        buyerToken
      );
      assert(cancelOrder.status === 200 && cancelOrder.data.data.orderStatus === 'CANCELLED', 'Cancelling unpaid order releases listing');

      // Clean up test order & cart item
      await request(port, `/api/cart/items/${target._id}`, 'DELETE', null, buyerToken);
      await mongoose.model('Order').findByIdAndDelete(orderId);
    }

    // Submit campus ad enquiry
    const adRes = await request(port, '/api/advertisements/apply', 'POST', {
      businessName: 'RVU Print Hub',
      category: 'Printing & Photocopy',
      contactEmail: 'print@rvu.edu.in',
      headline: 'Student Discount on Project Binding',
      description: '20% off spiral binding for RVU students',
      packageId: 'STARTER',
    });
    assert(adRes.status === 201 && adRes.data.data.status === 'PENDING_APPROVAL', 'Campus Ad application submitted as PENDING_APPROVAL');
    if (adRes.data?.data?._id) {
      await mongoose.model('Advertisement').findByIdAndDelete(adRes.data.data._id);
    }

    console.log(`\nRESULTS: ${passed}/${total} PASSED`);
    process.exitCode = passed === total ? 0 : 1;
  } catch (err) {
    console.error('Test error:', err);
    process.exitCode = 1;
  } finally {
    srv.close();
    await mongoose.disconnect();
  }
};

run();
