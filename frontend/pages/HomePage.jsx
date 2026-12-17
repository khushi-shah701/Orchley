import React from 'react';
import Layout from '../sections/shared/Layout.jsx';
import HomeSection from '../sections/home/HomeSection.jsx';

export default function HomePage() {
  return (
    <Layout activeNav="home">
      <HomeSection />
    </Layout>
  );
}
