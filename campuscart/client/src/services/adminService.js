import api from './api';

export const getRevenueAnalytics = async (params = {}) => {
  const qs = new URLSearchParams(params).toString();
  const response = await api.get(`/admin/revenue${qs ? `?${qs}` : ''}`);
  return response.data;
};

export const getAdminUsers = async () => (await api.get('/admin/users')).data;
export const getAdminListings = async () => (await api.get('/admin/listings')).data;
export const getAdminOrders = async () => (await api.get('/admin/orders')).data;
export const getAdminPayments = async () => (await api.get('/admin/payments')).data;
export const getAdminPromotions = async () => (await api.get('/admin/promotions')).data;
export const getAdminAds = async () => (await api.get('/admin/advertisements')).data;
export const reviewAdminAd = async (id, payload) => (await api.patch(`/admin/advertisements/${id}`, payload)).data;
export const getAdminRefunds = async () => (await api.get('/admin/refunds')).data;
export const processAdminRefund = async (id, payload) => (await api.patch(`/admin/refunds/${id}`, payload)).data;
export const updateAdminConfig = async (payload) => (await api.patch('/admin/config', payload)).data;
