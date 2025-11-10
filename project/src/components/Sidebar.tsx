import { useState, useEffect } from 'react';
import { ChevronRight, Home, ShoppingBag } from 'lucide-react';
import { categoriesApi } from '../lib/api';

interface Category {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  description?: string;
}

interface SidebarProps {
  onCategorySelect?: (categoryId: string | null) => void;
  selectedCategoryId?: string | null;
}

export function Sidebar({ onCategorySelect, selectedCategoryId }: SidebarProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const data = await categoriesApi.getAll();
      
      console.log('Categories loaded:', data?.length || 0);
      setCategories(data || []);
    } catch (error) {
      console.error('Error loading categories:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryClick = (categoryId: string | null) => {
    if (onCategorySelect) {
      onCategorySelect(categoryId);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-4 sticky top-24">
      <div className="mb-4">
        <h2 className="text-lg font-bold text-gray-900 mb-2">Categories</h2>
        <div className="h-1 w-12 bg-blue-600 rounded"></div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-10 bg-gray-200 rounded animate-pulse" />
          ))}
        </div>
      ) : (
        <nav className="space-y-1">
          <button
            onClick={() => handleCategoryClick(null)}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${
              selectedCategoryId === null
                ? 'bg-blue-50 text-blue-600 font-medium'
                : 'text-gray-700 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center gap-2">
              <Home size={18} />
              <span>All Products</span>
            </div>
            <ChevronRight size={16} className={selectedCategoryId === null ? 'text-blue-600' : 'text-gray-400'} />
          </button>

          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => handleCategoryClick(category.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${
                selectedCategoryId === category.id
                  ? 'bg-blue-50 text-blue-600 font-medium'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center gap-2">
                <ShoppingBag size={18} />
                <span>{category.name}</span>
              </div>
              <ChevronRight
                size={16}
                className={selectedCategoryId === category.id ? 'text-blue-600' : 'text-gray-400'}
              />
            </button>
          ))}
        </nav>
      )}

      <div className="mt-6 pt-6 border-t border-gray-200">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Quick Links</h3>
        <div className="space-y-2">
          <a
            href="/shop"
            className="block px-3 py-2 text-sm text-gray-600 hover:text-blue-600 hover:bg-gray-50 rounded-lg transition-colors"
          >
            Shop All
          </a>
          <a
            href="/"
            className="block px-3 py-2 text-sm text-gray-600 hover:text-blue-600 hover:bg-gray-50 rounded-lg transition-colors"
          >
            Featured Products
          </a>
          <a
            href="/shop"
            className="block px-3 py-2 text-sm text-gray-600 hover:text-blue-600 hover:bg-gray-50 rounded-lg transition-colors"
          >
            New Arrivals
          </a>
        </div>
      </div>
    </div>
  );
}

