import api from './api';

export const getPublicConfig = async () => {
  const response = await api.get('/config/public');
  return response.data;
};

export const getPlans = async () => {
  const response = await api.get('/subscriptions/plans');
  return response.data;
};

export const getMySubscription = async () => {
  const response = await api.get('/subscriptions/my');
  return response.data;
};

export const checkoutSubscription = async () => {
  const response = await api.post('/subscriptions/checkout');
  return response.data;
};

export const verifySubscriptionPayment = async (payload) => {
  const response = await api.post('/subscriptions/verify', payload);
  return response.data;
};

export const getFeaturedPromotions = async () => {
  const response = await api.get('/promotions/featured');
  return response.data;
};

export const getMyPromotions = async () => {
  const response = await api.get('/promotions/my');
  return response.data;
};

export const createPromotion = async (payload) => {
  const response = await api.post('/promotions', payload);
  return response.data;
};

export const verifyPromotionPayment = async (payload) => {
  const response = await api.post('/promotions/verify', payload);
  return response.data;
};

export const applyAdvertisement = async (payload) => {
  const response = await api.post('/advertisements/apply', payload);
  return response.data;
};

export const getActiveAdvertisements = async () => {
  const response = await api.get('/advertisements/active');
  return response.data;
};
