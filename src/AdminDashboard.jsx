import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';

const STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

const money = (value) =>
  `R${Number(value || 0).toLocaleString('en-ZA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function AdminDashboard({ user, onBack }) {
  const [orders, setOrders] = useState([]);
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadOrders = async () => {
    setLoading(true);
    setError('');

    const [ordersResult, itemsResult] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('order_items').select('*'),
    ]);

    if (ordersResult.error || itemsResult.error) {
      setError(
        ordersResult.error?.message ||
        itemsResult.error?.message ||
        'Could not load orders.'
      );
    } else {
      setOrders(ordersResult.data || []);
      setItems(itemsResult.data || []);
    }

    setLoading(false);
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const orderItems = (orderId) =>
    items.filter((item) => item.order_id === orderId);

  const updateStatus = async (orderId, status) => {
    setSaving(true);
    setError('');

    const { error } = await supabase.rpc('admin_update_order_status', {
      p_order_id: orderId,
      p_status: status,
    });

    if (error) {
      setError(error.message);
    } else {
      await loadOrders();
      setSelected((current) =>
        current?.id === orderId ? { ...current, status } : current
      );
    }

    setSaving(false);
  };

  const pending = orders.filter((o) => o.status === 'pending').length;
  const resellerOrders = orders.filter((o) =>
    orderItems(o.id).some((item) => item.pricing_type === 'reseller')
  ).length;

  if (user?.role !== 'admin') {
    return <div className="admin-overlay">Access denied.</div>;
  }

  return (
    <div className="admin-overlay">
      <div className="admin-page">
        <header className="admin-header">
          <div>
            <span className="admin-eyebrow">NM CROWN SOFT TISSUES</span>
            <h1>Admin Dashboard</h1>
            <p>Welcome, {user.name}</p>
          </div>
          <button className="admin-back" onClick={onBack}>
            Back to Store
          </button>
        </header>

        <div className="admin-stats">
          <div className="admin-stat">
            <span>Total Orders</span>
            <strong>{orders.length}</strong>
          </div>
          <div className="admin-stat">
            <span>Pending Orders</span>
            <strong>{pending}</strong>
          </div>
          <div className="admin-stat">
            <span>Reseller Orders</span>
            <strong>{resellerOrders}</strong>
          </div>
          <div className="admin-stat">
            <span>Other Orders</span>
            <strong>{orders.length - resellerOrders}</strong>
          </div>
        </div>

        <div className="admin-orders-heading">
          <h2>Order Management</h2>
          <button onClick={loadOrders} disabled={loading}>
            {loading ? 'Loading...' : 'Refresh Orders'}
          </button>
        </div>

        {error && <p className="admin-error">{error}</p>}

        {loading ? (
          <p>Loading orders...</p>
        ) : orders.length === 0 ? (
          <p>No orders have been placed yet.</p>
        ) : (
          <div className="admin-order-list">
            {orders.map((order) => (
              <article className="admin-order-card" key={order.id}>
                <div>
                  <strong>#{order.id.slice(0, 8).toUpperCase()}</strong>
                  <span>{order.customer_name}</span>
                  <small>{order.customer_email}</small>
                  <small>
                    {new Date(order.created_at).toLocaleString('en-ZA')}
                  </small>
                </div>

                <div>
                  <strong>{money(order.subtotal)}</strong>
                  <span>{orderItems(order.id).length} product line(s)</span>
                  <small>{order.payment_method}</small>
                </div>

                <div>
                  <span className={`admin-status status-${order.status}`}>
                    {order.status}
                  </span>
                  <button
                    className="admin-view"
                    onClick={() => setSelected(order)}
                  >
                    View Order
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {selected && (
          <div className="admin-detail-backdrop" onClick={() => setSelected(null)}>
            <section
              className="admin-detail"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                className="admin-detail-close"
                onClick={() => setSelected(null)}
              >
                Close ✕
              </button>

              <h2>Order #{selected.id.slice(0, 8).toUpperCase()}</h2>

              <h3>Customer details</h3>
              <p><strong>Name:</strong> {selected.customer_name}</p>
              <p><strong>Email:</strong> {selected.customer_email}</p>
              <p><strong>Phone:</strong> {selected.customer_phone}</p>

              <h3>Delivery address</h3>
              <p>{selected.address_line1}</p>
              <p>
                {selected.city}, {selected.province}, {selected.postal_code}
              </p>

              <h3>Products ordered</h3>
              {orderItems(selected.id).map((item) => (
                <div className="admin-item" key={item.id}>
                  <span>
                    {item.product_name} × {item.quantity}
                    <small>{item.pricing_type} price</small>
                  </span>
                  <strong>{money(item.line_total)}</strong>
                </div>
              ))}

              <h3>Payment and total</h3>
              <p><strong>Payment method:</strong> {selected.payment_method}</p>
              <p><strong>Total:</strong> {money(selected.subtotal)}</p>
              <p><strong>Notes:</strong> {selected.notes || 'None'}</p>

              <h3>Update order status</h3>
              <select
                value={selected.status}
                disabled={saving}
                onChange={(event) =>
                  updateStatus(selected.id, event.target.value)
                }
              >
                {STATUSES.map((status) => (
                  <option value={status} key={status}>{status}</option>
                ))}
              </select>

              {saving && <p>Updating order...</p>}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
