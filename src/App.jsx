import { useEffect, useState } from 'react';
import {
  Truck, ShieldCheck, Headset, Search, User, ShoppingCart,
  ChevronDown, ChevronRight, Check, Gem, Feather, Menu, X, MessageCircle,
} from 'lucide-react';
import { supabase } from './lib/supabase';
import AuthModal from './AuthModal';
import CartDrawer from './CartDrawer';
import './App.css';
import AdminDashboard from './AdminDashboard';

// Shown until the real products load from the API
const FALLBACK_PRODUCTS = [
  { id: 1, name: '18 Rolls', price: 140, resellerPrice: 105, image: '/images/p18.jpg' },
  { id: 2, name: '24 Rolls', price: 180, resellerPrice: 135, image: '/images/p24.jpg' },
  { id: 3, name: '48 Rolls', price: 300, resellerPrice: 270, image: '/images/p48.jpg' },
];

function InstagramIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  );
}

function Logo({ className = '' }) {
  return (
    <div className={`logo ${className}`}>
      <svg className="logo-crown" viewBox="0 0 100 62" aria-hidden="true">
        <defs>
          <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e8c15a" />
            <stop offset="1" stopColor="#a8760f" />
          </linearGradient>
        </defs>
        <path d="M8 54 L3 16 L28 34 L50 8 L72 34 L97 16 L92 54 Z" fill="url(#gold)" />
        <rect x="8" y="54" width="84" height="7" rx="2" fill="url(#gold)" />
        <circle cx="3" cy="14" r="4" fill="url(#gold)" />
        <circle cx="50" cy="6" r="4.5" fill="url(#gold)" />
        <circle cx="97" cy="14" r="4" fill="url(#gold)" />
      </svg>
      <div className="logo-nm">NM CROWN</div>
      <div className="logo-soft"><i></i><span>soft</span><i></i></div>
      <div className="logo-ts">TISSUES</div>
    </div>
  );
}

