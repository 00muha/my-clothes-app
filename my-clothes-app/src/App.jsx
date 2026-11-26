// src/App.jsx
import React, { useState, useEffect } from 'react';
import { initialProducts } from './data/products';

// Named Exports (2)
import { Navbar } from './components/Navbar';
import { LoginModal } from './components/LoginModal';

// Default Exports (2 + App = 3)
import ProductGrid from './components/ProductGrid';
import CartDrawer from './components/CartDrawer';

function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);

  // Member database saved in browser localStorage
  const [membersDatabase, setMembersDatabase] = useState(() => {
    const saved = localStorage.getItem('interlude_members');
    return saved ? JSON.parse(saved) : [];
  });
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    localStorage.setItem('interlude_members', JSON.stringify(membersDatabase));
  }, [membersDatabase]);

  // Filter items when user types: hoodies, pants, jeans, jorts, shirts
  const filteredProducts = initialProducts.filter((item) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      item.category.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q)
    );
  });

  // Add item with selected size (Medium or Large) to Cart
  const handleAddToCart = (product, size) => {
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
        currentUser={currentUser}
        onResetHome={() => setSearchQuery('')}
      />

      <ProductGrid
        products={filteredProducts}
        searchQuery={searchQuery}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />

      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        currentUser={currentUser}
        onLogin={handleLogin}
        onLogout={handleLogout}
        membersDatabase={membersDatabase}
      />
    </div>
  );
}

export default App;