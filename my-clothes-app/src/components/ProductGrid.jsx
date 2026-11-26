// src/components/ProductGrid.jsx
import React, { useState } from 'react';

const ProductGrid = ({ products, searchQuery, onAddToCart }) => {
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedSize, setSelectedSize] = useState('Medium');

  const handleOpenProduct = (item) => {
    setSelectedProduct(item);
    setSelectedSize('Medium'); // Default selection
  };

  const handleConfirmAdd = () => {
    if (!selectedProduct) return;
    onAddToCart(selectedProduct, selectedSize);
    setSelectedProduct(null);
  };

  return (
    <main className="max-w-7xl mx-auto px-6 py-10">
      {/* Header showing current filter or all 32 items */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 border-b border-neutral-200 pb-4">
        <div>
          <h1 className="text-2xl font-extrabold uppercase tracking-tight text-neutral-900">
            {searchQuery ? `Showing results for "${searchQuery}"` : 'All Pieces (32 Items)'}
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Click any piece to select Medium or Large and add to your bag.
          </p>
        </div>
        <span className="text-xs font-semibold uppercase tracking-widest text-neutral-400 mt-2 sm:mt-0">
          {products.length} {products.length === 1 ? 'Piece' : 'Pieces'} Available
        </span>
      </div>

      {/* Empty Search State */}
      {products.length === 0 ? (
        <div className="text-center py-20 bg-neutral-50 rounded-2xl border border-dashed border-neutral-300">
          <p className="text-lg font-bold text-neutral-800">No items matched "{searchQuery}"</p>
          <p className="text-sm text-neutral-500 mt-1">
            Try searching: <strong>hoodies</strong>, <strong>pants</strong>, <strong>jeans</strong>,{' '}
            <strong>jorts</strong>, or <strong>shirts</strong>.
          </p>
        </div>
      ) : (
        /* 32-Item Grid Container */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {products.map((item) => (
            <div
              key={item.id}
              onClick={() => handleOpenProduct(item)}
              className="group cursor-pointer bg-white border border-neutral-200 rounded-xl overflow-hidden hover:border-black hover:shadow-md transition flex flex-col"
            >
              {/* Image Placeholder Container (Replace with <img> when you add your photos) */}
              <div className="aspect-[3/4] bg-neutral-100 flex flex-col items-center justify-center p-6 relative group-hover:bg-neutral-200/70 transition">
                <span className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">
                  [{item.category}]
                </span>
                <span className="text-xl font-black text-neutral-700 tracking-tight">
                  {item.image}
                </span>
                <span className="mt-4 text-xs bg-white/90 text-neutral-800 px-3 py-1 rounded-full font-medium shadow-sm">
                  Click to select size
                </span>
              </div>

              {/* Item Details */}
              <div className="p-4 flex flex-col justify-between flex-1">
                <div>
                  <span className="text-[11px] uppercase tracking-wider font-bold text-neutral-400">
                    {item.category}
                  </span>
                  <h2 className="text-base font-bold text-neutral-900 mt-0.5">{item.name}</h2>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="font-extrabold text-sm text-neutral-900">
                    KES {item.price.toLocaleString()}
                  </span>
                  <span className="text-xs font-semibold text-neutral-500">M / L</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal for Choosing Medium or Large */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs uppercase font-bold tracking-widest text-neutral-400">
                  {selectedProduct.category}
                </span>
                <h3 className="text-xl font-black text-neutral-900 mt-1">
                  {selectedProduct.name}
                </h3>
                <p className="text-base font-bold text-neutral-700 mt-1">
                  KES {selectedProduct.price.toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => setSelectedProduct(null)}
                className="text-neutral-400 hover:text-black text-lg font-bold"
              >
                ✕
              </button>
            </div>

            {/* Placeholder Preview */}
            <div className="my-5 h-44 bg-neutral-100 rounded-xl flex items-center justify-center font-bold text-neutral-600">
              {selectedProduct.image}
            </div>

            {/* Size Selection: Medium or Large */}
            <div className="mb-6">
              <label className="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-2">
                Select Size (1 Piece Each)
              </label>
              <div className="grid grid-cols-2 gap-3">
                {['Medium', 'Large'].map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`py-3 rounded-xl font-bold text-sm border transition cursor-pointer ${
                      selectedSize === size
                        ? 'bg-black text-white border-black'
                        : 'bg-white text-neutral-800 border-neutral-300 hover:border-black'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleConfirmAdd}
              className="w-full bg-black text-white py-3.5 rounded-xl font-bold text-sm uppercase tracking-wider hover:bg-neutral-800 transition cursor-pointer"
            >
              Add to Cart — {selectedSize}
            </button>
          </div>
        </div>
      )}
    </main>
  );
};

export default ProductGrid;