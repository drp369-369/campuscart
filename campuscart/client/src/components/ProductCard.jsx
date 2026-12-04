import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, User, ArrowRight, MessageSquare, Clock, CheckCircle2 } from 'lucide-react';

const ProductCard = ({ product, index = 0 }) => {
  const {
    _id,
    title,
    price,
    category,
    condition,
    imageUrl,
    campus,
    seller,
    status,
    enquiries = [],
  } = product;

  const fallbackImage = 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80';

  const formatPrice = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const sellerName = typeof seller === 'object' && seller?.name ? seller.name : 'Student Seller';
  const enquiryCount = Array.isArray(enquiries) ? enquiries.length : 0;

  return (
    <div
      className="product-card"
      id={`product-card-${_id}`}
      style={{
        animationDelay: `${Math.min(index * 45, 450)}ms`,
        ...(status === 'sold' ? { opacity: 0.88 } : {}),
      }}
    >
      <div className="product-card-img-wrapper">
        <img
          src={imageUrl || fallbackImage}
          alt={title}
          className="product-card-img"
          loading="lazy"
          style={status === 'sold' ? { filter: 'grayscale(35%)' } : undefined}
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = fallbackImage;
          }}
        />
        <span className="product-card-category">{category}</span>
        {product.isPromoted && (
          <span
            style={{
              position: 'absolute',
              top: '2.65rem',
              left: '0.75rem',
              background: 'linear-gradient(135deg, #4F46E5, #7C3AED)',
              color: '#FFFFFF',
              fontSize: '0.7rem',
              fontWeight: 700,
              padding: '0.18rem 0.55rem',
              borderRadius: '4px',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
            }}
          >
            Sponsored
          </span>
        )}
        <span className="product-card-condition">{condition}</span>
        {status === 'sold' && (
          <span
            style={{
              position: 'absolute',
              bottom: '0.75rem',
              left: '0.75rem',
              backgroundColor: 'rgba(220, 38, 38, 0.95)',
              color: '#FFFFFF',
              fontSize: '0.75rem',
              fontWeight: 800,
              padding: '0.25rem 0.7rem',
              borderRadius: '6px',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
            }}
          >
            Sold Out
          </span>
        )}
        {status === 'reserved' && (
          <span
            style={{
              position: 'absolute',
              bottom: '0.75rem',
              left: '0.75rem',
              backgroundColor: 'rgba(79, 70, 229, 0.92)',
              color: '#FFFFFF',
              fontSize: '0.72rem',
              fontWeight: 700,
              padding: '0.22rem 0.65rem',
              borderRadius: '6px',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
            }}
          >
            <Clock size={12} />
            Reserved in Checkout
          </span>
        )}
        {status === 'pending_confirmation' && (
          <span
            style={{
              position: 'absolute',
              bottom: '0.75rem',
              left: '0.75rem',
              backgroundColor: 'rgba(217, 119, 6, 0.95)',
              color: '#FFFFFF',
              fontSize: '0.72rem',
              fontWeight: 700,
              padding: '0.22rem 0.65rem',
              borderRadius: '6px',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
            }}
          >
            <Clock size={12} />
            Pending Seller Confirm
          </span>
        )}
      </div>

      <div className="product-card-body">
        <h3 className="product-card-title" title={title}>
          {title}
        </h3>
        <div className="product-card-price">{formatPrice(price)}</div>

        <div className="product-card-meta">
          <div className="meta-row">
            <User size={13} color="#94A3B8" />
            <span>{sellerName}</span>
          </div>
          <div className="meta-row">
            <MapPin size={13} color="#94A3B8" />
            <span>{campus}</span>
          </div>
          <div className="meta-row" style={{ color: enquiryCount > 0 ? '#4F46E5' : '#64748B', fontWeight: 500 }}>
            <MessageSquare size={13} color={enquiryCount > 0 ? '#4F46E5' : '#94A3B8'} />
            <span>
              {enquiryCount === 0
                ? 'No enquiries yet'
                : `${enquiryCount} ${enquiryCount === 1 ? 'person' : 'people'} enquired`}
            </span>
          </div>
          {status === 'sold' && (
            <div className="meta-row" style={{ color: '#DC2626', fontWeight: 600 }}>
              <CheckCircle2 size={13} color="#DC2626" />
              <span>Purchased & Seller Confirmed</span>
            </div>
          )}
        </div>

        <Link
          to={`/products/${_id}`}
          className="btn btn-secondary btn-sm product-card-btn"
          id={`view-details-${_id}`}
        >
          View Details
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
};

export default ProductCard;