function App() {
  const [products, setProducts] = useState(FALLBACK_PRODUCTS);
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem('nmcrown_cart')) || []; } catch { return []; }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState('');
  const [resumeCheckout, setResumeCheckout] = useState(false);
  const cartCount = cart.reduce((n, i) => n + i.qty, 0);
  const [adminOpen, setAdminOpen] = useState(false);

  useEffect(() => {
    try { localStorage.setItem('nmcrown_cart', JSON.stringify(cart)); } catch { /* ignore */ }
  }, [cart]);

  useEffect(() => {
    let cancelled = false;

    const loadProducts = async () => {
      const { data, error } = await supabase
        .from('products')
        .select('id, name, customer_price, reseller_price, image')
        .eq('active', true)
        .order('name');

      if (error) {
        console.error('Could not load Supabase products:', error.message);
        return;
      }

      if (!cancelled && Array.isArray(data) && data.length > 0) {
        setProducts(data.map((p) => ({
          id: p.id,
          name: p.name,
          price: Number(p.customer_price),
          resellerPrice: Number(p.reseller_price),
          image: p.image,
        })));
      }
    };

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  const addToCart = (p, pricingType = 'customer') => {
    const price = pricingType === 'reseller'
      ? (p.resellerPrice ?? ({ 1: 105, 2: 135, 3: 270 }[p.id]))
      : p.price;

    const cartKey = `${p.id}-${pricingType}`;

    setCart((c) => {
      const found = c.find((i) =>
        (i.cartKey || `${i.id}-customer`) === cartKey
      );

      if (found) {
        return c.map((i) =>
          (i.cartKey || `${i.id}-customer`) === cartKey
            ? { ...i, qty: Math.min(i.qty + 1, 100) }
            : i
        );
      }

      return [...c, {
        id: p.id,
        cartKey,
        pricingType,
        name: p.name,
        price,
        image: p.image,
        qty: pricingType === 'reseller' ? 10 : 1,
      }];
    });

    setCartOpen(true);
  };

  const setQty = (cartKey, qty) =>
    setCart((c) => (
      qty <= 0
        ? c.filter((i) => (i.cartKey || `${i.id}-customer`) !== cartKey)
        : c.map((i) =>
            (i.cartKey || `${i.id}-customer`) === cartKey
              ? { ...i, qty: Math.min(qty, 100) }
              : i
          )
    ));
  const clearCart = () => setCart([]);

  // A guest who tries to check out is asked to log in or register
  const requireLogin = () => {
    setAuthNotice('Please log in or create an account to complete your checkout.');
    setAuthOpen(true);
  };
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  // Restore the Supabase login after a page refresh
  useEffect(() => {
    let mounted = true;

    const loadProfile = async (authUser) => {
      if (!authUser) {
        if (mounted) setUser(null);
        return;
      }

      const { data: profile, error } = await supabase
        .from('profiles')
        .select('id, full_name, email, phone, role, reseller_status')
        .eq('id', authUser.id)
        .single();

      if (error) {
        console.error('Could not load user profile:', error.message);
        if (mounted) {
          setUser({
            id: authUser.id,
            name: authUser.user_metadata?.full_name || '',
            email: authUser.email,
            phone: authUser.user_metadata?.phone || '',
            role: 'customer',
          });
        }
        return;
      }

      if (mounted) {
        setUser({
          id: profile.id,
          name: profile.full_name,
          email: profile.email,
          phone: profile.phone,
          role: profile.role,
          reseller_status: profile.reseller_status,
        });
      }
    };

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error('Supabase session error:', error.message);
        return;
      }
      loadProfile(data.session?.user || null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        queueMicrotask(() => {
          loadProfile(session?.user || null);
        });
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleAuth = (u) => {
    setUser(u);
    setAuthOpen(false);
    if (authNotice) {
      setAuthNotice('');
      setResumeCheckout(true);
    }
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error('Logout error:', error.message);
    }

    setUser(null);
    setAccountOpen(false);
  };



  return (
    <div className="website">
      <div className="announcement">
        <span><Truck size={20} /> Nationwide Delivery</span>
        <span><ShieldCheck size={20} /> Premium Quality</span>
        <span><Headset size={20} /> 076 483 2370</span>
        <span><InstagramIcon size={20} /> @nmcrown.tissues</span>
      </div>

      <div className="stage">
        <header className="navbar">
          <button
            className="menu-btn"
            aria-label="Menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
          <a href="#home" className="brand"><Logo /></a>
          <nav className={menuOpen ? 'open' : ''} onClick={() => setMenuOpen(false)}>
            <a href="#home" className="active">Home</a>
            <a href="#products">Products <ChevronDown size={16} /></a>
            <a href="#about">About Us</a>
            <a href="#contact">Become a Reseller</a>
            <a href="#contact">Contact Us</a>

{user?.role === 'admin' && (
  <a
    href="#admin"
    onClick={(e) => {
      e.preventDefault();
      setAdminOpen(true);
      setMenuOpen(false);
    }}
  >
    Admin Dashboard
  </a>
)}

<a
  href="#"
  className="nav-login"
              onClick={(e) => { e.preventDefault(); if (user) logout(); else setAuthOpen(true); }}
            >
              {user ? `Log out (${user.name.split(' ')[0]})` : 'Login / Register'}
            </a>
          </nav>
          <div className="nav-actions">
            <button className="icon-btn" aria-label="Search"><Search size={24} /></button>
            {user ? (
              <div className="account">
                <button className="login-btn" onClick={() => setAccountOpen((o) => !o)}>
                  <User size={24} /> {user.name.split(' ')[0]}
                </button>
                {accountOpen && (
  <div className="account-menu">
    <strong>{user.name}</strong>
    <span>{user.email}</span>

    {user.role === 'admin' && (
      <>
        <em className="admin-tag">Admin</em>
        <button onClick={() => {
          setAdminOpen(true);
          setAccountOpen(false);
        }}>
          Admin Dashboard
        </button>
      </>
    )}

    <button onClick={logout}>Log out</button>
  </div>
)}
                
              </div>
            ) : (
              <button className="login-btn" onClick={() => setAuthOpen(true)}>
                <User size={24} /> Login / Register
              </button>
            )}
            <button className="cart-btn" aria-label="Cart" onClick={() => setCartOpen(true)}>
              <ShoppingCart size={34} strokeWidth={1.6} />
              <span className="cart-badge">{cartCount}</span>
            </button>
          </div>
        </header>

        <section className="hero" id="home">
          <div className="hero-content">
            <span className="eyebrow">QUALITY TISSUE PRODUCTS <b></b></span>
            <h1>Everyday comfort,<em>made with care.</em></h1>
            <p>Discover our premium toilet paper products<br />for homes, businesses and bulk buyers.</p>
            <a href="#products" className="primary-btn">Shop Now <ChevronRight size={20} /></a>
          </div>
          <div className="hero-visual">
            <img src="/images/hero-design.jpg" alt="NM Crown Soft 2 ply, 350 sheets" />
          </div>
        </section>
      </div>

      <main>
        <section className="products-section" id="products">
          <h2 className="section-title">Our Products</h2>
          <div className="product-grid">
            {products.map((p) => (
              <article className="product-card" key={p.id}>
                <img src={p.image} alt={p.name} />
                <div className="product-info">
                  <h3>{p.name}</h3>
                  <ul>
                    <li><Check size={16} strokeWidth={3} /> 2 Ply</li>
                    <li><Check size={16} strokeWidth={3} /> 350 Sheets</li>
                    <li><Check size={16} strokeWidth={3} /> Ultra Soft</li>
                  </ul>
                  <div className="product-prices">
                    <div className="price-option">
                      <span className="price-label">Normal customer price</span>
                      <span className="price">R{p.price}</span>
                      <button className="add-btn" onClick={() => addToCart(p, 'customer')}>
                        <ShoppingCart size={16} /> Add customer price
                      </button>
                    </div>

                    <div className="price-option reseller-option">
                      <span className="price-label">Reseller price</span>
                      <span className="price reseller-price">
                        R{p.resellerPrice ?? ({ 1: 105, 2: 135, 3: 270 }[p.id])}
                      </span>
                      <small>Minimum 10 packs combined</small>
                      <button className="add-btn reseller-add-btn" onClick={() => addToCart(p, 'reseller')}>
                        <ShoppingCart size={16} /> Add reseller price
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="features">
          <div><Gem size={46} strokeWidth={1.4} /><span>High Quality<br />&amp; Absorbent</span></div>
          <div><Feather size={46} strokeWidth={1.4} /><span>Ultra Soft<br />on Your Skin</span></div>
          <div><ShieldCheck size={46} strokeWidth={1.4} /><span>Strong &amp; Reliable</span></div>
          <div><Truck size={46} strokeWidth={1.4} /><span>Nationwide Delivery</span></div>
        </section>

        <section className="why" id="about">
          <img className="why-img left" src="/images/why-left.jpg" alt="" />
          <div className="why-text">
            <h2><span className="line"></span>Why Choose NM Crowns?<span className="line"></span></h2>
            <p>Softness. Strength. Value.</p>
          </div>
          <img className="why-img right" src="/images/why-right.jpg" alt="" />
        </section>

        <section className="contact-section" id="contact">
          <h2>Ready to experience NM Crown?</h2>
          <p>Contact us for orders, reseller enquiries and nationwide delivery.</p>
          <a href="https://wa.me/27764832370" className="primary-btn whatsapp-btn"><MessageCircle size={20} /> WhatsApp Us</a>
        </section>
      </main>

      <footer>
        <Logo className="logo-small" />
        <p>Bringing comfort to every home.</p>
        <small>Â© {new Date().getFullYear()} NM Crown Soft Tissues. All rights reserved.</small>
      </footer>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        setQty={setQty}
        clearCart={clearCart}
        user={user}
        onNeedLogin={requireLogin}
        onSessionExpired={() => { logout(); requireLogin(); }}
        resume={resumeCheckout}
        onResumed={() => setResumeCheckout(false)}
      />

      {authOpen && (
        <AuthModal
          notice={authNotice}
          onClose={() => { setAuthOpen(false); setAuthNotice(''); }}
          onAuth={handleAuth}
        />
      )}

      {adminOpen && user?.role === 'admin' && (
        <AdminDashboard
          user={user}
          onBack={() => setAdminOpen(false)}
        />
      )}
    </div>
  );
}

export default App;


