import React, { useState, useEffect } from 'react';
import * as adminService from '../services/adminService';
import LoadingSpinner from '../components/LoadingSpinner';
import { Shield, TrendingUp, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';

const AdminDashboard = () => {
  const [range, setRange] = useState('30d');
  const [customDates, setCustomDates] = useState({ startDate: '', endDate: '' });
  const [revenue, setRevenue] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [tabData, setTabData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const loadRevenue = async () => {
    try {
      setLoading(true);
      setError('');
      const params = { range };
      if (range === 'custom' && customDates.startDate) {
        params.startDate = customDates.startDate;
        if (customDates.endDate) params.endDate = customDates.endDate;
      }
      const res = await adminService.getRevenueAnalytics(params);
      setRevenue(res?.data || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load admin revenue analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRevenue();
  }, [range]);

  const loadTab = async (tab) => {
    setActiveTab(tab);
    if (tab === 'overview') return;
    try {
      let res;
      if (tab === 'orders') res = await adminService.getAdminOrders();
      else if (tab === 'payments') res = await adminService.getAdminPayments();
      else if (tab === 'refunds') res = await adminService.getAdminRefunds();
      else if (tab === 'ads') res = await adminService.getAdminAds();
      else if (tab === 'users') res = await adminService.getAdminUsers();
      else if (tab === 'listings') res = await adminService.getAdminListings();
      setTabData(res?.data || []);
    } catch (err) {
      setError('Failed to load admin records.');
    }
  };

  const handleApproveAd = async (id, status) => {
    try {
      await adminService.reviewAdminAd(id, {
        status,
        paymentStatus: status === 'APPROVED' ? 'PAID' : 'UNPAID',
      });
      setMsg(`Advertisement ${status.toLowerCase()}.`);
      loadTab('ads');
      loadRevenue();
    } catch (err) {
      setError('Failed to update advertisement.');
    }
  };

  const handleProcessRefund = async (id) => {
    try {
      await adminService.processAdminRefund(id, { status: 'PROCESSED' });
      setMsg('Refund marked as processed.');
      loadTab('refunds');
      loadRevenue();
    } catch (err) {
      setError('Failed to process refund.');
    }
  };

  const formatPrice = (amt) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amt || 0);

  if (loading && !revenue) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <LoadingSpinner message="Loading Admin Revenue Dashboard..." />
      </div>
    );
  }

  const maxBreakdown = Math.max(1, ...(revenue?.breakdown || []).map((b) => b.value || 0));

  return (
    <div style={{ maxWidth: '1120px', margin: '0 auto', paddingBottom: '3rem' }}>
      <div className="section-header" style={{ marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Shield size={26} color="#4F46E5" />
            Admin & Revenue Dashboard
          </h1>
          <p style={{ color: '#64748B', fontSize: '0.9rem', marginTop: '0.2rem' }}>
            Monitor verified platform revenue, gross transaction value, orders, refunds, and campus ads.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <select className="form-select" value={range} onChange={(e) => setRange(e.target.value)} style={{ width: 'auto' }}>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="month">This Month</option>
            <option value="custom">Custom Range</option>
          </select>
          {range === 'custom' && (
            <>
              <input
                type="date"
                className="form-input"
                style={{ width: 'auto' }}
                value={customDates.startDate}
                onChange={(e) => setCustomDates({ ...customDates, startDate: e.target.value })}
              />
              <input
                type="date"
                className="form-input"
                style={{ width: 'auto' }}
                value={customDates.endDate}
                onChange={(e) => setCustomDates({ ...customDates, endDate: e.target.value })}
              />
              <button type="button" onClick={loadRevenue} className="btn btn-primary btn-sm">
                Apply
              </button>
            </>
          )}
          <button type="button" onClick={loadRevenue} className="btn btn-secondary btn-sm">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {msg && (
        <div className="alert-box alert-success">
          <CheckCircle2 size={18} />
          <span>{msg}</span>
        </div>
      )}
      {error && (
        <div className="alert-box alert-error">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        {['overview', 'orders', 'payments', 'refunds', 'ads', 'users', 'listings'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => loadTab(t)}
            className={`category-chip ${activeTab === t ? 'active' : ''}`}
            style={{ textTransform: 'capitalize' }}
          >
            {t}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && revenue && (
        <>
          <div className="admin-kpi-grid">
            <div className="admin-kpi-card highlight">
              <span>Net CampusCart Revenue</span>
              <strong>{formatPrice(revenue.netPlatformRevenue)}</strong>
              <small>Verified Fees + Promotions + Pro + Ads</small>
            </div>
            <div className="admin-kpi-card">
              <span>Gross Transaction Value (GMV)</span>
              <strong>{formatPrice(revenue.grossTransactionValue)}</strong>
              <small>{revenue.counts?.paidOrders || 0} paid orders (not platform income)</small>
            </div>
            <div className="admin-kpi-card">
              <span>Service Fees (2%)</span>
              <strong>{formatPrice(revenue.serviceFeeRevenue)}</strong>
              <small>From verified marketplace orders</small>
            </div>
            <div className="admin-kpi-card">
              <span>Pending Seller Payouts</span>
              <strong>{formatPrice(revenue.pendingPayouts)}</strong>
              <small>Awaiting handover / settlement</small>
            </div>
            <div className="admin-kpi-card">
              <span>Promoted Listings</span>
              <strong>{formatPrice(revenue.promotionRevenue)}</strong>
              <small>{revenue.counts?.promotions || 0} paid promotions</small>
            </div>
            <div className="admin-kpi-card">
              <span>CampusCart Pro</span>
              <strong>{formatPrice(revenue.subscriptionRevenue)}</strong>
              <small>{revenue.counts?.subscriptions || 0} subscriptions</small>
            </div>
            <div className="admin-kpi-card">
              <span>Campus Advertising</span>
              <strong>{formatPrice(revenue.advertisingRevenue)}</strong>
              <small>{revenue.counts?.advertisements || 0} approved paid ads</small>
            </div>
            <div className="admin-kpi-card">
              <span>Refunds Processed</span>
              <strong style={{ color: '#DC2626' }}>{formatPrice(revenue.totalRefunds)}</strong>
              <small>{revenue.counts?.refunds || 0} refund(s)</small>
            </div>
          </div>

          <div className="checkout-section-card" style={{ marginTop: '1.5rem' }}>
            <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <TrendingUp size={18} color="#4F46E5" />
              Revenue Stream Breakdown
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {(revenue.breakdown || []).map((item) => (
                <div key={item.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.25rem' }}>
                    <span>{item.label}</span>
                    <strong>{formatPrice(item.value)}</strong>
                  </div>
                  <div style={{ height: '10px', background: '#F1F5F9', borderRadius: '999px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.round(((item.value || 0) / maxBreakdown) * 100)}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #4F46E5, #818CF8)',
                        borderRadius: '999px',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {activeTab !== 'overview' && (
        <div className="checkout-section-card" style={{ overflowX: 'auto' }}>
          <h3 style={{ marginTop: 0, textTransform: 'capitalize' }}>{activeTab} ({tabData.length})</h3>
          {tabData.length === 0 ? (
            <p style={{ color: '#64748B' }}>No records found.</p>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID / Ref</th>
                  <th>Details</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tabData.map((row) => (
                  <tr key={row._id}>
                    <td><code>{row.orderNumber || row.gatewayOrderId || row._id.slice(-6)}</code></td>
                    <td>
                      {row.productTitle || row.businessName || row.email || row.title || row.paymentType}
                    </td>
                    <td>{row.totalAmount || row.amount || row.packagePrice || row.price ? formatPrice(row.totalAmount || row.amount || row.packagePrice || row.price) : '—'}</td>
                    <td><strong>{row.orderStatus || row.status || row.role}</strong></td>
                    <td>
                      {activeTab === 'ads' && row.status === 'PENDING_APPROVAL' && (
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button type="button" onClick={() => handleApproveAd(row._id, 'APPROVED')} className="btn btn-primary btn-sm">
                            Approve
                          </button>
                          <button type="button" onClick={() => handleApproveAd(row._id, 'REJECTED')} className="btn btn-danger btn-sm">
                            Reject
                          </button>
                        </div>
                      )}
                      {activeTab === 'refunds' && row.status === 'PENDING' && (
                        <button type="button" onClick={() => handleProcessRefund(row._id)} className="btn btn-primary btn-sm">
                          Mark Refunded
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
