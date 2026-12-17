import React from 'react';
import { Link } from 'react-router-dom';

const POLICY_DOCS = {
  shipping: {
    updated: 'Effective 2026',
    blocks: [
      {
        heading: '1. Dispatch & Processing Time',
        text: 'All confirmed Orchley orders are freshly graded, sealed in nitrogen-flushed pouches, and dispatched within 24–48 business hours (Monday through Saturday, excluding public holidays).'
      },
      {
        heading: '2. Shipping Charges',
        text: 'We offer FREE Express Delivery across India on all orders of ₹999 or above. Orders below ₹999 carry a flat ₹69 shipping fee clearly shown in your Harvest Bag prior to payment.'
      },
      {
        heading: '3. Estimated Delivery Timelines',
        text: 'Metro cities typically receive deliveries within 2–3 business days after dispatch; rest-of-India PIN codes generally deliver within 3–6 business days depending on courier coverage.'
      },
      {
        heading: '4. Tracking Your Shipment',
        text: 'You can check live fulfillment status anytime using the Track Delivery button in the top bar or footer with your order ID (e.g. ORC-2026-XXXX).'
      }
    ]
  },
  privacy: {
    updated: 'Effective 2026',
    blocks: [
      {
        heading: '1. Information We Collect',
        text: 'When you place an order, subscribe to the Harvest Club, or submit a contact inquiry, we collect your name, email address, phone number, and delivery address strictly to fulfill and support your order.'
      },
      {
        heading: '2. Payment Privacy',
        text: 'Orchley never stores raw credit/debit card numbers or CVV codes. Only your selected payment method, transaction reference ID, and (for cards) masked last 4 digits are recorded for receipt verification.'
      },
      {
        heading: '3. How We Use Your Data',
        text: 'Your details are used to confirm orders, arrange doorstep delivery, respond to customer inquiries, and send harvest updates if you opt into our newsletter. We never sell or rent customer information.'
      },
      {
        heading: '4. Contact for Privacy Requests',
        text: 'To update or delete your stored contact information, email care@orchleyharvest.in with your order or registered email address.'
      }
    ]
  },
  terms: {
    updated: 'Effective 2026',
    blocks: [
      {
        heading: '1. Natural Harvest Variations',
        text: 'Orchley dry fruits and seeds are natural agricultural products harvested without artificial bleaching or polishing. Slight natural variations in kernel size, shade, or seasonal texture reflect authentic purity.'
      },
      {
        heading: '2. Pricing & Order Acceptance',
        text: 'All prices are listed in Indian Rupees (INR). Orders are confirmed subject to available pack stock; if an item is unexpectedly unavailable, our team will promptly notify you for an alternative or full refund.'
      },
      {
        heading: '3. Permitted Website Use',
        text: 'All product photography, descriptions, and ORCHLEY™ brand marks on this website are the intellectual property of Orchley and may not be reproduced commercially without written permission.'
      },
      {
        heading: '4. Governing Law',
        text: 'These terms are governed by the laws of India, and any disputes shall be subject to the jurisdiction of courts in Maharashtra, India.'
      }
    ]
  },
  refunds: {
    updated: 'Effective 2026',
    blocks: [
      {
        heading: '1. Perishable Food Hygiene Policy',
        text: 'Because dry fruits and seeds are consumable food items, opened pouches cannot be resold or returned once unsealed unless the product arrived damaged, defective, or incorrect.'
      },
      {
        heading: '2. Eligible Replacements & Refunds (Within 7 Days)',
        text: 'If you receive a damaged outer seal, leaked jar, stale batch, or wrong item, please email care@orchleyharvest.in within 7 days of delivery with your Order ID and a clear photo of the pack.'
      },
      {
        heading: '3. Order Cancellations',
        text: 'Orders can be cancelled before dispatch by contacting care@orchleyharvest.in with your ORC-2026-XXXX reference number.'
      },
      {
        heading: '4. Refund Processing Timeline',
        text: 'Approved refunds are credited back to your original UPI account or payment card within 5–7 business days.'
      }
    ]
  }
};

export default function PolicySection({ type = 'shipping' }) {
  const doc = POLICY_DOCS[type] || POLICY_DOCS.shipping;

  return (
    <section className="section info-page-section">
      <div className="container">
        <div className="policy-card">
          <p className="policy-updated">{doc.updated}</p>
          <div className="policy-blocks">
            {doc.blocks.map((b) => (
              <article key={b.heading} className="policy-block">
                <h3>{b.heading}</h3>
                <p>{b.text}</p>
              </article>
            ))}
          </div>
          <div className="policy-footer-cta">
            <Link to="/contact-us" className="btn btn-primary btn-sm">Contact Support</Link>
            <Link to="/dry-fruits" className="btn btn-outline-dark btn-sm">Browse Products</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
