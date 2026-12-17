import React from 'react';
import Layout from '../sections/shared/Layout.jsx';
import IntroductionSection from '../sections/introduction/IntroductionSection.jsx';

export default function IntroductionPage() {
  return (
    <Layout activeNav="about">
      <section className="page-banner">
        <div className="container">
          <span className="section-kicker">About Us</span>
          <h1>Introducing Orchley</h1>
        </div>
      </section>
      <main>
        <IntroductionSection />
      </main>
    </Layout>
  );
}
