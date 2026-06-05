import { SignIn } from '@clerk/nextjs';

export default function SignInPage() {
  return (
    <main className="min-h-screen w-full flex items-center justify-center bg-radial from-slate-900 via-slate-950 to-black p-4 relative overflow-hidden">
      {/* Decorative background glows */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-[500px] h-[500px] bg-violet-500/10 rounded-full blur-3xl pointer-events-none" />
      
      <div className="relative z-10 w-full max-w-md flex flex-col items-center">
        {/* Brand logo */}
        <div className="flex items-center gap-2 mb-8 select-none">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/25 border border-indigo-400/20">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-white">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
              <polyline points="3.29 7 12 12 20.71 7"></polyline>
              <line x1="12" y1="22" x2="12" y2="12"></line>
            </svg>
          </div>
          <span className="text-2xl font-bold tracking-tight text-white font-sans">
            Apex<span className="text-indigo-400 font-extrabold">API</span>
          </span>
        </div>

        {/* Clerk Sign In component */}
        <div className="w-full flex justify-center backdrop-blur-md bg-white/[0.02] rounded-2xl border border-white/5 p-2 shadow-2xl">
          <SignIn 
            appearance={{
              variables: {
                colorPrimary: '#6366f1',
                colorBackground: '#090a0f',
                colorInputBackground: '#131520',
                colorInputText: '#ffffff',
                colorText: '#ffffff',
                colorTextSecondary: '#94a3b8',
                colorDanger: '#ef4444',
              },
              elements: {
                card: 'bg-transparent border-none shadow-none p-6',
                headerTitle: 'text-2xl font-bold text-white',
                headerSubtitle: 'text-slate-400',
                socialButtonsBlockButton: 'bg-slate-900 border border-slate-800 text-white hover:bg-slate-800 transition-colors',
                dividerRow: 'text-slate-600',
                formFieldLabel: 'text-slate-300 font-medium',
                formFieldInput: 'border-slate-800 focus:border-indigo-500 focus:ring-indigo-500/20 text-white',
                formButtonPrimary: 'bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-all shadow-lg shadow-indigo-500/20 hover:scale-[1.02]',
                footerActionText: 'text-slate-400',
                footerActionLink: 'text-indigo-400 hover:text-indigo-300 font-semibold',
              }
            }}
          />
        </div>
      </div>
    </main>
  );
}
