import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import * as orderService from '../services/orderService';
import * as paymentService from '../services/paymentService';
import * as monetizationService from '../services/monetizationService';
import {
  ShieldCheck,
  MapPin,
  CreditCard,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  Info,
} from 'lucide-react';

const PICKUP_LOCATIONS = [
  'RVU Grand Stairs',
  'Library Front',
  'Big Mingoes Canteen',
  'University 3rd Gate',
];

const CheckoutPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { cart, refreshCart } = useCart();

  const initialItems =
    location.state?.items && location.state.items.length > 0
      ? location.state.items
      : cart.items.filter((i) => i.listing && i.listing.status === 'available').map((i) => i.listing);

  const [items] = useState(initialItems);
  const [pickupLocation, setPickupLocation] = useState(PICKUP_LOCATIONS[0]);
  const [pickupNote, setPickupNote] = useState('');
  const [serviceFeePercent, setServiceFeePercent] = useState(2);
  const [gatewayInfo, setGatewayInfo] = useState({ gatewayConfigured: false, isTestMode: true });
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [paymentStatusMsg, setPaymentStatusMsg] = useState('');

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const res = await monetizationService.getPublicConfig();
        if (res && res.data) {
          setServiceFeePercent(res.data.serviceFeePercent ?? 2);
          setGatewayInfo({
            gatewayConfigured: Boolean(res.data.gatewayConfigured),
            isTestMode: Boolean(res.data.isTestMode),
          });
        }
      } catch (err) {
        // Fallback to defaults
      }
    };
    loadConfig();
  }, []);

  const subtotal = items.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
  const serviceFee = Math.round((subtotal * serviceFeePercent) / 100);
  const totalPayable = subtotal + serviceFee;

  const formatPrice = (amount) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount || 0);

  const handleConfirmAndPay = async (e) => {
    e.preventDefault();
    if (items.length === 0) return;

    try {
      setProcessing(true);
      setError('');
      setPaymentStatusMsg('Reserving item(s) and creating checkout session...');

      const listingIds = items.map((i) => i._id);
      const orderRes = await orderService.createCheckoutOrders({
        listingIds,
        pickupLocation,
        pickupNote,
      });

      const createdOrders = orderRes?.data?.orders || [];
      const orderIds = createdOrders.map((o) => o._id);

      setPaymentStatusMsg('Creating Razorpay payment order...');
      const payOrderRes = await paymentService.createPaymentOrder(orderIds);

      const scriptLoaded = await paymentService.loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay) {
        throw new Error('Unable to load official Razorpay Checkout script. Please check your internet connection.');
      }

      const { razorpayOrderId, amount, currency, keyId } = payOrderRes.data;

      const options = {
        key: keyId,
        amount,
        currency,
        name: 'CampusCart — RV University',
        description: `Order ${createdOrders[0]?.orderNumber || ''} (${items.length} item${items.length > 1 ? 's' : ''})`,
        order_id: razorpayOrderId,
        prefill: {
          name: currentUser?.name || '',
          email: currentUser?.email || '',
        },
        theme: { color: '#4F46E5' },
        handler: async (response) => {
          try {
            setPaymentStatusMsg('Verifying payment signature with backend...');
            await paymentService.verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            await refreshCart();
            if (createdOrders.length === 1) {
              navigate(`/orders/${createdOrders[0]._id}`, { replace: true });
            } else {
              navigate('/orders/purchases', { replace: true });
            }
          } catch (verifyErr) {
            setError(verifyErr.response?.data?.message || 'Payment signature verification failed.');
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
            setPaymentStatusMsg('');
            setError('Payment window closed. Your order remains in PENDING PAYMENT until paid or expired.');
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        setProcessing(false);
        setPaymentStatusMsg('');
        setError(`Payment failed: ${resp.error?.description || 'Transaction declined'}`);
      });
      rzp.open();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Checkout failed.');
      setPaymentStatusMsg('');
      setProcessing(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="empty-state" style={{ marginTop: '3rem' }}>
        <h2 className="empty-title">No Items Selected for Checkout</h2>
        <p className="empty-text">Browse the marketplace or add items to your cart first.</p>
        <Link to="/" className="btn btn-primary">
          Browse Marketplace
        </Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1040px', margin: '0 auto', paddingBottom: '3rem' }}>
      <div style={{ marginBottom: '1.25rem' }}>
        <Link to="/cart" className="btn btn-secondary btn-sm">
          <ArrowLeft size={16} />
          Back to Cart
        </Link>
      </div>

      <h1 className="section-title" style={{ marginBottom: '0.35rem' }}>
        CampusCart Checkout
      </h1>
      <p style={{ color: '#64748B', marginBottom: '1.5rem' }}>
        Complete your purchase securely within CampusCart.
      </p>

      {!gatewayInfo.gatewayConfigured && (
        <div className="alert-box" style={{ background: '#FFFBEB', border: '1px solid #FCD34D', color: '#92400E' }}>
          <Info size={18} />
          <span>
            <strong>Razorpay Gateway Setup Required:</strong> Configure <code>RAZORPAY_KEY_ID</code> and{' '}
            <code>RAZORPAY_KEY_SECRET</code> in <code>campuscart/server/.env</code> (Test Mode) to complete online payments.
          </span>
        </div>
      )}

      {gatewayInfo.gatewayConfigured && gatewayInfo.isTestMode && (
        <div className="alert-box alert-success">
          <CheckCircle2 size={18} />
          <span>
            <strong>Razorpay Test Mode Active:</strong> UPI, Cards, and Netbanking are running in Razorpay official test environment.
          </span>
        </div>
      )}

      {error && (
        <div className="alert-box alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {paymentStatusMsg && (
        <div className="alert-box" style={{ background: '#EEF2FF', border: '1px solid #C7D2FE', color: '#3730A3' }}>
          <span>{paymentStatusMsg}</span>
        </div>
      )}

      <form onSubmit={handleConfirmAndPay} className="checkout-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Buyer Information */}
          <div className="checkout-section-card">
            <h3 style={{ marginTop: 0, marginBottom: '0.85rem' }}>1. Buyer Information</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem', fontSize: '0.92rem' }}>
              <div>
                <span style={{ color: '#64748B', display: 'block', fontSize: '0.8rem' }}>Student Name</span>
                <strong>{currentUser?.name}</strong>
              </div>
              <div>
                <span style={{ color: '#64748B', display: 'block', fontSize: '0.8rem' }}>Registered Email</span>
                <strong>{currentUser?.email}</strong>
              </div>
              <div>
                <span style={{ color: '#64748B', display: 'block', fontSize: '0.8rem' }}>Campus</span>
                <strong>{currentUser?.campus || 'RV University, Bengaluru'}</strong>
              </div>
            </div>
          </div>

          {/* Pickup Details */}
          <div className="checkout-section-card">
            <h3 style={{ marginTop: 0, marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <MapPin size={18} color="#4F46E5" />
              2. Select RV University Pickup Location
            </h3>
            <div className="suggested-image-chips" style={{ marginBottom: '1rem' }}>
              {PICKUP_LOCATIONS.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setPickupLocation(loc)}
                  className={`suggested-image-chip ${pickupLocation === loc ? 'active' : ''}`}
                >
                  <MapPin size={13} />
                  {loc}
                </button>
              ))}
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="pickupNote" className="form-label">
                Pickup Note (Optional)
              </label>
              <input
                id="pickupNote"
                type="text"
                className="form-input"
                placeholder="e.g. Available after 4:15 PM near the stairs"
                value={pickupNote}
                onChange={(e) => setPickupNote(e.target.value)}
                maxLength={300}
              />
            </div>
          </div>

          {/* Order Items */}
          <div className="checkout-section-card">
            <h3 style={{ marginTop: 0, marginBottom: '0.85rem' }}>3. Order Items ({items.length})</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {items.map((item) => (
                <div key={item._id} style={{ display: 'flex', gap: '0.85rem', alignItems: 'center', borderBottom: '1px solid #F1F5F9', paddingBottom: '0.75rem' }}>
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: '8px' }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, color: '#0F172A' }}>{item.title}</div>
                    <div style={{ fontSize: '0.82rem', color: '#64748B' }}>
                      Seller: {item.seller?.name || 'RVU Student'} · {item.condition}
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, color: '#4F46E5' }}>{formatPrice(item.price)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Payment Summary */}
        <div className="summary-card">
          <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>Payment Summary</h3>
          <div className="summary-row">
            <span>Item Subtotal</span>
            <strong>{formatPrice(subtotal)}</strong>
          </div>
          <div className="summary-row">
            <span>CampusCart Service Fee ({serviceFeePercent}%)</span>
            <strong>{formatPrice(serviceFee)}</strong>
          </div>
          <div className="summary-row">
            <span>On-Campus Pickup</span>
            <strong style={{ color: '#059669' }}>Free</strong>
          </div>
          <div className="summary-divider" />
          <div className="summary-row summary-total">
            <span>Total Payable</span>
            <span>{formatPrice(totalPayable)}</span>
          </div>

          <button
            type="submit"
            disabled={processing}
            className="btn btn-primary btn-block btn-lg"
            style={{ marginTop: '1.25rem' }}
            id="confirm-pay-btn"
          >
            <CreditCard size={18} />
            {processing ? 'Processing...' : `Pay ${formatPrice(totalPayable)} via Razorpay`}
          </button>

          <div style={{ marginTop: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: '#64748B' }}>
            <ShieldCheck size={15} color="#10B981" />
            <span>Supports UPI, Cards & Netbanking via Razorpay. Signature verified server-side.</span>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CheckoutPage;
