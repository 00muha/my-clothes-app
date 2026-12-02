// src/components/Navbar.jsx

export const Navbar = ({
  searchQuery,
  setSearchQuery,
  cartCount,
  onOpenCart,
  onOpenLogin,
  isAdminPage,
  isAdminLoggedIn,
  onAdminLogout,
  currentUser,
  onResetHome,
  onOpenAdmin,
}) => {
  const showLogout = isAdminPage || Boolean(currentUser);

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-neutral-200">
      {/* Top Announcement & Kenya Flag Bar */}
      <div className="bg-black text-white px-6 py-2 flex justify-between items-center text-xs tracking-wider">
        <span>NAIROBI & COUNTRYWIDE DELIVERY</span>
        <div className="flex items-center gap-2 font-medium">
          <span role="img" aria-label="Kenya Flag" className="text-base">
            🇰🇪
          </span>
          <span>KENYA (KES)</span>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        {/* Brand Title styled after your Interlude. image */}
        <button
          onClick={onResetHome}
          className="flex items-center gap-2 text-3xl font-black tracking-tighter text-neutral-900 cursor-pointer select-none"
          style={{ fontFamily: "'Arial Black', Impact, sans-serif" }}
        >
          <img src={`${import.meta.env.BASE_URL}favicon-v2.jpeg`} alt="" className="h-8 w-8 object-cover" />
          <span>Interlude.</span>
        </button>

        {/* Search Bar with "eg. hoodies, pants, jeans, jorts and shirts" */}
        <div className="flex-1 max-w-md mx-4">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="eg. hoodies, pants, jeans, jorts and shirts"
              className="w-full bg-neutral-100 border border-neutral-300 rounded-full py-2.5 pl-4 pr-10 text-sm text-neutral-900 placeholder-neutral-500 focus:outline-none focus:border-black focus:bg-white transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-xs font-bold text-neutral-500 hover:text-black"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Right Controls: Home, Cart, Login/Logout */}
        <nav className="flex items-center gap-6 text-sm font-semibold text-neutral-800">
          <button
            onClick={onResetHome}
            className="hover:text-black hover:underline underline-offset-4 cursor-pointer"
          >
            Home
          </button>

          <button
            onClick={onOpenCart}
            className="relative flex items-center gap-1.5 hover:text-black cursor-pointer"
          >
            <span>🛍️ Cart</span>
            {cartCount > 0 && (
              <span className="bg-black text-white text-xs font-bold px-2 py-0.5 rounded-full">
                {cartCount}
              </span>
            )}
          </button>

          {/* Logout replaces Login once signed in; on the store it opens the account popup to confirm */}
          {(!isAdminPage || isAdminLoggedIn) && (
            <button
              onClick={isAdminPage ? onAdminLogout : onOpenLogin}
              className="border border-black px-4 py-1.5 rounded-full hover:bg-black hover:text-white transition cursor-pointer"
            >
              {showLogout ? 'Logout' : 'Login'}
            </button>
          )}

          {/* Admin Entry - Only visible to admin users */}
          {currentUser?.isAdmin && (
            <button
              onClick={onOpenAdmin}
              className="border border-neutral-300 px-3 py-1.5 rounded-full hover:border-black hover:text-black cursor-pointer"
            >
              Admin
            </button>
          )}
        </nav>
      </div>
    </header>
  );
};
