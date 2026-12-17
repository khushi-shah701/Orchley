import React from 'react';
import Layout from '../sections/shared/Layout.jsx';
import VisionMissionSection from '../sections/vision-mission/VisionMissionSection.jsx';

export default function VisionMissionPage() {
  return (
    <Layout activeNav="about">
      <section className="page-banner">
        <div className="container">
          <span className="section-kicker">About Us</span>
          <h1>Our Vision &amp; Mission</h1>
        </div>
      </section>
      <main>
        <VisionMissionSection />
      </main>
    </Layout>
  );
}
