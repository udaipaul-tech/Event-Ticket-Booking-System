import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import type { UserProfile } from '../types/api';
import { apiClient, ApiClientError } from '../lib/apiClient';

export type AuthMode = 'login' | 'register' | 'setup-admin';

interface AuthModalProps {
  initialMode: AuthMode;
  hasAdmin: boolean;
  onClose: () => void;
  onSuccess: (token: string, user: UserProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  initialMode,
  hasAdmin,
  onClose,
  onSuccess,
}) => {
  const [mode, setMode] = useState<AuthMode>(
    initialMode === 'setup-admin' && hasAdmin ? 'login' : initialMode
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminCode, setAdminCode] = useState('');
  const [showAdminCodeField, setShowAdminCodeField] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await apiClient.login({ email, password });
        onSuccess(res.token, res.user);
      } else if (mode === 'setup-admin') {
        const res = await apiClient.setupInitialAdmin({ name, email, password });
        onSuccess(res.token, res.user);
      } else {
        const res = await apiClient.register({
          name,
          email,
          password,
          ...(adminCode.trim() ? { adminCode: adminCode.trim() } : {}),
        });
        onSuccess(res.token, res.user);
      }
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Authentication failed. Please check your details.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="glass-panel-strong rounded-xl max-w-md w-full overflow-hidden shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
          <h2 id="auth-modal-title" className="font-display text-xl font-semibold text-zinc-950">
            {mode === 'login'
              ? 'Sign In to Meridian'
              : mode === 'setup-admin'
              ? 'Initialize Box Office Admin'
              : 'Create Patron Account'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication dialog"
            className="p-2 text-zinc-500 hover:text-zinc-950 rounded-md hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-5">
          <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-md">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-2 text-xs sm:text-sm font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-zinc-950 text-white'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 py-2 text-xs sm:text-sm font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-zinc-950 text-white'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              Register
            </button>
            {!hasAdmin && (
              <button
                type="button"
                onClick={() => {
                  setMode('setup-admin');
                  setError(null);
                }}
                className={`flex-1 py-2 text-xs sm:text-sm font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'setup-admin'
                    ? 'bg-zinc-950 text-white'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                Admin Setup
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {mode === 'setup-admin' && (
            <p className="text-xs text-zinc-600 leading-relaxed p-3 bg-zinc-50 border border-zinc-200 rounded-md">
              First-run setup: Create the primary administrator account for this Meridian Box Office
              instance. This option locks permanently once claimed.
            </p>
          )}

          {mode !== 'login' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-zinc-600 mb-1">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ada Lovelace"
                className="w-full px-3 py-2.5 text-sm bg-zinc-50 border border-zinc-300 rounded-md text-zinc-950 focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-zinc-600 mb-1">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3 py-2.5 text-sm bg-zinc-50 border border-zinc-300 rounded-md text-zinc-950 focus:outline-none focus:border-blue-600 focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-zinc-600 mb-1">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full px-3 py-2.5 text-sm bg-zinc-50 border border-zinc-300 rounded-md text-zinc-950 focus:outline-none focus:border-blue-600 focus:bg-white"
            />
          </div>

          {mode === 'register' && (
            <div>
              {!showAdminCodeField ? (
                <button
                  type="button"
                  onClick={() => setShowAdminCodeField(true)}
                  className="text-xs text-zinc-600 hover:text-zinc-950 underline underline-offset-4 cursor-pointer"
                >
                  Have an administrator setup code?
                </button>
              ) : (
                <div>
                  <label
                    htmlFor="auth-admin-code"
                    className="block text-xs font-medium text-zinc-600 mb-1"
                  >
                    Administrator Setup Code (Optional)
                  </label>
                  <input
                    id="auth-admin-code"
                    type="password"
                    value={adminCode}
                    onChange={(e) => setAdminCode(e.target.value)}
                    placeholder="Leave blank for standard patron account"
                    className="w-full px-3 py-2 text-sm bg-zinc-50 border border-zinc-300 rounded-md text-zinc-950 focus:outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>
              )}
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 cursor-pointer transition-colors"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : mode === 'setup-admin'
              ? 'Claim Admin Account'
              : 'Create Account'}
          </button>
        </form>
      </motion.div>
    </div>
  );
};
