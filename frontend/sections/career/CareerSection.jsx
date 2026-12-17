import React, { useState } from 'react';
import { useStore } from '../shared/StoreContext.jsx';

const OPEN_ROLES = [
  {
    id: 'qa-exec',
    team: 'Quality & Grading',
    location: 'Mumbai / Navi Mumbai',
    type: 'Full-Time',
    title: 'Quality Assurance & Lab Grading Specialist',
    desc: 'Oversee incoming single-origin nut & seed lot inspection, moisture screening, and NABL compliance documentation.'
  },
  {
    id: 'ops-coord',
    team: 'Fulfillment & Supply Chain',
    location: 'Pune Dispatch Hub',
    type: 'Full-Time',
    title: 'E-Commerce Dispatch & Inventory Coordinator',
    desc: 'Coordinate 48-hour small-batch packing schedules, nitrogen-seal quality checks, and pan-India courier dispatch.'
  },
  {
    id: 'gifting-exec',
    team: 'Corporate & Festive Gifting',
    location: 'Hybrid — India',
    type: 'Full-Time',
    title: 'Corporate Gifting & Client Partnerships Lead',
    desc: 'Partner with businesses and wedding planners on bespoke glass-jar Orchley festive hampers.'
  }
];

export default function CareerSection() {
  const { apiFetch, showToast } = useStore();
  const [selectedRole, setSelectedRole] = useState(OPEN_ROLES[0].title);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleApply = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          name,
          email,
          subject: `Career Application: ${selectedRole}`,
          message: note
        })
      });
      setSubmitted(true);
      setName('');
      setEmail('');
      setNote('');
      showToast('Application received! Our team will reach out soon.');
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <section className="section info-page-section">
      <div className="container">
        <div className="info-split-grid">
          <div>
            <span className="section-kicker">Grow With Orchley</span>
            <h2>Build Honest Food Craft Since 2017</h2>
            <p style={{ color: 'var(--muted)', marginBottom: '1.5rem' }}>
              We&rsquo;re a lean, quality-obsessed team passionate about clean sourcing, small-batch roasting, and thoughtful customer experiences. Explore current openings below.
            </p>
            <div className="career-roles-list">
              {OPEN_ROLES.map((role) => (
                <article
                  key={role.id}
                  className={`career-role-card ${selectedRole === role.title ? 'active' : ''}`}
                  onClick={() => setSelectedRole(role.title)}
                >
                  <div className="career-role-meta">
                    <span>{role.team}</span>
                    <span>{role.location} &bull; {role.type}</span>
                  </div>
                  <h3>{role.title}</h3>
                  <p>{role.desc}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="info-form-card">
            <h3>Apply Now</h3>
            <p className="modal-sub">Applying for: <strong>{selectedRole}</strong></p>
            {submitted ? (
              <div className="receipt-box">
                <strong>Application Submitted</strong>
                <p style={{ margin: 0 }}>Thank you for applying to Orchley. Our hiring team reviews applications every week.</p>
              </div>
            ) : (
              <form className="checkout-form" onSubmit={handleApply}>
                <input type="text" placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
                <input type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} required />
                <select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)}>
                  {OPEN_ROLES.map((r) => (
                    <option key={r.id} value={r.title}>{r.title}</option>
                  ))}
                </select>
                <textarea rows="4" placeholder="Tell us briefly about your experience or share a portfolio/LinkedIn link..." value={note} onChange={(e) => setNote(e.target.value)} required />
                <button type="submit" className="btn btn-primary btn-full">Submit Application</button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
