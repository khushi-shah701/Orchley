import React from 'react';
import Layout from '../sections/shared/Layout.jsx';
import BlogSection from '../sections/blog/BlogSection.jsx';

export default function BlogPage() {
  return (
    <Layout activeNav="blog">
      <section className="page-banner">
        <div className="container">
          <span className="section-kicker">Orchley Journal</span>
          <h1>Harvest Stories &amp; Nutrition Blog</h1>
        </div>
      </section>
      <main>
        <BlogSection />
      </main>
    </Layout>
  );
}
