import { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Cart } from './components/Cart';
import { Home } from './pages/Home';
import { Shop } from './pages/Shop';
import { ProductDetail } from './pages/ProductDetail';
import { SignIn } from './pages/SignIn';
import { SignUp } from './pages/SignUp';
import { Checkout } from './pages/Checkout';
import { Admin } from './pages/Admin';
import { Profile } from './pages/Profile';
import { Orders } from './pages/Orders';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { cartApi, wishlistApi } from './lib/api';

interface CartItem {
  id: string;
  product_id: string;
  quantity: number;
  variant: Record<string, string>;
  product: {
    id: string;
    name: string;
    price: number;
    images: string[];
    stock: number;
  };
}

function AppContent() {
  const { user } = useAuth();
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState('home');
  const [productSlug, setProductSlug] = useState('');

  useEffect(() => {
    const path = window.location.pathname;
    if (path === '/' || path === '/home') {
      setCurrentPage('home');
    } else if (path === '/shop') {
      setCurrentPage('shop');
    } else if (path.startsWith('/product/')) {
      setCurrentPage('product');
      setProductSlug(path.split('/')[2]);
    } else if (path === '/signin') {
      setCurrentPage('signin');
    } else if (path === '/signup') {
      setCurrentPage('signup');
    } else if (path === '/checkout') {
      setCurrentPage('checkout');
    } else if (path === '/admin') {
      setCurrentPage('admin');
    } else if (path === '/profile') {
      setCurrentPage('profile');
    } else if (path === '/orders') {
      setCurrentPage('orders');
    }

    if (user) {
      loadCart();
    }
  }, [user]);

  const loadCart = async () => {
    if (!user) return;

    try {
      const data = await cartApi.getAll();
      setCartItems(data || []);
    } catch (error) {
      console.error('Error loading cart:', error);
    }
  };

  const handleAddToCart = async (productId: string, quantity = 1, variant: Record<string, string> = {}) => {
    if (!user) {
      window.location.href = '/signin';
      return;
    }

    try {
      await cartApi.add(productId, quantity, variant);
      loadCart();
      setCartOpen(true);
    } catch (error) {
      console.error('Error adding to cart:', error);
    }
  };

  const handleUpdateQuantity = async (itemId: string, quantity: number) => {
    try {
      await cartApi.update(itemId, quantity);
      loadCart();
    } catch (error) {
      console.error('Error updating quantity:', error);
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    try {
      await cartApi.remove(itemId);
      loadCart();
    } catch (error) {
      console.error('Error removing item:', error);
    }
  };

  const handleAddToWishlist = async (productId: string) => {
    if (!user) {
      window.location.href = '/signin';
      return;
    }

    try {
      await wishlistApi.add(productId);
      alert('Added to wishlist!');
    } catch (error) {
      console.error('Error adding to wishlist:', error);
    }
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <Home onAddToCart={handleAddToCart} onAddToWishlist={handleAddToWishlist} />;
      case 'shop':
        return <Shop onAddToCart={handleAddToCart} onAddToWishlist={handleAddToWishlist} searchQuery={searchQuery} />;
      case 'product':
        return <ProductDetail slug={productSlug} onAddToCart={handleAddToCart} onAddToWishlist={handleAddToWishlist} />;
      case 'signin':
        return <SignIn />;
      case 'signup':
        return <SignUp />;
      case 'checkout':
        return <Checkout items={cartItems} onOrderComplete={loadCart} />;
      case 'admin':
        return <Admin />;
      case 'profile':
        return <Profile />;
      case 'orders':
        return <Orders />;
      default:
        return <Home onAddToCart={handleAddToCart} onAddToWishlist={handleAddToWishlist} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {currentPage !== 'signin' && currentPage !== 'signup' && (
        <Header
          cartItemCount={cartItems.length}
          onCartClick={() => setCartOpen(true)}
          onSearchChange={setSearchQuery}
        />
      )}

      {renderPage()}

      <Cart
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
      />

      {currentPage !== 'signin' && currentPage !== 'signup' && (
        <footer className="bg-gray-900 text-white py-12 mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid md:grid-cols-4 gap-8">
              <div>
                <h3 className="text-xl font-bold mb-4">ShopEase</h3>
                <p className="text-gray-400 text-sm">
                  Your one-stop shop for amazing products at unbeatable prices.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-4">Quick Links</h4>
                <ul className="space-y-2 text-sm text-gray-400">
                  <li><a href="/" className="hover:text-white">Home</a></li>
                  <li><a href="/shop" className="hover:text-white">Shop</a></li>
                  <li><a href="/categories" className="hover:text-white">Categories</a></li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold mb-4">Customer Service</h4>
                <ul className="space-y-2 text-sm text-gray-400">
                  <li><a href="/contact" className="hover:text-white">Contact Us</a></li>
                  <li><a href="/faq" className="hover:text-white">FAQ</a></li>
                  <li><a href="/returns" className="hover:text-white">Returns</a></li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold mb-4">Legal</h4>
                <ul className="space-y-2 text-sm text-gray-400">
                  <li><a href="/privacy" className="hover:text-white">Privacy Policy</a></li>
                  <li><a href="/terms" className="hover:text-white">Terms of Service</a></li>
                </ul>
              </div>
            </div>
            <div className="border-t border-gray-800 mt-8 pt-8 text-center text-sm text-gray-400">
              <p>&copy; 2025 ShopEase. All rights reserved.</p>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
