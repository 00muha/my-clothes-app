// src/components/CartDrawer.jsx
import { useState } from 'react';

const CartDrawer = ({ isOpen, onClose, cart, onRemoveItem, onClearCart, onCheckout }) => {
  const [paymentMethod, setPaymentMethod] = useState('mpesa');
  const [mpesaPhone, setMpesaPhone] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [orderSuccess, setOrderSuccess] = useState(null);

  if (!isOpen) return null;

  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleCheckout = (e) => {
    e.preventDefault();
    if (cart.length === 0) return;

    if (onCheckout) onCheckout(cart, paymentMethod, mpesaPhone);

    if (paymentMethod === 'mpesa') {
      setOrderSuccess(
        `M-Pesa STK Push sent to ${mpesaPhone} for KES ${totalAmount.toLocaleString()}. Enter your PIN on your phone to complete!`
      );
    } else {
      setOrderSuccess(
        `Card payment of KES ${totalAmount.toLocaleString()} authorized! Your Interlude. order is confirmed.`
      );
    }
    onClearCart();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
      <div className="bg-white w-full max-w-md h-full flex flex-col justify-between p-6 overflow-y-auto shadow-2xl">
        <div>
          {/* Cart Header */}
          <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
            <h2 className="text-xl font-black tracking-tight">Your Bag ({cart.length})</h2>
            <button
              onClick={() => {
                setOrderSuccess(null);
                onClose();
              }}
              className="text-neutral-500 hover:text-black font-bold text-lg"
            >
              ✕
            </button>
          </div>

          {/* Payment Confirmation Banner */}
          {orderSuccess && (
            <div className="my-4 p-4 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl text-sm font-medium">
              ✅ {orderSuccess}
            </div>
          )}

          {/* Cart Items List */}
          {cart.length === 0 ? (
            <p className="text-neutral-500 text-sm py-12 text-center">
              Your bag is currently empty. Click any clothing item to select Medium or Large.
            </p>
          ) : (
            <div className="divide-y divide-neutral-200 my-4">
              {cart.map((item, idx) => (
                <div key={`${item.id}-${item.size}-${idx}`} className="py-3 flex justify-between items-center">
                  <div>
                    <h4 className="font-bold text-sm text-neutral-900">{item.name}</h4>
                    <p className="text-xs text-neutral-500">
                      Size: <strong>{item.size}</strong> • Qty: {item.quantity}
                    </p>
                    <p className="text-xs font-bold text-neutral-800 mt-0.5">
                      KES {(item.price * item.quantity).toLocaleString()}
                    </p>
                  </div>
                  <button
                    onClick={() => onRemoveItem(item.id, item.size)}
                    className="text-xs text-red-600 hover:underline font-semibold"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Checkout & Payment Area (M-Pesa & Visa/Card) */}
        {cart.length > 0 && (
          <form onSubmit={handleCheckout} className="border-t border-neutral-200 pt-4 space-y-4">
            <div className="flex justify-between items-center text-base font-black">
              <span>Total</span>
              <span>KES {totalAmount.toLocaleString()}</span>
            </div>

            {/* Payment Method Toggle */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-neutral-600 mb-2">
                Choose Payment Method
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('mpesa')}
                  className={`py-2.5 px-3 rounded-lg border text-xs font-extrabold transition cursor-pointer ${
                    paymentMethod === 'mpesa'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-neutral-800 border-neutral-300'
                  }`}
                >
                  📱 M-PESA
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`py-2.5 px-3 rounded-lg border text-xs font-extrabold transition cursor-pointer ${
                    paymentMethod === 'card'
                      ? 'bg-black text-white border-black'
                      : 'bg-white text-neutral-800 border-neutral-300'
                  }`}
                >
                  💳 Visa / Card
                </button>
              </div>
            </div>

            {/* M-Pesa Form */}
            {paymentMethod === 'mpesa' ? (
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Safaricom M-Pesa Number
                </label>
                <input
                  type="tel"
                  required
                  placeholder="e.g. 0712 345 678"
                  value={mpesaPhone}
                  onChange={(e) => setMpesaPhone(e.target.value)}
                  className="w-full border border-neutral-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-600"
                />
              </div>
            ) : (
              /* Visa / Card Form */
              <div className="space-y-2">
                <input
                  type="text"
                  required
                  placeholder="Card Number (Visa / Mastercard)"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full border border-neutral-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-black"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="MM/YY"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    className="w-full border border-neutral-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-black"
                  />
                  <input
                    type="text"
                    required
                    placeholder="CVV"
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                    className="w-full border border-neutral-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-black"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-black text-white py-3.5 rounded-xl font-bold text-sm uppercase tracking-wider hover:bg-neutral-800 transition cursor-pointer"
            >
              Pay KES {totalAmount.toLocaleString()}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default CartDrawer;