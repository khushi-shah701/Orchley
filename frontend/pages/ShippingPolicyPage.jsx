import React from 'react';
import Layout from '../sections/shared/Layout.jsx';
import PolicySection from '../sections/policies/PolicySection.jsx';

export default function ShippingPolicyPage() {
  return (
    <Layout>
      <section className="page-banner">
        <div className="container">
          <span className="section-kicker">Quick Links &bull; Policy</span>
          <h1>Shipping Policy</h1>
        </div>
      </section>
      <main>
        <PolicySection type="shipping" />
      </main>
    </Layout>
  );
}
