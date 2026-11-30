// src/App.jsx
import { useState, useEffect } from 'react';
import { initialProducts } from './data/products';

// Named Exports (2)
import { Navbar } from './components/Navbar';
import { LoginModal } from './components/LoginModal';
import { getSoldOut } from './data/stock';

// Default Exports (2 + App = 3)
import ProductGrid from './components/ProductGrid';
import CartDrawer from './components/CartDrawer';
import AdminDashboard from './components/AdminDashboard';

function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isAdminView, setIsAdminView] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(() => window.location.hash === '#admin');
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(() => sessionStorage.getItem('interlude_admin') === 'true');

  // Member database saved in browser localStorage
  const [membersDatabase, setMembersDatabase] = useState(() => {
    const saved = localStorage.getItem('interlude_members');
    return saved ? JSON.parse(saved) : [];
  });
  const [currentUser, setCurrentUser] = useState(null);

  const [productStock, setProductStock] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('interlude_stock') || '{}');
    } catch {
      return {};
    }
  });

  useEffect(() => {
    localStorage.setItem('interlude_members', JSON.stringify(membersDatabase));
  }, [membersDatabase]);

  useEffect(() => {
    const handleHash = () => setIsAdminOpen(window.location.hash === '#admin');
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  useEffect(() => {
    const syncStock = () => {
      try {
        setProductStock(JSON.parse(localStorage.getItem('interlude_stock') || '{}'));
      } catch {
        setProductStock({});
      }
    };

    window.addEventListener('interlude-stock-updated', syncStock);
    window.addEventListener('storage', syncStock);
    return () => {
      window.removeEventListener('interlude-stock-updated', syncStock);
      window.removeEventListener('storage', syncStock);
    };
  }, []);

  const pricedProducts = initialProducts.map((item) => {
    const stockValue = productStock[item.id];
    const sellingPrice = stockValue && typeof stockValue === 'object'
      ? Number(stockValue.selling || 0)
      : 0;

    return {
      ...item,
      price: sellingPrice > 0 ? sellingPrice : item.price,
      soldOut: getSoldOut(stockValue),
    };
  });

  // Filter items when user types: hoodies, pants, jeans, jorts, shirts
  const filteredProducts = pricedProducts.filter((item) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      item.category.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q)
    );
  });

  // Add item with selected size (Medium or Large) to Cart
  const handleAddToCart = (product, size) => {
    if (getSoldOut(productStock[product.id])[size]) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id && i.size === size);
      if (existing) {
        return prev.map((i) =>
          i.id === product.id && i.size === size
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      }
      return [...prev, { ...product, size, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const handleRemoveItem = (id, size) => {
    setCart((prev) => prev.filter((item) => !(item.id === id && item.size === size)));
  };

  const handleClearCart = () => setCart([]);

  const handleLogin = (memberData) => {
    setCurrentUser(memberData);
    setMembersDatabase((prev) => [memberData, ...prev]);
    setIsLoginOpen(false);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setIsLoginOpen(false);
  };

  const handleAdminAuthenticate = () => {
    sessionStorage.setItem('interlude_admin', 'true');
    setIsAdminAuthenticated(true);
  };

  const handleAdminExit = () => {
    setIsAdminView(false);
    setIsAdminOpen(false);
    window.location.hash = '';
  };

  const handleAdminLogout = () => {
    sessionStorage.removeItem('interlude_admin');
    setIsAdminAuthenticated(false);
    handleAdminExit();
  };

  const handleCheckout = (cart, paymentMethod, phone = '') => {
    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const savedOrders = JSON.parse(localStorage.getItem('interlude_orders') || '[]');
    const order = {
      id: `WEB-${Date.now()}`,
      customer: 'Website customer',
      phone,
      channel: 'Website',
      items: cart,
      total,
      paymentStatus: paymentMethod === 'mpesa' ? 'Pending' : 'Confirmed',
      dispatchStatus: 'Processing',
      refundStatus: 'None',
      returnStatus: 'None',
      createdAt: new Date().toISOString(),
    };
    localStorage.setItem('interlude_orders', JSON.stringify([order, ...savedOrders]));
  };

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <Navbar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        cartCount={totalCartItems}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenLogin={() => setIsLoginOpen(true)}
        isAdminPage={isAdminView || isAdminOpen}
        isAdminLoggedIn={isAdminAuthenticated}
        onAdminLogout={handleAdminLogout}
        currentUser={currentUser}
        onResetHome={() => setSearchQuery('')}
        onOpenAdmin={() => {
          setIsAdminView(true);
          window.location.hash = 'admin';
        }}
      />

      {isAdminView || isAdminOpen ? (
        <AdminDashboard
          products={initialProducts}
          authenticated={isAdminAuthenticated}
          onAuthenticate={handleAdminAuthenticate}
          onExit={handleAdminExit}
        />
      ) : (
        <ProductGrid
          products={filteredProducts}
          searchQuery={searchQuery}
          onAddToCart={handleAddToCart}
        />
      )}

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onCheckout={handleCheckout}
      />

      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        currentUser={currentUser}
        onLogin={handleLogin}
        onLogout={handleLogout}
        onAdminLogin={() => {
          setIsLoginOpen(false);
          setIsAdminView(true);
          handleAdminAuthenticate();
          window.location.hash = 'admin';
        }}
      />
    </div>
  );
}

export default App;