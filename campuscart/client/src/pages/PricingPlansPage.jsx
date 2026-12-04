import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import * as monetizationService from '../services/monetizationService';
import * as productService from '../services/productService';
import * as paymentService from '../services/paymentService';
import LoadingSpinner from '../components/LoadingSpinner';
import { Sparkles, Crown, Megaphone, CheckCircle2, AlertCircle, Zap } from 'lucide-react';

const PricingPlansPage = () => {
  const { isAuthenticated, currentUser } = useAuth();
  const [searchParams] = useSearchParams();
  const preselectedListing = searchParams.get('promote') || '';

  const [plans, setPlans] = useState(null);
  const [mySub, setMySub] = useState(null);
  const [myListings, setMyListings] = useState([]);
  const [myPromotions, setMyPromotions] = useState([]);
  const [selectedListingId, setSelectedListingId] = useState(preselectedListing);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [adForm, setAdForm] = useState({
    businessName: '',
    category: 'Bookstore',
    contactEmail: '',
    contactPhone: '',
    headline: '',
    description: '',
    targetUrl: '',
    packageId: 'STARTER',
  });

  const loadAll = async () => {
    try {
      setLoading(true);
      const plansRes = await monetizationService.getPlans();
      setPlans(plansRes?.data || null);

      if (isAuthenticated) {
        const [subRes, histRes, promoRes] = await Promise.all([
          monetizationService.getMySubscription().catch(() => ({ data: null })),
          productService.getUserHistory().catch(() => ({ data: { selling: [] } })),
          monetizationService.getMyPromotions().catch(() => ({ data: [] })),
        ]);
        setMySub(subRes?.data || null);
        const availSelling = (histRes?.data?.selling || []).filter((l) => l.status === 'available');
        setMyListings(availSelling);
        if (!selectedListingId && availSelling.length > 0) {
          setSelectedListingId(availSelling[0]._id);
        }
        setMyPromotions(promoRes?.data || []);
      }
    } catch (err) {
      setError('Unable to load pricing plans.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [isAuthenticated]);

  const handlePromote = async (packageId, useProCredit = false) => {
    if (!selectedListingId) {
      setError('Please select one of your available listings to promote.');
      return;
    }
    try {
      setBusy(true);
      setError('');
      setSuccessMsg('');

      const res = await monetizationService.createPromotion({
        listingId: selectedListingId,
        packageId,
        useProCredit,
      });

      if (res.activatedWithCredit) {
        setSuccessMsg(res.message);
        await loadAll();
        setBusy(false);
        return;
      }

      const loaded = await paymentService.loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error('Could not load Razorpay checkout script.');
      }

      const { razorpayOrderId, amount, currency, keyId } = res.data;
      const rzp = new window.Razorpay({
        key: keyId,
        amount,
        currency,
        name: 'CampusCart Promotions',
        description: `Listing Promotion (${packageId})`,
        order_id: razorpayOrderId,
        prefill: { name: currentUser?.name, email: currentUser?.email },
        theme: { color: '#4F46E5' },
        handler: async (resp) => {
          try {
            await monetizationService.verifyPromotionPayment(resp);
            setSuccessMsg('Listing promoted and featured on CampusCart!');
            await loadAll();
          } catch (vErr) {
            setError(vErr.response?.data?.message || 'Promotion verification failed.');
          } finally {
            setBusy(false);
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.open();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to start promotion.');
      setBusy(false);
    }
  };

  const handleSubscribePro = async () => {
    try {
      setBusy(true);
      setError('');
      const res = await monetizationService.checkoutSubscription();
      const loaded = await paymentService.loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error('Could not load Razorpay checkout script.');
      }

      const { razorpayOrderId, amount, currency, keyId } = res.data;
      const rzp = new window.Razorpay({
        key: keyId,
        amount,
        currency,
        name: 'CampusCart Pro',
        description: 'Monthly Seller Membership (₹99/mo)',
        order_id: razorpayOrderId,
        prefill: { name: currentUser?.name, email: currentUser?.email },
        theme: { color: '#4F46E5' },
        handler: async (resp) => {
          try {
            await monetizationService.verifySubscriptionPayment(resp);
            setSuccessMsg('Welcome to CampusCart Pro! 2 promotion credits added.');
            await loadAll();
          } catch (vErr) {
            setError(vErr.response?.data?.message || 'Subscription verification failed.');
          } finally {
            setBusy(false);
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.open();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to subscribe.');
      setBusy(false);
    }
  };

  const handleAdSubmit = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      setError('');
      const res = await monetizationService.applyAdvertisement(adForm);
      setSuccessMsg(res.message || 'Advertising enquiry submitted for admin review.');
      setAdForm({
        businessName: '',
        category: 'Bookstore',
        contactEmail: '',
        contactPhone: '',
        headline: '',
        description: '',
        targetUrl: '',
        packageId: 'STARTER',
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit ad application.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <LoadingSpinner message="Loading CampusCart plans..." />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1080px', margin: '0 auto', paddingBottom: '3.5rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '2.25rem' }}>
        <span className="category-chip active" style={{ marginBottom: '0.75rem', display: 'inline-block' }}>
          Student-Friendly Pricing
        </span>
        <h1 className="section-title" style={{ fontSize: '2rem', marginBottom: '0.4rem' }}>
          CampusCart Pro, Promotions & Campus Ads
        </h1>
        <p style={{ color: '#64748B', maxWidth: '640px', margin: '0 auto' }}>
          Buying and standard student listings remain 100% free. Boost visibility or reach RV University students with sponsored placements.
        </p>
      </div>

      {successMsg && (
        <div className="alert-box alert-success">
          <CheckCircle2 size={18} />
          <span>{successMsg}</span>
        </div>
      )}
      {error && (
        <div className="alert-box alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* 1. Promoted Listings & CampusCart Pro */}
      <div className="plans-grid">
        {/* Promoted Listings Card */}
        <div className="checkout-section-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <Sparkles size={22} color="#4F46E5" />
            <h2 style={{ margin: 0, fontSize: '1.3rem' }}>Promote a Listing</h2>
          </div>
          <p style={{ color: '#64748B', fontSize: '0.9rem', marginBottom: '1rem' }}>
            Feature your item at the top of the marketplace with a Sponsored badge.
          </p>

          {!isAuthenticated ? (
            <Link to="/login" className="btn btn-primary btn-sm">
              Log in to Promote Your Listings
            </Link>
          ) : myListings.length === 0 ? (
            <div style={{ fontSize: '0.9rem', color: '#64748B' }}>
              You have no available listings to promote. <Link to="/sell" className="auth-link">Post an item first</Link>.
            </div>
          ) : (
            <>
              <div className="form-group">
                <label className="form-label">Select Your Listing</label>
                <select
                  className="form-select"
                  value={selectedListingId}
                  onChange={(e) => setSelectedListingId(e.target.value)}
                >
                  {myListings.map((l) => (
                    <option key={l._id} value={l._id}>
                      {l.title} (₹{l.price})
                    </option>
                  ))}
                </select>
              </div>

              {mySub?.isPro && mySub?.proCredits > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handlePromote('PRO_CREDIT', true)}
                  className="btn btn-primary btn-block"
                  style={{ marginBottom: '0.85rem' }}
                >
                  <Zap size={16} />
                  Promote 15 Days Using 1 Pro Credit ({mySub.proCredits} left)
                </button>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.65rem' }}>
                {(plans?.promotionPackages || []).map((pkg) => (
                  <button
                    key={pkg.id}
                    type="button"
                    disabled={busy}
                    onClick={() => handlePromote(pkg.id, false)}
                    className="promo-pkg-btn"
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>{pkg.days} Days</div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#4F46E5' }}>₹{pkg.price}</div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* CampusCart Pro Card */}
        <div className="checkout-section-card" style={{ borderColor: '#A5B4FC', background: 'linear-gradient(180deg, #EEF2FF 0%, #FFFFFF 35%)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Crown size={22} color="#4F46E5" />
              <h2 style={{ margin: 0, fontSize: '1.3rem' }}>CampusCart Pro</h2>
            </div>
            <span style={{ fontSize: '1.4rem', fontWeight: 800, color: '#4F46E5' }}>
              ₹{plans?.proPlan?.price || 99}<span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#64748B' }}>/mo</span>
            </span>
          </div>

          <ul style={{ paddingLeft: '1.2rem', color: '#334155', fontSize: '0.9rem', lineHeight: 1.7, marginBottom: '1.25rem' }}>
            {(plans?.proPlan?.benefits || []).map((b, idx) => (
              <li key={idx}>{b}</li>
            ))}
          </ul>

          {isAuthenticated ? (
            mySub?.isPro ? (
              <div className="alert-box alert-success" style={{ marginBottom: 0 }}>
                <CheckCircle2 size={18} />
                <span>
                  <strong>Active Pro Member</strong> · {mySub.proCredits} credits left · Renews{' '}
                  {mySub.proExpiresAt ? new Date(mySub.proExpiresAt).toLocaleDateString() : 'in 30 days'}
                </span>
              </div>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={handleSubscribePro}
                className="btn btn-primary btn-block btn-lg"
                id="subscribe-pro-btn"
              >
                <Crown size={18} />
                Upgrade to CampusCart Pro (₹99/mo)
              </button>
            )
          ) : (
            <Link to="/login" className="btn btn-primary btn-block">
              Log in to Subscribe
            </Link>
          )}
        </div>
      </div>

      {/* Promotion History */}
      {isAuthenticated && myPromotions.length > 0 && (
        <div className="checkout-section-card" style={{ marginTop: '1.5rem' }}>
          <h3 style={{ marginTop: 0 }}>Your Promotion History</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {myPromotions.map((p) => (
              <div key={p._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem', borderBottom: '1px solid #F1F5F9', paddingBottom: '0.5rem' }}>
                <div>
                  <strong>{p.listing?.title || 'Listing'}</strong> · {p.days} days ({p.usedProCredit ? 'Pro Credit' : `₹${p.amountPaid}`})
                </div>
                <span className="category-chip active" style={{ fontSize: '0.75rem', padding: '0.15rem 0.6rem' }}>
                  {p.isActive ? 'ACTIVE' : p.paymentStatus}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Campus Advertising Application */}
      <div className="checkout-section-card" style={{ marginTop: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <Megaphone size={22} color="#4F46E5" />
          <h2 style={{ margin: 0, fontSize: '1.35rem' }}>Advertise to RV University Students</h2>
        </div>
        <p style={{ color: '#64748B', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
          Local bookstores, stationery shops, cafes, photocopy centers, and coaching institutes can apply for Sponsored placements. Admin approval required before publishing.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem', marginBottom: '1.5rem' }}>
          {(plans?.adPackages || []).map((adPkg) => (
            <div
              key={adPkg.id}
              onClick={() => setAdForm((prev) => ({ ...prev, packageId: adPkg.id }))}
              className={`promo-pkg-btn ${adForm.packageId === adPkg.id ? 'selected' : ''}`}
              style={{ textAlign: 'left', padding: '1rem' }}
            >
              <div style={{ fontWeight: 700 }}>{adPkg.name}</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#4F46E5', marginTop: '0.25rem' }}>
                ₹{adPkg.price}<span style={{ fontSize: '0.8rem', fontWeight: 500, color: '#64748B' }}>/month</span>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAdSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Business Name *</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. RVU Campus Print & Xerox"
                value={adForm.businessName}
                onChange={(e) => setAdForm({ ...adForm, businessName: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select
                className="form-select"
                value={adForm.category}
                onChange={(e) => setAdForm({ ...adForm, category: e.target.value })}
              >
                {['Bookstore', 'Stationery', 'Electronics', 'Cafe', 'Printing & Photocopy', 'Education', 'Other'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Contact Email *</label>
              <input
                type="email"
                className="form-input"
                placeholder="contact@business.com"
                value={adForm.contactEmail}
                onChange={(e) => setAdForm({ ...adForm, contactEmail: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Ad Headline *</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. 20% Off Spiral Binding & Lab Manuals"
                value={adForm.headline}
                onChange={(e) => setAdForm({ ...adForm, headline: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Ad Description *</label>
            <textarea
              className="form-textarea"
              placeholder="Short offer details for RV University students..."
              value={adForm.description}
              onChange={(e) => setAdForm({ ...adForm, description: e.target.value })}
              required
            />
          </div>

          <button type="submit" disabled={busy} className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
            Submit Advertising Application
          </button>
        </form>
      </div>
    </div>
  );
};

export default PricingPlansPage;
