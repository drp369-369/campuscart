import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import LoadingSpinner from '../components/LoadingSpinner';
import { ShoppingCart, Trash2, ArrowRight, AlertTriangle, ShoppingBag } from 'lucide-react';

const CartPage = () => {
  const { cart, cartLoading, removeItem } = useCart();
  const navigate = useNavigate();

  const formatPrice = (amount) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount || 0);

  const availableItems = cart.items.filter((i) => i.listing && i.listing.status === 'available');
  const unavailableItems = cart.items.filter((i) => !i.listing || i.listing.status !== 'available');

  const handleCheckout = () => {
    if (availableItems.length === 0) return;
    navigate('/checkout', {
      state: { items: availableItems.map((i) => i.listing) },
    });
  };

  if (cartLoading && cart.items.length === 0) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <LoadingSpinner message="Loading your CampusCart..." />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', paddingBottom: '3rem' }}>
      <div className="section-header" style={{ marginBottom: '1.5rem' }}>
        <div>
          <h1 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <ShoppingCart size={26} color="#4F46E5" />
            Your CampusCart
          </h1>
          <p style={{ color: '#64748B', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Unique second-hand items (quantity 1 per listing). Review before checkout.
          </p>
        </div>
        <Link to="/" className="btn btn-secondary btn-sm">
          Continue Browsing
        </Link>
      </div>

      {cart.items.length === 0 ? (
        <div className="empty-state">
          <ShoppingBag size={48} className="empty-icon" />
          <h3 className="empty-title">Your cart is empty</h3>
          <p className="empty-text">Explore textbooks, calculators, lab equipment, and electronics from RVU students.</p>
          <Link to="/" className="btn btn-primary">
            Browse Marketplace
          </Link>
        </div>
      ) : (
        <div className="checkout-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {unavailableItems.length > 0 && (
              <div className="alert-box alert-error">
                <AlertTriangle size={18} />
                <span>
                  {unavailableItems.length} item(s) in your cart are no longer available and will be excluded from checkout.
                </span>
              </div>
            )}

            {cart.items.map(({ listing }) => {
              if (!listing) return null;
              const isAvail = listing.status === 'available';
              return (
                <div key={listing._id} className="cart-item-card" style={!isAvail ? { opacity: 0.65 } : undefined}>
                  <img src={listing.imageUrl} alt={listing.title} className="cart-item-img" />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                      <Link to={`/products/${listing._id}`} style={{ fontWeight: 700, fontSize: '1.05rem', color: '#0F172A' }}>
                        {listing.title}
                      </Link>
                      <span style={{ fontWeight: 800, color: '#4F46E5', fontSize: '1.1rem' }}>
                        {formatPrice(listing.price)}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: '#64748B', marginTop: '0.25rem' }}>
                      Seller: <strong>{listing.seller?.name || 'RVU Student'}</strong> · {listing.condition}
                    </div>
                    {!isAvail && (
                      <div style={{ color: '#DC2626', fontSize: '0.8rem', fontWeight: 700, marginTop: '0.35rem' }}>
                        Status: {listing.status.replace(/_/g, ' ').toUpperCase()} (Cannot be purchased)
                      </div>
                    )}
                    <div style={{ marginTop: '0.65rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.8rem', color: '#475569' }}>Qty: 1 (Unique item)</span>
                      <button
                        type="button"
                        onClick={() => removeItem(listing._id)}
                        className="btn btn-danger btn-sm"
                      >
                        <Trash2 size={14} />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="summary-card">
            <h3 style={{ marginTop: 0, marginBottom: '1rem', fontSize: '1.15rem' }}>Cart Summary</h3>
            <div className="summary-row">
              <span>Items Subtotal ({availableItems.length})</span>
              <strong>{formatPrice(cart.subtotal)}</strong>
            </div>
            <div className="summary-row">
              <span>CampusCart Service Fee ({cart.serviceFeePercent}%)</span>
              <strong>{formatPrice(cart.serviceFee)}</strong>
            </div>
            <div className="summary-divider" />
            <div className="summary-row summary-total">
              <span>Total Payable</span>
              <span>{formatPrice(cart.totalAmount)}</span>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              disabled={availableItems.length === 0}
              className="btn btn-primary btn-block btn-lg"
              style={{ marginTop: '1.25rem' }}
              id="proceed-to-checkout-btn"
            >
              Proceed to Checkout
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CartPage;
