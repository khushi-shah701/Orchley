import React from 'react';
import Layout from '../sections/shared/Layout.jsx';
import ContactUsSection from '../sections/contact-us/ContactUsSection.jsx';

export default function ContactUsPage() {
  return (
    <Layout activeNav="contact-us">
      <section className="page-banner">
        <div className="container">
          <span className="section-kicker">Customer Care</span>
          <h1>Contact Us</h1>
        </div>
      </section>
      <main>
        <ContactUsSection />
      </main>
    </Layout>
  );
}
