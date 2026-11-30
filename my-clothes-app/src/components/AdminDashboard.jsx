import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft, BarChart3, Boxes, CircleDollarSign, ClipboardCheck, Menu,
  ShoppingBag, Store,
  LogOut, Plus, Search,
} from 'lucide-react';

const ADMIN_PIN = '0000';

const fmt = (value) => `KES ${Number(value || 0).toLocaleString()}`;

const initialSalesChannels = [
  { name: 'Website', enabled: true },
  { name: 'Instagram', enabled: true },
  { name: 'TikTok', enabled: true },
  { name: 'WhatsApp', enabled: true },
  { name: 'Walk-in', enabled: true },
];

function loadJson(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

export default function AdminDashboard({ products, onExit }) {
  const [authenticated, setAuthenticated] = useState(() => sessionStorage.getItem('interlude_admin') === 'true');
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [search, setSearch] = useState('');

  const [orders, setOrders] = useState(() => loadJson('interlude_orders', []));
  const [stock, setStock] = useState(() => loadJson('interlude_stock', {}));
  const [channels, setChannels] = useState(() => loadJson('interlude_sales_channels', initialSalesChannels));
  const [manualSales, setManualSales] = useState(() => loadJson('interlude_manual_sales', []));

  const [manualForm, setManualForm] = useState({
    customer: '', channel: 'Instagram', amount: '', payment: 'Confirmed', items: '', date: new Date().toISOString().slice(0, 10),
  });

  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => localStorage.setItem('interlude_orders', JSON.stringify(orders)), [orders]);
  useEffect(() => localStorage.setItem('interlude_stock', JSON.stringify(stock)), [stock]);
  useEffect(() => localStorage.setItem('interlude_sales_channels', JSON.stringify(channels)), [channels]);
  useEffect(() => localStorage.setItem('interlude_manual_sales', JSON.stringify(manualSales)), [manualSales]);

  const confirmedRevenue = useMemo(() => {
    const orderRevenue = orders
      .filter((order) => order.paymentStatus === 'Confirmed')
      .reduce((sum, order) => sum + Number(order.total || 0), 0);
    const manualRevenue = manualSales
      .filter((sale) => sale.payment === 'Confirmed')
      .reduce((sum, sale) => sum + Number(sale.amount || 0), 0);
    return orderRevenue + manualRevenue;
  }, [orders, manualSales]);

  const confirmedCost = useMemo(() => orders
    .filter((order) => order.paymentStatus === 'Confirmed')
    .reduce((sum, order) => sum + (order.items || []).reduce((itemSum, item) => {
      const value = stock[item.id];
      const cost = value && typeof value === 'object' ? Number(value.cost || 0) : 0;
      return itemSum + cost * Number(item.quantity || 1);
    }, 0), 0), [orders, stock]);

  const refundedAmount = useMemo(() => orders
    .filter((order) => order.refundStatus === 'Refunded')
    .reduce((sum, order) => sum + Number(order.total || 0), 0), [orders]);

  const pendingPayments = useMemo(() => orders
    .filter((order) => order.paymentStatus !== 'Confirmed')
    .reduce((sum, order) => sum + Number(order.total || 0), 0), [orders]);

  const netIncome = confirmedRevenue - confirmedCost - refundedAmount;

  const updateOrder = (id, field, value) => {
    setOrders((current) => current.map((order) => order.id === id ? { ...order, [field]: value } : order));
  };

  const handleLogin = (event) => {
    event.preventDefault();
    if (pin === ADMIN_PIN) {
      sessionStorage.setItem('interlude_admin', 'true');
      setAuthenticated(true);
      setPinError('');
    } else {
      setPinError('Incorrect admin PIN');
    }
  };

  const addManualSale = (event) => {
    event.preventDefault();
    if (!manualForm.customer || !manualForm.amount) return;
    setManualSales((current) => [{
      id: `MS-${Date.now()}`,
      ...manualForm,
      amount: Number(manualForm.amount),
      createdAt: new Date().toISOString(),
    }, ...current]);
    setManualForm({ customer: '', channel: 'Instagram', amount: '', payment: 'Confirmed', items: '', date: new Date().toISOString().slice(0, 10) });
  };

  const filteredOrders = orders.filter((order) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return `${order.id} ${order.customer} ${order.channel}`.toLowerCase().includes(q);
  });

  const getProductStock = (productId) => {
    const value = stock[productId];
    if (value && typeof value === 'object') {
      return {
        medium: value.medium === '' ? '' : Number(value.medium || 0),
        large: value.large === '' ? '' : Number(value.large || 0),
        cost: value.cost === '' ? '' : Number(value.cost || 0),
        selling: value.selling === '' ? '' : Number(value.selling || 0),
      };
    }
    return {
      medium: Number(value || 0),
      large: 0,
      cost: 0,
      selling: 0,
    };
  };

  const updateProductStock = (productId, field, value) => {
    setStock((current) => ({
      ...current,
      [productId]: {
        ...getProductStock(productId),
        [field]: value === '' ? '' : Math.max(0, Number(value)),
      },
    }));
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-neutral-950 text-white flex items-center justify-center p-6">
        <form onSubmit={handleLogin} className="w-full max-w-sm rounded-3xl border border-white/10 bg-neutral-900 p-8 shadow-2xl">
          <button type="button" onClick={onExit} className="mb-8 flex items-center gap-2 text-sm text-neutral-400 hover:text-white">
            <ArrowLeft size={16} /> Back to store
          </button>
          <div className="mb-8">
            <p className="text-xs font-bold tracking-[0.25em] text-neutral-500">INTERLUDE.</p>
            <h1 className="mt-2 text-3xl font-black">Admin access</h1>
            <p className="mt-2 text-sm text-neutral-400">Enter your superuser PIN.</p>
          </div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-neutral-400">Admin PIN</label>
          <input
            type="password"
            inputMode="numeric"
            maxLength={8}
            value={pin}
            onChange={(event) => setPin(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-center text-xl tracking-[0.5em] outline-none focus:border-white"
            autoFocus
          />
          {pinError && <p className="mt-3 text-sm font-medium text-red-400">{pinError}</p>}
          <button type="submit" className="mt-5 w-full rounded-xl bg-white py-3 text-sm font-black text-black">Open dashboard</button>
        </form>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'inventory', label: 'Stock', icon: Boxes },
    { id: 'returns', label: 'Returns', icon: Menu },
    { id: 'channels', label: 'Sales channels', icon: Store },
    { id: 'manual', label: 'Manual sales', icon: Plus },
  ];

  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-900">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/25"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-neutral-950 px-4 py-6 text-white transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="mb-10 flex h-10 items-center gap-3">
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl hover:bg-white/10"
          >
            <Menu size={20} />
          </button>
          <span className="text-lg font-black whitespace-nowrap">Interlude.</span>
        </div>
        {sidebarOpen && (
          <nav className="space-y-1">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => {
                  setActiveTab(id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold transition ${activeTab === id ? 'bg-white text-black' : 'text-neutral-400 hover:bg-white/5 hover:text-white'}`}
              >
                <Icon size={18} /> {label}
              </button>
            ))}
          </nav>
        )}
        <button
          type="button"
          onClick={() => {
            sessionStorage.removeItem('interlude_admin');
            onExit();
          }}
          className="absolute bottom-6 left-4 flex h-12 items-center justify-center gap-3 rounded-xl border border-white/10 px-4 text-sm font-bold text-neutral-300 hover:bg-white hover:text-black"
          style={{ width: '224px' }}
        >
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </aside>

      <main className="min-h-screen w-full p-6">
        <div className="mx-auto max-w-7xl">
          <header className="mb-8 flex items-end justify-between">
            <div className="flex items-center gap-4">
              <button
                type="button"
                aria-label="Open sidebar"
                onClick={() => setSidebarOpen(true)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-neutral-300 bg-white hover:border-black"
              >
                <Menu size={22} />
              </button>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-neutral-400">Superuser dashboard</p>
                <h1 className="mt-1 text-3xl font-black">{tabs.find((tab) => tab.id === activeTab)?.label}</h1>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {activeTab === 'orders' && (
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                  <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search orders" className="rounded-xl border border-neutral-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-black" />
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  sessionStorage.removeItem('interlude_admin');
                  onExit();
                }}
                className="rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-sm font-bold text-neutral-700 hover:border-black hover:text-black"
              >
                Logout
              </button>
            </div>
          </header>

          {activeTab === 'overview' && (
            <div className="space-y-6">
              <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: 'Net income', value: fmt(netIncome), icon: CircleDollarSign, tone: 'bg-emerald-500' },
                  { label: 'Confirmed sales', value: fmt(confirmedRevenue), icon: BarChart3, tone: 'bg-blue-500' },
                  { label: 'Pending payment', value: fmt(pendingPayments), icon: ClipboardCheck, tone: 'bg-amber-500' },
                  { label: 'Refunded', value: fmt(refundedAmount), icon: Menu, tone: 'bg-red-500' },
                ].map(({ label, value, icon: Icon, tone }) => (
                  <article key={label} className="rounded-2xl border border-neutral-200 bg-white p-5">
                    <div className={`mb-5 flex h-10 w-10 items-center justify-center rounded-xl text-white ${tone}`}><Icon size={19} /></div>
                    <p className="text-xs font-bold uppercase tracking-wider text-neutral-400">{label}</p>
                    <p className="mt-1 text-2xl font-black">{value}</p>
                  </article>
                ))}
              </section>

              <section className="grid gap-6 lg:grid-cols-3">
                <article className="rounded-2xl border border-neutral-200 bg-white p-5 lg:col-span-3">
                  <div className="mb-5 flex items-end justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-neutral-400">Income overview</p>
                      <h2 className="mt-1 text-xl font-black">Net income graph</h2>
                    </div>
                    <p className="text-sm font-black text-emerald-600">{fmt(netIncome)}</p>
                  </div>
                  <div className="grid h-52 grid-cols-4 items-end gap-4 rounded-xl border border-neutral-100 bg-neutral-50 px-5 pt-5">
                    {[
                      { label: 'Revenue', value: confirmedRevenue, color: 'bg-neutral-950' },
                      { label: 'Cost', value: confirmedCost, color: 'bg-neutral-400' },
                      { label: 'Refunded', value: refundedAmount, color: 'bg-red-500' },
                      { label: 'Net profit', value: netIncome, color: 'bg-emerald-500' },
                    ].map((bar) => {
                      const maxValue = Math.max(confirmedRevenue, confirmedCost, refundedAmount, netIncome, 1);
                      const height = Math.max(8, Math.round((Math.abs(bar.value) / maxValue) * 155));
                      return (
                        <div key={bar.label} className="flex h-full flex-col items-center justify-end pb-3">
                          <span className="mb-2 text-[11px] font-black text-neutral-700">{fmt(bar.value)}</span>
                          <div className={`w-full max-w-20 rounded-t-lg ${bar.color}`} style={{ height }} />
                          <span className="mt-2 text-[11px] font-bold text-neutral-500">{bar.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </article>
              </section>

              <section className="grid gap-6 lg:grid-cols-3">
                <article className="rounded-2xl border border-neutral-200 bg-white p-5 lg:col-span-2">
                  <h2 className="font-black">Recent orders</h2>
                  {orders.length === 0 ? (
                    <div className="py-16 text-center text-sm text-neutral-400">Orders placed through the store or entered manually will appear here.</div>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {orders.slice(0, 6).map((order) => (
                        <div key={order.id} className="flex items-center justify-between border-b border-neutral-100 pb-3">
                          <div><p className="font-bold">{order.id}</p><p className="text-xs text-neutral-500">{order.customer} • {order.channel}</p></div>
                          <div className="text-right"><p className="font-black">{fmt(order.total)}</p><p className="text-xs text-neutral-500">{order.dispatchStatus}</p></div>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
                <article className="rounded-2xl border border-neutral-200 bg-white p-5">
                  <h2 className="font-black">Operations</h2>
                  <div className="mt-5 space-y-4">
                    {[['Orders', orders.length], ['Pending dispatch', orders.filter((order) => order.dispatchStatus !== 'Dispatched').length], ['Active channels', channels.filter((channel) => channel.enabled).length], ['Low stock items', products.filter((product) => {
                      const productStock = getProductStock(product.id);
                      return productStock.medium + productStock.large <= 2;
                    }).length]].map(([label, value]) => (
                      <div key={label} className="flex justify-between border-b border-neutral-100 pb-3"><span className="text-sm text-neutral-500">{label}</span><strong>{value}</strong></div>
                    ))}
                  </div>
                </article>
              </section>
            </div>
          )}

          {activeTab === 'orders' && (
            <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
              <div className="grid grid-cols-[1fr_1.2fr_.8fr_.8fr_.8fr_.8fr] gap-4 border-b border-neutral-200 px-5 py-3 text-[11px] font-black uppercase tracking-wider text-neutral-400">
                <span>Order</span><span>Customer</span><span>Payment</span><span>Dispatch</span><span>Refund</span><span>Return</span>
              </div>
              {filteredOrders.length === 0 ? (
                <div className="py-20 text-center text-sm text-neutral-400">No orders found.</div>
              ) : filteredOrders.map((order) => (
                <div key={order.id} className="grid grid-cols-[1fr_1.2fr_.8fr_.8fr_.8fr_.8fr] items-center gap-4 border-b border-neutral-100 px-5 py-4 text-sm">
                  <div><p className="font-black">{order.id}</p><p className="text-xs text-neutral-500">{fmt(order.total)} • {order.channel}</p></div>
                  <div><p className="font-bold">{order.customer}</p><p className="text-xs text-neutral-500">{order.phone || 'No phone'}</p></div>
                  <select value={order.paymentStatus} onChange={(event) => updateOrder(order.id, 'paymentStatus', event.target.value)} className="rounded-lg border border-neutral-300 px-2 py-2 text-xs font-bold">
                    <option>Pending</option><option>Confirmed</option><option>Failed</option>
                  </select>
                  <select value={order.dispatchStatus} onChange={(event) => updateOrder(order.id, 'dispatchStatus', event.target.value)} className="rounded-lg border border-neutral-300 px-2 py-2 text-xs font-bold">
                    <option>Processing</option><option>Packed</option><option>Dispatched</option><option>Delivered</option>
                  </select>
                  <select value={order.refundStatus} onChange={(event) => updateOrder(order.id, 'refundStatus', event.target.value)} className="rounded-lg border border-neutral-300 px-2 py-2 text-xs font-bold">
                    <option>None</option><option>Requested</option><option>Refunded</option>
                  </select>
                  <select value={order.returnStatus} onChange={(event) => updateOrder(order.id, 'returnStatus', event.target.value)} className="rounded-lg border border-neutral-300 px-2 py-2 text-xs font-bold">
                    <option>None</option><option>Requested</option><option>Received</option><option>Restocked</option>
                  </select>
                </div>
              ))}
            </section>
          )}

          {activeTab === 'inventory' && (
            <section className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
              {products.map((product) => {
                const productStock = getProductStock(product.id);
                const unitProfit = Number(productStock.selling || 0) - Number(productStock.cost || 0);

                return (
                  <article key={product.id} className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
                    <div className="flex gap-4">
                      <div className="h-28 w-24 shrink-0 overflow-hidden rounded-xl border border-neutral-100 bg-neutral-100">
                        {product.image ? (
                          <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full items-center justify-center text-neutral-300"><Boxes size={24} /></div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-base font-black">{product.name}</p>
                        <p className="mt-1 text-xs font-bold uppercase tracking-wider text-neutral-400">{product.category}</p>
                        <div className="mt-3 rounded-lg bg-neutral-50 px-3 py-2 text-xs font-bold text-neutral-600">
                          Profit / unit: <span className={unitProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}>{fmt(unitProfit)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <label className="text-xs font-bold text-neutral-500">
                        Medium stock
                        <input
                          type="number"
                          min="0"
                          value={productStock.medium}
                          onChange={(event) => updateProductStock(product.id, 'medium', event.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-neutral-300 px-3 py-3 text-base font-black text-neutral-900 outline-none focus:border-black"
                        />
                      </label>
                      <label className="text-xs font-bold text-neutral-500">
                        Large stock
                        <input
                          type="number"
                          min="0"
                          value={productStock.large}
                          onChange={(event) => updateProductStock(product.id, 'large', event.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-neutral-300 px-3 py-3 text-base font-black text-neutral-900 outline-none focus:border-black"
                        />
                      </label>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <label className="text-xs font-bold text-neutral-500">
                        Cost price
                        <input
                          type="number"
                          min="0"
                          value={productStock.cost}
                          onChange={(event) => updateProductStock(product.id, 'cost', event.target.value)}
                          placeholder="KES"
                          className="mt-1.5 w-full rounded-xl border border-neutral-300 px-3 py-3 text-base font-black text-neutral-900 outline-none focus:border-black"
                        />
                      </label>
                      <label className="text-xs font-bold text-neutral-500">
                        Selling price
                        <input
                          type="number"
                          min="0"
                          value={productStock.selling}
                          onChange={(event) => updateProductStock(product.id, 'selling', event.target.value)}
                          placeholder="KES"
                          className="mt-1.5 w-full rounded-xl border border-neutral-300 px-3 py-3 text-base font-black text-neutral-900 outline-none focus:border-black"
                        />
                      </label>
                    </div>
                  </article>
                );
              })}
            </section>
          )}

          {activeTab === 'returns' && (
            <section className="grid gap-4 lg:grid-cols-2">
              {orders.filter((order) => order.refundStatus !== 'None' || order.returnStatus !== 'None').length === 0 ? (
                <div className="col-span-full rounded-2xl border border-dashed border-neutral-300 bg-white py-20 text-center text-sm text-neutral-400">
                  No refunds or returns currently require attention.
                </div>
              ) : orders.filter((order) => order.refundStatus !== 'None' || order.returnStatus !== 'None').map((order) => (
                <article key={order.id} className="rounded-2xl border border-neutral-200 bg-white p-5">
                  <div className="flex justify-between">
                    <div><p className="font-black">{order.id}</p><p className="text-xs text-neutral-500">{order.customer}</p></div>
                    <p className="font-black">{fmt(order.total)}</p>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <select value={order.refundStatus} onChange={(event) => updateOrder(order.id, 'refundStatus', event.target.value)} className="rounded-lg border border-neutral-300 px-3 py-2 text-sm">
                      <option>None</option><option>Requested</option><option>Refunded</option>
                    </select>
                    <select value={order.returnStatus} onChange={(event) => updateOrder(order.id, 'returnStatus', event.target.value)} className="rounded-lg border border-neutral-300 px-3 py-2 text-sm">
                      <option>None</option><option>Requested</option><option>Received</option><option>Restocked</option>
                    </select>
                  </div>
                </article>
              ))}
            </section>
          )}

          {activeTab === 'channels' && (
            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {channels.map((channel, index) => (
                <article key={channel.name} className="rounded-2xl border border-neutral-200 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-neutral-950 text-white"><Store size={18} /></div>
                      <div><p className="font-black">{channel.name}</p><p className="text-xs text-neutral-500">Sales channel</p></div>
                    </div>
                    <button
                      onClick={() => setChannels((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, enabled: !item.enabled } : item))}
                      className={`h-6 w-11 rounded-full p-1 transition ${channel.enabled ? 'bg-emerald-500' : 'bg-neutral-300'}`}
                    >
                      <span className={`block h-4 w-4 rounded-full bg-white transition ${channel.enabled ? 'translate-x-5' : ''}`} />
                    </button>
                  </div>
                </article>
              ))}
              <button
                onClick={() => {
                  const name = window.prompt('New sales channel name');
                  if (name?.trim()) setChannels((current) => [...current, { name: name.trim(), enabled: true }]);
                }}
                className="flex min-h-24 items-center justify-center gap-2 rounded-2xl border border-dashed border-neutral-300 bg-white text-sm font-bold text-neutral-500 hover:border-black hover:text-black"
              >
                <Plus size={17} /> Add platform
              </button>
            </section>
          )}

          {activeTab === 'manual' && (
            <section className="grid gap-6 lg:grid-cols-[380px_1fr]">
              <form onSubmit={addManualSale} className="h-fit rounded-2xl border border-neutral-200 bg-white p-5">
                <h2 className="mb-5 font-black">Add sale</h2>
                <div className="space-y-3">
                  <input required placeholder="Customer name" value={manualForm.customer} onChange={(event) => setManualForm({ ...manualForm, customer: event.target.value })} className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm" />
                  <select value={manualForm.channel} onChange={(event) => setManualForm({ ...manualForm, channel: event.target.value })} className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm">
                    {channels.filter((channel) => channel.enabled).map((channel) => <option key={channel.name}>{channel.name}</option>)}
                  </select>
                  <input required type="number" min="0" placeholder="Amount (KES)" value={manualForm.amount} onChange={(event) => setManualForm({ ...manualForm, amount: event.target.value })} className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm" />
                  <input placeholder="Items sold" value={manualForm.items} onChange={(event) => setManualForm({ ...manualForm, items: event.target.value })} className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm" />
                  <input type="date" value={manualForm.date} onChange={(event) => setManualForm({ ...manualForm, date: event.target.value })} className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm" />
                  <select value={manualForm.payment} onChange={(event) => setManualForm({ ...manualForm, payment: event.target.value })} className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm">
                    <option>Confirmed</option><option>Pending</option>
                  </select>
                  <button type="submit" className="w-full rounded-xl bg-black py-3 text-sm font-black text-white">Add sale</button>
                </div>
              </form>

              <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                <div className="grid grid-cols-[1.2fr_1fr_.8fr_.8fr] gap-4 border-b border-neutral-200 px-5 py-3 text-[11px] font-black uppercase tracking-wider text-neutral-400">
                  <span>Customer</span><span>Channel</span><span>Amount</span><span>Status</span>
                </div>
                {manualSales.length === 0 ? (
                  <div className="py-20 text-center text-sm text-neutral-400">No manual sales recorded.</div>
                ) : manualSales.map((sale) => (
                  <div key={sale.id} className="grid grid-cols-[1.2fr_1fr_.8fr_.8fr] items-center gap-4 border-b border-neutral-100 px-5 py-4 text-sm">
                    <div><p className="font-bold">{sale.customer}</p><p className="text-xs text-neutral-500">{sale.date}</p></div>
                    <p>{sale.channel}</p>
                    <p className="font-black">{fmt(sale.amount)}</p>
                    <p className={`text-xs font-bold ${sale.payment === 'Confirmed' ? 'text-emerald-600' : 'text-amber-600'}`}>{sale.payment}</p>
                  </div>
                ))}
              </section>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
