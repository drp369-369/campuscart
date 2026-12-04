import api from './api';

export const createCheckoutOrders = async ({ listingIds, pickupLocation, pickupNote }) => {
  const response = await api.post('/orders/checkout', {
    listingIds,
    pickupLocation,
    pickupNote,
  });
  return response.data;
};

export const getMyPurchases = async () => {
  const response = await api.get('/orders/my-purchases');
  return response.data;
};

export const getMySales = async () => {
  const response = await api.get('/orders/my-sales');
  return response.data;
};

export const getOrderById = async (id) => {
  const response = await api.get(`/orders/${id}`);
  return response.data;
};

export const updateOrderStatus = async (id, status, note = '') => {
  const response = await api.patch(`/orders/${id}/status`, { status, note });
  return response.data;
};
