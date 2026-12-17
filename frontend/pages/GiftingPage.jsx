import React from 'react';
import Layout from '../sections/shared/Layout.jsx';
import GiftingSection from '../sections/gifting/GiftingSection.jsx';

export default function GiftingPage() {
  return (
    <Layout activeNav="gifting">
      <section className="page-banner">
        <div className="container">
          <span className="section-kicker">Weddings &amp; Celebrations</span>
          <h1>Festive &amp; Corporate Gift Hampers</h1>
        </div>
      </section>
      <main>
        <GiftingSection />
      </main>
    </Layout>
  );
}
