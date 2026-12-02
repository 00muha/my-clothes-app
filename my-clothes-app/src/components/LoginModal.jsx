// src/components/LoginModal.jsx
import { useState } from 'react';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim()
  || '1004343700543-7fk0kpicv0vt2moc4cpmdr2pdc5ndpan.apps.googleusercontent.com';

let googleIdentityScriptPromise;

const loadGoogleIdentityScript = () => {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!googleIdentityScriptPromise) {
    googleIdentityScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = resolve;
      script.onerror = () => reject(new Error('Google sign-in could not be loaded. Check your internet connection and try again.'));
      document.head.appendChild(script);
    });
  }
  return googleIdentityScriptPromise;
};

export const LoginModal = ({
  isOpen,
  onClose,
  currentUser,
  onLogin,
  onLogout,
  onAdminLogin,
}) => {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [phoneFlow, setPhoneFlow] = useState(false);
  const [phoneStep, setPhoneStep] = useState('phone');
  const [phoneError, setPhoneError] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginStep, setLoginStep] = useState('identity');
  const [providerError, setProviderError] = useState('');
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  if (!isOpen) return null;

  const completeSignIn = (member) => {
    onLogin(member);
    setName('');
    setEmail('');
    setPhone('');
    setPassword('');
    setConfirmPassword('');
    setOtp('');
    setPhoneFlow(false);
    setPhoneStep('phone');
    setPhoneError('');
    setLoginError('');
    setProviderError('');
    setIsGoogleLoading(false);
    setLoginStep('identity');
    setMode('login');
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (mode === 'login' && loginStep === 'identity') {
      if (!email.trim()) {
        setLoginError('Enter your email or Admin');
        return;
      }
      setLoginError('');
      setLoginStep('password');
      return;
    }

    if (mode === 'signup' && !name.trim()) return;

    if (mode === 'login' && email.trim().toLowerCase() === 'admin') {
      if (password === '0000') {
        setLoginError('');
        setPassword('');
        onAdminLogin?.();
        onClose();
        return;
      }

      setLoginError('Incorrect admin password');
      return;
    }

    if (mode === 'login' && !password) {
      setLoginError('Enter your password');
      return;
    }

    if (mode === 'login') {
      let members;
      try {
        members = JSON.parse(localStorage.getItem('interlude_members') || '[]');
      } catch {
        members = [];
      }

      const account = members.find((member) =>
        (member.email || '').toLowerCase() === email.trim().toLowerCase()
      );

      if (!account) {
        setLoginError('No account found for this email');
        return;
      }

      if (account.password !== password) {
        setLoginError('Incorrect password');
        return;
      }

      setLoginError('');
      completeSignIn(account);
      return;
    }

    if (mode === 'signup' && password !== confirmPassword) {
      setLoginError('Passwords do not match');
      return;
    }

    setLoginError('');

    const member = {
      name: name.trim() || email.trim().split('@')[0] || 'Interlude Member',
      email: email.trim(),
      phone: phone.trim() || 'N/A',
      password,
      provider: 'Email',
      joinedAt: new Date().toLocaleString(),
    };

    let members;
    try {
      members = JSON.parse(localStorage.getItem('interlude_members') || '[]');
    } catch {
      members = [];
    }

    localStorage.setItem('interlude_members', JSON.stringify([
      member,
      ...members.filter((savedMember) => savedMember.email !== member.email),
    ]));

    completeSignIn(member);
  };

  const handlePhoneContinue = (event) => {
    event.preventDefault();
    if (!phone.trim()) {
      setPhoneError('Enter your phone number');
      return;
    }

    if (mode === 'login') {
      completeSignIn({
        name: 'Phone Member',
        email: 'N/A',
        phone: phone.trim(),
        provider: 'Phone',
        joinedAt: new Date().toLocaleString(),
      });
      return;
    }

    setPhoneFlow(true);
    setPhoneStep('otp');
    setPhoneError('');
  };

  const handleOtpVerify = (event) => {
    event.preventDefault();

    if (otp !== '123456') {
      setPhoneError('Incorrect verification code');
      return;
    }

    setPhoneStep('password');
    setPhoneError('');
  };

  const handlePhonePasswordCreate = (event) => {
    event.preventDefault();

    if (password.length < 6) {
      setPhoneError('Password must be at least 6 characters');
      return;
    }

    if (password !== confirmPassword) {
      setPhoneError('Passwords do not match');
      return;
    }

    completeSignIn({
      name: name.trim() || 'Phone Member',
      email: email.trim() || 'N/A',
      phone: phone.trim(),
      provider: 'Phone',
      joinedAt: new Date().toLocaleString(),
    });
  };

  const handleProviderLogin = async () => {
    setProviderError('');
    setIsGoogleLoading(true);

    try {
      await loadGoogleIdentityScript();
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          setIsGoogleLoading(false);
          if (!response.credential) {
            setProviderError('Google did not return an account. Please try again.');
            return;
          }

          try {
            const encodedPayload = response.credential.split('.')[1]
              .replace(/-/g, '+')
              .replace(/_/g, '/');
            const binaryPayload = window.atob(encodedPayload.padEnd(Math.ceil(encodedPayload.length / 4) * 4, '='));
            const payloadBytes = Uint8Array.from(binaryPayload, (character) => character.charCodeAt(0));
            const profile = JSON.parse(new TextDecoder().decode(payloadBytes));
            if (!profile.sub || !profile.email) throw new Error('Google profile is missing an email address.');

            let members;
            try {
              members = JSON.parse(localStorage.getItem('interlude_members') || '[]');
            } catch {
              members = [];
            }

            const normalizedEmail = profile.email.trim().toLowerCase();
            const existingMember = members.find((member) =>
              member.googleId === profile.sub || (member.email || '').toLowerCase() === normalizedEmail
            ) || {};
            const member = {
              ...existingMember,
              name: profile.name || normalizedEmail.split('@')[0],
              email: normalizedEmail,
              phone: existingMember.phone || 'N/A',
              provider: 'Google',
              googleId: profile.sub,
              picture: profile.picture || '',
              joinedAt: existingMember.joinedAt || new Date().toLocaleString(),
            };

            localStorage.setItem('interlude_members', JSON.stringify([
              member,
              ...members.filter((savedMember) =>
                savedMember.googleId !== profile.sub && (savedMember.email || '').toLowerCase() !== normalizedEmail
              ),
            ]));
            completeSignIn(member);
          } catch (error) {
            setProviderError(error.message || 'Could not read your Google account. Please try again.');
          }
        },
      });
      window.google.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
          setIsGoogleLoading(false);
          setProviderError('Google sign-in could not open. Check the OAuth client ID and authorized website domain.');
        }
      });
    } catch (error) {
      setIsGoogleLoading(false);
      setProviderError(error.message || 'Google sign-in could not be loaded. Please try again.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-[440px] overflow-y-auto rounded-[28px] bg-white px-7 py-6 shadow-2xl sm:px-9">
        <button
          type="button"
          onClick={onClose}
          aria-label={currentUser ? 'Close account' : 'Close login'}
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full text-xl text-neutral-500 hover:bg-neutral-100 hover:text-black"
        >
          ×
        </button>

        {currentUser ? (
          <div className="py-10 text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-neutral-950 text-2xl font-black text-white">
              {currentUser.name?.[0]?.toUpperCase() || 'I'}
            </div>
            <p className="text-sm text-neutral-500">Signed in as</p>
            <h2 className="mt-1 text-2xl font-black text-neutral-900">{currentUser.name}</h2>
            <p className="mt-1 text-sm text-neutral-500">{currentUser.email !== 'N/A' ? currentUser.email : currentUser.phone}</p>
            <button
              type="button"
              onClick={onLogout}
              className="mt-8 w-full cursor-pointer rounded-xl bg-neutral-950 py-3.5 text-sm font-bold text-white transition hover:bg-neutral-800"
            >
              Logout
            </button>
          </div>
        ) : phoneFlow ? (
          <div>
            <button
              type="button"
              onClick={() => {
                setPhoneFlow(false);
                setPhoneStep('phone');
                setPhoneError('');
              }}
              className="mb-5 flex items-center gap-2 text-sm font-bold text-neutral-500 hover:text-black"
            >
              ← Back
            </button>

            <h2 className="text-center text-[26px] font-bold tracking-tight text-neutral-950">
              {phoneStep === 'password' ? 'Create password' : phoneStep === 'otp' ? 'Verify phone number' : 'Phone number'}
            </h2>

            {phoneStep === 'phone' && (
              <form onSubmit={handlePhoneContinue} className="mt-6">
                <label className="mb-2 block text-sm font-bold text-neutral-800">Phone number</label>
                <div className="flex gap-2">
                  <div className="flex h-[72px] w-32 items-center justify-center rounded-2xl border border-neutral-300 text-lg font-bold">🇰🇪 +254</div>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="712 345 678"
                    className="min-w-0 flex-1 rounded-2xl border border-neutral-300 px-4 text-lg outline-none transition focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                  />
                </div>
                {phoneError && <p className="mt-3 text-sm text-red-500">{phoneError}</p>}
                <button type="submit" className="mt-6 w-full rounded-2xl bg-neutral-950 py-4 text-lg font-bold text-white">
                  {mode === 'signup' ? 'Send verification code' : 'Continue'}
                </button>
              </form>
            )}

            {phoneStep === 'otp' && mode === 'signup' && (
              <form onSubmit={handleOtpVerify} className="mt-6">
                <p className="text-center text-sm text-neutral-500">Enter the 6-digit code sent to +254 {phone}</p>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(event) => setOtp(event.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="000000"
                  className="mt-5 w-full rounded-2xl border border-neutral-300 px-4 py-4 text-center text-xl tracking-[0.5em] outline-none transition focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                />
                {phoneError && <p className="mt-3 text-sm text-red-500">{phoneError}</p>}
                <button type="submit" className="mt-6 w-full rounded-2xl bg-neutral-950 py-4 text-lg font-bold text-white">
                  Verify code
                </button>
              </form>
            )}

            {phoneStep === 'password' && mode === 'signup' && (
              <form onSubmit={handlePhonePasswordCreate} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-bold text-neutral-800">Create password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Create a password"
                    className="w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-neutral-950"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-bold text-neutral-800">Confirm password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Confirm your password"
                    className="w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-neutral-950"
                  />
                </div>
                {phoneError && <p className="text-sm text-red-500">{phoneError}</p>}
                <button type="submit" className="w-full rounded-2xl bg-neutral-950 py-4 text-lg font-bold text-white">
                  Create account
                </button>
              </form>
            )}
          </div>
        ) : (
          <>
            <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-xl font-black text-neutral-950">
              I
            </div>

            <h2 className="text-center text-[26px] font-bold tracking-tight text-neutral-950">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="mt-2 text-center text-sm text-neutral-500">
              {mode === 'login' ? 'Log in to continue to Interlude.' : 'Join Interlude. to shop and track orders.'}
            </p>

            <div className="mt-6 grid grid-cols-2 rounded-xl border border-neutral-200 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setPhoneFlow(false);
                  setPhoneStep('phone');
                  setPhoneError('');
                  setLoginStep('identity');
                  setPassword('');
                  setConfirmPassword('');
                  setLoginError('');
                }}
                className={`rounded-lg py-2.5 text-sm font-bold transition ${mode === 'login' ? 'bg-neutral-950 text-white' : 'text-neutral-500 hover:text-black'}`}
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setPhoneFlow(false);
                  setPhoneStep('phone');
                  setPhoneError('');
                }}
                className={`rounded-lg py-2.5 text-sm font-bold transition ${mode === 'signup' ? 'bg-neutral-950 text-white' : 'text-neutral-500 hover:text-black'}`}
              >
                Sign up
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <button
                type="button"
                onClick={handleProviderLogin}
                disabled={isGoogleLoading}
                className="flex w-full items-center justify-center gap-3 rounded-xl border border-neutral-300 py-3 text-sm font-bold text-neutral-900 transition hover:border-neutral-900 hover:bg-neutral-50 disabled:cursor-wait disabled:opacity-60"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                  <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.5h3.23c1.89-1.74 2.99-4.31 2.99-7.35Z"/>
                  <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.61-2.42l-3.23-2.5c-.9.6-2.04.96-3.38.96-2.61 0-4.82-1.76-5.61-4.12H3.06v2.58A10 10 0 0 0 12 22Z"/>
                  <path fill="#FBBC05" d="A6.35 6.35 0 0 1 5.39 12c0-.98.17-1.93.5-2.8V6.62H3.06A10 10 0 0 0 2 12c0 1.6.38 3.12 1.06 4.38l2.83-2.18c-.33-.71-.5-1.42-.5-2.2Z"/>
                  <path fill="#EA4335" d="M12 5.96c1.47 0 2.79.51 3.83 1.5l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.94 5.62l3.33 2.58C7.18 7.72 9.39 5.96 12 5.96Z"/>
                </svg>
                {isGoogleLoading ? 'Connecting to Google…' : 'Continue with Google'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPhoneFlow(true);
                  setPhoneStep('phone');
                  setPhoneError('');
                }}
                className="flex w-full items-center justify-center gap-3 rounded-xl border border-neutral-300 py-3 text-sm font-bold text-neutral-900 transition hover:border-neutral-900 hover:bg-neutral-50"
              >
                <span className="text-lg" aria-hidden="true">📱</span>
                Continue with phone
              </button>
            </div>
            {providerError && <p role="alert" className="mt-3 text-center text-sm text-red-600">{providerError}</p>}

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-neutral-200" />
              <span className="text-xs font-medium text-neutral-400">or</span>
              <div className="h-px flex-1 bg-neutral-200" />
            </div>

            {mode === 'signup' && (
              <div className="mb-3">
                <label className="mb-1.5 block text-sm font-bold text-neutral-800">Full name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                />
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'login' && loginStep === 'identity' && (
                <div>
                  <label className="mb-1.5 block text-sm font-bold text-neutral-800">Email address or Admin</label>
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="name@example.com or Admin"
                    className="w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                  />
                </div>
              )}

              {mode === 'login' && loginStep === 'password' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginStep('identity');
                      setPassword('');
                      setLoginError('');
                    }}
                    className="text-sm font-bold text-neutral-500 hover:text-black"
                  >
                    ← Change account
                  </button>
                  <div>
                    <label className="mb-1.5 block text-sm font-bold text-neutral-800">
                      {email.trim().toLowerCase() === 'admin' ? 'Admin password' : 'Password'}
                    </label>
                    <input
                      type="password"
                      required
                      autoFocus
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder={email.trim().toLowerCase() === 'admin' ? 'Enter admin password' : 'Enter your password'}
                      className="w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                    />
                  </div>
                </>
              )}

              {mode === 'signup' && (
                <div>
                  <label className="mb-1.5 block text-sm font-bold text-neutral-800">Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Create a password"
                    className="w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                  />
                </div>
              )}

              {mode === 'signup' && (
                <div>
                  <label className="mb-1.5 block text-sm font-bold text-neutral-800">Confirm password</label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Confirm your password"
                    className="w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-neutral-950 focus:ring-1 focus:ring-neutral-950"
                  />
                </div>
              )}

              {loginError && <p className="text-sm text-red-500">{loginError}</p>}

              <button type="submit" className="w-full rounded-xl bg-neutral-950 py-3.5 text-sm font-bold text-white transition hover:bg-neutral-800">
                {mode === 'login' ? 'Continue' : 'Create account'}
              </button>
            </form>

            <p className="mt-6 text-center text-xs leading-5 text-neutral-400">
              By continuing, you agree to Interlude.’s Terms and Privacy Policy.
            </p>
          </>
        )}
      </div>
    </div>
  );
};
