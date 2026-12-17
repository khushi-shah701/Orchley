import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../shared/StoreContext.jsx';
import ProductCard from '../shared/ProductCard.jsx';

export default function GiftingSection() {
  const { apiFetch, orderCompletedVersion } = useStore();
  const [products, setProducts] = useState([]);

  const loadGiftProducts = useCallback(async () => {
    try {
      const data = await apiFetch('/api/products?category=Gift+Hampers');
      setProducts(data.products || []);
    } catch {
      setProducts([]);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadGiftProducts();
  }, [loadGiftProducts, orderCompletedVersion]);

  return (
    <>
      <section className="section gifting-section">
        <div className="container gifting-grid">
          <div className="gifting-media">
            <img src="/images/gift-hamper.jpg" alt="Orchley Emerald and Gold Festive Dry Fruits Gift Hamper with four glass jars" />
            <span className="gifting-float-badge">Plastic-Free Glass Jars</span>
          </div>
          <div className="gifting-copy">
            <span className="section-kicker">Weddings &amp; Corporate Gifting</span>
            <h2>Elevate Celebrations with Orchley Royal Hampers</h2>
            <p>
              Curated emerald-and-gold keepsake chests filled with hand-picked almonds, jumbo cashews, Iranian pistachios,
              and superfood trail mixes. Custom sleeve branding and pan-India multi-address dispatch available.
            </p>
            <ul className="gifting-list">
              <li>Vacuum-sealed reusable apothecary glass jars</li>
              <li>Complimentary handwritten botanical gift card</li>
              <li>Custom logo sleeves for corporate gifting orders</li>
            </ul>
            <div className="gifting-actions">
              <a href="#giftCatalog" className="btn btn-primary">Choose Your Gift Box</a>
              <Link to="/dry-fruits" className="btn btn-outline-dark">Explore Individual Packs</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section catalog-section" id="giftCatalog">
        <div className="container">
          <div className="catalog-header">
            <div>
              <span className="section-kicker">Ready to Dispatch</span>
              <h2>Curated Gift Hampers</h2>
            </div>
          </div>
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
