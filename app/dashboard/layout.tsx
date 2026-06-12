import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { UserButton } from '@clerk/nextjs';
import { getOrCreateTenant } from '@/lib/auth';
import { 
  LayoutDashboard, 
  KeyRound, 
  BarChart3, 
  Terminal, 
  ShieldCheck,
  Zap
} from 'lucide-react';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const tenant = await getOrCreateTenant();

  if (!tenant) {
    redirect('/sign-in');
  }

  // Active navigation helper
  const navItems = [
    {
      label: 'Overview',
      href: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      label: 'API Keys',
      href: '/dashboard/keys',
      icon: KeyRound,
    },
    {
      label: 'Usage Logs',
      href: '/dashboard/usage',
      icon: BarChart3,
    },
  ];

  const planColors = {
    FREE: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
    PRO: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20 shadow-sm shadow-indigo-500/5',
    ENTERPRISE: 'bg-amber-500/10 text-amber-400 border-amber-500/20 shadow-sm shadow-amber-500/5',
  };

  return (
    <div className="flex min-h-screen bg-[#060813] text-slate-100">
      {/* Background radial overlays */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-violet-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Sidebar */}
      <aside className="w-64 border-r border-slate-900 bg-[#090b16]/70 backdrop-blur-xl flex flex-col z-20 shrink-0">
        {/* Brand */}
        <div className="h-16 flex items-center gap-2.5 px-6 border-b border-slate-900">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-500/20 border border-indigo-400/20">
            <Terminal className="h-4.5 w-4.5 text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight text-white">
            Gate<span className="text-indigo-400">ify</span>
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.03] active:scale-[0.98] transition-all duration-200 group font-medium text-sm"
              >
                <Icon className="h-4.5 w-4.5 text-slate-500 group-hover:text-indigo-400 transition-colors" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Footer Tenant Info */}
        <div className="p-4 border-t border-slate-900 bg-[#07080f]/50">
          <div className="flex items-center justify-between gap-3 p-2 rounded-xl bg-white/[0.01] border border-white/5">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-300 truncate">{tenant.name}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`text-[10px] font-extrabold px-1.5 py-0.2 rounded border ${planColors[tenant.plan]}`}>
                  {tenant.plan}
                </span>
              </div>
            </div>
            <UserButton />
          </div>
        </div>
      </aside>

      {/* Main content wrapper */}
      <div className="flex-1 flex flex-col min-w-0 z-10 relative">
        {/* Top Header */}
        <header className="h-16 border-b border-slate-900 bg-[#090b16]/40 backdrop-blur-md flex items-center justify-between px-8">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-xs font-medium text-slate-400 bg-slate-900/50 px-2.5 py-1 rounded-md border border-slate-800">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" />
              <span>Multi-Tenant Sandbox Mode</span>
            </div>
          </div>

          {/* User email — center of header */}
          <p className="text-sm font-medium text-slate-400 truncate max-w-xs">
            {tenant.email}
          </p>

          <div className="flex items-center gap-4">
            {tenant.plan === 'FREE' && (
              <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-all shadow-md shadow-indigo-600/10 active:scale-[0.97]">
                <Zap className="h-3.5 w-3.5" />
                Upgrade to Pro
              </button>
            )}
          </div>
        </header>

        {/* Content area */}
        <main className="flex-1 p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
