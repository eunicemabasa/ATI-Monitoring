import React, { useState } from 'react';
import { AuthUser } from '../types';
import { AlertCircle, ExternalLink } from 'lucide-react';
import { AtiLogo } from './AtiLogo';
import { signInWithGoogleAuth, formatGoogleAuthError } from '../lib/firebase';

interface LandingLoginPageProps {
  onSignInSuccess: (user: AuthUser) => void;
}

export const LandingLoginPage: React.FC<LandingLoginPageProps> = ({ onSignInSuccess }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Signing in with Google...');
  const [authNotice, setAuthNotice] = useState<{
    message: string;
    canOpenNewTab?: boolean;
    isUnauthorizedDomain?: boolean;
  } | null>(null);

  const handleGoogleAuth = async () => {
    if (isLoading) return;
    setIsLoading(true);
    setAuthNotice(null);
    setLoadingMessage('Opening Google Authentication...');

    try {
      const result = await signInWithGoogleAuth();
      if (result.status === 'redirecting') {
        setLoadingMessage('Redirecting to Google Sign-In...');
        return;
      }
      if (result.user) {
        setLoadingMessage('Authorizing L&D Workspace...');
        setIsLoading(false);
        onSignInSuccess(result.user);
      }
    } catch (error: unknown) {
      console.warn('Firebase Google sign-in encountered error:', error);
      setIsLoading(false);
      const formatted = formatGoogleAuthError(error);
      setAuthNotice({
        message: formatted.message,
        canOpenNewTab: formatted.canOpenNewTab,
        isUnauthorizedDomain: formatted.isUnauthorizedDomain,
      });
    }
  };

  return (
    <div
      id="landing-login-page"
      className="min-h-screen w-full relative flex items-center justify-center p-4 sm:p-8 lg:p-12 overflow-hidden bg-[#04120a] font-sans selection:bg-[#c5a059]/30 selection:text-white"
    >
      {/* Agricultural Background Landscape — Lively & Crisp */}
      <div
        className="absolute inset-0 pointer-events-none overflow-hidden z-0"
        aria-hidden="true"
      >
        <img
          src="/landing-bg.jpg"
          alt="Philippine Agricultural Landscape"
          className="w-full h-full object-cover object-center opacity-75 lg:opacity-85 scale-100 filter brightness-100 contrast-105 saturate-115"
          referrerPolicy="no-referrer"
        />
        {/* Balanced emerald gradient scrim: lets lush scenery shine while protecting text readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#061c11]/75 via-[#082416]/45 to-[#061c11]/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#04120a]/65 via-transparent to-[#04120a]/30" />
      </div>

      {/* Ambient Classic Gold and Emerald Lighting */}
      <div className="absolute -top-24 right-1/4 w-[500px] h-[500px] bg-[#dfb76c]/15 rounded-full blur-[120px] pointer-events-none z-0" />
      <div className="absolute bottom-0 left-10 w-[420px] h-[420px] bg-emerald-600/20 rounded-full blur-[100px] pointer-events-none z-0" />

      {/* Two-Column Layout */}
      <div className="relative z-10 w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        
        {/* Left Column: Forest Green & Gold Institutional Authority */}
        <div className="lg:col-span-7 flex flex-col justify-center text-white space-y-6 sm:space-y-8 drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]">
          {/* Official Seals and Government Insignia */}
          <div className="flex items-center space-x-4 sm:space-x-5">
            <div className="relative shrink-0">
              <AtiLogo size="3xl" className="shadow-[0_12px_30px_rgba(0,0,0,0.6)] ring-1 ring-[#c5a059]/50 rounded-full" />
              <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-2 border-[#04120a] overflow-hidden shadow-xs">
                <img
                  src="/src/assets/images/agri_gold_crest_1790213687656.jpg"
                  alt="DA Official Crest"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="border-l-2 border-[#dfb76c]/70 pl-4 sm:pl-5 py-1">
              <span className="text-[11px] sm:text-xs uppercase tracking-widest text-[#ecd08b] font-semibold font-mono block">
                Republic of the Philippines • Department of Agriculture
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-classic text-white font-extrabold tracking-tight block leading-tight mt-0.5">
                Agricultural Training Institute
              </h2>
              <span className="text-xs sm:text-sm text-stone-100 font-mono tracking-wider uppercase block mt-1">
                Central Learning and Development Management
              </span>
            </div>
          </div>

          {/* App Title with Classic Dignity */}
          <div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white font-classic drop-shadow-[0_4px_14px_rgba(0,0,0,0.7)] leading-[1.12]">
              Employee Learning & Development Platform
            </h1>
          </div>
        </div>

        {/* Right Column: Clean White & Gold Card */}
        <div className="lg:col-span-5 flex justify-center lg:justify-end">
          <div
            id="login-card"
            className="w-full max-w-md bg-white rounded-2xl p-7 sm:p-9 shadow-[0_20px_50px_rgba(0,0,0,0.5),0_1px_3px_rgba(0,0,0,0.1)] border border-[#c5a059]/50 flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-200"
          >
            {isLoading ? (
              /* Spinning Logo Loading State */
              <div id="login-loading-state" className="py-8 flex flex-col items-center justify-center w-full">
                <div className="relative w-24 h-24 mb-6 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border-2 border-[#c5a059]/30 animate-pulse" />
                  <AtiLogo size="xl" spinning={true} className="drop-shadow-lg" />
                </div>

                <h3 className="text-lg font-bold text-stone-900 font-classic mb-1">
                  Accessing L&D Portal
                </h3>
                <p className="text-xs text-[#0d281e] font-semibold animate-pulse mb-4 font-mono">
                  {loadingMessage}
                </p>

                <div className="w-48 bg-stone-100 h-1 rounded-full overflow-hidden">
                  <div className="bg-gradient-to-r from-[#0d281e] via-[#c5a059] to-[#0d281e] h-full rounded-full animate-indeterminate" />
                </div>

                <p className="text-[11px] text-stone-400 mt-5 font-mono">
                  Google Workspace SSO Protected
                </p>
              </div>
            ) : (
              /* Google Sign-in Card Content */
              <div className="w-full flex flex-col items-center">
                {/* Official Logo Accent & Google Sign In */}
                <div className="mb-6 flex items-center justify-center space-x-3.5">
                  <AtiLogo size="md" className="shadow-xs" />
                  <div className="w-px h-8 bg-stone-200" />
                  <div className="p-2 rounded-lg bg-stone-50 border border-stone-200 shadow-2xs">
                    <svg viewBox="0 0 24 24" className="w-6 h-6">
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
                </div>

                {/* Card Title in Classic Editorial Type */}
                <h3 className="text-2xl font-bold text-stone-900 tracking-tight font-classic">
                  Portal Authentication
                </h3>

                {/* Subtitle */}
                <p className="text-xs text-stone-500 mt-1.5 mb-6 font-medium leading-relaxed max-w-xs">
                  Sign in with your verified Google Workspace account to enter the monitoring system.
                </p>

                {authNotice && (
                  <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs text-left space-y-2 w-full">
                    <div className="flex items-start space-x-2">
                      <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{authNotice.message}</span>
                    </div>
                    {authNotice.canOpenNewTab && typeof window !== 'undefined' && (
                      <a
                        href={window.location.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center space-x-1.5 text-[11px] font-semibold text-[#0d281e] hover:text-[#153e2e] underline pl-6"
                      >
                        <span>Open App in New Tab to Sign In</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {authNotice.isUnauthorizedDomain && (
                      <a
                        href="https://console.firebase.google.com/project/gen-lang-client-0423123835/authentication/settings"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center space-x-1.5 text-[11px] font-semibold text-[#0d281e] hover:text-[#153e2e] underline pl-6"
                      >
                        <span>Open Firebase Authorized Domains</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}

                {/* Classic Forest Green & Gold Button */}
                <button
                  id="main-google-signin-btn"
                  type="button"
                  disabled={isLoading}
                  onClick={handleGoogleAuth}
                  className="w-full flex items-center justify-center space-x-3 py-3 px-5 rounded-xl bg-[#0d281e] hover:bg-[#153e2e] text-white border border-[#c5a059]/70 shadow-md hover:shadow-lg transition-all cursor-pointer group active:scale-[0.99] disabled:opacity-60"
                >
                  <div className="w-5 h-5 rounded-full bg-white flex items-center justify-center p-0.5 shrink-0 shadow-2xs">
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5">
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
                  <span className="font-semibold tracking-wide text-xs sm:text-sm text-stone-100 group-hover:text-white font-sans">
                    Sign in with Google
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

