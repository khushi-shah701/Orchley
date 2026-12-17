import React, { useState } from 'react';
import { useStore } from '../shared/StoreContext.jsx';

export default function ContactUsSection() {
  const { apiFetch, showToast } = useStore();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'Order & Delivery Support',
    message: ''
  });
  const [statusMsg, setStatusMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify(form)
      });
      setStatusMsg(res.message);
      setForm({ name: '', email: '', phone: '', subject: 'Order & Delivery Support', message: '' });
      showToast('Message sent to Orchley Support');
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <section className="section info-page-section">
      <div className="container">
        <div className="info-split-grid">
          <div>
            <span className="section-kicker">We&rsquo;re Here to Help</span>
            <h2>Get in Touch With Orchley</h2>
            <p style={{ color: 'var(--muted)', marginBottom: '1.5rem' }}>
              Have a question about an order, harvest batch details, or corporate &amp; festive gifting? Write to us and our team will respond promptly.
            </p>
            <div className="contact-info-list">
              <div className="contact-info-card">
                <strong>Customer Care Email</strong>
                <span>care@orchleyharvest.in</span>
              </div>
              <div className="contact-info-card">
                <strong>Support Hours</strong>
                <span>Monday &ndash; Saturday &bull; 9:30 AM &ndash; 7:00 PM IST</span>
              </div>
              <div className="contact-info-card">
                <strong>Fulfillment &amp; Grading Hub</strong>
                <span>Orchley Harvest Foods, Pune &amp; Navi Mumbai, Maharashtra, India</span>
              </div>
            </div>
          </div>

          <div className="info-form-card">
            <h3>Send Us a Message</h3>
            <form className="checkout-form" onSubmit={handleSubmit}>
              <div className="form-row-2">
                <input type="text" placeholder="Your Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                <input type="tel" placeholder="Mobile Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <input type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              <select value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
                <option value="Order & Delivery Support">Order &amp; Delivery Support</option>
                <option value="Corporate & Festive Gifting">Corporate &amp; Festive Gifting</option>
                <option value="Wholesale / Bulk Inquiry">Wholesale / Bulk Inquiry</option>
                <option value="Product Quality Feedback">Product Quality Feedback</option>
              </select>
              <textarea rows="4" placeholder="How can we help you today?" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required />
              <button type="submit" className="btn btn-primary btn-full">Send Message</button>
            </form>
            {statusMsg && (
              <p style={{ marginTop: '0.85rem', color: 'var(--success)', fontWeight: 600, fontSize: '0.88rem' }}>
                {statusMsg}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
