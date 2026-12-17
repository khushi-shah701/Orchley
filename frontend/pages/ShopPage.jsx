import React from 'react';
import Layout from '../sections/shared/Layout.jsx';
import ShopSection from '../sections/shop/ShopSection.jsx';

export default function ShopPage({
  kicker = 'Single-Origin Orchards',
  title = 'Premium Dry Fruits & Nuts',
  defaultCategory = 'Nuts',
  activeNav = 'dry-fruits'
}) {
  return (
    <Layout activeNav={activeNav}>
      <section className="page-banner">
        <div className="container">
          <span className="section-kicker">{kicker}</span>
          <h1>{title}</h1>
        </div>
      </section>
      <main>
        <ShopSection key={defaultCategory} defaultCategory={defaultCategory} />
      </main>
    </Layout>
  );
}
