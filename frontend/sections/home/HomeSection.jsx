import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../shared/StoreContext.jsx';
import ProductCard from '../shared/ProductCard.jsx';

const QUALITY_CARDS = [
  {
    id: 'pure',
    variantClass: 'quality-card--burgundy',
    title: 'PURE INGREDIENTS',
    description: 'Carefully selected goodness from nature, bringing you wholesome ingredients with quality you can taste.',
    topText: 'ALL',
    botText: 'NATURAL',
    topSize: 9.5,
    botSize: 9.2,
    topSpacing: 1.4,
    botSpacing: 1,
    icon: (
      <g fill="none" stroke="#631112" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M50 32 C45 39, 45 46, 50 51 C55 46, 55 39, 50 32 Z" />
        <path d="M50 51 C43 49, 36 52, 34 59 C41 60, 47 57, 50 51 Z" />
        <path d="M50 51 C57 49, 64 52, 66 59 C59 60, 53 57, 50 51 Z" />
      </g>
    )
  },
  {
    id: 'natural',
    variantClass: 'quality-card--chestnut',
    title: 'NATURAL GOODNESS',
    description: 'Enjoy authentic flavors and natural taste, without artificial flavor enhancers or unnecessary additives.',
    topText: '100%',
    botText: 'AUTHENTIC',
    topSize: 9.5,
    botSize: 8.6,
    topSpacing: 1.2,
    botSpacing: 0.8,
    icon: (
      <g fill="none" stroke="#631112" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="50" cy="50" r="6" />
        <path d="M50 36v4M50 60v4M36 50h4M60 50h4M40.1 40.1l2.8 2.8M57.1 57.1l2.8 2.8M40.1 59.9l2.8-2.8M57.1 42.9l2.8-2.8" />
      </g>
    )
  },
  {
    id: 'nothing',
    variantClass: 'quality-card--olive',
    title: 'NOTHING UNNECESSARY',
    description: 'We keep our ingredients simple and thoughtfully sourced, avoiding unnecessary chemical additives in our products.',
    topText: 'NO ADDED',
    botText: 'CHEMICALS',
    topSize: 8.8,
    botSize: 8.6,
    topSpacing: 0.9,
    botSpacing: 0.8,
    icon: (
      <g fill="none" stroke="#631112" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M45 36h10M47 36v8l-7 13a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3l-7-13v-8" />
        <path d="m46.5 52 2.5 2.5 4.5-4.5" />
      </g>
    )
  },
  {
    id: 'freshness',
    variantClass: 'quality-card--teal',
    title: 'FRESHNESS SEALED IN',
    description: 'Thoughtfully packed to preserve freshness, texture, and natural goodness in every serving.',
    topText: 'NO ADDED',
    botText: 'PRESERVATIVE',
    topSize: 8.8,
    botSize: 7.8,
    topSpacing: 0.9,
    botSpacing: 0.5,
    icon: (
      <g fill="none" stroke="#631112" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="50" cy="50" r="11" />
        <path d="M43 46c4-3 10-3 14 0M42 52c5 3 11 3 16 0M50 39v22" />
      </g>
    )
  }
];

