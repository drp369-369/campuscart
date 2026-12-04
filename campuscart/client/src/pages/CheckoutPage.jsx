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
  Upload,
  ExternalLink,
  X,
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
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [paymentStatusMsg, setPaymentStatusMsg] = useState('');

  // Step 2: Razorpay Website + Payment Confirmation Screenshot & Details
  const [createdOrders, setCreatedOrders] = useState([]);
  const [awaitingProof, setAwaitingProof] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('UPI / Razorpay');
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentProofImage, setPaymentProofImage] = useState('');

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const res = await monetizationService.getPublicConfig();
        if (res && res.data) {
          setServiceFeePercent(res.data.serviceFeePercent ?? 2);
        }
      } catch (err) {
        // Fallback to default 2%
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

  const handlePayAndOpenRazorpay = async (e) => {
    e.preventDefault();
    if (items.length === 0) return;

    try {
      setProcessing(true);
      setError('');
      setPaymentStatusMsg('Reserving item(s) and opening Razorpay...');

      const listingIds = items.map((i) => i._id);
      const orderRes = await orderService.createCheckoutOrders({
        listingIds,
        pickupLocation,
        pickupNote,
      });

      const orders = orderRes?.data?.orders || [];
      setCreatedOrders(orders);
      setAwaitingProof(true);
      setPaymentStatusMsg(
        'Razorpay opened in a new tab. Complete your payment there, then upload your payment confirmation screenshot and transaction details below.'
      );

      // Open Razorpay website in a new tab
      window.open('https://razorpay.com', '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to start checkout.');
      setPaymentStatusMsg('');
    } finally {
      setProcessing(false);
    }
  };

  const handleScreenshotUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image screenshot (JPG, PNG, or WEBP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 800;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.8);
        setPaymentProofImage(compressed);
        setError('');
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitProof = async (e) => {
    e.preventDefault();
    if (!transactionRef.trim()) {
      setError('Please enter your Razorpay / UPI Transaction ID or UTR number.');
      return;
    }
    if (!paymentProofImage) {
      setError('Please upload your payment confirmation screenshot to complete the purchase.');
      return;
    }

    try {
      setProcessing(true);
      setError('');
      setPaymentStatusMsg('Verifying payment confirmation screenshot...');

      const orderIds = createdOrders.map((o) => o._id);
      await paymentService.submitPaymentProof({
        orderIds,
        transactionRef: transactionRef.trim(),
        paymentMethod,
        paymentProofImage,
      });

      await refreshCart();
      if (createdOrders.length === 1) {
        navigate(`/orders/${createdOrders[0]._id}`, { replace: true });
      } else {
        navigate('/orders/purchases', { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload payment confirmation.');
      setProcessing(false);
    }
  };

  const handleCancelUnpaid = async () => {
    try {
      setProcessing(true);
      for (const ord of createdOrders) {
        await orderService.updateOrderStatus(ord._id, 'CANCELLED', 'Buyer cancelled before uploading payment proof.');
      }
      navigate('/cart', { replace: true });
    } catch (err) {
      navigate('/cart', { replace: true });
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
        Complete your payment via Razorpay and upload confirmation proof to mark the item Sold Out.
      </p>

      {error && (
        <div className="alert-box alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {paymentStatusMsg && (
        <div className="alert-box" style={{ background: '#EEF2FF', border: '1px solid #C7D2FE', color: '#3730A3' }}>
          <CheckCircle2 size={18} />
          <span>{paymentStatusMsg}</span>
        </div>
      )}

      {!awaitingProof ? (
        <form onSubmit={handlePayAndOpenRazorpay} className="checkout-grid">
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
              {processing ? 'Opening Razorpay...' : `Pay ${formatPrice(totalPayable)} via Razorpay`}
            </button>

            <div style={{ marginTop: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: '#64748B' }}>
              <ShieldCheck size={15} color="#10B981" />
              <span>Item is marked Sold Out only after payment screenshot & details are uploaded.</span>
            </div>
          </div>
        </form>
      ) : (
        /* Step 2: Payment Confirmation Screenshot & Details Upload */
        <form onSubmit={handleSubmitProof} className="checkout-grid">
          <div className="checkout-section-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.25rem' }}>
                Upload Payment Confirmation & Screenshot
              </h2>
              <a
                href="https://razorpay.com"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                <ExternalLink size={14} />
                Open Razorpay Website
              </a>
            </div>

            <p style={{ color: '#475569', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
              Order Reference: <strong>{createdOrders.map((o) => o.orderNumber).join(', ')}</strong> · Payable Amount:{' '}
              <strong style={{ color: '#4F46E5' }}>{formatPrice(totalPayable)}</strong>
            </p>

            <div className="form-group">
              <label htmlFor="paymentMethod" className="form-label">
                Payment Method Used *
              </label>
              <select
                id="paymentMethod"
                className="form-select"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="UPI / Razorpay">UPI (GPay / PhonePe / Paytm via Razorpay)</option>
                <option value="Credit / Debit Card">Credit / Debit Card</option>
                <option value="Net Banking">Net Banking</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="transactionRef" className="form-label">
                Razorpay Payment ID / UPI UTR Reference Number *
              </label>
              <input
                id="transactionRef"
                type="text"
                className="form-input"
                placeholder="e.g. pay_Q1abcXYZ123 or UTR 412345678901"
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="proof-upload" className="form-label">
                Payment Confirmation Screenshot *
              </label>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <label
                  htmlFor="proof-upload"
                  className="btn btn-secondary btn-sm"
                  style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  <Upload size={15} />
                  {paymentProofImage ? 'Change Screenshot' : 'Upload Payment Screenshot'}
                </label>
                <input
                  id="proof-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleScreenshotUpload}
                  style={{ display: 'none' }}
                />
                <span style={{ fontSize: '0.82rem', color: '#64748B' }}>
                  Required to verify payment & mark item Sold Out
                </span>
              </div>

              {paymentProofImage && (
                <div style={{ marginTop: '0.85rem' }}>
                  <img
                    src={paymentProofImage}
                    alt="Payment Confirmation Preview"
                    style={{
                      maxWidth: '260px',
                      maxHeight: '220px',
                      objectFit: 'contain',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                    }}
                  />
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1.25rem' }}>
              <button
                type="submit"
                disabled={processing}
                className="btn btn-primary btn-lg"
                id="submit-payment-proof-btn"
              >
                <CheckCircle2 size={18} />
                {processing ? 'Submitting Proof...' : 'Confirm Payment & Mark Sold Out'}
              </button>

              <button
                type="button"
                disabled={processing}
                onClick={handleCancelUnpaid}
                className="btn btn-danger"
              >
                <X size={16} />
                Cancel & Release Item
              </button>
            </div>
          </div>

          <div className="summary-card">
            <h3 style={{ marginTop: 0, marginBottom: '0.85rem' }}>Verification Status</h3>
            <div className="summary-row">
              <span>Listing Status</span>
              <strong style={{ color: '#D97706' }}>Reserved (Not Sold Yet)</strong>
            </div>
            <div className="summary-row">
              <span>Total Paid</span>
              <strong>{formatPrice(totalPayable)}</strong>
            </div>
            <div className="summary-row">
              <span>Pickup Location</span>
              <strong>{pickupLocation}</strong>
            </div>
            <div className="summary-divider" />
            <p style={{ fontSize: '0.82rem', color: '#64748B', margin: 0 }}>
              Once your payment confirmation screenshot is uploaded, the order will be confirmed and the product will immediately display <strong>SOLD OUT</strong>.
            </p>
          </div>
        </form>
      )}
    </div>
  );
};

export default CheckoutPage;
