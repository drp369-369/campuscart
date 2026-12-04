import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import * as productService from '../services/productService';
import * as monetizationService from '../services/monetizationService';
import ProductCard from '../components/ProductCard';
import CategoryFilter from '../components/CategoryFilter';
import SearchBar from '../components/SearchBar';
import LoadingSpinner from '../components/LoadingSpinner';
import { Sparkles, PlusCircle, AlertTriangle, PackageOpen, ArrowDown, ShieldCheck, Zap, CheckCircle2, Eye, EyeOff } from 'lucide-react';

const Marketplace = () => {
  const [products, setProducts] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [campusAds, setCampusAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchParams, setSearchParams] = useSearchParams();
  const currentCategory = searchParams.get('category') || 'All';
  const currentSearch = searchParams.get('search') || '';
  const availabilityFilter = searchParams.get('availability') || 'all';
  const sortOrder = searchParams.get('sort') || 'newest';

  const handleAvailabilityChange = (mode) => {
    const next = new URLSearchParams(searchParams);
    if (mode === 'all') {
      next.delete('availability');
    } else {
      next.set('availability', mode);
    }
    setSearchParams(next);
  };

  const handleSortChange = (e) => {
    const val = e.target.value;
    const next = new URLSearchParams(searchParams);
    if (val === 'newest') {
      next.delete('sort');
    } else {
      next.set('sort', val);
    }
    setSearchParams(next);
  };

  const filteredProducts =
    availabilityFilter === 'available'
      ? products.filter((p) => p.status === 'available')
      : [...products];

  const displayedProducts = [...filteredProducts].sort((a, b) => {
    if (sortOrder === 'price-asc') return (a.price || 0) - (b.price || 0);
    if (sortOrder === 'price-desc') return (b.price || 0) - (a.price || 0);
    if (sortOrder === 'enquiries') return (b.enquiries?.length || 0) - (a.enquiries?.length || 0);
    return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
  });

  const availableCount = products.filter((p) => p.status === 'available').length;
  const purchasedCount = products.length - availableCount;

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await productService.getProducts({
        category: currentCategory,
        search: currentSearch,
      });

      if (data && Array.isArray(data.data)) {
        setProducts(data.data);
      } else if (Array.isArray(data)) {
        setProducts(data);
      } else {
        setProducts([]);
      }
    } catch (err) {
      console.error('Failed to load listings:', err);
      setError('Unable to load listings right now. Please verify your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [currentCategory, currentSearch]);

  useEffect(() => {
    const loadPromosAndAds = async () => {
      try {
        const [featRes, adsRes] = await Promise.all([
          monetizationService.getFeaturedPromotions().catch(() => ({ data: [] })),
          monetizationService.getActiveAdvertisements().catch(() => ({ data: [] })),
        ]);
        setFeaturedProducts(featRes?.data || []);
        setCampusAds(adsRes?.data || []);
      } catch (err) {
        // ignore
      }
    };
    loadPromosAndAds();
  }, []);

  // Handle smooth scroll when navigating to #browse-section
  useEffect(() => {
    if (window.location.hash === '#browse-section') {
      const timer = setTimeout(() => {
        const elem = document.getElementById('browse-section');
        if (elem) {
          elem.scrollIntoView({ behavior: 'smooth' });
        }
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [window.location.hash]);

  const handleCategorySelect = (category) => {
    const params = new URLSearchParams(searchParams);
    if (category === 'All') {
      params.delete('category');
    } else {
      params.set('category', category);
    }
    setSearchParams(params);
  };

  const handleSearch = (term) => {
    const params = new URLSearchParams(searchParams);
    if (!term || !term.trim()) {
      params.delete('search');
    } else {
      params.set('search', term.trim());
    }
    setSearchParams(params);
  };

  const scrollToGrid = () => {
    const gridElem = document.getElementById('browse-section');
    if (gridElem) {
      gridElem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="marketplace-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-badge">
            <Sparkles size={16} color="#F59E0B" />
            <span>CampusCart — Buy Smart. Sell Easy.</span>
          </div>
          <h1 className="hero-title">Your Campus Marketplace</h1>
          <p className="hero-subtitle">
            Buy and sell useful college essentials within your student community.
            Textbooks, calculators, electronics, lab equipment, and more.
          </p>

          <div style={{ maxWidth: '540px', marginBottom: '1.75rem' }}>
            <SearchBar onSearch={handleSearch} initialValue={currentSearch} />
          </div>

          <div className="hero-actions">
            <button onClick={scrollToGrid} className="btn btn-secondary btn-lg" id="browse-items-cta">
              <ArrowDown size={18} />
              Browse Items
            </button>
            <Link to="/sell" className="btn btn-primary btn-lg" id="hero-sell-cta">
              <PlusCircle size={18} />
              Sell an Item
            </Link>
          </div>

          <div className="hero-trust-row">
            <div className="hero-trust-item">
              <ShieldCheck size={16} color="#34D399" />
              <span>Verified Student Community</span>
            </div>
            <div className="hero-trust-item">
              <Zap size={16} color="#FBBF24" />
              <span>Zero Fees & Direct Pickup</span>
            </div>
            <div className="hero-trust-item">
              <CheckCircle2 size={16} color="#60A5FA" />
              <span>Safe On-Campus Exchange</span>
            </div>
          </div>
        </div>
      </section>

      {/* Category Navigation */}
      <CategoryFilter
        selectedCategory={currentCategory}
        onSelectCategory={handleCategorySelect}
      />

      {/* Featured Promoted Listings (only shown when active promotions exist) */}
      {featuredProducts.length > 0 && (
        <section style={{ marginBottom: '2.25rem' }}>
          <div className="section-header" style={{ marginBottom: '0.75rem' }}>
            <div>
              <h2 className="section-title" style={{ fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Sparkles size={18} color="#4F46E5" />
                Featured Listings
              </h2>
            </div>
            <Link to="/plans" className="btn btn-secondary btn-sm">
              Promote Your Item
            </Link>
          </div>
          <div className="product-grid">
            {featuredProducts.map((fp, i) => (
              <ProductCard key={`feat-${fp._id}`} product={fp} index={i} />
            ))}
          </div>
        </section>
      )}

      {/* Sponsored Campus Businesses (only shown when admin-approved ads exist) */}
      {campusAds.length > 0 && (
        <section style={{ marginBottom: '2.25rem' }}>
          <div className="campus-ads-strip">
            {campusAds.map((ad) => (
              <div key={ad._id} className="campus-ad-card">
                <span className="ad-sponsored-pill">Sponsored · {ad.category}</span>
                <h4 style={{ margin: '0.4rem 0 0.2rem', color: '#0F172A' }}>{ad.headline}</h4>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#475569' }}>{ad.description}</p>
                <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', fontWeight: 600, color: '#4F46E5' }}>
                  {ad.businessName}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Product Listings Section */}
      <section id="browse-section" style={{ scrollMarginTop: '80px' }}>
        <div className="section-header" style={{ flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 className="section-title">
              {currentSearch
                ? `Search results for "${currentSearch}"`
                : availabilityFilter === 'available'
                ? 'Available Listings'
                : 'All Campus Listings'}
            </h2>
            <p style={{ fontSize: '0.875rem', color: '#64748B', marginTop: '0.2rem' }}>
              Showing {displayedProducts.length} {displayedProducts.length === 1 ? 'item' : 'items'}
              {availabilityFilter === 'available' && purchasedCount > 0
                ? ` (${purchasedCount} purchased/sold hidden)`
                : ' in RV University network'}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            {/* Availability Toggle: All Products vs Filter Out Purchased */}
            <div className="availability-toggle-group" role="group" aria-label="Filter by availability">
              <button
                type="button"
                onClick={() => handleAvailabilityChange('all')}
                className={`availability-pill ${availabilityFilter === 'all' ? 'active' : ''}`}
                id="filter-all-items-btn"
              >
                <Eye size={14} />
                <span>All ({products.length})</span>
              </button>
              <button
                type="button"
                onClick={() => handleAvailabilityChange('available')}
                className={`availability-pill ${availabilityFilter === 'available' ? 'active' : ''}`}
                id="filter-available-only-btn"
              >
                <EyeOff size={14} />
                <span>Available Only ({availableCount})</span>
              </button>
            </div>

            {/* Sort Dropdown */}
            <select
              value={sortOrder}
              onChange={handleSortChange}
              aria-label="Sort listings"
              id="sort-listings-select"
              className="form-input"
              style={{
                width: 'auto',
                padding: '0.45rem 0.85rem',
                fontSize: '0.825rem',
                fontWeight: 600,
                borderRadius: '999px',
                cursor: 'pointer',
              }}
            >
              <option value="newest">Sort: Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="enquiries">Most Enquired</option>
            </select>

            {(currentSearch || currentCategory !== 'All' || availabilityFilter !== 'all' || sortOrder !== 'newest') && (
              <button
                onClick={() => setSearchParams({})}
                className="btn btn-secondary btn-sm"
                id="reset-filters-btn"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div style={{ padding: '3rem 0' }}>
            <LoadingSpinner message="Fetching RV University listings..." />
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="alert-box alert-error" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertTriangle size={18} />
              <span>{error}</span>
            </div>
            <button onClick={fetchProducts} className="btn btn-secondary btn-sm">
              Retry
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && displayedProducts.length === 0 && (
          <div className="empty-state">
            <PackageOpen size={48} className="empty-icon" />
            <h3 className="empty-title">No listings found</h3>
            <p className="empty-text">
              {currentSearch || currentCategory !== 'All' || availabilityFilter !== 'all'
                ? 'No items matched your current search, category, or availability filter. Try showing all items or resetting filters.'
                : 'There are no active listings on CampusCart yet. Be the first student to post an item!'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              {/* Sort Dropdown */}
            <select
              value={sortOrder}
              onChange={handleSortChange}
              aria-label="Sort listings"
              id="sort-listings-select"
              className="form-input"
              style={{
                width: 'auto',
                padding: '0.45rem 0.85rem',
                fontSize: '0.825rem',
                fontWeight: 600,
                borderRadius: '999px',
                cursor: 'pointer',
              }}
            >
              <option value="newest">Sort: Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="enquiries">Most Enquired</option>
            </select>

            {(currentSearch || currentCategory !== 'All' || availabilityFilter !== 'all' || sortOrder !== 'newest') && (
                <button
                  onClick={() => setSearchParams({})}
                  className="btn btn-secondary"
                >
                  Show All Items
                </button>
              )}
              <Link to="/sell" className="btn btn-primary">
                <PlusCircle size={16} />
                Post First Listing
              </Link>
            </div>
          </div>
        )}

        {/* Products Grid */}
        {!loading && !error && displayedProducts.length > 0 && (
          <div className="product-grid" id="products-grid">
            {displayedProducts.map((product, index) => (
              <ProductCard key={product._id} product={product} index={index} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Marketplace;
