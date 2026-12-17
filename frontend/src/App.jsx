import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { StoreProvider } from '../sections/shared/StoreContext.jsx';
import HomePage from '../pages/HomePage.jsx';
import ShopPage from '../pages/ShopPage.jsx';
import GiftingPage from '../pages/GiftingPage.jsx';
import CoreValuesPage from '../pages/CoreValuesPage.jsx';
import VisionMissionPage from '../pages/VisionMissionPage.jsx';
import IntroductionPage from '../pages/IntroductionPage.jsx';
import OrdersPage from '../pages/OrdersPage.jsx';
import BlogPage from '../pages/BlogPage.jsx';
import CareerPage from '../pages/CareerPage.jsx';
import ContactUsPage from '../pages/ContactUsPage.jsx';
import ShippingPolicyPage from '../pages/ShippingPolicyPage.jsx';
import PrivacyPolicyPage from '../pages/PrivacyPolicyPage.jsx';
import TermsPage from '../pages/TermsPage.jsx';
import RefundReturnsPage from '../pages/RefundReturnsPage.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/dry-fruits"
            element={
              <ShopPage
                kicker="Single-Origin Orchards"
                title="Premium Dry Fruits & Nuts"
                defaultCategory="Nuts"
                activeNav="dry-fruits"
              />
            }
          />
          <Route
            path="/seeds"
            element={
              <ShopPage
                kicker="Organic Pantry Staples"
                title="Superfood Seeds"
                defaultCategory="Seeds"
                activeNav="seeds"
              />
            }
          />
          <Route
            path="/dried-fruits"
            element={
              <ShopPage
                kicker="No Added Sugar"
                title="Sun-Cured Dried Fruits"
                defaultCategory="Dried Fruits"
                activeNav="shop"
              />
            }
          />
          <Route
            path="/mixes"
            element={
              <ShopPage
                kicker="Nutritionist Formulated"
                title="Mixes & Combos"
                defaultCategory="Mixes & Combos"
                activeNav="shop"
              />
            }
          />
          <Route path="/gifting" element={<GiftingPage />} />
          <Route path="/introduction" element={<IntroductionPage />} />
          <Route path="/core-values" element={<CoreValuesPage />} />
          <Route path="/vision-mission" element={<VisionMissionPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/career" element={<CareerPage />} />
          <Route path="/contact-us" element={<ContactUsPage />} />
          <Route path="/shipping-policy" element={<ShippingPolicyPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms-and-conditions" element={<TermsPage />} />
          <Route path="/refund-returns-policy" element={<RefundReturnsPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders.html" element={<OrdersPage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </BrowserRouter>
    </StoreProvider>
  );
}
