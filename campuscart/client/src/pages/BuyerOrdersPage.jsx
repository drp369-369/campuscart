import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as orderService from '../services/orderService';
import LoadingSpinner from '../components/LoadingSpinner';
import { Package, ArrowRight, MapPin, ShoppingBag, AlertTriangle } from 'lucide-react';

const STATUS_COLORS = {
  PENDING_PAYMENT: { bg: '#FEF3C7', color: '#B45309' },
  PAID: { bg: '#DBEAFE', color: '#1D4ED8' },
  CONFIRMED: { bg: '#E0E7FF', color: '#4338CA' },
  READY_FOR_PICKUP: { bg: '#ECFDF5', color: '#047857' },
  COMPLETED: { bg: '#D1FAE5', color: '#065F46' },
  PAYMENT_FAILED: { bg: '#FEE2E2', color: '#B91C1C' },
  CANCELLED: { bg: '#F1F5F9', color: '#475569' },
  REFUND_PENDING: { bg: '#FEF3C7', color: '#B45309' },
  REFUNDED: { bg: '#E2E8F0', color: '#334155' },
};

const BuyerOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await orderService.getMyPurchases();
        setOrders(res?.data || []);
      } catch (err) {
        setError('Unable to load your purchase orders.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const formatPrice = (amt) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amt || 0);

  if (loading) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <LoadingSpinner message="Loading your purchase orders..." />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', paddingBottom: '3rem' }}>
      <div className="section-header" style={{ marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Package size={24} color="#4F46E5" />
            My Purchase Orders
          </h1>
          <p style={{ color: '#64748B', fontSize: '0.9rem', marginTop: '0.2rem' }}>
            Track your payments, seller confirmations, and campus pickup status.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem' }}>
          <Link to="/orders/sales" className="btn btn-secondary btn-sm">
            Switch to Seller Orders
          </Link>
          <Link to="/" className="btn btn-primary btn-sm">
            Browse Marketplace
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert-box alert-error">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {orders.length === 0 ? (
        <div className="empty-state">
          <ShoppingBag size={44} className="empty-icon" />
          <h3 className="empty-title">No purchase orders yet</h3>
          <p className="empty-text">When you buy an item on CampusCart, your order tracking will appear here.</p>
          <Link to="/" className="btn btn-primary">
            Explore Marketplace
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {orders.map((order) => {
            const badge = STATUS_COLORS[order.orderStatus] || { bg: '#F1F5F9', color: '#334155' };
            return (
              <div key={order._id} className="order-list-card">
                <img
                  src={order.productImage || order.listing?.imageUrl}
                  alt={order.productTitle}
                  className="cart-item-img"
                />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#4F46E5' }}>{order.orderNumber}</span>
                    <span
                      style={{
                        background: badge.bg,
                        color: badge.color,
                        padding: '0.2rem 0.65rem',
                        borderRadius: '999px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                      }}
                    >
                      {order.orderStatus.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <h3 style={{ margin: '0.35rem 0 0.2rem', fontSize: '1.05rem' }}>{order.productTitle}</h3>
                  <div style={{ fontSize: '0.85rem', color: '#64748B', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                    <span>Seller: <strong>{order.seller?.name || 'RVU Student'}</strong></span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                      <MapPin size={13} />
                      {order.pickupLocation}
                    </span>
                    <span>Payment: <strong>{order.paymentStatus}</strong></span>
                  </div>
                </div>
                <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
                  <div style={{ fontWeight: 800, fontSize: '1.15rem', color: '#0F172A' }}>
                    {formatPrice(order.totalAmount)}
                  </div>
                  <Link to={`/orders/${order._id}`} className="btn btn-secondary btn-sm">
                    Track Order
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default BuyerOrdersPage;
