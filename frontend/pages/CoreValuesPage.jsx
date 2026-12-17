import React from 'react';
import Layout from '../sections/shared/Layout.jsx';
import CoreValuesSection from '../sections/core-values/CoreValuesSection.jsx';

export default function CoreValuesPage() {
  return (
    <Layout activeNav="about">
      <section className="page-banner">
        <div className="container">
          <span className="section-kicker">About Us</span>
          <h1>Our Core Values &amp; Orchley Standard</h1>
        </div>
      </section>
      <main>
        <CoreValuesSection />
      </main>
    </Layout>
  );
}
