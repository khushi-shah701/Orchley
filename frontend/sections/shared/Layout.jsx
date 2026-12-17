import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { formatINR, useStore } from './StoreContext.jsx';

function generateUpiQrCells(seedText) {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const size = 15;
  const cells = [];
  const isFinder = (r, c) =>
    (r < 4 && c < 4) || (r < 4 && c >= size - 4) || (r >= size - 4 && c < 4);
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      let dark = false;
      if (isFinder(r, c)) {
        const lr = r < 4 ? r : r - (size - 4);
        const lc = c < 4 ? c : c - (size - 4);
        dark = lr === 0 || lr === 3 || lc === 0 || lc === 3 || (lr >= 1 && lr <= 2 && lc >= 1 && lc <= 2);
      } else {
        const bit = ((hash >>> ((r * size + c) % 24)) ^ (r * 7 + c * 13)) & 1;
        dark = bit === 1;
      }
      if (dark) cells.push({ r, c });
    }
  }
  return { size, cells };
}

function CartDrawer() {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    updateCartQty,
    removeCartItem,
    setIsCheckoutOpen
  } = useStore();

  const progressPct = cart.amountForFreeShipping > 0
    ? Math.min(100, Math.round(((cart.freeShippingThreshold - cart.amountForFreeShipping) / cart.freeShippingThreshold) * 100))
    : 100;

  return (
    <>
      <div className="drawer-backdrop" hidden={!isCartOpen} onClick={() => setIsCartOpen(false)} />
      <aside className="cart-drawer" aria-label="Shopping Cart" hidden={!isCartOpen}>
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <img src="/images/orchley-o-mark.png" alt="" className="drawer-brand-icon" />
            <div>
              <h3>Your Harvest Bag</h3>
              <p>{cart.itemCount} {cart.itemCount === 1 ? 'pack' : 'packs'} selected</p>
            </div>
          </div>
          <button type="button" className="icon-close" onClick={() => setIsCartOpen(false)} aria-label="Close cart">&times;</button>
        </div>

        <div className="shipping-progress">
          {cart.subtotal === 0 ? (
            <>Free express delivery on orders above <strong>{formatINR(cart.freeShippingThreshold)}</strong></>
          ) : cart.amountForFreeShipping > 0 ? (
            <>
              Add <strong>{formatINR(cart.amountForFreeShipping)}</strong> more to unlock <strong>FREE Delivery</strong>
              <div className="progress-track"><div className="progress-fill" style={{ width: `${progressPct}%` }} /></div>
            </>
          ) : (
            <>
              <strong>Congrats!</strong> You&rsquo;ve unlocked <strong>FREE Express Delivery</strong>
              <div className="progress-track"><div className="progress-fill" style={{ width: '100%' }} /></div>
            </>
          )}
        </div>

        <div className="drawer-body">
          {cart.items.length === 0 ? (
            <div className="empty-state">
              <p>Your Harvest Bag is empty.</p>
              <p>Add almonds, cashews, or superfood seeds to begin.</p>
            </div>
          ) : (
            cart.items.map((item) => (
              <div className="cart-item" key={item.itemId}>
                <img src={item.imageUrl} alt={item.name} />
                <div>
                  <p className="cart-item-title">{item.name}</p>
                  <p className="cart-item-meta">{item.weightLabel} &bull; {formatINR(item.price)} each</p>
                  <div className="cart-item-controls">
                    <div className="qty-stepper">
                      <button type="button" onClick={() => updateCartQty(item.itemId, item.quantity - 1)} aria-label="Decrease quantity">&minus;</button>
                      <span>{item.quantity}</span>
                      <button type="button" onClick={() => updateCartQty(item.itemId, item.quantity + 1)} aria-label="Increase quantity">+</button>
                    </div>
                    <strong>{formatINR(item.lineTotal)}</strong>
                    <button type="button" className="remove-item-btn" onClick={() => removeCartItem(item.itemId)}>Remove</button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.items.length > 0 && (
          <div className="drawer-footer">
            <div className="cart-totals">
              <div className="total-line"><span>Subtotal</span><span>{formatINR(cart.subtotal)}</span></div>
              <div className="total-line"><span>Shipping</span><span>{cart.shipping === 0 ? 'FREE' : formatINR(cart.shipping)}</span></div>
              <div className="total-line grand"><span>Total Payable</span><span>{formatINR(cart.total)}</span></div>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={() => {
                setIsCartOpen(false);
                setIsCheckoutOpen(true);
              }}
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </aside>
    </>
  );
}

function ProductQuickViewModal() {
  const {
    apiFetch,
    quickViewProductId,
    setQuickViewProductId,
    getSelectedVariant,
    selectVariant,
    addToCart,
    showToast,
    notifyOrderCompleted
  } = useStore();

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [revName, setRevName] = useState('');
  const [revCity, setRevCity] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');

  useEffect(() => {
    if (!quickViewProductId) {
      setDetails(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError('');
    apiFetch(`/api/products/${quickViewProductId}`)
      .then((data) => {
        if (!cancelled) setDetails(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [quickViewProductId, apiFetch]);

  if (!quickViewProductId) return null;

  const product = details?.product;
  const reviews = details?.reviews || [];
  const activeVariant = product ? getSelectedVariant(product) : null;

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          authorName: revName,
          city: revCity,
          rating: Number(revRating),
          comment: revComment
        })
      });
      setDetails((prev) => ({
        product: { ...prev.product, rating: res.rating, reviewCount: res.reviewCount },
        reviews: res.reviews
      }));
      setRevName('');
      setRevCity('');
      setRevComment('');
      notifyOrderCompleted();
      showToast('Thank you! Your review has been published.');
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) setQuickViewProductId(null);
      }}
    >
      <div className="modal-dialog modal-lg" role="dialog" aria-modal="true" aria-labelledby="modalProductName">
        <button type="button" className="icon-close modal-close" onClick={() => setQuickViewProductId(null)} aria-label="Close product details">&times;</button>
        {loading && <p>Loading harvest details...</p>}
        {error && <p>{error}</p>}
        {product && activeVariant && (
          <>
            <div className="qv-grid">
              <div>
                <img className="qv-img" src={product.imageUrl} alt={product.name} />
              </div>
              <div>
                <span className="section-kicker">{product.category} &bull; {product.origin}</span>
                <h2 id="modalProductName">{product.name}</h2>
                <p className="modal-sub">{product.subtitle}</p>
                <p style={{ fontSize: '0.9rem', color: 'var(--ink)', margin: '0.85rem 0' }}>{product.description}</p>

                <div className="dietary-pills" style={{ marginBottom: '0.85rem' }}>
                  {product.healthBenefits.map((b) => (
                    <span key={b} className="pill">{b}</span>
                  ))}
                </div>

                <div className="nutrition-grid">
                  {Object.entries(product.nutritionPer100g || {}).map(([k, v]) => (
                    <div key={k} className="nutrition-cell">
                      <span>{k.replace(/([A-Z])/g, ' $1').toUpperCase()}</span>
                      <strong>{v}</strong>
                    </div>
                  ))}
                </div>

                <div className="variant-pills">
                  {product.variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className={`variant-pill ${v.id === activeVariant.id ? 'active' : ''}`}
                      onClick={() => selectVariant(product.id, v.id)}
                    >
                      {v.weight_label} ({v.stock} left)
                    </button>
                  ))}
                </div>

                <div className="price-row" style={{ marginTop: '0.75rem' }}>
                  <span className="price-current">{formatINR(activeVariant.price)}</span>
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-full"
                  disabled={activeVariant.stock < 1}
                  onClick={async () => {
                    setQuickViewProductId(null);
                    await addToCart(product.id, activeVariant.id, 1);
                  }}
                >
                  {activeVariant.stock < 1 ? 'Out of Stock' : `Add ${activeVariant.weight_label} to Harvest Bag`}
                </button>
              </div>
            </div>

            <div className="reviews-box">
              <h3>Verified Customer Reviews ({reviews.length}) &bull; &#9733; {product.rating.toFixed(1)}</h3>
              <div>
                {reviews.map((r) => (
                  <div key={r.id} className="review-item">
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '0.25rem' }}>
                      <strong>{r.authorName} &mdash; {r.city}</strong>
                      <span style={{ color: '#9A5510', fontWeight: 700 }}>{'★'.repeat(r.rating)}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--muted)' }}>{r.comment}</p>
                  </div>
                ))}
              </div>

              <form className="review-form" onSubmit={handleReviewSubmit}>
                <h4>Share Your Experience</h4>
                <div className="form-row-2">
                  <input type="text" placeholder="Your name" value={revName} onChange={(e) => setRevName(e.target.value)} required />
                  <input type="text" placeholder="City (e.g. Mumbai)" value={revCity} onChange={(e) => setRevCity(e.target.value)} required />
                </div>
                <select value={revRating} onChange={(e) => setRevRating(Number(e.target.value))}>
                  <option value={5}>5 Stars — Exceptional Quality</option>
                  <option value={4}>4 Stars — Very Fresh</option>
                  <option value={3}>3 Stars — Good</option>
                </select>
                <textarea rows="2" placeholder="How was the crunch, aroma, and packaging?" value={revComment} onChange={(e) => setRevComment(e.target.value)} required />
                <button type="submit" className="btn btn-outline-dark btn-sm">Submit Review</button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function CheckoutModal() {
  const {
    apiFetch,
    cart,
    loadCart,
    isCheckoutOpen,
    setIsCheckoutOpen,
    showToast,
    notifyOrderCompleted
  } = useStore();

  const [step, setStep] = useState('shipping');
  const [shipping, setShipping] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    shippingAddress: '',
    city: '',
    pincode: ''
  });
  const [intent, setIntent] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [upiMode, setUpiMode] = useState('qr');
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');
  const [simulateOutcome, setSimulateOutcome] = useState('success');
  const [paymentError, setPaymentError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    if (isCheckoutOpen) {
      setStep('shipping');
      setPaymentError('');
      setIsProcessing(false);
    }
  }, [isCheckoutOpen]);

  if (!isCheckoutOpen) return null;

  const handleShippingSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = await apiFetch('/api/payments/create-intent', {
        method: 'POST',
        body: JSON.stringify(shipping)
      });
      setIntent(data);
      setCardName(shipping.customerName);
      setPaymentError('');
      setStep('payment');
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleConfirmPayment = async () => {
    setIsProcessing(true);
    setPaymentError('');
    await new Promise((r) => setTimeout(r, 850));

    try {
      const data = await apiFetch('/api/payments/confirm', {
        method: 'POST',
        body: JSON.stringify({
          intentId: intent.intentId,
          paymentMethod,
          upiMode,
          upiId,
          cardNumber,
          cardExpiry,
          cardCvv,
          cardName,
          simulateOutcome
        })
      });
      setIsProcessing(false);
      await loadCart();
      notifyOrderCompleted();
      setReceipt(data);
      setStep('receipt');
    } catch (err) {
      setIsProcessing(false);
      setPaymentError(err.message);
    }
  };

  const qr = intent ? generateUpiQrCells(intent.upiUri) : null;

  return (
    <div className="modal-backdrop">
      <div className="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="checkoutModalTitle">
        <button type="button" className="icon-close modal-close" onClick={() => setIsCheckoutOpen(false)} aria-label="Close checkout">&times;</button>

        {step === 'shipping' && (
          <>
            <div className="checkout-steps">
              <div className="checkout-step-pill active">1. Shipping Details</div>
              <div className="checkout-step-pill">2. Payment Gateway</div>
              <div className="checkout-step-pill">3. Receipt</div>
            </div>
            <h2 id="checkoutModalTitle">Delivery Address</h2>
            <p className="modal-sub">Order total: <strong>{formatINR(cart.total)}</strong> ({cart.itemCount} items)</p>
            <form className="checkout-form" onSubmit={handleShippingSubmit}>
              <div className="form-row-2">
                <input type="text" placeholder="Full Name" value={shipping.customerName} onChange={(e) => setShipping({ ...shipping, customerName: e.target.value })} required />
                <input type="tel" placeholder="Mobile Number" value={shipping.customerPhone} onChange={(e) => setShipping({ ...shipping, customerPhone: e.target.value })} required />
              </div>
              <input type="email" placeholder="Email Address for Receipt" value={shipping.customerEmail} onChange={(e) => setShipping({ ...shipping, customerEmail: e.target.value })} required />
              <input type="text" placeholder="Street Address / Apartment / Landmark" value={shipping.shippingAddress} onChange={(e) => setShipping({ ...shipping, shippingAddress: e.target.value })} required />
              <div className="form-row-2">
                <input type="text" placeholder="City" value={shipping.city} onChange={(e) => setShipping({ ...shipping, city: e.target.value })} required />
                <input type="text" placeholder="PIN Code" value={shipping.pincode} onChange={(e) => setShipping({ ...shipping, pincode: e.target.value })} required />
              </div>
              <button type="submit" className="btn btn-primary btn-full">
                Continue to Payment &rarr; ({formatINR(cart.total)})
              </button>
            </form>
          </>
        )}

        {step === 'payment' && intent && (
          <>
            <div className="checkout-steps">
              <div className="checkout-step-pill done">1. Shipping</div>
              <div className="checkout-step-pill active">2. Payment Gateway</div>
              <div className="checkout-step-pill">3. Receipt</div>
            </div>
            <h2 id="checkoutModalTitle">Orchley Secure Pay</h2>
            <p className="modal-sub">
              Delivering to <strong>{shipping.customerName}</strong> ({shipping.city}) &bull; Amount: <strong>{formatINR(intent.amount)}</strong>
            </p>

            <div className="pay-tabs">
              {['UPI', 'Card', 'Cash on Delivery'].map((method) => (
                <button
                  key={method}
                  type="button"
                  className={`pay-tab ${paymentMethod === method ? 'active' : ''}`}
                  onClick={() => {
                    setPaymentMethod(method);
                    setPaymentError('');
                  }}
                >
                  {method === 'UPI' ? 'UPI / QR' : method}
                </button>
              ))}
            </div>

            <div className="pay-panel">
              {paymentMethod === 'UPI' && (
                <>
                  <div className="upi-mode-switch">
                    <button type="button" className={`pill ${upiMode === 'qr' ? 'active' : ''}`} onClick={() => { setUpiMode('qr'); setPaymentError(''); }}>Scan UPI QR</button>
                    <button type="button" className={`pill ${upiMode === 'id' ? 'active' : ''}`} onClick={() => { setUpiMode('id'); setPaymentError(''); }}>Enter UPI ID</button>
                  </div>
                  {upiMode === 'qr' ? (
                    <div className="upi-qr-box">
                      <svg className="upi-qr-svg" viewBox={`0 0 ${qr.size * 6} ${qr.size * 6}`} aria-label="UPI Payment QR Code">
                        {qr.cells.map(({ r, c }) => (
                          <rect key={`${r}-${c}`} x={c * 6} y={r * 6} width="5.6" height="5.6" fill="#152B1E" />
                        ))}
                      </svg>
                      <div>
                        <strong>Scan &amp; Pay {formatINR(intent.amount)}</strong>
                        <p style={{ margin: '0.2rem 0', fontSize: '0.8rem', color: 'var(--muted)' }}>
                          Merchant VPA: <code>{intent.merchantVpa}</code>
                        </p>
                        <div className="upi-apps">
                          <span className="upi-app-chip">GPay</span>
                          <span className="upi-app-chip">PhonePe</span>
                          <span className="upi-app-chip">Paytm</span>
                          <span className="upi-app-chip">BHIM</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="checkout-form" style={{ marginTop: 0 }}>
                      <input type="text" placeholder="Enter UPI ID (e.g. khushi@okicici)" value={upiId} onChange={(e) => setUpiId(e.target.value)} />
                      <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--muted)' }}>
                        A simulated collect request for {formatINR(intent.amount)} will be authorized.
                      </p>
                    </div>
                  )}
                </>
              )}

              {paymentMethod === 'Card' && (
                <div className="checkout-form" style={{ marginTop: 0 }}>
                  <input
                    type="text"
                    placeholder="Card Number (e.g. 4242 4242 4242 4242)"
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
                      setCardNumber(digits.replace(/(.{4})/g, '$1 ').trim());
                    }}
                  />
                  <div className="form-row-2">
                    <input
                      type="text"
                      placeholder="Expiry (MM/YY)"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                        setCardExpiry(digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits);
                      }}
                    />
                    <input
                      type="password"
                      placeholder="CVV (e.g. 123)"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                    />
                  </div>
                  <input type="text" placeholder="Name on Card" value={cardName} onChange={(e) => setCardName(e.target.value)} />
                </div>
              )}

              {paymentMethod === 'Cash on Delivery' && (
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink)' }}>
                  <strong>Pay {formatINR(intent.amount)} at your doorstep</strong> via cash or UPI QR when your Orchley harvest box arrives. Zero extra COD fee.
                </p>
              )}
            </div>

            <div className="sim-toggle">
              <span><strong>Sandbox Gateway Mode:</strong></span>
              <select value={simulateOutcome} onChange={(e) => setSimulateOutcome(e.target.value)} aria-label="Payment gateway simulation outcome">
                <option value="success">Simulate Payment Success</option>
                <option value="fail">Simulate Bank Decline</option>
              </select>
            </div>

            {paymentError && <div className="pay-error">{paymentError}</div>}

            <div className="pay-actions">
              <button type="button" className="btn btn-outline-dark" disabled={isProcessing} onClick={() => setStep('shipping')}>
                &larr; Edit Address
              </button>
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} disabled={isProcessing} onClick={handleConfirmPayment}>
                {isProcessing
                  ? 'Authorizing Payment...'
                  : paymentMethod === 'Cash on Delivery'
                    ? `Confirm COD Order • ${formatINR(intent.amount)}`
                    : `Pay ${formatINR(intent.amount)} Now`}
              </button>
            </div>
          </>
        )}

        {step === 'receipt' && receipt && (
          <>
            <div className="checkout-steps">
              <div className="checkout-step-pill done">1. Shipping</div>
              <div className="checkout-step-pill done">2. Payment</div>
              <div className="checkout-step-pill active">3. Receipt</div>
            </div>
            <div style={{ textAlign: 'center', padding: '0.4rem 0' }}>
              <span className="section-kicker">{receipt.payment.status} &bull; Order Confirmed</span>
              <h2>Thank You, {receipt.order.customerName}!</h2>
              <p className="modal-sub">Your fresh harvest pack is being graded and sealed for dispatch.</p>
              <div className="receipt-box">
                <div className="receipt-row"><span>Order ID</span><strong>{receipt.order.orderNumber}</strong></div>
                <div className="receipt-row"><span>Transaction ID</span><strong>{receipt.payment.transactionId}</strong></div>
                <div className="receipt-row">
                  <span>Payment Method</span>
                  <strong>
                    {receipt.payment.method}
                    {receipt.payment.details?.last4
                      ? ` (•••• ${receipt.payment.details.last4})`
                      : receipt.payment.details?.vpa
                        ? ` (${receipt.payment.details.vpa})`
                        : ''}
                  </strong>
                </div>
                <div className="receipt-row"><span>Payment Status</span><strong style={{ color: 'var(--success)' }}>{receipt.payment.status}</strong></div>
                <div className="receipt-row"><span>Total Amount</span><strong>{formatINR(receipt.order.total)}</strong></div>
              </div>
              <button type="button" className="btn btn-primary" onClick={() => setIsCheckoutOpen(false)}>
                Continue Shopping
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function TrackDeliveryModal() {
  const { apiFetch, isTrackOpen, setIsTrackOpen } = useStore();
  const [orderCode, setOrderCode] = useState('');
  const [orderResult, setOrderResult] = useState(null);
  const [error, setError] = useState('');

  if (!isTrackOpen) return null;

  const handleLookup = async (e) => {
    e.preventDefault();
    setError('');
    setOrderResult(null);
    try {
      const { order } = await apiFetch(`/api/orders/${encodeURIComponent(orderCode.trim())}`);
      setOrderResult(order);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-dialog modal-sm" role="dialog" aria-modal="true" aria-labelledby="trackModalTitle">
        <button type="button" className="icon-close modal-close" onClick={() => setIsTrackOpen(false)} aria-label="Close delivery tracker">&times;</button>
        <span className="section-kicker" style={{ marginBottom: '0.25rem' }}>Excited? So are we.</span>
        <h3 id="trackModalTitle" style={{ marginTop: 0 }}>Track Your Delivery</h3>
        <p className="modal-sub">Enter your order confirmation ID (for example, <code>ORC-2026-XXXX</code>).</p>
        <form className="track-form" onSubmit={handleLookup}>
          <input type="text" placeholder="ORC-2026-1234" value={orderCode} onChange={(e) => setOrderCode(e.target.value)} required />
          <button type="submit" className="btn btn-primary">Look Up</button>
        </form>
        <div className="track-result">
          {orderResult && (
            <div className="review-item" style={{ marginTop: '1rem' }}>
              <strong>{orderResult.orderNumber} &bull; {orderResult.status}</strong>
              <p style={{ margin: '0.3rem 0', fontSize: '0.84rem' }}>
                {orderResult.customerName} ({orderResult.city}) &bull; {formatINR(orderResult.total)} ({orderResult.paymentMethod} &mdash; {orderResult.paymentStatus})
              </p>
              {orderResult.transactionId && (
                <p style={{ margin: '0 0 0.25rem', fontSize: '0.78rem', color: 'var(--forest-soft)' }}>
                  Txn ID: <code>{orderResult.transactionId}</code>
                </p>
              )}
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--muted)' }}>
                {orderResult.items.map((i) => `${i.name} (${i.weightLabel}) x${i.quantity}`).join(', ')}
              </p>
            </div>
          )}
          {error && <p style={{ color: 'var(--danger)', fontSize: '0.85rem', marginTop: '0.8rem' }}>{error}</p>}
        </div>
      </div>
    </div>
  );
}

export default function Layout({ activeNav = '', children }) {
  const { cart, setIsCartOpen, setIsTrackOpen, toastMessage } = useStore();
  const [aboutOpen, setAboutOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setSearchTerm(params.get('search') || '');
    setAboutOpen(false);
  }, [location]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setAboutOpen(false);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/dry-fruits?category=All&search=${encodeURIComponent(q)}` : '/dry-fruits');
  };

  return (
    <>
      <div className="announcement-bar">
        <div className="container announcement-inner">
          <span className="announcement-spacer" aria-hidden="true" />
          <p className="announcement-text">
            <span>Welcome to Orchley</span>
            <span className="dot">&bull;</span>
            <span>Fresh 2026 Orchard Crop</span>
            <span className="dot hide-sm">&bull;</span>
            <span className="hide-sm">100% Pure &amp; Natural</span>
          </p>
          <div className="announcement-track">
            <span className="track-teaser">Excited? So are we.</span>
            <button type="button" className="track-order-link" onClick={() => setIsTrackOpen(true)}>
              Track Delivery
            </button>
          </div>
        </div>
      </div>

      <header className="site-header" id="siteHeader">
        <div className="container header-inner">
          <Link to="/" className="brand-logo" aria-label="Orchley Home">
            <span className="brand-text">
              <img src="/images/orchley-logo.png" alt="Orchley" className="brand-logo-img" />
              <span className="brand-tagline">ORCHARD TO HOME</span>
            </span>
          </Link>

          <nav className="main-nav" aria-label="Primary Navigation">
            <Link to="/" className={activeNav === 'home' ? 'active-link' : ''}>Home</Link>
            <Link to="/dry-fruits" className={activeNav === 'dry-fruits' ? 'active-link' : ''}>Dry Fruits</Link>
            <Link to="/seeds" className={activeNav === 'seeds' ? 'active-link' : ''}>Superfood Seeds</Link>
            <Link to="/gifting" className={activeNav === 'gifting' ? 'active-link' : ''}>Gifting</Link>
            <div className={`nav-dropdown ${aboutOpen ? 'open' : ''}`} ref={dropdownRef}>
              <button
                type="button"
                className={`nav-dropdown-trigger ${activeNav === 'about' ? 'active-link' : ''}`}
                aria-expanded={aboutOpen}
                aria-haspopup="true"
                onClick={(e) => {
                  e.stopPropagation();
                  setAboutOpen((prev) => !prev);
                }}
              >
                About Us <span className="nav-caret" aria-hidden="true">&#9662;</span>
              </button>
              <div className="nav-dropdown-menu" role="menu">
                <Link to="/introduction" role="menuitem" onClick={() => setAboutOpen(false)}>Introduction</Link>
                <Link to="/core-values" role="menuitem" onClick={() => setAboutOpen(false)}>Core Values</Link>
                <Link to="/vision-mission" role="menuitem" onClick={() => setAboutOpen(false)}>Vision &amp; Mission</Link>
              </div>
            </div>
          </nav>

          <div className="header-actions">
            <form className="search-box" onSubmit={handleSearchSubmit}>
              <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
              <input
                type="search"
                placeholder="Search almonds, chia, hampers..."
                aria-label="Search products"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </form>

            <button type="button" className="cart-trigger" onClick={() => setIsCartOpen(true)} aria-label="Open shopping cart">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                <path d="M6 6h15l-1.5 9h-12z" />
                <path d="M6 6L4.5 3H2" />
                <circle cx="9.5" cy="20" r="1.5" />
                <circle cx="18" cy="20" r="1.5" />
              </svg>
              <span className="cart-label">Cart</span>
              <span className="cart-badge">{cart.itemCount}</span>
            </button>
          </div>
        </div>
      </header>

      {children}

      <footer className="site-footer">
        <div className="container footer-grid">
          <div className="footer-brand">
            <div className="footer-logo-wrap">
              <img src="/images/orchley-logo.png" alt="Orchley" className="footer-logo-img" />
            </div>
            <p>Pure dry fruits, organic superfood seeds, and plastic-free gift hampers sourced responsibly since 2017.</p>
            <p className="footer-badges">FSSAI Certified &bull; ISO 22000 Facility &bull; 100% Vegan</p>
          </div>
          <div>
            <h4>Harvest Categories</h4>
            <ul>
              <li><Link to="/dry-fruits">California Almonds &amp; Nuts</Link></li>
              <li><Link to="/seeds">Chia &amp; Pumpkin Seeds</Link></li>
              <li><Link to="/dried-fruits">Medjool Dates &amp; Raisins</Link></li>
              <li><Link to="/gifting">Festive Gift Boxes</Link></li>
            </ul>
          </div>
          <div>
            <h4>Quick Links</h4>
            <ul className="quick-links-list">
              <li><Link to="/blog">Blog</Link></li>
              <li><Link to="/career">Career</Link></li>
              <li><Link to="/contact-us">Contact Us</Link></li>
              <li><Link to="/shipping-policy">Shipping Policy</Link></li>
              <li><Link to="/privacy-policy">Privacy &amp; Policy</Link></li>
              <li><Link to="/terms-and-conditions">Terms &amp; Conditions</Link></li>
              <li><Link to="/refund-returns-policy">Refund &amp; Returns Policy</Link></li>
            </ul>
          </div>
          <div>
            <h4>Customer Care</h4>
            <ul>
              <li>care@orchleyharvest.in</li>
              <li><button type="button" className="footer-link-btn" onClick={() => setIsTrackOpen(true)}>Track Delivery</button></li>
            </ul>
          </div>
        </div>
        <div className="container footer-bottom">
          <p>2026 &copy; All rights reserved.</p>
        </div>
      </footer>

      <CartDrawer />
      <ProductQuickViewModal />
      <CheckoutModal />
      <TrackDeliveryModal />

      <div className={`toast ${toastMessage ? 'show' : ''}`} role="status" aria-live="polite">
        {toastMessage}
      </div>
    </>
  );
}
