// API client for MongoDB backend
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Helper function to get auth token
const getToken = () => {
  return localStorage.getItem('token');
};

// Helper function for API calls
async function apiCall(endpoint: string, options: RequestInit = {}) {
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: `HTTP ${response.status}: ${response.statusText}` }));
    console.error('API Error:', {
      url: `${API_URL}${endpoint}`,
      status: response.status,
      statusText: response.statusText,
      error: error.error || error
    });
    throw new Error(error.error || `Request failed: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

// Categories
export const categoriesApi = {
  getAll: () => apiCall('/categories'),
};

// Products
export const productsApi = {
  getAll: (params?: {
    category_id?: string;
    minPrice?: number;
    maxPrice?: number;
    minRating?: number;
    search?: string;
    sortBy?: string;
    limit?: number;
  }) => {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          queryParams.append(key, String(value));
        }
      });
    }
    const queryString = queryParams.toString();
    return apiCall(`/products${queryString ? `?${queryString}` : ''}`);
  },
  getBySlug: (slug: string) => apiCall(`/products/${slug}`),
  getReviews: (productId: string) => apiCall(`/products/${productId}/reviews`),
};

// Cart
export const cartApi = {
  getAll: () => apiCall('/cart'),
  add: (product_id: string, quantity: number, variant: Record<string, string>) =>
    apiCall('/cart', {
      method: 'POST',
      body: JSON.stringify({ product_id, quantity, variant }),
    }),
  update: (id: string, quantity: number) =>
    apiCall(`/cart/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ quantity }),
    }),
  remove: (id: string) =>
    apiCall(`/cart/${id}`, {
      method: 'DELETE',
    }),
};

// Auth
export const authApi = {
  signup: (email: string, password: string, full_name: string) =>
    apiCall('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password, full_name }),
    }),
  signin: (email: string, password: string) =>
    apiCall('/auth/signin', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
};

// Orders
export const ordersApi = {
  getAll: () => apiCall('/orders'),
  getById: (id: string) => apiCall(`/orders/${id}`),
  create: (items: any[], shipping_address: any, payment_method: string) =>
    apiCall('/orders', {
      method: 'POST',
      body: JSON.stringify({ items, shipping_address, payment_method }),
    }),
};

// Wishlist
export const wishlistApi = {
  add: (product_id: string) =>
    apiCall('/wishlist', {
      method: 'POST',
      body: JSON.stringify({ product_id }),
    }),
};

// Admin
export const adminApi = {
  getProducts: () => apiCall('/admin/products'),
  createProduct: (product: any) =>
    apiCall('/admin/products', {
      method: 'POST',
      body: JSON.stringify(product),
    }),
  updateProduct: (id: string, product: any) =>
    apiCall(`/admin/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(product),
    }),
  deleteProduct: (id: string) =>
    apiCall(`/admin/products/${id}`, {
      method: 'DELETE',
    }),
};


