import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft, BarChart3, Boxes, Menu, ShoppingBag, Store,
  Plus, Receipt, Search, Trash2,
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

const emptySaleLine = () => ({
  key: `${Date.now()}-${Math.random()}`, productId: '', size: 'Medium', quantity: '1', amount: '',
});

const currentTime = () => Date.now();

const emptySaleForm = () => ({
  customer: '', channel: 'Instagram', lines: [emptySaleLine()], payment: 'Confirmed', date: new Date().toISOString().slice(0, 10),
});

function loadJson(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

export default function AdminDashboard({ products, authenticated, onAuthenticate, onExit }) {
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [search, setSearch] = useState('');

  const [orders, setOrders] = useState(() => loadJson('interlude_orders', []));
  const [stock, setStock] = useState(() => loadJson('interlude_stock', {}));
  const [channels, setChannels] = useState(() => loadJson('interlude_sales_channels', initialSalesChannels));
  const [manualSales, setManualSales] = useState(() => loadJson('interlude_manual_sales', []));

  const [manualForm, setManualForm] = useState(emptySaleForm);
  const [saleError, setSaleError] = useState('');
  const [saleMessage, setSaleMessage] = useState('');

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

  // Cost price is for one piece, so every cost is cost price x pieces sold.
  const unitCostOf = (productId) => {
    const value = stock[productId];
    return value && typeof value === 'object' ? Number(value.cost || 0) : 0;
  };

  // Use the cost saved with the sale; if none was set then, use today's cost price.
  const saleCost = (sale) => (sale.productId
    ? (Number(sale.unitCost) || unitCostOf(sale.productId)) * Number(sale.quantity || 1)
    : 0);

  const saleProfit = (sale) => Number(sale.amount || 0) - saleCost(sale);

  const orderCost = orders
    .filter((order) => order.paymentStatus === 'Confirmed')
    .reduce((sum, order) => sum + (order.items || []).reduce(
      (itemSum, item) => itemSum + unitCostOf(item.id) * Number(item.quantity || 1), 0,
    ), 0);

  const confirmedSales = manualSales.filter((sale) => sale.payment === 'Confirmed');
  const manualCost = confirmedSales.reduce((sum, sale) => sum + saleCost(sale), 0);
  const confirmedCost = orderCost + manualCost;

  const refundedAmount = useMemo(() => orders
    .filter((order) => order.refundStatus === 'Refunded')
    .reduce((sum, order) => sum + Number(order.total || 0), 0), [orders]);

  const netIncome = confirmedRevenue - confirmedCost - refundedAmount;

  const updateOrder = (id, field, value) => {
    setOrders((current) => current.map((order) => order.id === id ? { ...order, [field]: value } : order));
  };

  const handleLogin = (event) => {
    event.preventDefault();
    if (pin === ADMIN_PIN) {
      onAuthenticate();
      setPinError('');
    } else {
      setPinError('Incorrect admin PIN');
    }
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

  const saveStock = (nextStock) => {
    setStock(nextStock);
    localStorage.setItem('interlude_stock', JSON.stringify(nextStock));
    window.dispatchEvent(new Event('interlude-stock-updated'));
  };

  const updateProductStock = (productId, field, value) => saveStock({
    ...stock,
    [productId]: {
      ...getProductStock(productId),
      [field]: value === '' ? '' : Math.max(0, Number(value)),
    },
  });

  const findProduct = (productId) => products.find((item) => String(item.id) === String(productId));

  const clearSaleNotes = () => {
    setSaleError('');
    setSaleMessage('');
  };

  const changeSaleForm = (changes) => {
    clearSaleNotes();
    setManualForm((current) => ({ ...current, ...changes }));
  };

  const changeSaleLine = (key, changes) => {
    clearSaleNotes();
    setManualForm((current) => ({
      ...current,
      lines: current.lines.map((line) => {
        if (line.key !== key) return line;
        const next = { ...line, ...changes };
        // Suggest the amount from the price of one piece; it can still be edited.
        if ('productId' in changes || 'quantity' in changes) {
          const product = findProduct(next.productId);
          const unitPrice = product
            ? Number(getProductStock(product.id).selling || 0) || product.price
            : 0;
          next.amount = product && Number(next.quantity) > 0
            ? String(unitPrice * Number(next.quantity))
            : '';
        }
        return next;
      }),
    }));
  };

  const addSaleLine = () => {
    clearSaleNotes();
    setManualForm((current) => ({ ...current, lines: [...current.lines, emptySaleLine()] }));
  };

  const removeSaleLine = (key) => {
    clearSaleNotes();
    setManualForm((current) => ({ ...current, lines: current.lines.filter((line) => line.key !== key) }));
  };

  const saleTotal = manualForm.lines.reduce((sum, line) => sum + Number(line.amount || 0), 0);

  const addManualSale = (event) => {
    event.preventDefault();
    const { lines, ...details } = manualForm;
    if (!details.customer.trim()) return;

    // Take every item from a copy of the stock, and only save if they all fit.
    const nextStock = { ...stock };
    const newSales = [];
    const now = currentTime();

    for (const [index, line] of lines.entries()) {
      const product = findProduct(line.productId);
      const quantity = Number(line.quantity);
      if (!product || line.amount === '') return;

      if (!Number.isInteger(quantity) || quantity < 1) {
        setSaleError('Quantity must be 1 or more.');
        return;
      }

      const sizeKey = line.size.toLowerCase();
      const inStock = Number(getProductStock(product.id)[sizeKey] || 0);
      const record = nextStock[product.id] === stock[product.id]
        ? getProductStock(product.id)
        : nextStock[product.id];
      const available = Number(record[sizeKey] || 0);

      if (quantity > available) {
        setSaleError(inStock === 0
          ? `${product.name} has no ${line.size} in stock. Update it in Stock first.`
          : `Only ${inStock} ${line.size} left for ${product.name}.`);
        return;
      }

      nextStock[product.id] = { ...record, [sizeKey]: available - quantity };
      newSales.push({
        id: `MS-${now}-${index}`,
        ...details,
        customer: details.customer.trim(),
        productId: product.id,
        productName: product.name,
        category: product.category,
        size: line.size,
        quantity,
        unitCost: Number(record.cost || 0),
        amount: Number(line.amount),
        createdAt: new Date(now).toISOString(),
      });
    }

    saveStock(nextStock);
    setManualSales((current) => [...newSales, ...current]);
    setManualForm({ ...emptySaleForm(), channel: details.channel });
    setSaleError('');
    setSaleMessage(`Sale added: ${newSales.length} ${newSales.length === 1 ? 'item' : 'items'}, ${fmt(saleTotal)}.`);
  };

  const updateSalePayment = (id, payment) => {
    setManualSales((current) => current.map((sale) => (sale.id === id ? { ...sale, payment } : sale)));
  };

  const removeSale = (sale) => {
    const question = sale.productId
      ? 'Remove this sale and put the pieces back in stock?'
      : 'Remove this sale?';
    if (!window.confirm(question)) return;

    if (sale.productId) {
      const sizeKey = sale.size.toLowerCase();
      const productStock = getProductStock(sale.productId);
      saveStock({
        ...stock,
        [sale.productId]: {
          ...productStock,
          [sizeKey]: Number(productStock[sizeKey] || 0) + Number(sale.quantity || 1),
        },
      });
    }
    setManualSales((current) => current.filter((item) => item.id !== sale.id));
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
    { id: 'sales', label: 'Sales', icon: Receipt },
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
                  setSaleMessage('');
                  setSaleError('');
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold transition ${activeTab === id ? 'bg-white text-black' : 'text-neutral-400 hover:bg-white/5 hover:text-white'}`}
              >
                <Icon size={18} /> {label}
              </button>
            ))}
          </nav>
        )}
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
            </div>
          </header>

          {activeTab === 'overview' && (
            <div className="space-y-6">
              <section className="rounded-2xl border border-neutral-200 bg-white p-6">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-neutral-400">Net profit</p>
                <p className={`mt-2 text-4xl font-black ${netIncome >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{fmt(netIncome)}</p>
                <p className="mt-2 text-sm text-neutral-500">Confirmed sales minus cost and refunded amounts.</p>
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
                  <div className="flex h-52 items-end justify-center rounded-xl border border-neutral-100 bg-neutral-50 px-8 pb-5 pt-5">
                    <div className="flex h-full w-full max-w-xs flex-col items-center justify-end">
                      <span className={`mb-2 text-sm font-black ${netIncome >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{fmt(netIncome)}</span>
                      <div
                        className={`w-24 rounded-t-xl ${netIncome >= 0 ? 'bg-emerald-500' : 'bg-red-500'}`}
                        style={{ height: netIncome === 0 ? 16 : Math.min(155, Math.max(16, Math.round(Math.log10(Math.abs(netIncome) + 1) * 45))) }}
                      />
                      <span className="mt-2 text-xs font-bold text-neutral-500">Net profit</span>
                    </div>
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
                      return Number(productStock.medium || 0) + Number(productStock.large || 0) <= 2;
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
                        Cost price (1 piece)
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
                        Selling price (1 piece)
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
            <form onSubmit={addManualSale} className="mx-auto max-w-md rounded-2xl border border-neutral-200 bg-white p-5">
              <h2 className="mb-5 font-black">Add sale</h2>
              <div className="space-y-3 text-left">
                <label className="block text-xs font-bold text-neutral-500">Customer name
                  <input required value={manualForm.customer} onChange={(event) => changeSaleForm({ customer: event.target.value })} className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm text-neutral-900" />
                </label>
                {manualForm.lines.map((line, index) => (
                  <fieldset key={line.key} className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-black">Item {index + 1}</span>
                      {manualForm.lines.length > 1 && (
                        <button type="button" aria-label={`Remove item ${index + 1}`} onClick={() => removeSaleLine(line.key)} className="text-neutral-400 hover:text-red-600"><Trash2 size={16} /></button>
                      )}
                    </div>
                    <label className="block text-xs font-bold text-neutral-500">Item sold
                      <select required value={line.productId} onChange={(event) => changeSaleLine(line.key, { productId: event.target.value })} className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm text-neutral-900">
                        <option value="">Choose an item</option>
                        {products.map((product) => {
                          const productStock = getProductStock(product.id);
                          return (
                            <option key={product.id} value={product.id}>
                              {`${product.name} (${product.category}): M ${productStock.medium || 0}, L ${productStock.large || 0}`}
                            </option>
                          );
                        })}
                      </select>
                    </label>
                    <div className="grid grid-cols-3 items-end gap-3">
                      <label className="block text-xs font-bold text-neutral-500">Size
                        <select value={line.size} onChange={(event) => changeSaleLine(line.key, { size: event.target.value })} className="mt-1 w-full rounded-lg border border-neutral-300 px-2 py-2.5 text-sm text-neutral-900">
                          <option>Medium</option><option>Large</option>
                        </select>
                      </label>
                      <label className="block text-xs font-bold text-neutral-500">Quantity
                        <input required type="number" min="1" step="1" value={line.quantity} onChange={(event) => changeSaleLine(line.key, { quantity: event.target.value })} className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm text-neutral-900" />
                      </label>
                      <label className="block text-xs font-bold text-neutral-500">Amount (KES)
                        <input required type="number" min="0" step="any" value={line.amount} onChange={(event) => changeSaleLine(line.key, { amount: event.target.value })} className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm text-neutral-900" />
                      </label>
                    </div>
                  </fieldset>
                ))}
                <button type="button" onClick={addSaleLine} className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-neutral-300 py-3 text-sm font-bold text-neutral-600 hover:border-black hover:text-black">
                  <Plus size={16} /> Add another item
                </button>
                <div className="flex justify-between text-base font-black"><span>Total</span><span>{fmt(saleTotal)}</span></div>
                <label className="block text-xs font-bold text-neutral-500">Channel
                  <select value={manualForm.channel} onChange={(event) => changeSaleForm({ channel: event.target.value })} className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm text-neutral-900">
                    {channels.filter((channel) => channel.enabled).map((channel) => <option key={channel.name}>{channel.name}</option>)}
                  </select>
                </label>
                <label className="block text-xs font-bold text-neutral-500">Date
                  <input type="date" value={manualForm.date} onChange={(event) => changeSaleForm({ date: event.target.value })} className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm text-neutral-900" />
                </label>
                <label className="block text-xs font-bold text-neutral-500">Payment
                  <select value={manualForm.payment} onChange={(event) => changeSaleForm({ payment: event.target.value })} className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-sm text-neutral-900">
                    <option>Confirmed</option><option>Pending</option>
                  </select>
                </label>
                {saleError && <p role="alert" className="text-sm font-bold text-red-600">{saleError}</p>}
                {saleMessage && (
                  <p role="status" className="text-sm font-bold text-emerald-600">
                    {saleMessage}{' '}
                    <button type="button" onClick={() => { setSaleMessage(''); setActiveTab('sales'); }} className="underline">View sales</button>
                  </p>
                )}
                <button type="submit" className="w-full rounded-xl bg-black py-3 text-sm font-black text-white">Add sale</button>
              </div>
            </form>
          )}

          {activeTab === 'sales' && (
            <div className="space-y-5">
              <section className="grid gap-4 sm:grid-cols-3">
                {[
                  ['Confirmed sales', confirmedSales.reduce((sum, sale) => sum + Number(sale.amount || 0), 0)],
                  ['Cost of items sold', manualCost],
                  ['Profit', confirmedSales.reduce((sum, sale) => sum + saleProfit(sale), 0)],
                ].map(([label, value]) => (
                  <article key={label} className="rounded-2xl border border-neutral-200 bg-white p-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-neutral-400">{label}</p>
                    <p className={`mt-1 text-2xl font-black ${label !== 'Profit' ? '' : value >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{fmt(value)}</p>
                  </article>
                ))}
              </section>

              <section className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white text-left">
                <div className="min-w-[860px]">
                  <div className="grid grid-cols-[1.6fr_.8fr_1.1fr_.8fr_.8fr_.8fr_.9fr_40px] gap-4 border-b border-neutral-200 px-5 py-3 text-[11px] font-black uppercase tracking-wider text-neutral-400">
                    <span>Item</span><span>Size</span><span>Customer</span><span>Amount</span><span>Cost</span><span>Profit</span><span>Payment</span><span />
                  </div>
                  {manualSales.length === 0 ? (
                    <div className="py-20 text-center text-sm text-neutral-400">No sales yet. Add one in Manual sales.</div>
                  ) : manualSales.map((sale) => (
                    <div key={sale.id} className="grid grid-cols-[1.6fr_.8fr_1.1fr_.8fr_.8fr_.8fr_.9fr_40px] items-center gap-4 border-b border-neutral-100 px-5 py-4 text-sm">
                      <div><p className="font-bold">{sale.productName || sale.items || 'Not specified'}</p><p className="text-xs text-neutral-500">{sale.category}</p></div>
                      <p>{sale.productId ? `${sale.size} x ${sale.quantity}` : '-'}</p>
                      <div><p className="font-bold">{sale.customer}</p><p className="text-xs text-neutral-500">{sale.channel} • {sale.date}</p></div>
                      <p className="font-black">{fmt(sale.amount)}</p>
                      <p>{sale.productId ? fmt(saleCost(sale)) : '-'}</p>
                      <p className={`font-black ${!sale.productId ? '' : saleProfit(sale) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{sale.productId ? fmt(saleProfit(sale)) : '-'}</p>
                      <select aria-label="Payment" value={sale.payment} onChange={(event) => updateSalePayment(sale.id, event.target.value)} className="rounded-lg border border-neutral-300 px-2 py-2 text-xs font-bold">
                        <option>Confirmed</option><option>Pending</option>
                      </select>
                      <button type="button" aria-label="Remove sale" onClick={() => removeSale(sale)} className="text-neutral-400 hover:text-red-600"><Trash2 size={16} /></button>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
