import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const ARTICLES = [
  {
    id: 'soaked-almonds',
    tag: 'Daily Nutrition',
    readTime: '3 min read',
    title: 'Why Soaking California Almonds Overnight Unlocks Better Digestion',
    summary: 'Peeling soaked Nonpareil almonds softens phytic acid and releases natural Vitamin E for gentle morning absorption.',
    body: 'Soaking 6–8 raw California Nonpareil almonds in clean water overnight hydrates the kernel and softens the outer tannin-rich brown skin. In traditional Indian households, peeling the skin first thing in the morning makes protein, magnesium, and Vitamin E easier to digest alongside warm water or breakfast bowls.',
    image: '/images/almonds.jpg'
  },
  {
    id: 'five-seed-morning',
    tag: 'Superfood Seeds',
    readTime: '4 min read',
    title: '5-Seed Morning Habits: Balancing Pumpkin, Chia & Flax Daily',
    summary: 'How a single tablespoon of raw or dry-roasted seeds supports zinc, plant omega-3s, and steady afternoon energy.',
    body: 'Pairing emerald pumpkin seeds (pepitas) with hydrated black chia and golden flax gives your body plant-based zinc, iron, and soluble fiber without refined sugar spikes. Sprinkle one tablespoon over curd, overnight oats, or roasted vegetable salads for clean crunch.',
    image: '/images/chia-pumpkin.jpg'
  },
  {
    id: 'oil-free-roast',
    tag: 'Craft & Sourcing',
    readTime: '3 min read',
    title: 'Inside Our 48-Hour Small-Batch Air Roasting Process',
    summary: 'Why Orchley refuses palm oil glazing and sulfur bleaching across every cashew, walnut, and pistachio lot.',
    body: 'Conventional bulk nuts are often fried in cheap vegetable oils or glazed to look shiny on shelves. Since 2017, Orchley has hot-air toasted cashews and pistachios in small temperature-controlled batches—locking crisp texture inside nitrogen-flushed pouches within 48 hours.',
    image: '/images/cashews.jpg'
  }
];

export default function BlogSection() {
  const [expandedId, setExpandedId] = useState(ARTICLES[0].id);

  return (
    <section className="section info-page-section">
      <div className="container">
        <div className="blog-grid">
          {ARTICLES.map((post) => {
            const isOpen = expandedId === post.id;
            return (
              <article key={post.id} className="blog-card">
                <div className="blog-card-media">
                  <img src={post.image} alt={post.title} loading="lazy" />
                </div>
                <div className="blog-card-body">
                  <div className="blog-meta">
                    <span className="section-kicker" style={{ marginBottom: 0 }}>{post.tag}</span>
                    <span>{post.readTime}</span>
                  </div>
                  <h3>{post.title}</h3>
                  <p>{post.summary}</p>
                  {isOpen && <p className="blog-full-copy">{post.body}</p>}
                  <button
                    type="button"
                    className="btn btn-outline-dark btn-sm"
                    onClick={() => setExpandedId(isOpen ? null : post.id)}
                  >
                    {isOpen ? 'Show Less' : 'Read Article'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div style={{ marginTop: '2.25rem', textAlign: 'center' }}>
          <Link to="/dry-fruits" className="btn btn-primary">Explore Fresh Harvest Packs</Link>
        </div>
      </div>
    </section>
  );
}
