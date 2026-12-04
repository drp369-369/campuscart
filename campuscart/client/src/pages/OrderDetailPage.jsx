import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import * as orderService from '../services/orderService';
import LoadingSpinner from '../components/LoadingSpinner';
import { ArrowLeft, CheckCircle2, Clock, MapPin, ShieldCheck, AlertTriangle } from 'lucide-react';

const TIMELINE_STEPS = [
  { key: 'PENDING_PAYMENT', label: 'Order Created' },
  { key: 'PAID', label: 'Payment Verified' },
  { key: 'CONFIRMED', label: 'Seller Accepted' },
  { key: 'READY_FOR_PICKUP', label: 'Ready for Pickup' },
  { key: 'COMPLETED', label: 'Handover Completed' },
];

const OrderDetailPage = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await orderService.getOrderById(id);
        setOrder(res?.data || null);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load order details.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const formatPrice = (amt) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amt || 0);

  if (loading) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <LoadingSpinner message="Loading order details..." />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="empty-state" style={{ marginTop: '3rem' }}>
        <AlertTriangle size={44} color="#EF4444" className="empty-icon" />
        <h2 className="empty-title">Order Not Available</h2>
        <p className="empty-text">{error || 'Order not found.'}</p>
        <Link to="/orders/purchases" className="btn btn-primary">
          Back to Orders
        </Link>
      </div>
    );
  }

  const currentIdx = TIMELINE_STEPS.findIndex((s) => s.key === order.orderStatus);

  return (
    <div style={{ maxWidth: '920px', margin: '0 auto', paddingBottom: '3rem' }}>
      <div style={{ marginBottom: '1.25rem' }}>
        <Link to="/orders/purchases" className="btn btn-secondary btn-sm">
          <ArrowLeft size={16} />
          Back to Orders
        </Link>
      </div>

      <div className="checkout-section-card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <span style={{ fontSize: '0.82rem', color: '#4F46E5', fontWeight: 700 }}>{order.orderNumber}</span>
            <h1 style={{ margin: '0.2rem 0 0', fontSize: '1.5rem' }}>{order.productTitle}</h1>
          </div>
          <span className="category-chip active">
            {order.orderStatus.replace(/_/g, ' ')}
          </span>
        </div>

        {/* Visual Order Timeline */}
        {currentIdx >= 0 && (
          <div className="order-timeline">
            {TIMELINE_STEPS.map((step, idx) => {
              const done = idx <= currentIdx;
              return (
                <div key={step.key} className={`timeline-step ${done ? 'done' : ''}`}>
                  <div className="timeline-dot">
                    {done ? <CheckCircle2 size={16} /> : <Clock size={14} />}
                  </div>
                  <div className="timeline-label">{step.label}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="checkout-grid">
        <div className="checkout-section-card">
          <h3 style={{ marginTop: 0 }}>Pickup & Transaction Info</h3>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1rem' }}>
            <img src={order.productImage} alt={order.productTitle} className="cart-item-img" />
            <div>
              <div style={{ fontWeight: 700 }}>{order.productTitle}</div>
              <div style={{ fontSize: '0.85rem', color: '#64748B' }}>
                Buyer: <strong>{order.buyer?.name}</strong> · Seller: <strong>{order.seller?.name}</strong>
              </div>
              <div style={{ fontSize: '0.85rem', color: '#4F46E5', marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <MapPin size={14} />
                {order.pickupLocation}
              </div>
            </div>
          </div>

          {order.statusHistory && order.statusHistory.length > 0 && (
            <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '1rem' }}>
              <h4 style={{ margin: '0 0 0.65rem', fontSize: '0.95rem' }}>Status Log</h4>
              <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.85rem', color: '#475569' }}>
                {order.statusHistory.map((h, i) => (
                  <li key={i} style={{ marginBottom: '0.35rem' }}>
                    <strong>{h.status.replace(/_/g, ' ')}</strong> — {h.note}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="summary-card">
          <h3 style={{ marginTop: 0 }}>Payment Breakdown</h3>
          <div className="summary-row">
            <span>Product Price</span>
            <strong>{formatPrice(order.productPrice)}</strong>
          </div>
          <div className="summary-row">
            <span>Platform Service Fee</span>
            <strong>{formatPrice(order.platformFee)}</strong>
          </div>
          <div className="summary-divider" />
          <div className="summary-row summary-total">
            <span>Total Paid</span>
            <span>{formatPrice(order.totalAmount)}</span>
          </div>
          <div style={{ marginTop: '1rem', fontSize: '0.82rem', color: '#475569' }}>
            <div>Payment Status: <strong>{order.paymentStatus}</strong></div>
            {order.paymentMethod && (
              <div style={{ marginTop: '0.25rem' }}>Method: <strong>{order.paymentMethod}</strong></div>
            )}
            {(order.transactionRef || order.gatewayPaymentId) && (
              <div style={{ marginTop: '0.25rem' }}>
                Transaction Ref: <code>{order.transactionRef || order.gatewayPaymentId}</code>
              </div>
            )}
            {order.paymentProofImage && (
              <div style={{ marginTop: '0.75rem' }}>
                <span style={{ display: 'block', fontWeight: 600, marginBottom: '0.35rem' }}>
                  Payment Confirmation Screenshot:
                </span>
                <img
                  src={order.paymentProofImage}
                  alt="Payment Confirmation Screenshot"
                  style={{
                    width: '100%',
                    maxHeight: '180px',
                    objectFit: 'contain',
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                  }}
                />
              </div>
            )}
          </div>
          <div style={{ marginTop: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: '#64748B' }}>
            <ShieldCheck size={15} color="#10B981" />
            <span>Protected by CampusCart Order Management.</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailPage;
