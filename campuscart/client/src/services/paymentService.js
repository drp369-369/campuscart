import api from './api';

export const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      return resolve(true);
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export const createPaymentOrder = async (orderIds) => {
  const response = await api.post('/payments/create-order', { orderIds });
  return response.data;
};

export const verifyPayment = async (payload) => {
  const response = await api.post('/payments/verify', payload);
  return response.data;
};

export const submitPaymentProof = async (payload) => {
  const response = await api.post('/payments/submit-proof', payload);
  return response.data;
};
