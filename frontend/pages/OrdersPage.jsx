import React from 'react';
import Layout from '../sections/shared/Layout.jsx';
import OrdersSection from '../sections/orders/OrdersSection.jsx';

export default function OrdersPage() {
  return (
    <Layout activeNav="orders">
      <section className="page-banner">
        <div className="container">
          <span className="section-kicker">Seller Portal</span>
          <h1>Customer Orders Dashboard</h1>
        </div>
      </section>
      <main>
        <OrdersSection />
      </main>
    </Layout>
  );
}
