import React, { useEffect, useRef, useState } from 'react';

function AnimatedCounter({ target, suffix = '', duration = 1400 }) {
  const [value, setValue] = useState(0);
  const elRef = useRef(null);

  useEffect(() => {
    const node = elRef.current;
    if (!node) return undefined;

    let rafId = null;
    let started = false;

    const runAnimation = () => {
      if (started) return;
      started = true;
      let startTime = null;

      const step = (now) => {
        if (startTime === null) startTime = now;
        const progress = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        setValue(Math.round(eased * target));
        if (progress < 1) {
          rafId = requestAnimationFrame(step);
        }
      };

      rafId = requestAnimationFrame(step);
    };

    if (typeof IntersectionObserver === 'undefined') {
      runAnimation();
      return () => { if (rafId) cancelAnimationFrame(rafId); };
    }

    const rect = node.getBoundingClientRect();
    if (rect.top <= window.innerHeight && rect.bottom >= 0) {
      runAnimation();
      return () => { if (rafId) cancelAnimationFrame(rafId); };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          runAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0 }
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [target, duration]);

  return (
    <strong ref={elRef}>
      {value.toLocaleString('en-IN')}
      {suffix}
    </strong>
  );
}

export default function IntroductionSection() {
  return (
    <section className="section intro-about-section">
      <div className="container">
        <div className="about-split-grid">
          <div className="about-visual-frame">
            <img
              src="/images/hero-harvest.jpg"
              alt="Orchley handpicked dry fruits and superfood seeds"
            />
          </div>

          <div className="about-story-copy">
            <h2>~ Why Choose Us? ~</h2>
            <p>
              Orchley Dry Fruits &amp; Seeds began its journey in <strong>2017</strong> with a simple idea: to make
              quality dry fruits and seeds a part of everyday living. Over the years, we have continued to bring
              carefully selected products to households across India, making it easier to enjoy natural goodness every
              day.
            </p>
            <p>
              At Orchley, we believe in keeping things simple and natural. Our products are selected with care, without
              artificial polishing or oil glazing. From the valleys of Kashmir to the farms of Rajasthan, Konkan, and
              California, we bring together quality dry fruits and seeds that you can enjoy with confidence.
            </p>
          </div>
        </div>

        <div className="about-stats-strip" aria-label="Brand Highlights">
          <div className="about-stat-item">
            <span className="about-stat-icon" aria-hidden="true">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </span>
            <div className="about-stat-text">
              <AnimatedCounter target={1000} suffix="+" duration={1500} />
              <span>Satisfied Clients</span>
            </div>
          </div>

          <div className="about-stat-divider" aria-hidden="true" />

          <div className="about-stat-item">
            <span className="about-stat-icon" aria-hidden="true">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                <polyline points="3.29 7 12 12 20.71 7" />
                <line x1="12" y1="22" x2="12" y2="12" />
              </svg>
            </span>
            <div className="about-stat-text">
              <AnimatedCounter target={20} suffix="+" duration={1200} />
              <span>Active Products</span>
            </div>
          </div>

          <div className="about-stat-divider" aria-hidden="true" />

          <div className="about-stat-item">
            <span className="about-stat-icon" aria-hidden="true">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
              </svg>
            </span>
            <div className="about-stat-text">
              <AnimatedCounter target={100} suffix="%" duration={1300} />
              <span>Pure &amp; Natural</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