export default function HomeSection() {
  const { apiFetch, orderCompletedVersion } = useStore();
  const [bestsellers, setBestsellers] = useState([]);
  const [activeQualityCard, setActiveQualityCard] = useState(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState('');

  const loadBestsellers = useCallback(async () => {
    try {
      const data = await apiFetch('/api/products?sort=featured');
      setBestsellers((data.products || []).slice(0, 4));
    } catch {
      // Ignore transient error
    }
  }, [apiFetch]);

  useEffect(() => {
    loadBestsellers();
  }, [loadBestsellers, orderCompletedVersion]);

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail })
      });
      setNewsletterStatus(res.message);
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterStatus(err.message);
    }
  };

  return (
    <main>
      <section className="hero-section">
        <img
          src="/images/hero-harvest.jpg"
          alt="Assorted California almonds, cashews, walnuts, pistachios, dates, and superfood seeds in brass and ceramic bowls"
          className="hero-bg-img"
        />
        <div className="hero-scrim" />
        <div className="container hero-content">
          <div className="hero-copy">
            <h1>Nature&rsquo;s Finest Harvest, From Orchard to Table.</h1>
            <p className="hero-subtitle">
              A nutrient-rich blend that supports heart health, boosts energy, and provides essential nutrients for everyday wellness.
            </p>
            <div className="hero-cta-group">
              <Link to="/dry-fruits" className="btn btn-gold">Explore Dry Fruits</Link>
              <Link to="/gifting" className="btn btn-outline-light">Explore Gift Hampers</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section quality-benefits-section" aria-labelledby="qualityBenefitsHeading">
        <div className="container">
          <div className="section-header-center">
            <span className="section-kicker">Why Orchley</span>
            <h2 id="qualityBenefitsHeading">Product Quality &amp; Benefits</h2>
          </div>
          <div className="quality-grid" id="qualityCardsGrid">
            {QUALITY_CARDS.map((card, idx) => {
              const num = idx + 1;
              const isActive = activeQualityCard === card.id;
              return (
                <div
                  key={card.id}
                  className={`quality-card ${card.variantClass} ${isActive ? 'is-active' : ''}`}
                  tabIndex={0}
                  role="button"
                  aria-label={card.title}
                  onClick={() => setActiveQualityCard((prev) => (prev === card.id ? null : card.id))}
                >
                  <div className="quality-front">
                    <div className="quality-seal" aria-hidden="true">
                      <svg viewBox="0 0 100 100" width="84" height="84">
                        <circle cx="50" cy="50" r="46" fill="#FFFFFF" stroke="#631112" strokeWidth="1.5" />
                        <defs>
                          <path id={`sealTop${num}`} d="M 18,50 A 32,32 0 1,1 82,50" />
                          <path id={`sealBot${num}`} d="M 16,52 A 34,34 0 0,0 84,52" />
                        </defs>
                        <text fill="#631112" fontSize={card.topSize} fontWeight="700" letterSpacing={card.topSpacing}>
                          <textPath href={`#sealTop${num}`} startOffset="50%" textAnchor="middle">{card.topText}</textPath>
                        </text>
                        <text fill="#631112" fontSize={card.botSize} fontWeight="700" letterSpacing={card.botSpacing}>
                          <textPath href={`#sealBot${num}`} startOffset="50%" textAnchor="middle">{card.botText}</textPath>
                        </text>
                        {card.icon}
                      </svg>
                    </div>
                    <h3>{card.title}</h3>
                  </div>
                  <div className="quality-back">
                    <p>{card.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section category-showcase">
        <div className="container">
          <div className="section-header-row">
            <div>
              <span className="section-kicker">Curated Pantry</span>
              <h2>Shop by Harvest Category</h2>
            </div>
            <p className="section-note">Open any category page to explore the full harvest collection.</p>
          </div>
          <div className="category-cards">
            <Link to="/dry-fruits" className="category-card"><img src="/images/almonds.jpg" alt="Premium Nuts" /><span>Premium Nuts</span></Link>
            <Link to="/seeds" className="category-card"><img src="/images/chia-pumpkin.jpg" alt="Superfood Seeds" /><span>Superfood Seeds</span></Link>
            <Link to="/dried-fruits" className="category-card"><img src="/images/medjool-dates.jpg" alt="Dried Fruits" /><span>Dried Fruits</span></Link>
            <Link to="/mixes" className="category-card"><img src="/images/seeds-mix.jpg" alt="Seed Mixes and Combos" /><span>Mixes &amp; Combos</span></Link>
            <Link to="/gifting" className="category-card"><img src="/images/gift-hamper.jpg" alt="Luxury Gift Hampers" /><span>Gift Hampers</span></Link>
          </div>
        </div>
      </section>

      <section className="section catalog-section">
        <div className="container">
          <div className="catalog-header">
            <div>
              <span className="section-kicker">Fresh Batch 2026</span>
              <h2>Bestselling Dry Fruits &amp; Seeds</h2>
            </div>
            <Link to="/dry-fruits" className="btn btn-outline-dark btn-sm">Explore Dry Fruits &rarr;</Link>
          </div>
          <div className="product-grid" id="homeProductGrid">
            {bestsellers.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      <section className="section gifting-section">
        <div className="container gifting-grid">
          <div className="gifting-media">
            <img src="/images/gift-hamper.jpg" alt="Orchley Emerald and Gold Festive Dry Fruits Gift Hamper with four glass jars" />
            <span className="gifting-float-badge">Plastic-Free Glass Jars</span>
          </div>
          <div className="gifting-copy">
            <span className="section-kicker">Weddings &amp; Corporate Gifting</span>
            <h2>Elevate Celebrations with Orchley Royal Hampers</h2>
            <p>Curated emerald-and-gold keepsake chests filled with hand-picked almonds, jumbo cashews, Iranian pistachios, and superfood trail mixes.</p>
            <ul className="gifting-list">
              <li>Vacuum-sealed reusable apothecary glass jars</li>
              <li>Complimentary handwritten botanical gift card</li>
              <li>Tiered bulk pricing on 10+ corporate hampers</li>
            </ul>
            <div className="gifting-actions">
              <Link to="/gifting" className="btn btn-primary">Explore Gift Hampers &rarr;</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section newsletter-section">
        <div className="container newsletter-box">
          <div className="newsletter-copy">
            <span className="section-kicker light">Join 18,400+ Conscious Homes</span>
            <h2>Get Fresh Harvest Alerts &amp; Recipes</h2>
            <p>Receive seasonal Kashmiri crop drops and wholesome dry fruit &amp; seed recipes directly in your inbox.</p>
          </div>
          <form className="newsletter-form" onSubmit={handleNewsletterSubmit}>
            <input
              type="email"
              placeholder="Enter your email address"
              aria-label="Email address"
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-gold">Join Harvest Club</button>
          </form>
          <p className="newsletter-status" role="status" aria-live="polite">{newsletterStatus}</p>
        </div>
      </section>
    </main>
  );
}
