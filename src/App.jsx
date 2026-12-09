import { useEffect, useState } from 'react';
import {
  Truck, ShieldCheck, Headset, Search, User, ShoppingCart,
  ChevronDown, ChevronRight, Check, Gem, Feather, Menu, X, MessageCircle,
} from 'lucide-react';
import { supabase } from './lib/supabase';
import './App.css';

const products = [
  { name: '18 Rolls', price: 140, image: '/images/p18.jpg' },
  { name: '24 Rolls', price: 180, image: '/images/p24.jpg' },
  { name: '48 Rolls', price: 300, image: '/images/p48.jpg' },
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
  const [cartCount, setCartCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ error }) => {
      if (error) console.error('Supabase connection error:', error.message);
      else console.log('Supabase connection check passed.');
    });
  }, []);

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
            <a href="#contact" className="nav-login">Login / Register</a>
          </nav>
          <div className="nav-actions">
            <button className="icon-btn" aria-label="Search"><Search size={24} /></button>
            <button className="login-btn"><User size={24} /> Login / Register</button>
            <button className="cart-btn" aria-label="Cart">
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
              <article className="product-card" key={p.name}>
                <img src={p.image} alt={p.name} />
                <div className="product-info">
                  <h3>{p.name}</h3>
                  <ul>
                    <li><Check size={16} strokeWidth={3} /> 2 Ply</li>
                    <li><Check size={16} strokeWidth={3} /> 350 Sheets</li>
                    <li><Check size={16} strokeWidth={3} /> Ultra Soft</li>
                  </ul>
                  <span className="price">R{p.price}</span>
                  <button className="add-btn" onClick={() => setCartCount((c) => c + 1)}>
                    <ShoppingCart size={18} /> Add to Cart
                  </button>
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
        <small>© {new Date().getFullYear()} NM Crown Soft Tissues. All rights reserved.</small>
      </footer>
    </div>
  );
}

export default App;
