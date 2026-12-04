import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as productService from '../services/productService';
import * as orderService from '../services/orderService';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  ShoppingBag,
  Tag,
  MessageSquare,
  CheckCircle2,
  Clock,
  ArrowRight,
  Users,
  AlertTriangle,
} from 'lucide-react';

const HistoryDashboard = () => {
  const { currentUser } = useAuth();
  const [history, setHistory] = useState({ selling: [], purchased: [], enquired: [], activeOrders: [], completedOrders: [] });
  const [activeTab, setActiveTab] = useState('selling');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [confirmingId, setConfirmingId] = useState(null);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError('');
      const [res, buyOrdersRes, sellOrdersRes] = await Promise.all([
        productService.getUserHistory(),
        orderService.getMyPurchases().catch(() => ({ data: [] })),
        orderService.getMySales().catch(() => ({ data: [] })),
      ]);

      const allOrders = [...(buyOrdersRes?.data || []), ...(sellOrdersRes?.data || [])];
      const activeOrders = allOrders.filter((o) =>
        ['PENDING_PAYMENT', 'PAID', 'CONFIRMED', 'READY_FOR_PICKUP', 'REFUND_PENDING'].includes(o.orderStatus)
      );
      const completedOrders = allOrders.filter((o) =>
        ['COMPLETED', 'REFUNDED', 'CANCELLED', 'PAYMENT_FAILED'].includes(o.orderStatus)
      );

      if (res && res.data) {
        setHistory({
          selling: res.data.selling || [],
          purchased: res.data.purchased || [],
          enquired: res.data.enquired || [],
          activeOrders,
          completedOrders,
        });
      }
    } catch (err) {
      console.error('Failed to load history:', err);
      setError('Unable to load your purchase and selling history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleConfirmSale = async (productId) => {
    try {
      setConfirmingId(productId);
      const res = await productService.confirmPurchase(productId);
      if (res && res.success) {
        setSuccessMsg('Sale confirmed! Item is now marked as Sold Out.');
        setTimeout(() => setSuccessMsg(''), 4000);
        await fetchHistory();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to confirm sale.');
    } finally {
      setConfirmingId(null);
    }
  };

  const handleDeclineSale = async (productId) => {
    try {
      setConfirmingId(productId);
      const res = await productService.declinePurchase(productId);
      if (res && res.success) {
        setSuccessMsg('Purchase request declined. Item is available again.');
        setTimeout(() => setSuccessMsg(''), 4000);
        await fetchHistory();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to decline request.');
    } finally {
      setConfirmingId(null);
    }
  };

  const formatPrice = (amount) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);

  const renderStatusBadge = (status) => {
    if (status === 'sold') {
      return (
        <span
          style={{
            background: '#FEE2E2',
            color: '#B91C1C',
            padding: '0.2rem 0.6rem',
            borderRadius: '999px',
            fontSize: '0.75rem',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.25rem',
          }}
        >
          <CheckCircle2 size={12} />
          SOLD OUT (Confirmed)
        </span>
      );
    }
    if (status === 'pending_confirmation') {
      return (
        <span
          style={{
            background: '#FEF3C7',
            color: '#B45309',
            padding: '0.2rem 0.6rem',
            borderRadius: '999px',
            fontSize: '0.75rem',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.25rem',
          }}
        >
          <Clock size={12} />
          Pending Seller Confirmation
        </span>
      );
    }
    return (
      <span
        style={{
          background: '#ECFDF5',
          color: '#047857',
          padding: '0.2rem 0.6rem',
          borderRadius: '999px',
          fontSize: '0.75rem',
          fontWeight: 700,
        }}
      >
        Available
      </span>
    );
  };

  if (loading) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <LoadingSpinner message="Loading your RV University activity history..." />
      </div>
    );
  }

  const currentItems = history[activeTab] || [];

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', paddingBottom: '3rem' }}>
      {/* Header */}
      <div
        style={{
          background: 'linear-gradient(135deg, #EEF2FF 0%, #F8FAFC 100%)',
          border: '1px solid #E0E7FF',
          borderRadius: '14px',
          padding: '1.5rem 2rem',
          marginBottom: '1.75rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '1.65rem', color: '#1E1B4B' }}>
            {currentUser?.name}'s Activity History
          </h1>
          <p style={{ margin: '0.35rem 0 0', color: '#475569', fontSize: '0.95rem' }}>
            {currentUser?.email} · <strong>{currentUser?.campus || 'RV University, Bengaluru'}</strong>
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link to="/sell" className="btn btn-primary btn-sm">
            + Post New Listing
          </Link>
          <Link to="/" className="btn btn-secondary btn-sm">
            Browse Marketplace
          </Link>
        </div>
      </div>

      {successMsg && (
        <div className="alert-box alert-success" style={{ marginBottom: '1.25rem' }}>
          <CheckCircle2 size={18} color="#059669" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="alert-box alert-error" style={{ marginBottom: '1.25rem' }}>
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setActiveTab('selling')}
          className={`category-chip ${activeTab === 'selling' ? 'active' : ''}`}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.55rem 1rem' }}
        >
          <Tag size={15} />
          Selling History ({history.selling.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('purchased')}
          className={`category-chip ${activeTab === 'purchased' ? 'active' : ''}`}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.55rem 1rem' }}
        >
          <ShoppingBag size={15} />
          Purchase History ({history.purchased.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('enquired')}
          className={`category-chip ${activeTab === 'enquired' ? 'active' : ''}`}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.55rem 1rem' }}
        >
          <MessageSquare size={15} />
          Enquired Items ({history.enquired.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('activeOrders')}
          className={`category-chip ${activeTab === 'activeOrders' ? 'active' : ''}`}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.55rem 1rem' }}
        >
          <Clock size={15} />
          Active Orders ({history.activeOrders.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('completedOrders')}
          className={`category-chip ${activeTab === 'completedOrders' ? 'active' : ''}`}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.55rem 1rem' }}
        >
          <CheckCircle2 size={15} />
          Completed Orders ({history.completedOrders.length})
        </button>
      </div>

      {/* List */}
      {currentItems.length === 0 ? (
        <div className="empty-state">
          <ShoppingBag size={40} className="empty-icon" />
          <h3 className="empty-title">No items in {activeTab} history yet</h3>
          <p className="empty-text">
            {activeTab === 'selling'
              ? 'You have not posted any items for sale yet.'
              : activeTab === 'purchased'
              ? 'You have not requested or purchased any items yet.'
              : 'You have not enquired about any items yet.'}
          </p>
          <Link to={activeTab === 'selling' ? '/sell' : '/'} className="btn btn-primary btn-sm">
            {activeTab === 'selling' ? 'Sell an Item' : 'Explore Marketplace'}
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {currentItems.map((item) => {
            const isOrderTab = activeTab === 'activeOrders' || activeTab === 'completedOrders';
            if (isOrderTab) {
              return (
                <div
                  key={item._id}
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '12px',
                    padding: '1rem 1.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: '1 1 300px' }}>
                    <img
                      src={item.productImage || item.listing?.imageUrl}
                      alt={item.productTitle}
                      style={{ width: '72px', height: '72px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #E2E8F0' }}
                    />
                    <div>
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#4F46E5' }}>{item.orderNumber}</span>
                      <h3 style={{ margin: '0.15rem 0', fontSize: '1.05rem', color: '#0F172A' }}>{item.productTitle}</h3>
                      <div style={{ fontSize: '0.88rem', color: '#475569' }}>
                        <strong>{formatPrice(item.totalAmount)}</strong> · Status: <strong>{item.orderStatus.replace(/_/g, ' ')}</strong> · {item.pickupLocation}
                      </div>
                    </div>
                  </div>
                  <Link to={`/orders/${item._id}`} className="btn btn-secondary btn-sm">
                    Track Order
                    <ArrowRight size={14} />
                  </Link>
                </div>
              );
            }
            return (
            <div
              key={item._id}
              style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: '12px',
                padding: '1rem 1.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: '1 1 300px' }}>
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  style={{
                    width: '72px',
                    height: '72px',
                    objectFit: 'cover',
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                  }}
                />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
                    {renderStatusBadge(item.status)}
                    <span style={{ fontSize: '0.78rem', color: '#64748B', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Users size={12} />
                      {item.enquiries?.length || 0} enquired
                    </span>
                  </div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0F172A' }}>{item.title}</h3>
                  <div style={{ fontSize: '0.9rem', color: '#4F46E5', fontWeight: 700, marginTop: '0.2rem' }}>
                    {formatPrice(item.price)}
                    <span style={{ color: '#64748B', fontWeight: 400, marginLeft: '0.75rem', fontSize: '0.82rem' }}>
                      {activeTab === 'selling'
                        ? item.buyer?.name
                          ? `Buyer: ${item.buyer.name}`
                          : 'No buyer yet'
                        : `Seller: ${item.seller?.name || 'RV University Student'}`}
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                {activeTab === 'selling' && item.status === 'pending_confirmation' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleConfirmSale(item._id)}
                      disabled={confirmingId === item._id}
                      className="btn btn-primary btn-sm"
                    >
                      <CheckCircle2 size={14} />
                      {confirmingId === item._id ? 'Processing...' : 'Confirm & Mark Sold Out'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeclineSale(item._id)}
                      disabled={confirmingId === item._id}
                      className="btn btn-secondary btn-sm"
                    >
                      Decline
                    </button>
                  </>
                )}

                <Link to={`/products/${item._id}`} className="btn btn-secondary btn-sm">
                  View Details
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

export default HistoryDashboard;
