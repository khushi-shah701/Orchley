import React from 'react';
import Layout from '../sections/shared/Layout.jsx';
import PolicySection from '../sections/policies/PolicySection.jsx';

export default function TermsPage() {
  return (
    <Layout>
      <section className="page-banner">
        <div className="container">
          <span className="section-kicker">Quick Links &bull; Legal</span>
          <h1>Terms &amp; Conditions</h1>
        </div>
      </section>
      <main>
        <PolicySection type="terms" />
      </main>
    </Layout>
  );
}
