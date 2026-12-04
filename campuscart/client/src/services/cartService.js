import api from './api';

export const getCart = async () => {
  const response = await api.get('/cart');
  return response.data;
};

export const addToCart = async (listingId) => {
  const response = await api.post('/cart/items', { listingId });
  return response.data;
};

export const removeFromCart = async (listingId) => {
  const response = await api.delete(`/cart/items/${listingId}`);
  return response.data;
};
