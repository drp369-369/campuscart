import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as orderService from '../services/orderService';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  Tag,
  CheckCircle2,
  X,
  MapPin,
  ArrowRight,
  AlertTriangle,
  PackageCheck,
} from 'lucide-react';

const SellerOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const loadSales = async () => {
    try {
      setLoading(true);
      const res = await orderService.getMySales();
      setOrders(res?.data || []);
    } catch (err) {
      setError('Unable to load your incoming sales orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSales();
  }, []);

  const handleAction = async (orderId, nextStatus, note = '') => {
    try {
      setUpdatingId(orderId);
      setError('');
      await orderService.updateOrderStatus(orderId, nextStatus, note);
      setSuccessMsg(`Order updated to ${nextStatus.replace(/_/g, ' ')}.`);
      setTimeout(() => setSuccessMsg(''), 4000);
      await loadSales();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update order.');
    } finally {
      setUpdatingId(null);
    }
  };

  const formatPrice = (amt) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amt || 0);

  if (loading) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <LoadingSpinner message="Loading seller orders..." />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', paddingBottom: '3rem' }}>
      <div className="section-header" style={{ marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Tag size={24} color="#4F46E5" />
            Seller Orders Dashboard
          </h1>
          <p style={{ color: '#64748B', fontSize: '0.9rem', marginTop: '0.2rem' }}>
            Accept paid orders, mark ready for campus pickup, and confirm handover.
          </p>
        </div>
        <Link to="/orders/purchases" className="btn btn-secondary btn-sm">
          Switch to Buyer Orders
        </Link>
      </div>

      {successMsg && (
        <div className="alert-box alert-success">
          <CheckCircle2 size={18} />
          <span>{successMsg}</span>
        </div>
      )}
      {error && (
        <div className="alert-box alert-error">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {orders.length === 0 ? (
        <div className="empty-state">
          <PackageCheck size={44} className="empty-icon" />
          <h3 className="empty-title">No incoming orders yet</h3>
          <p className="empty-text">When students purchase your listed items, their paid orders will appear here.</p>
          <Link to="/sell" className="btn btn-primary">
            Post a Listing
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {orders.map((order) => (
            <div key={order._id} className="order-list-card">
              <img
                src={order.productImage || order.listing?.imageUrl}
                alt={order.productTitle}
                className="cart-item-img"
              />
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#4F46E5' }}>{order.orderNumber}</span>
                  <span className="category-chip active" style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }}>
                    {order.orderStatus.replace(/_/g, ' ')}
                  </span>
                </div>
                <h3 style={{ margin: '0.35rem 0 0.25rem', fontSize: '1.05rem' }}>{order.productTitle}</h3>
                <div style={{ fontSize: '0.85rem', color: '#64748B', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <span>Buyer: <strong>{order.buyer?.name || 'RVU Student'}</strong></span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                    <MapPin size={13} />
                    {order.pickupLocation}
                  </span>
                  <span>Item Price: <strong>{formatPrice(order.productPrice)}</strong></span>
                </div>
                {order.pickupNote && (
                  <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: '0.35rem' }}>
                    Note: "{order.pickupNote}"
                  </div>
                )}

                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
                  {order.orderStatus === 'PAID' && (
                    <>
                      <button
                        type="button"
                        disabled={updatingId === order._id}
                        onClick={() => handleAction(order._id, 'CONFIRMED', 'Seller accepted the order.')}
                        className="btn btn-primary btn-sm"
                      >
                        <CheckCircle2 size={14} />
                        Accept Order
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === order._id}
                        onClick={() => handleAction(order._id, 'CANCELLED', 'Seller declined paid order.')}
                        className="btn btn-danger btn-sm"
                      >
                        <X size={14} />
                        Decline (Refund)
                      </button>
                    </>
                  )}
                  {order.orderStatus === 'CONFIRMED' && (
                    <button
                      type="button"
                      disabled={updatingId === order._id}
                      onClick={() => handleAction(order._id, 'READY_FOR_PICKUP', `Ready at ${order.pickupLocation}`)}
                      className="btn btn-primary btn-sm"
                    >
                      Mark Ready for Pickup
                    </button>
                  )}
                  {order.orderStatus === 'READY_FOR_PICKUP' && (
                    <button
                      type="button"
                      disabled={updatingId === order._id}
                      onClick={() => handleAction(order._id, 'COMPLETED', 'Handover completed on campus.')}
                      className="btn btn-primary btn-sm"
                    >
                      <CheckCircle2 size={14} />
                      Confirm Handover
                    </button>
                  )}
                  <Link to={`/orders/${order._id}`} className="btn btn-secondary btn-sm">
                    Details
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SellerOrdersPage;
