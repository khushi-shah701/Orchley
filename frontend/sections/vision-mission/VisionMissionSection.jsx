import React from 'react';
import { Link } from 'react-router-dom';

export default function VisionMissionSection() {
  return (
    <section className="section story-section">
      <div className="container">
        <div className="about-pillars" style={{ marginTop: 0 }}>
          <article className="about-pillar-card">
            <span className="section-kicker">Our Vision</span>
            <h3>Wholesome Pantry Staples in Every Home</h3>
            <p>
              To make pure, traceable dry fruits and nutrient-dense superfood seeds an effortless daily staple in every mindful household—replacing ultra-processed snacks with honest orchard harvests.
            </p>
          </article>

          <article className="about-pillar-card">
            <span className="section-kicker">Our Mission</span>
            <h3>48-Hour Farm-to-Pouch Freshness</h3>
            <p>
              Deliver orchard-fresh harvests within 48 hours of small-batch air roasting, upholding strict zero-oil, zero-preservative standards while supporting sustainable growers since 2017.
            </p>
          </article>
        </div>

        <div className="process-grid" style={{ marginTop: '1.75rem' }}>
          <article className="process-card">
            <span className="process-num">2017</span>
            <h3>Heritage Roots</h3>
            <p>Founded with a single mission: bringing hand-graded dry fruits directly from orchard valleys to family tables without middleman storage delays.</p>
          </article>
          <article className="process-card">
            <span className="process-num">100%</span>
            <h3>Clean Label Promise</h3>
            <p>No refined sugars, no palm oil, no artificial flavors—just pure nuts, seeds, and sun-cured fruits.</p>
          </article>
          <article className="process-card">
            <span className="process-num">18,400+</span>
            <h3>Households Served</h3>
            <p>Trusted across India for everyday nutrition, keto snacking, and plastic-free festive gifting.</p>
          </article>
        </div>

        <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <Link to="/core-values" className="btn btn-outline-dark">&larr; Explore Core Values</Link>
          <Link to="/dry-fruits" className="btn btn-primary">Explore Dry Fruits</Link>
        </div>
      </div>
    </section>
  );
}
