import React from 'react';
import Layout from '../sections/shared/Layout.jsx';
import PolicySection from '../sections/policies/PolicySection.jsx';

export default function RefundReturnsPage() {
  return (
    <Layout>
      <section className="page-banner">
        <div className="container">
          <span className="section-kicker">Quick Links &bull; Policy</span>
          <h1>Refund &amp; Returns Policy</h1>
        </div>
      </section>
      <main>
        <PolicySection type="refunds" />
      </main>
    </Layout>
  );
}
