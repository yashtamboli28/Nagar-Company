import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, extractErrorMessage } from '../lib/api';
import { useStore } from '../context/StoreContext';

type AuthMode = 'login' | 'register' | 'forgot';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/account';
  const initialMode = (searchParams.get('mode') as AuthMode) || 'login';
  const [mode, setMode] = useState<AuthMode>(
    ['login', 'register', 'forgot'].includes(initialMode) ? initialMode : 'login'
  );
  const { loginCustomer, notify } = useStore();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await api.login({ identifier: identifier.trim(), password });
        await loginCustomer(res.token, res.user);
        notify(`Welcome back, ${res.user.full_name}.`, 'success');
        navigate(redirect);
      } else if (mode === 'register') {
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          setSubmitting(false);
          return;
        }
        const res = await api.register({
          full_name: fullName.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          password,
        });
        await loginCustomer(res.token, res.user);
        notify('Account created successfully.', 'success');
        navigate(redirect);
      } else {
        const res = await api.forgotPassword(identifier.trim());
        setInfoMsg(res.message);
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F4F6F8] min-h-[calc(100vh-80px)] py-14 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-md w-full bg-white border border-[#BFC8D2]/70 rounded-lg p-6 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <img
            src="/assets/brand/nagar-logo.png"
            alt="NAGAR & COMPANY"
            className="h-11 w-auto mx-auto object-contain"
          />
          <h1 className="font-display text-3xl font-bold text-[#12345A]">
            {mode === 'login' ? 'Customer Sign In' : mode === 'register' ? 'Create Account' : 'Reset Password'}
          </h1>
          <p className="text-xs text-[#202938]/70">
            {mode === 'login'
              ? 'Sign in using your registered mobile number or email address.'
              : mode === 'register'
              ? 'Register with your mobile number. Email address is optional.'
              : 'Enter your registered mobile number or email address.'}
          </p>
        </div>

        <div className="grid grid-cols-2 bg-[#F4F6F8] p-1 rounded-md text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
              setInfoMsg('');
            }}
            className={`py-2 rounded transition-colors cursor-pointer ${
              mode === 'login' ? 'bg-white text-[#12345A] shadow-sm' : 'text-[#202938]/65'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
              setInfoMsg('');
            }}
            className={`py-2 rounded transition-colors cursor-pointer ${
              mode === 'register' ? 'bg-white text-[#12345A] shadow-sm' : 'text-[#202938]/65'
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-[#E53935]/40 text-xs text-[#E53935] rounded-md">
            {error}
          </div>
        )}
        {infoMsg && (
          <div className="p-3 bg-blue-50 border border-[#2878B9]/40 text-xs text-[#12345A] rounded-md">
            {infoMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' ? (
            <>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">Full Name *</label>
                <input
                  required
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">Mobile Number *</label>
                <input
                  required
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#12345A]">
                  Email Address <span className="font-normal text-[#202938]/60">(Optional)</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Leave blank if you don't have an email"
                  className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
                />
                <p className="text-[11px] text-[#202938]/60">
                  No email? You can still register and log in anytime with your mobile number.
                </p>
              </div>
            </>
          ) : (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#12345A]">
                Mobile Number or Email Address *
              </label>
              <input
                required
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. 9829011223 or name@example.com"
                className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
              />
            </div>
          )}

          {mode !== 'forgot' && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#12345A]">Password *</label>
              <input
                required
                minLength={8}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
              />
            </div>
          )}

          {mode === 'register' && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#12345A]">Confirm Password *</label>
              <input
                required
                minLength={8}
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full border border-[#BFC8D2] rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : mode === 'register'
              ? 'Create Account'
              : 'Request Recovery'}
          </button>
        </form>

        <div className="pt-2 border-t border-[#BFC8D2]/50 flex items-center justify-between text-xs text-[#202938]/70">
          {mode === 'login' ? (
            <button
              type="button"
              onClick={() => setMode('forgot')}
              className="hover:text-[#2878B9] cursor-pointer"
            >
              Forgot password?
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setMode('login')}
              className="hover:text-[#2878B9] cursor-pointer"
            >
              Back to Sign In
            </button>
          )}
          <Link to="/admin" className="hover:text-[#12345A] font-medium">
            Owner Admin Portal
          </Link>
        </div>
      </div>
    </div>
  );
}
