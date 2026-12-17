import React from 'react';
import Layout from '../sections/shared/Layout.jsx';
import CareerSection from '../sections/career/CareerSection.jsx';

export default function CareerPage() {
  return (
    <Layout activeNav="career">
      <section className="page-banner">
        <div className="container">
          <span className="section-kicker">Careers</span>
          <h1>Join the Orchley Team</h1>
        </div>
      </section>
      <main>
        <CareerSection />
      </main>
    </Layout>
  );
}
