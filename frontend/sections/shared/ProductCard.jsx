import React from 'react';
import { formatINR, useStore } from './StoreContext.jsx';

function badgeClassName(badge) {
  if (!badge) return '';
  const lower = badge.toLowerCase();
  if (lower.includes('festive')) return 'festive';
  if (lower.includes('organic')) return 'organic';
  return '';
}

export default function ProductCard({ product }) {
  const { getSelectedVariant, selectVariant, addToCart, setQuickViewProductId } = useStore();
  const variant = getSelectedVariant(product);
  if (!variant) return null;

  const outOfStock = variant.stock < 1;

  return (
    <article className="product-card" data-product-id={product.id}>
      <div className="product-media" onClick={() => setQuickViewProductId(product.id)}>
        <img src={product.imageUrl} alt={product.name} loading="lazy" />
        {product.badge && (
          <span className={`product-badge ${badgeClassName(product.badge)}`}>{product.badge}</span>
        )}
      </div>

      <div className="product-body">
        <div className="product-meta-row">
          <span className="product-origin">{product.origin}</span>
          <span className="product-rating">&#9733; {product.rating.toFixed(1)} ({product.reviewCount})</span>
        </div>

        <h3 className="product-title" onClick={() => setQuickViewProductId(product.id)}>
          {product.name}
        </h3>
        <p className="product-subtitle">{product.subtitle}</p>

        <div className="variant-pills">
          {product.variants.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`variant-pill ${v.id === variant.id ? 'active' : ''}`}
              onClick={() => selectVariant(product.id, v.id)}
            >
              {v.weight_label}
            </button>
          ))}
        </div>

        <div className="price-row">
          <span className="price-current">{formatINR(variant.price)}</span>
        </div>

        <div className="card-actions">
          <button
            type="button"
            className="quick-view-btn"
            onClick={() => setQuickViewProductId(product.id)}
          >
            Details
          </button>
          <button
            type="button"
            className="add-cart-btn"
            disabled={outOfStock}
            onClick={() => addToCart(product.id, variant.id, 1)}
          >
            {outOfStock ? 'Out of Stock' : 'Add to Bag'}
          </button>
        </div>
      </div>
    </article>
  );
}
