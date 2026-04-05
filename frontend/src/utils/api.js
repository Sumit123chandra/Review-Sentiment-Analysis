import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

export const getSummary    = () => api.get('/summary').then(r => r.data);
export const getTrends     = (period = 'monthly') => api.get(`/trends?period=${period}`).then(r => r.data);
export const getTopics     = () => api.get('/topics').then(r => r.data);
export const getSamples    = (sentiment, n = 6) =>
  api.get(`/reviews/sample?sentiment=${sentiment}&n=${n}`).then(r => r.data);
export const predictReview = (text) =>
  api.post('/predict', { text }).then(r => r.data);