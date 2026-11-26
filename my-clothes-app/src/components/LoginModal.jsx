// src/components/LoginModal.jsx
import React, { useState } from 'react';

export const LoginModal = ({
  isOpen,
  onClose,
  currentUser,
  onLogin,
  onLogout,
  membersDatabase,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [viewDatabase, setViewDatabase] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    onLogin({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim() || 'N/A',
      joinedAt: new Date().toLocaleString(),
    });
    setName('');
    setEmail('');
    setPhone('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
        <div className="flex justify-between items-center border-b border-neutral-200 pb-3 mb-4">
          <h2 className="text-xl font-black">Interlude. Members</h2>
          <button onClick={onClose} className="text-neutral-500 hover:text-black font-bold">
            ✕
          </button>
        </div>

        {/* Toggle between Member Login & Your Database Log */}
        <div className="flex gap-2 mb-5">
          <button
            onClick={() => setViewDatabase(false)}
            className={`flex-1 py-2 text-xs font-bold rounded-lg border ${
              !viewDatabase ? 'bg-black text-white border-black' : 'bg-neutral-100 text-neutral-700'
            }`}
          >
            Member Login
          </button>
          <button
            onClick={() => setViewDatabase(true)}
            className={`flex-1 py-2 text-xs font-bold rounded-lg border ${
              viewDatabase ? 'bg-black text-white border-black' : 'bg-neutral-100 text-neutral-700'
            }`}
          >
            Database ({membersDatabase.length})
          </button>
        </div>

        {viewDatabase ? (
          /* Database View showing everyone who logged in */
          <div className="max-h-64 overflow-y-auto space-y-2">
            <p className="text-xs text-neutral-500 mb-2">
              Logged-in & registered Interlude. members:
            </p>
            {membersDatabase.length === 0 ? (
              <p className="text-sm text-neutral-400 text-center py-6">No members logged in yet.</p>
            ) : (
              membersDatabase.map((member, index) => (
                <div
                  key={index}
                  className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg text-xs"
                >
                  <p className="font-bold text-neutral-900">{member.name}</p>
                  <p className="text-neutral-600">{member.email}</p>
                  <p className="text-neutral-500">Phone: {member.phone}</p>
                  <p className="text-[10px] text-neutral-400 mt-1">Logged in: {member.joinedAt}</p>
                </div>
              ))
            )}
          </div>
        ) : currentUser ? (
          /* Currently Logged-In Screen */
          <div className="text-center py-4 space-y-3">
            <p className="text-sm text-neutral-600">Logged in as</p>
            <p className="text-lg font-black text-neutral-900">{currentUser.name}</p>
            <p className="text-xs text-neutral-500">{currentUser.email}</p>
            <button
              onClick={onLogout}
              className="mt-4 w-full border border-red-500 text-red-600 py-2.5 rounded-xl text-xs font-bold uppercase hover:bg-red-50"
            >
              Log Out
            </button>
          </div>
        ) : (
          /* Member Sign-In Form */
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Brian Kamau"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-neutral-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">Email</label>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-neutral-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1">
                Phone Number (Optional)
              </label>
              <input
                type="tel"
                placeholder="0712 345 678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full border border-neutral-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-black text-white py-3 rounded-xl font-bold text-sm uppercase tracking-wider hover:bg-neutral-800 mt-2"
            >
              Join / Log In
            </button>
          </form>
        )}
      </div>
    </div>
  );
};