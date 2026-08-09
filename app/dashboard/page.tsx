'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { 
  BarChart3, 
  Activity, 
  Key, 
  Layers, 
  TrendingUp, 
  Loader2,
  RefreshCw,
  Zap,
  ArrowUpRight
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

interface UsageSummary {
  requestsToday: number;
  requestsThisMonth: number;
  quotaLimit: number;
  quotaUsedPercent: number;
  activeKeys: number;
  plan: 'FREE' | 'PRO' | 'ENTERPRISE';
}

interface ChartItem {
  date: string;
  requests: number;
}

export default function DashboardOverview() {
  const [summary, setSummary] = useState<UsageSummary | null>(null);
  const [chartData, setChartData] = useState<ChartItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchUsageData = useCallback(async () => {
    try {
      setIsRefreshing(true);
      const res = await fetch('/api/usage');
      if (!res.ok) throw new Error('Failed to fetch usage data');
      const data = await res.json();
      setSummary(data.summary);
      setChartData(data.chartData);
    } catch (error) {
      console.error('Error fetching usage data:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchUsageData();
  }, [fetchUsageData]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3">
        <Loader2 className="h-8 w-8 text-indigo-500 animate-spin" />
        <p className="text-xs text-slate-500">Loading your developer metrics...</p>
      </div>
    );
  }

  // Format currency/numbers safely
  const formatNumber = (num: number) => {
    return num === Infinity ? 'Unlimited' : num.toLocaleString();
  };

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Top Welcome Title */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Metrics Console</h1>
          <p className="text-slate-400 mt-1.5 text-sm">
            Monitor API transaction volume, remaining quota limits, and performance patterns.
          </p>
        </div>

        <button
          onClick={fetchUsageData}
          disabled={isRefreshing}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          {isRefreshing ? 'Syncing...' : 'Sync Data'}
        </button>
      </div>

      {/* Overview Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          {/* Card 1: Today */}
          <div className="rounded-2xl border border-slate-900 bg-[#090b16]/40 backdrop-blur-xl p-5 shadow-lg relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-xl group-hover:bg-indigo-500/10 transition-colors pointer-events-none" />
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">Requests Today</span>
              <div className="h-8 w-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <Activity className="h-4.5 w-4.5" />
              </div>
            </div>
            <div className="mt-4">
              <h3 className="text-2xl font-bold text-white tracking-tight">{formatNumber(summary.requestsToday)}</h3>
              <p className="text-[10px] text-slate-500 font-medium mt-1">Resetting at UTC midnight</p>
            </div>
          </div>

          {/* Card 2: This Month */}
          <div className="rounded-2xl border border-slate-900 bg-[#090b16]/40 backdrop-blur-xl p-5 shadow-lg relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-violet-500/5 rounded-full blur-xl group-hover:bg-violet-500/10 transition-colors pointer-events-none" />
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">Monthly Volume</span>
              <div className="h-8 w-8 rounded-lg bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
                <BarChart3 className="h-4.5 w-4.5" />
              </div>
            </div>
            <div className="mt-4">
              <h3 className="text-2xl font-bold text-white tracking-tight">{formatNumber(summary.requestsThisMonth)}</h3>
              <p className="text-[10px] text-slate-500 font-medium mt-1">Active billing cycle</p>
            </div>
          </div>

          {/* Card 3: Quota */}
          <div className="rounded-2xl border border-slate-900 bg-[#090b16]/40 backdrop-blur-xl p-5 shadow-lg relative overflow-hidden group col-span-1 md:col-span-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">Quota Used</span>
              <div className="h-8 w-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <Layers className="h-4.5 w-4.5" />
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <div className="flex items-baseline justify-between">
                <h3 className="text-2xl font-bold text-white tracking-tight">
                  {summary.quotaLimit === Infinity ? 'Unlimited' : `${summary.quotaUsedPercent}%`}
                </h3>
                <span className="text-[10px] text-slate-500 font-semibold">
                  Limit: {formatNumber(summary.quotaLimit)}
                </span>
              </div>
              
              {/* Premium Progress Bar */}
              {summary.quotaLimit !== Infinity && (
                <div className="w-full h-1.5 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-500 ${
                      summary.quotaUsedPercent >= 90 
                        ? 'bg-rose-500 shadow-sm shadow-rose-500/50' 
                        : summary.quotaUsedPercent >= 75 
                          ? 'bg-amber-500 shadow-sm shadow-amber-500/50' 
                          : 'bg-indigo-500 shadow-sm shadow-indigo-500/50'
                    }`}
                    style={{ width: `${summary.quotaUsedPercent}%` }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Card 4: Active Keys */}
          <div className="rounded-2xl border border-slate-900 bg-[#090b16]/40 backdrop-blur-xl p-5 shadow-lg relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-xl group-hover:bg-amber-500/10 transition-colors pointer-events-none" />
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">Active API Keys</span>
              <div className="h-8 w-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                <Key className="h-4.5 w-4.5" />
              </div>
            </div>
            <div className="mt-4">
              <h3 className="text-2xl font-bold text-white tracking-tight">{summary.activeKeys}</h3>
              <p className="text-[10px] text-slate-500 font-medium mt-1">Authorized credentials</p>
            </div>
          </div>
        </div>
      )}

      {/* Main Chart Section */}
      <div className="rounded-2xl border border-slate-900 bg-[#090b16]/40 backdrop-blur-xl p-6 shadow-xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <TrendingUp className="h-5 w-5 text-indigo-400" />
            <div>
              <h2 className="font-semibold text-white">Daily Traffic Overview</h2>
              <p className="text-slate-500 text-xs mt-0.5">Total transaction volume compiled over the last 30 days</p>
            </div>
          </div>
        </div>

        {/* Recharts Area Chart */}
        <div className="h-[300px] w-full">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRequests" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#0f172a" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  stroke="#475569" 
                  fontSize={10} 
                  tickLine={false} 
                  axisLine={false}
                  dy={10}
                />
                <YAxis 
                  stroke="#475569" 
                  fontSize={10} 
                  tickLine={false} 
                  axisLine={false}
                  dx={-5}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0a0d1e',
                    border: '1px solid #1e293b',
                    borderRadius: '12px',
                    color: '#f8fafc',
                    fontFamily: 'inherit',
                    fontSize: '12px'
                  }}
                  cursor={{ stroke: '#6366f1', strokeWidth: 1, strokeDasharray: '3 3' }}
                />
                <Area
                  type="monotone"
                  dataKey="requests"
                  name="Requests"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorRequests)"
                  animationDuration={1200}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center border border-dashed border-slate-800 rounded-xl">
              <p className="text-slate-500 text-xs">No traffic data recorded in the last 30 days</p>
            </div>
          )}
        </div>
      </div>

      {/* Starter Code Guide */}
      <div className="rounded-2xl border border-slate-900 bg-slate-950/40 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h4 className="font-semibold text-white text-sm flex items-center gap-2">
            <Zap className="h-4 w-4 text-indigo-400" />
            Integrate in minutes
          </h4>
          <p className="text-slate-400 text-xs max-w-xl leading-relaxed">
            Query our transaction-safe endpoint using standard shell or program integrations. Remember to supply your API credentials via the <code className="text-indigo-300 font-mono">X-API-Key</code> request header.
          </p>
        </div>
        <div className="flex shrink-0">
          <Link
            href="/dashboard/keys"
            className="flex items-center gap-1 text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors group"
          >
            Go to API keys
            <ArrowUpRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </Link>
        </div>
      </div>
    </div>
  );
}
