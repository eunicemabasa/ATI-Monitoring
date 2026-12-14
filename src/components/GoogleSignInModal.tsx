import React, { useState } from 'react';
import { AuthUser } from '../types';
import { AtiLogo } from './AtiLogo';
import { X, ShieldCheck, CheckCircle2, Building, RefreshCw, AlertCircle, Eye, ShieldAlert, ExternalLink, Database } from 'lucide-react';
import { signInWithGoogleAuth, formatGoogleAuthError } from '../lib/firebase';

interface GoogleSignInModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: AuthUser | null;
  onSignIn?: (user: AuthUser) => void;
  onSignInSuccess?: (user: AuthUser) => void;
}

export const GoogleSignInModal: React.FC<GoogleSignInModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onSignIn,
  onSignInSuccess,
}) => {
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<{
    message: string;
    canOpenNewTab?: boolean;
    isUnauthorizedDomain?: boolean;
  } | null>(null);

  if (!isOpen) return null;

  const dispatchAuth = (user: AuthUser) => {
    if (typeof onSignIn === 'function') {
      onSignIn(user);
    }
    if (typeof onSignInSuccess === 'function') {
      onSignInSuccess(user);
    }
    onClose();
  };

  const handleGoogleAccountSignIn = async (loginHint?: string) => {
    if (isAuthenticating) return;
    setIsAuthenticating(true);
    setAuthError(null);

    try {
      const result = await signInWithGoogleAuth(loginHint);
      if (result.status === 'redirecting') {
        return;
      }
      if (result.user) {
        dispatchAuth(result.user);
      }
    } catch (err: unknown) {
      console.warn('Google sign-in attempt error:', err);
      const formatted = formatGoogleAuthError(err);
      setAuthError({
        message: formatted.message,
        canOpenNewTab: formatted.canOpenNewTab,
        isUnauthorizedDomain: formatted.isUnauthorizedDomain,
      });
    } finally {
      setIsAuthenticating(false);
    }
  };

  return (
    <div id="google-auth-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-stone-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
        {/* Header in Luxury Ivory & Gold */}
        <div className="bg-gradient-to-r from-white via-[#faf7f0] to-[#f4ebe0] px-6 py-4 text-[#071710] flex items-center justify-between border-b border-[#c5a059]/30 shrink-0">
          <div className="flex items-center space-x-3">
            <AtiLogo size="sm" className="shadow-xs" />
            <div className="w-8 h-8 rounded-lg bg-white p-1.5 flex items-center justify-center shadow-xs border border-stone-200">
              <svg viewBox="0 0 24 24" className="w-5 h-5">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
            </div>
            <div>
              <h2 className="font-semibold text-base leading-tight font-classic text-[#071710] tracking-wide">Google Account Sign-In</h2>
              <p className="text-xs text-[#8d6910]">Role-Based Access • Super Admin & Viewer</p>
            </div>
          </div>
          <button
            id="close-google-auth-btn"
            onClick={onClose}
            className="text-stone-400 hover:text-[#071710] p-1 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs">
          {/* Role Explanations */}
          <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
            <div className="flex items-start space-x-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900 font-semibold block text-[11px]">Super Admin (HR Only)</strong>
                <p className="text-stone-600 text-[11px] leading-relaxed">
                  Strictly restricted to <span className="font-mono text-emerald-800 font-semibold">eunice.mabasa@neu.edu.ph</span>, <span className="font-mono text-emerald-800 font-semibold">c.nino.ati.da@gmail.com</span>, and <span className="font-mono text-emerald-800 font-semibold">h.ambrosio.ati.da@gmail.com</span>. Full access to edit, add, delete records, manage positions, and import CSV files.
                </p>
              </div>
            </div>
            <div className="flex items-start space-x-2 pt-2 border-t border-stone-200">
              <Eye className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900 font-semibold block text-[11px]">User (Standard Gmail / Viewing Only)</strong>
                <p className="text-stone-600 text-[11px] leading-relaxed">
                  Any other standard Google accounts. Access is restricted to viewing and monitoring records only; modifications and deletions are disabled.
                </p>
              </div>
            </div>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-1.5">
              <div className="flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                <span className="leading-relaxed">{authError.message}</span>
              </div>
              {authError.canOpenNewTab && typeof window !== 'undefined' && (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-1 text-[11px] font-semibold text-rose-900 underline pl-6"
                >
                  <span>Open App in New Tab to Sign In</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {authError.isUnauthorizedDomain && (
                <a
                  href="https://console.firebase.google.com/project/gen-lang-client-0423123835/authentication/settings"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-1 text-[11px] font-semibold text-rose-900 underline pl-6"
                >
                  <span>Open Firebase Authorized Domains</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}

          <div className="space-y-2.5">
            <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">
              Authorized Super Admin Profiles (Google Sign-In)
            </span>

            {/* Super Admin 1: Eunice Mabasa */}
            <button
              id="select-superadmin-eunice-btn"
              disabled={isAuthenticating}
              onClick={() => handleGoogleAccountSignIn('eunice.mabasa@neu.edu.ph')}
              className="w-full flex items-center justify-between p-3 border-2 border-[#c5a059] hover:border-[#dfb76c] bg-[#fbf7ed] hover:bg-[#faf5e8] rounded-xl transition-all text-left group cursor-pointer shadow-2xs disabled:opacity-60"
            >
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#0d281e] text-[#dfb76c] border border-[#c5a059]/60 flex items-center justify-center font-classic font-bold text-xs shrink-0 shadow-xs">
                  EM
                </div>
                <div className="min-w-0">
                  <div className="flex items-center space-x-1.5 flex-wrap">
                    <span className="font-semibold text-[#0d281e] text-xs font-classic">Eunice Mabasa</span>
                    <span className="bg-[#0d281e] text-[#dfb76c] border border-[#c5a059]/40 text-[9px] font-bold px-1.5 py-0.2 rounded font-mono">
                      Super Admin
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-600 font-mono truncate">eunice.mabasa@neu.edu.ph</p>
                  <p className="text-[10px] text-emerald-800 font-medium">Full Editing & System Authority</p>
                </div>
              </div>
              <CheckCircle2 className="w-4 h-4 text-[#0d281e] shrink-0 ml-2" />
            </button>

            {/* Super Admin 2: c.nino.ati.da@gmail.com */}
            <button
              id="select-superadmin-cnino-btn"
              disabled={isAuthenticating}
              onClick={() => handleGoogleAccountSignIn('c.nino.ati.da@gmail.com')}
              className="w-full flex items-center justify-between p-3 border border-emerald-300 hover:border-emerald-500 bg-emerald-50/50 hover:bg-emerald-50 rounded-xl transition-all text-left group cursor-pointer shadow-2xs disabled:opacity-60"
            >
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#133a2b] text-[#dfb76c] border border-emerald-600/40 flex items-center justify-center font-classic font-bold text-xs shrink-0 shadow-xs">
                  CN
                </div>
                <div className="min-w-0">
                  <div className="flex items-center space-x-1.5 flex-wrap">
                    <span className="font-semibold text-[#0d281e] text-xs font-classic">C. Niño</span>
                    <span className="bg-[#133a2b] text-[#dfb76c] text-[9px] font-bold px-1.5 py-0.2 rounded font-mono">
                      Super Admin
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-600 font-mono truncate">c.nino.ati.da@gmail.com</p>
                  <p className="text-[10px] text-emerald-800 font-medium">Full Editing & System Authority</p>
                </div>
              </div>
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 ml-2" />
            </button>

            {/* Super Admin 3: h.ambrosio.ati.da@gmail.com */}
            <button
              id="select-superadmin-hambrosio-btn"
              disabled={isAuthenticating}
              onClick={() => handleGoogleAccountSignIn('h.ambrosio.ati.da@gmail.com')}
              className="w-full flex items-center justify-between p-3 border border-emerald-300 hover:border-emerald-500 bg-emerald-50/50 hover:bg-emerald-50 rounded-xl transition-all text-left group cursor-pointer shadow-2xs disabled:opacity-60"
            >
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#133a2b] text-[#dfb76c] border border-emerald-600/40 flex items-center justify-center font-classic font-bold text-xs shrink-0 shadow-xs">
                  HA
                </div>
                <div className="min-w-0">
                  <div className="flex items-center space-x-1.5 flex-wrap">
                    <span className="font-semibold text-[#0d281e] text-xs font-classic">H. Ambrosio</span>
                    <span className="bg-[#133a2b] text-[#dfb76c] text-[9px] font-bold px-1.5 py-0.2 rounded font-mono">
                      Super Admin
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-600 font-mono truncate">h.ambrosio.ati.da@gmail.com</p>
                  <p className="text-[10px] text-emerald-800 font-medium">Full Editing & System Authority</p>
                </div>
              </div>
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 ml-2" />
            </button>

            <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block pt-2">
              Standard Google Account (Viewing Only)
            </span>

            {/* Real Google OAuth popup button */}
            <button
              id="sign-in-another-google-account-btn"
              disabled={isAuthenticating}
              onClick={() => handleGoogleAccountSignIn()}
              className="w-full flex items-center justify-center space-x-2.5 py-3 px-4 rounded-xl border border-stone-300 hover:border-[#0d281e] hover:bg-stone-50 text-slate-800 transition-all font-medium text-xs shadow-2xs cursor-pointer disabled:opacity-60 mt-1"
            >
              {isAuthenticating ? (
                <>
                  <RefreshCw className="w-4 h-4 text-[#0d281e] animate-spin" />
                  <span>Connecting to Google...</span>
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>Sign in with Google</span>
                </>
              )}
            </button>
          </div>

          {/* Database link section */}
          <div className="pt-3 border-t border-stone-100 flex flex-col sm:flex-row items-center justify-between text-[11px] text-stone-500 gap-2">
            <div className="flex items-center space-x-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0d281e]" />
              <span>Role Enforcement Active</span>
            </div>
            <a
              href="https://console.firebase.google.com/project/gen-lang-client-0423123835/firestore/databases/ai-studio-employeelearning-2170946b-cf9a-4db0-9ad4-a3f86f905533/data"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1 text-[#0d281e] hover:text-[#c5a059] font-medium"
            >
              <Database className="w-3 h-3 text-[#c5a059]" />
              <span>Firebase Firestore Console</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
