import { useState, useEffect } from 'react';
import { Grid, List } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { ProductFilters } from '../components/ProductFilters';
import { Sidebar } from '../components/Sidebar';
import { productsApi, categoriesApi } from '../lib/api';

interface Product {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  price: number;
  compare_at_price: number;
  images: string[];
  rating: number;
  review_count: number;
  stock: number;
  category_id: string | null;
  created_at: string;
}

interface Category {
  id: string;
  _id?: string;
  name: string;
  slug: string;
}

interface FilterOptions {
  categories: string[];
  minPrice: number;
  maxPrice: number;
  minRating: number;
  sortBy: string;
}

interface ShopProps {
  onAddToCart: (productId: string) => void;
  onAddToWishlist: (productId: string) => void;
  searchQuery: string;
}

export function Shop({ onAddToCart, onAddToWishlist, searchQuery }: ShopProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterOptions>({
    categories: [],
    minPrice: 0,
    maxPrice: 100000,
    minRating: 0,
    sortBy: 'featured',
  });

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    loadProducts();
  }, [filters, searchQuery, selectedCategoryId]);

  const loadCategories = async () => {
    try {
      const data = await categoriesApi.getAll();
      
      console.log('Categories loaded:', data?.length || 0);
      setCategories(data || []);
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  const loadProducts = async () => {
    try {
      setLoading(true);
      
      const params: any = {
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
        minRating: filters.minRating,
        sortBy: filters.sortBy,
      };

      // Apply category filter from sidebar or filters
      if (selectedCategoryId) {
        params.category_id = selectedCategoryId;
      } else if (filters.categories.length > 0) {
        // If multiple categories selected, use the first one (API supports single category)
        params.category_id = filters.categories[0];
      }

      if (searchQuery) {
        params.search = searchQuery;
      }

      const data = await productsApi.getAll(params);
      
      console.log('Products loaded:', data?.length || 0);
      console.log('Sample product:', data?.[0]);
      setProducts(data || []);
    } catch (error: any) {
      console.error('Error loading products:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack
      });
      alert(`Failed to load products: ${error.message || 'Unknown error'}. Please check your database connection and ensure the server is running on http://localhost:3001`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Shop</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-2 rounded-lg transition-colors ${
              viewMode === 'grid' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            <Grid size={20} />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-2 rounded-lg transition-colors ${
              viewMode === 'list' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            <List size={20} />
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-5 gap-8">
        <div className="lg:col-span-1 space-y-4">
          <Sidebar
            onCategorySelect={(categoryId) => {
              setSelectedCategoryId(categoryId);
              // Clear category filters when sidebar category is selected
              if (categoryId) {
                setFilters({ ...filters, categories: [] });
              }
            }}
            selectedCategoryId={selectedCategoryId}
          />
          <ProductFilters onFilterChange={setFilters} categories={categories} />
        </div>

        <div className="lg:col-span-4">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-gray-200 rounded-lg animate-pulse h-96" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">No products found</p>
              <p className="text-gray-400 text-sm mt-2">Try adjusting your filters</p>
            </div>
          ) : (
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                  : 'space-y-4'
              }
            >
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAddToCart={onAddToCart}
                  onAddToWishlist={onAddToWishlist}
                />
              ))}
            </div>
          )}

          <div className="mt-8 text-center text-sm text-gray-500">
            Showing {products.length} product{products.length !== 1 ? 's' : ''}
          </div>
        </div>
      </div>
    </div>
  );
}
