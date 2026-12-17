import React, { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useStore } from '../shared/StoreContext.jsx';
import ProductCard from '../shared/ProductCard.jsx';

export default function ShopSection({ defaultCategory = 'Nuts' }) {
  const { apiFetch, orderCompletedVersion } = useStore();
  const location = useLocation();

  const [category, setCategory] = useState(defaultCategory);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('featured');
  const [products, setProducts] = useState([]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setCategory(params.get('category') || defaultCategory);
    setSearch(params.get('search') || '');
    setSort(params.get('sort') || 'featured');
  }, [defaultCategory, location.search]);

  const loadProducts = useCallback(async () => {
    const qs = new URLSearchParams();
    if (category !== 'All') qs.set('category', category);
    if (search.trim()) qs.set('search', search.trim());
    if (sort) qs.set('sort', sort);
    try {
      const data = await apiFetch(`/api/products?${qs.toString()}`);
      setProducts(data.products || []);
    } catch {
      setProducts([]);
    }
  }, [apiFetch, category, search, sort]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts, orderCompletedVersion]);

  const clearSearch = () => {
    setCategory(defaultCategory);
    setSearch('');
    setSort('featured');
  };

  return (
    <section className="section catalog-section">
      <div className="container">
        <div className="catalog-header">
          <div className="active-filter-meta" style={{ marginBottom: 0 }}>
            <span>
              Showing {products.length} fresh harvest {products.length === 1 ? 'pack' : 'packs'}
              {search.trim() ? ` • Search: "${search.trim()}"` : ''}
            </span>
            {search.trim() && (
              <button type="button" className="clear-filters-btn" onClick={clearSearch} style={{ marginLeft: '0.75rem' }}>
                Clear Search
              </button>
            )}
          </div>

          <div className="catalog-controls">
            <select
              className="sort-select"
              aria-label="Sort products"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Customer Rating</option>
            </select>
          </div>
        </div>

        <div className="product-grid" id="shopProductGrid">
          {products.length === 0 ? (
            <div className="empty-state">
              <h3>No harvest packs matched your search</h3>
              <p>Try clearing your search to view all packs in this collection.</p>
              <button type="button" className="btn btn-outline-dark btn-sm" onClick={clearSearch}>
                Reset View
              </button>
            </div>
          ) : (
            products.map((product) => <ProductCard key={product.id} product={product} />)
          )}
        </div>
      </div>
    </section>
  );
}
