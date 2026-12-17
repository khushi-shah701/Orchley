import React from 'react';
import { Link } from 'react-router-dom';

export default function CoreValuesSection() {
  return (
    <section className="section story-section">
      <div className="container">
        <div className="process-grid">
          <article className="process-card">
            <span className="process-num">01</span>
            <h3>Single-Origin Grading</h3>
            <p>We partner directly with heritage growers in Kashmir, Konkan, Rajasthan, and California&rsquo;s Central Valley—rejecting mixed-crop bulk lots.</p>
          </article>
          <article className="process-card">
            <span className="process-num">02</span>
            <h3>Zero-Oil Slow Roasting</h3>
            <p>Our nuts and 5-seed blends are gently hot-air toasted in small batches without palm oil, keeping natural enzymes and crispness intact.</p>
          </article>
          <article className="process-card">
            <span className="process-num">03</span>
            <h3>48-Hour Freshness Seal</h3>
            <p>Every pack is lab-screened for moisture and aflatoxins, then sealed in nitrogen-flushed food-grade pouches with a batch harvest date.</p>
          </article>
        </div>

        <div className="about-pillars">
          <article className="about-pillar-card">
            <span className="section-kicker">Pillar 01</span>
            <h3>Uncompromised Purity</h3>
            <p>Zero artificial glazing, mineral oil, or sulfur bleaching—only honest, single-origin crops tested in NABL-accredited laboratories.</p>
          </article>
          <article className="about-pillar-card">
            <span className="section-kicker">Pillar 02</span>
            <h3>Farmer-First Partnerships</h3>
            <p>Fair harvest pricing and long-term commitments with farming cooperatives across Kashmir, Konkan, and Rajasthan.</p>
          </article>
          <article className="about-pillar-card">
            <span className="section-kicker">Pillar 03</span>
            <h3>Transparent Nutrition</h3>
            <p>Every pouch carries its harvest origin, batch grading details, and verified per-100g macro nutrition profile.</p>
          </article>
          <article className="about-pillar-card">
            <span className="section-kicker">Pillar 04</span>
            <h3>Mindful Packaging</h3>
            <p>Reusable apothecary glass jars for gifting and high-barrier resealable pouches that eliminate unnecessary single-use fillers.</p>
          </article>
        </div>

        <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <Link to="/vision-mission" className="btn btn-outline-dark">Read Vision &amp; Mission &rarr;</Link>
          <Link to="/dry-fruits" className="btn btn-primary">Explore Dry Fruits</Link>
        </div>
      </div>
    </section>
  );
}
