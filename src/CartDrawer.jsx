import { useEffect, useState } from 'react';
import { X, Minus, Plus, Trash2, ShoppingCart, Check } from 'lucide-react';
import { supabase } from './lib/supabase';

const PROVINCES = [
  'Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo',
  'Mpumalanga', 'Northern Cape', 'North West', 'Western Cape',
];

const rand = (n) => `R${Number.isInteger(n) ? n : n.toFixed(2)}`;

const EMPTY = {
  name: '', email: '', phone: '', line1: '', city: '', province: '',
  postalCode: '', notes: '', paymentMethod: 'eft',
};

export default function CartDrawer({
  open, onClose, cart, setQty, clearCart, user,
  onNeedLogin, onSessionExpired, resume, onResumed,
}) {
  const [step, setStep] = useState('cart'); // cart | details | done
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [order, setOrder] = useState(null);

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const resellerPackCount = cart
    .filter((i) => i.pricingType === 'reseller')
    .reduce((s, i) => s + i.qty, 0);
  const hasResellerItems = resellerPackCount > 0;
  const resellerMinimumMet = resellerPackCount >= 10;

  // Fill in what we already know about the customer
  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        name: f.name || user.name || '',
        email: f.email || user.email || '',
        phone: f.phone || user.phone || '',
      }));
    }
  }, [user]);

  // After a guest logs in from checkout, carry on to delivery details
  useEffect(() => {
    if (resume && user) {
      setStep('details');
      onResumed();
    }
  }, [resume, user, onResumed]);

  // Logged out while on the details step: go back to the cart
  useEffect(() => {
    if (!user && step === 'details') setStep('cart');
  }, [user, step]);

  useEffect(() => {
    if (!open) return undefined;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const close = () => {
    if (step === 'done') {
      setStep('cart');
      setOrder(null);
    }
    setError('');
    onClose();
  };

  const startCheckout = () => {
    if (!cart.length) return;
    if (hasResellerItems && !resellerMinimumMet) {
      setError('Reseller orders require at least 10 packs in total. You currently have ' + resellerPackCount + '.');
      return;
    }
    if (!user) return onNeedLogin(); // guests must log in or register first
    setError('');
    setStep('details');
  };

  const validate = () => {
    if (form.name.trim().length < 2) return 'Please enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return 'Please enter a valid email address.';
    if (form.phone.trim().length < 7) return 'Please enter a phone number we can reach you on.';
    if (form.line1.trim().length < 3) return 'Please enter your street address.';
    if (form.city.trim().length < 2) return 'Please enter your city or town.';
    if (!form.province) return 'Please choose your province.';
    if (form.postalCode.trim().length < 3) return 'Please enter your postal code.';
    return '';
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    const problem = validate();
    if (problem) return setError(problem);

    if (hasResellerItems && !resellerMinimumMet) {
      setError('Reseller orders require at least 10 packs in total.');
      return;
    }

    setBusy(true);
    setError('');

    try {
      const { data, error: rpcError } = await supabase.rpc('create_order', {
        p_payload: {
          customer: {
            name: form.name.trim(),
            email: form.email.trim(),
            phone: form.phone.trim(),
          },
          address: {
            line1: form.line1.trim(),
            city: form.city.trim(),
            province: form.province,
            postalCode: form.postalCode.trim(),
          },
          notes: form.notes.trim() || '',
          paymentMethod: form.paymentMethod,
          items: cart.map((i) => ({
            productId: i.id,
            quantity: i.qty,
            pricingType: i.pricingType || 'customer',
          })),
        },
      });

      if (rpcError) throw rpcError;
      if (!data?.order) throw new Error('The order could not be confirmed.');

      setOrder(data.order);
      setStep('done');
      clearCart();
    } catch (err) {
      setError(err.message || 'Something went wrong while placing your order.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="drawer-backdrop" onClick={close} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Shopping cart">
        <div className="drawer-head">
          <h2>{step === 'details' ? 'Checkout' : step === 'done' ? 'Order placed' : 'Your cart'}</h2>
          <button className="icon-plain" aria-label="Close" onClick={close}><X size={24} /></button>
        </div>

        {step === 'cart' && (
          <>
            <div className="drawer-body">
              {cart.length === 0 ? (
                <div className="cart-empty">
                  <ShoppingCart size={40} />
                  <p>Your cart is empty.</p>
                  <button className="btn-gold" onClick={close}>Continue shopping</button>
                </div>
              ) : (
                cart.map((i) => (
                  <div className="cart-row" key={i.cartKey || `${i.id}-customer`}>
                    <img src={i.image} alt={i.name} />
                    <div className="cart-row-info">
                      <strong>{i.name}</strong>
                      <span>{rand(i.price)} each Â· {i.pricingType === 'reseller' ? 'Reseller price' : 'Customer price'}</span>
                      <div className="qty">
                        <button aria-label="Fewer" onClick={() => setQty(i.cartKey || `${i.id}-customer`, i.qty - 1)}><Minus size={16} /></button>
                        <b>{i.qty}</b>
                        <button aria-label="More" onClick={() => setQty(i.cartKey || `${i.id}-customer`, i.qty + 1)}><Plus size={16} /></button>
                      </div>
                    </div>
                    <button className="remove-btn" aria-label={`Remove ${i.name}`} onClick={() => setQty(i.cartKey || `${i.id}-customer`, 0)}>
                      <Trash2 size={20} />
                    </button>
                  </div>
                ))
              )}
            </div>
            {cart.length > 0 && (
              <div className="drawer-foot">
                {hasResellerItems && (
                  <div className={`reseller-notice ${resellerMinimumMet ? 'minimum-met' : 'minimum-pending'}`}>
                    <strong>Reseller order</strong>
                    <p>
                      Reseller packs: {resellerPackCount} / 10 minimum
                    </p>
                    <p>
                      {resellerMinimumMet
                        ? 'Minimum reached. Your reseller order qualifies.'
                        : `Add ${10 - resellerPackCount} more reseller pack(s) to qualify.`}
                    </p>
                    <small>
                      Only reseller-priced packs count towards the 10-pack minimum.
                    </small>
                  </div>
                )}
                <div className="sum-row"><span>Subtotal</span><span>{rand(subtotal)}</span></div>
                {!user && <p className="drawer-hint">You'll be asked to log in or create an account to check out.</p>}
                {error && <div className="auth-error" role="alert">{error}</div>}
                <button className="btn-gold" onClick={startCheckout}>Checkout</button>
              </div>
            )}
          </>
        )}

        {step === 'details' && (
          <form className="co-form" onSubmit={placeOrder} noValidate style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
            <div className="drawer-body">
              {hasResellerItems && (
                <div className="reseller-notice">
                  <strong>Important â€“ Reseller Orders</strong>
                  <p>Reseller pricing is available only when your order contains at least 10 packs in total. You may mix 18-roll, 24-roll and 48-roll packs. Only reseller-priced packs count towards this minimum.</p>
                  <p>Your current reseller quantity: <strong>{resellerPackCount} packs</strong>.</p>
                </div>
              )}
              <button type="button" className="link-back" onClick={() => setStep('cart')}>â† Back to cart</button>
              <div className="co-summary">
                {cart.reduce((n, i) => n + i.qty, 0)} item(s) Â· Subtotal {rand(subtotal)}
              </div>

              <label htmlFor="co-name">Full name</label>
              <input id="co-name" autoComplete="name" value={form.name} onChange={set('name')} />
              <div className="co-grid">
                <div>
                  <label htmlFor="co-email">Email</label>
                  <input id="co-email" type="email" autoComplete="email" value={form.email} onChange={set('email')} />
                </div>
                <div>
                  <label htmlFor="co-phone">Phone</label>
                  <input id="co-phone" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} />
                </div>
              </div>

              <label htmlFor="co-line1">Delivery address</label>
              <input id="co-line1" autoComplete="street-address" value={form.line1} onChange={set('line1')} />
              <div className="co-grid">
                <div>
                  <label htmlFor="co-city">City / town</label>
                  <input id="co-city" autoComplete="address-level2" value={form.city} onChange={set('city')} />
                </div>
                <div>
                  <label htmlFor="co-postal">Postal code</label>
                  <input id="co-postal" autoComplete="postal-code" value={form.postalCode} onChange={set('postalCode')} />
                </div>
              </div>
              <label htmlFor="co-province">Province</label>
              <select id="co-province" value={form.province} onChange={set('province')}>
                <option value="">Choose a province</option>
                {PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>

              <label htmlFor="co-notes">Delivery notes (optional)</label>
              <textarea id="co-notes" value={form.notes} onChange={set('notes')} />

              <label>Payment</label>
              <label className="pay-opt">
                <input type="radio" name="pay" checked={form.paymentMethod === 'eft'} onChange={() => setForm((f) => ({ ...f, paymentMethod: 'eft' }))} />
                EFT (bank transfer)
              </label>
              <label className="pay-opt">
                <input type="radio" name="pay" checked={form.paymentMethod === 'cash_on_delivery'} onChange={() => setForm((f) => ({ ...f, paymentMethod: 'cash_on_delivery' }))} />
                Cash on delivery
              </label>

              {error && <div className="auth-error" role="alert">{error}</div>}
            </div>
            <div className="drawer-foot">
              <button className="btn-gold" type="submit" disabled={busy}>
                {busy ? 'Placing your orderâ€¦' : `Place order Â· ${rand(subtotal)}`}
              </button>
            </div>
          </form>
        )}

        {step === 'done' && order && (
          <div className="drawer-body">
            <div className="done">
              <div className="done-icon"><Check size={34} strokeWidth={3} /></div>
              <h3>Thank you!</h3>
              <p>Your order has been received.</p>
              <div className="ref">Order reference: {order.id?.slice(0, 8).toUpperCase()}</div>
              <p>Total: <b>{rand(order.subtotal)}</b></p>
              <p>We'll contact you shortly to confirm payment and delivery.</p>
              <button className="btn-gold" style={{ marginTop: 18 }} onClick={close}>Continue shopping</button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}



