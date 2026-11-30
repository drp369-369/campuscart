import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShoppingBag, ArrowRight, AlertCircle } from 'lucide-react';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectPath = location.state?.from?.pathname || '/';

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      setError('Please provide both email and password.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      await login(formData);
      navigate(redirectPath, { replace: true });
    } catch (err) {
      const errMsg =
        err.response?.data?.message ||
        'Unable to log in. Please check your credentials and try again.';
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-brand-badge">
            <ShoppingBag className="auth-brand-icon" size={24} />
          </div>
          <h1 className="auth-title">Welcome Back</h1>
          <p className="auth-subtitle">
            Log in with your RV University student account.
          </p>
        </div>

        {/* 3 RV University Demo Accounts Quick-Fill */}
        <div
          style={{
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: '10px',
            padding: '0.85rem 1rem',
            marginBottom: '1.25rem',
            fontSize: '0.82rem',
          }}
        >
          <div style={{ fontWeight: 700, color: '#1E293B', marginBottom: '0.5rem' }}>
            RV University Student Accounts (Password: <code>password123</code>)
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {[
              { name: 'Rahul Sharma', email: 'rahul.sharma@rvu.edu.in' },
              { name: 'Ananya Iyer', email: 'ananya.iyer@rvu.edu.in' },
              { name: 'Vikram Mehta', email: 'vikram.mehta@rvu.edu.in' },
            ].map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setFormData({ email: acc.email, password: 'password123' });
                  if (error) setError('');
                }}
                style={{
                  textAlign: 'left',
                  padding: '0.4rem 0.65rem',
                  borderRadius: '6px',
                  border: '1px solid #CBD5E1',
                  background: formData.email === acc.email ? '#EEF2FF' : '#FFFFFF',
                  color: '#334155',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span><strong>{acc.name}</strong> ({acc.email})</span>
                <span style={{ color: '#4F46E5', fontWeight: 600 }}>Use</span>
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="alert-box alert-error" role="alert">
            <AlertCircle size={18} className="alert-icon" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="form-group">
            <label htmlFor="email" className="form-label">
              Student Email Address
            </label>
            <input
              id="email"
              type="email"
              name="email"
              placeholder="e.g. yourname@university.edu.in"
              value={formData.email}
              onChange={handleChange}
              className="form-input"
              required
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <div className="label-row">
              <label htmlFor="password" className="form-label">
                Password
              </label>
            </div>
            <input
              id="password"
              type="password"
              name="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
              className="form-input"
              required
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block btn-lg"
            disabled={loading}
            id="login-submit-btn"
          >
            {loading ? (
              <span className="spinner-inline">Logging in...</span>
            ) : (
              <>
                Log In
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Don't have a CampusCart account?{' '}
            <Link to="/register" className="auth-link">
              Register here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
