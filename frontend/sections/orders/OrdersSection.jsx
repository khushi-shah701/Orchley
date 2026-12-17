import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { formatINR, useStore } from '../shared/StoreContext.jsx';

const ORDER_STATUSES = ['Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];

export default function OrdersSection() {
  const { apiFetch, showToast } = useStore();
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState({ totalOrders: 0, totalRevenue: 0, paidOrders: 0 });
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  const loadOrders = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== 'All') params.set('status', statusFilter);
    if (search.trim()) params.set('search', search.trim());
    try {
      const data = await apiFetch(`/api/orders?${params.toString()}`);
      setOrders(data.orders || []);
      setSummary(data.summary || { totalOrders: 0, totalRevenue: 0, paidOrders: 0 });
    } catch {
      setOrders([]);
    }
  }, [apiFetch, statusFilter, search]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleStatusChange = async (orderNumber, nextStatus) => {
    try {
      await apiFetch(`/api/orders/${encodeURIComponent(orderNumber)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus })
      });
      setOrders((prev) => prev.map((o) => (o.orderNumber === orderNumber ? { ...o, status: nextStatus } : o)));
      showToast(`Updated ${orderNumber} to ${nextStatus}`);
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <div className="container orders-main">
      <div className="orders-top">
        <div>
          <span className="section-kicker">SQLite Live View (data/orchley.sqlite)</span>
          <h2>Customer Orders</h2>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem' }}>
          <Link to="/" className="btn btn-outline-dark btn-sm">&larr; Home</Link>
          <button type="button" className="btn btn-primary btn-sm" onClick={loadOrders}>Refresh Orders</button>
        </div>
      </div>

      <div className="stats-row">
        <div className="stat-card"><span>Total Orders</span><strong>{summary.totalOrders}</strong></div>
        <div className="stat-card"><span>Total Revenue</span><strong>{formatINR(summary.totalRevenue)}</strong></div>
        <div className="stat-card"><span>Prepaid Orders</span><strong>{summary.paidOrders}</strong></div>
      </div>

      <div className="orders-filters">
        <input
          type="search"
          placeholder="Search Order ID, customer name, phone, city..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="orders-list">
        {orders.length === 0 ? (
          <div className="order-card">
            <p style={{ margin: 0, color: 'var(--muted)' }}>
              No customer orders found yet. Place a test order on the storefront to see it appear here instantly.
            </p>
          </div>
        ) : (
          orders.map((o) => (
            <article className="order-card" key={o.orderNumber}>
              <div className="order-card-head">
                <div>
                  <strong style={{ fontSize: '1.05rem', color: 'var(--forest-deep)' }}>{o.orderNumber}</strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--muted)', marginLeft: '0.6rem' }}>
                    {new Date(o.createdAt).toLocaleString('en-IN')}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <span className={`pay-pill ${o.paymentStatus === 'Paid' ? '' : 'cod'}`}>
                    {o.paymentMethod} &bull; {o.paymentStatus}
                  </span>
                  <select
                    className="status-select"
                    value={o.status}
                    onChange={(e) => handleStatusChange(o.orderNumber, e.target.value)}
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="order-card-grid">
                <div>
                  <h4>Customer &amp; Shipping</h4>
                  <div><strong>{o.customerName}</strong></div>
                  <div>{o.customerPhone} &bull; {o.customerEmail}</div>
                  <div style={{ color: 'var(--muted)', marginTop: '0.2rem' }}>
                    {o.shippingAddress}, {o.city} - {o.pincode}
                  </div>
                </div>
                <div>
                  <h4>Items Ordered</h4>
                  <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
                    {o.items.map((i, idx) => (
                      <li key={idx}>
                        {i.name} ({i.weightLabel}) &times; {i.quantity} &mdash; {formatINR(i.lineTotal)}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4>Payment &amp; Total</h4>
                  <div>Total: <strong>{formatINR(o.total)}</strong></div>
                  {o.transactionId && (
                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: '0.25rem' }}>
                      Txn: <code>{o.transactionId}</code>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
