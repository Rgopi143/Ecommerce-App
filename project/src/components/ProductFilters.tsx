import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';

interface FilterOptions {
  categories: string[];
  minPrice: number;
  maxPrice: number;
  minRating: number;
  sortBy: string;
}

interface ProductFiltersProps {
  onFilterChange: (filters: FilterOptions) => void;
  categories: Array<{ id: string; name: string }>;
}

export function ProductFilters({ onFilterChange, categories }: ProductFiltersProps) {
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState({ min: 0, max: 100000 });
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState('featured');
  const [showFilters, setShowFilters] = useState(false);

  const handleCategoryToggle = (categoryId: string) => {
    const updated = selectedCategories.includes(categoryId)
      ? selectedCategories.filter((id) => id !== categoryId)
      : [...selectedCategories, categoryId];

    setSelectedCategories(updated);
    applyFilters({ categories: updated });
  };

  const handlePriceChange = (type: 'min' | 'max', value: number) => {
    const updated = { ...priceRange, [type]: value };
    setPriceRange(updated);
    applyFilters({ minPrice: updated.min, maxPrice: updated.max });
  };

  const handleRatingChange = (rating: number) => {
    setMinRating(rating);
    applyFilters({ minRating: rating });
  };

  const handleSortChange = (sort: string) => {
    setSortBy(sort);
    applyFilters({ sortBy: sort });
  };

  const applyFilters = (updates: Partial<FilterOptions>) => {
    onFilterChange({
      categories: selectedCategories,
      minPrice: priceRange.min,
      maxPrice: priceRange.max,
      minRating,
      sortBy,
      ...updates,
    });
  };

  const clearFilters = () => {
    setSelectedCategories([]);
    setPriceRange({ min: 0, max: 100000 });
    setMinRating(0);
    setSortBy('featured');
    onFilterChange({
      categories: [],
      minPrice: 0,
      maxPrice: 100000,
      minRating: 0,
      sortBy: 'featured',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between lg:hidden">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          <SlidersHorizontal size={20} />
          Filters
        </button>
      </div>

      <div className={`space-y-6 ${showFilters ? 'block' : 'hidden'} lg:block`}>
        <div className="bg-white p-4 rounded-lg shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Filters</h3>
            <button
              onClick={clearFilters}
              className="text-sm text-blue-600 hover:text-blue-700"
            >
              Clear All
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
                <option value="newest">Newest</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Categories
              </label>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {categories.map((category) => (
                  <label key={category.id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedCategories.includes(category.id)}
                      onChange={() => handleCategoryToggle(category.id)}
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">{category.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Price Range
              </label>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={priceRange.min}
                    onChange={(e) => handlePriceChange('min', Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Min"
                  />
                  <span className="text-gray-500">-</span>
                  <input
                    type="number"
                    value={priceRange.max}
                    onChange={(e) => handlePriceChange('max', Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Max"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Minimum Rating
              </label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((rating) => (
                  <button
                    key={rating}
                    onClick={() => handleRatingChange(rating)}
                    className={`px-3 py-1 rounded-lg transition-colors ${
                      minRating === rating
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {rating}+
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
