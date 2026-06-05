import Link from 'next/link';
import { Terminal, KeyRound, BarChart3, Shield, Zap, ArrowRight } from 'lucide-react';

export default function Home() {
  return (
    <main className="min-h-screen bg-[#060813] text-slate-100 relative overflow-hidden flex flex-col justify-between">
      {/* Background radial overlays */}
      <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[800px] h-[800px] bg-violet-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Navigation Header */}
      <header className="max-w-6xl w-full mx-auto px-6 h-20 flex items-center justify-between border-b border-white/[0.03] relative z-10">
        <div className="flex items-center gap-2.5 select-none">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center border border-indigo-400/20 shadow-md shadow-indigo-500/10">
            <Terminal className="h-4.5 w-4.5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white font-sans">
            Apex<span className="text-indigo-400">API</span>
          </span>
        </div>
        
        <div className="flex items-center gap-4">
          <Link 
            href="/sign-in" 
            className="text-slate-400 hover:text-white transition-colors text-sm font-semibold"
          >
            Sign In
          </Link>
          <Link 
            href="/sign-up" 
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-bold text-white transition-all shadow-md shadow-indigo-600/10 active:scale-[0.98]"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl w-full mx-auto px-6 py-20 md:py-32 flex flex-col items-center text-center relative z-10 space-y-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs font-semibold animate-pulse">
          <Zap className="h-3.5 w-3.5" />
          <span>Multi-Tenant Developer Sandbox v1.0</span>
        </div>

        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white max-w-3xl leading-[1.1] font-sans">
          The Premium API Infrastructure for <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-violet-400 to-purple-400">Modern Developers</span>
        </h1>

        <p className="text-slate-400 text-base md:text-lg max-w-2xl leading-relaxed">
          Issue secure access credentials, analyze granular latency logs, monitor rate limits, and scale your multi-tenant transactions seamlessly.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-bold text-white transition-all shadow-lg shadow-indigo-600/20 active:scale-[0.98] group"
          >
            Enter Dashboard
            <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[#090b16] hover:bg-slate-900 border border-slate-900 text-sm font-bold text-slate-300 transition-colors"
          >
            Read API Spec
          </a>
        </div>
      </section>

      {/* Feature Grids */}
      <section className="max-w-6xl w-full mx-auto px-6 pb-24 grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
        {/* Feature 1 */}
        <div className="rounded-2xl border border-slate-900 bg-[#090b16]/40 backdrop-blur-md p-6 space-y-4">
          <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <KeyRound className="h-5 w-5" />
          </div>
          <h3 className="font-bold text-white text-base">Hashed Credentials</h3>
          <p className="text-slate-400 text-xs leading-relaxed">
            Generate sk_live_ keys with SHA-256 validation. Display tokens once during creation to guarantee absolute security.
          </p>
        </div>

        {/* Feature 2 */}
        <div className="rounded-2xl border border-slate-900 bg-[#090b16]/40 backdrop-blur-md p-6 space-y-4">
          <div className="h-10 w-10 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
            <BarChart3 className="h-5 w-5" />
          </div>
          <h3 className="font-bold text-white text-base">Granular Analytics</h3>
          <p className="text-slate-400 text-xs leading-relaxed">
            Keep track of latency averages, client status codes, and volume spikes. Export query logs to CSV format instantly.
          </p>
        </div>

        {/* Feature 3 */}
        <div className="rounded-2xl border border-slate-900 bg-[#090b16]/40 backdrop-blur-md p-6 space-y-4">
          <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Shield className="h-5 w-5" />
          </div>
          <h3 className="font-bold text-white text-base">Plan-Based Rate Limiting</h3>
          <p className="text-slate-400 text-xs leading-relaxed">
            Protect downstream servers. Automatically restrict connections based on Free (60 rpm) or Pro (500 rpm) quotas.
          </p>
        </div>
      </section>

      {/* Footer footer */}
      <footer className="max-w-6xl w-full mx-auto px-6 h-16 flex items-center justify-between border-t border-white/[0.03] text-xs text-slate-500 z-10">
        <span>ApexAPI Engine &copy; 2026. All rights reserved.</span>
        <div className="flex gap-4">
          <Link href="/privacy" className="hover:text-slate-300">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-slate-300">Terms of Use</Link>
        </div>
      </footer>
    </main>
  );
}
