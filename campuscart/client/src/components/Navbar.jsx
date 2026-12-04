import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import * as notificationService from '../services/notificationService';
import {
  ShoppingBag,
  ShoppingCart,
  PlusCircle,
  LogOut,
  LogIn,
  UserPlus,
  User,
  Menu,
  X,
  Compass,
  Home,
  History,
  Bell,
  Sparkles,
  Package,
  Shield,
} from 'lucide-react';

const Navbar = () => {
  const { currentUser, isAuthenticated, logout } = useAuth();
  const { cartCount } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  const fetchNotifications = async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const res = await notificationService.getNotifications();
      if (res && res.success) {
        setNotifications(res.data || []);
        setUnreadCount(res.unreadCount || 0);
      }
    } catch (err) {
      // Silent fail if offline
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [isAuthenticated, location.pathname]);

  const handleMarkRead = async (notif) => {
    try {
      if (!notif.isRead) {
        await notificationService.markNotificationRead(notif._id);
        fetchNotifications();
      }
      setNotifOpen(false);
      if (notif.link) navigate(notif.link);
    } catch (err) {
      setNotifOpen(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllNotificationsRead();
      fetchNotifications();
    } catch (err) {
      // ignore
    }
  };

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/login');
  };

  const closeMenu = () => {
    setMobileMenuOpen(false);
    setNotifOpen(false);
  };

  const handleHomeClick = (e) => {
    closeMenu();
    if (location.pathname === '/') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/');
    }
  };

  const handleBrowseClick = (e) => {
    closeMenu();
    if (location.pathname === '/') {
      e.preventDefault();
      const elem = document.getElementById('browse-section');
      if (elem) elem.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/#browse-section');
      setTimeout(() => {
        const elem = document.getElementById('browse-section');
        if (elem) elem.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    }
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="nav-brand" onClick={handleHomeClick}>
          <div className="nav-logo-icon">
            <ShoppingBag size={20} />
          </div>
          <span>CampusCart</span>
        </Link>

        <button
          type="button"
          className="mobile-menu-toggle"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        <nav className={`nav-links ${mobileMenuOpen ? 'mobile-open' : ''}`}>
          <button
            type="button"
            className={`nav-link-btn ${location.pathname === '/' ? 'active' : ''}`}
            onClick={handleHomeClick}
          >
            <Home size={16} />
            <span>Home</span>
          </button>

          <button
            type="button"
            className="nav-link-btn"
            onClick={handleBrowseClick}
          >
            <Compass size={16} />
            <span>Browse</span>
          </button>

          <Link
            to="/plans"
            className={`nav-link-btn ${location.pathname === '/plans' ? 'active' : ''}`}
            onClick={closeMenu}
          >
            <Sparkles size={16} />
            <span>Pro & Ads</span>
          </Link>

          <Link
            to="/sell"
            className={`btn btn-primary btn-sm ${location.pathname === '/sell' ? 'active' : ''}`}
            onClick={closeMenu}
          >
            <PlusCircle size={16} />
            <span>Sell an Item</span>
          </Link>

          {isAuthenticated ? (
            <div className="nav-user-group">
              <Link
                to="/cart"
                className={`nav-link-btn ${location.pathname === '/cart' ? 'active' : ''}`}
                onClick={closeMenu}
                id="nav-cart-link"
                style={{ position: 'relative' }}
              >
                <ShoppingCart size={16} />
                <span>Cart</span>
                {cartCount > 0 && <span className="nav-count-badge">{cartCount}</span>}
              </Link>

              <Link
                to="/orders/purchases"
                className={`nav-link-btn ${location.pathname.startsWith('/orders') ? 'active' : ''}`}
                onClick={closeMenu}
                id="nav-orders-link"
              >
                <Package size={16} />
                <span>Orders</span>
              </Link>

              <Link
                to="/history"
                className={`nav-link-btn ${location.pathname === '/history' ? 'active' : ''}`}
                onClick={closeMenu}
                id="nav-history-link"
              >
                <History size={16} />
                <span>History</span>
              </Link>

              {currentUser?.role === 'admin' && (
                <Link
                  to="/admin"
                  className={`nav-link-btn ${location.pathname === '/admin' ? 'active' : ''}`}
                  onClick={closeMenu}
                  id="nav-admin-link"
                >
                  <Shield size={16} />
                  <span>Admin</span>
                </Link>
              )}

              {/* Notification Bell */}
              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  className="nav-link-btn"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-label="Notifications"
                  id="nav-notif-btn"
                >
                  <Bell size={16} />
                  {unreadCount > 0 && <span className="nav-count-badge">{unreadCount}</span>}
                </button>

                {notifOpen && (
                  <div className="notif-dropdown">
                    <div className="notif-dropdown-header">
                      <strong>Notifications</strong>
                      {unreadCount > 0 && (
                        <button type="button" onClick={handleMarkAllRead} className="notif-mark-all">
                          Mark all read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <div className="notif-empty">No notifications yet.</div>
                    ) : (
                      <div className="notif-list">
                        {notifications.slice(0, 8).map((n) => (
                          <button
                            key={n._id}
                            type="button"
                            onClick={() => handleMarkRead(n)}
                            className={`notif-item ${!n.isRead ? 'unread' : ''}`}
                          >
                            <div className="notif-item-title">{n.title}</div>
                            <div className="notif-item-msg">{n.message}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <Link to="/history" className="nav-user-badge" onClick={closeMenu} title="View Profile & History">
                <User size={15} />
                <span>{currentUser?.name?.split(' ')[0] || 'Student'}</span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-secondary btn-sm"
                title="Log Out"
                id="logout-btn"
              >
                <LogOut size={16} />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <div className="nav-actions">
              <Link
                to="/login"
                className={`btn btn-secondary btn-sm ${location.pathname === '/login' ? 'active' : ''}`}
                id="nav-login-btn"
                onClick={closeMenu}
              >
                <LogIn size={16} />
                <span>Login</span>
              </Link>
              <Link
                to="/register"
                className={`btn btn-secondary btn-sm ${location.pathname === '/register' ? 'active' : ''}`}
                id="nav-register-btn"
                onClick={closeMenu}
              >
                <UserPlus size={16} />
                <span>Register</span>
              </Link>
            </div>
          )}
        </nav>
      </div>

      {mobileMenuOpen && (
        <div
          className="mobile-backdrop"
          onClick={closeMenu}
          aria-hidden="true"
        />
      )}
    </header>
  );
};

export default Navbar;
