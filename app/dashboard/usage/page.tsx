'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  BarChart3, 
  Search, 
  Download, 
  Calendar, 
  Loader2, 
  Filter, 
  X,
  Play,
  CheckCircle2,
  AlertCircle,
  Clock
} from 'lucide-react';

interface UsageLog {
  id: string;
  endpoint: string;
  statusCode: number;
  durationMs: number;
  createdAt: string;
  apiKey: {
    label: string;
    prefix: string;
  };
}

export default function UsageLogsPage() {
  const [logs, setLogs] = useState<UsageLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  // Filters
  const [endpointInput, setEndpointInput] = useState('');
  const [statusCodeInput, setStatusCodeInput] = useState('');
  const [startDateInput, setStartDateInput] = useState('');
  const [endDateInput, setEndDateInput] = useState('');

  // Applied filters state (to trigger fetch)
  const [filters, setFilters] = useState({
    endpoint: '',
    statusCode: '',
    startDate: '',
    endDate: ''
  });

  const fetchLogs = useCallback(async () => {
    try {
      setIsLoading(true);
      
      const params = new URLSearchParams();
      params.append('logs', 'true');
      
      if (filters.endpoint) params.append('endpoint', filters.endpoint);
      if (filters.statusCode) params.append('statusCode', filters.statusCode);
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);

      const res = await fetch(`/api/usage?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch usage logs');
      const data = await res.json();
      setLogs(data);
    } catch (error) {
      console.error('Error loading usage logs:', error);
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void fetchLogs();
  }, [fetchLogs]);

  const handleApplyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters({
      endpoint: endpointInput.trim(),
      statusCode: statusCodeInput.trim(),
      startDate: startDateInput,
      endDate: endDateInput
    });
  };

  const handleClearFilters = () => {
    setEndpointInput('');
    setStatusCodeInput('');
    setStartDateInput('');
    setEndDateInput('');
    setFilters({
      endpoint: '',
      statusCode: '',
      startDate: '',
      endDate: ''
    });
  };

  // CSV Exporter
  const handleExportCSV = () => {
    if (logs.length === 0) return;
    
    try {
      setIsExporting(true);
      
      // Headers
      const headers = ['Timestamp', 'API Key Label', 'Key Prefix', 'Endpoint', 'Status Code', 'Duration (ms)'];
      
      // Rows
      const rows = logs.map(log => [
        new Date(log.createdAt).toISOString(),
        log.apiKey.label,
        `${log.apiKey.prefix}***`,
        log.endpoint,
        log.statusCode,
        log.durationMs
      ]);
      
      // Construct CSV content
      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(val => `"${val}"`).join(','))
      ].join('\n');
      
      // Create and trigger download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `api_usage_export_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Failed to export CSV:', err);
    } finally {
      setIsExporting(false);
    }
  };

  // Status style helper
  const getStatusBadge = (code: number) => {
    if (code >= 200 && code < 300) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <CheckCircle2 className="h-3 w-3" />
          {code}
        </span>
      );
    }
    if (code >= 400 && code < 500) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
          <AlertCircle className="h-3 w-3" />
          {code}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
        <AlertCircle className="h-3 w-3" />
        {code}
      </span>
    );
  };

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Usage Analytics</h1>
          <p className="text-slate-400 mt-1.5 text-sm">
            Inspect execution latency, endpoints, status codes, and security key mappings.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          disabled={logs.length === 0 || isExporting}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#090b16] hover:bg-slate-900 border border-slate-900 text-sm font-semibold text-white transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
        >
          {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Export CSV
        </button>
      </div>

      {/* Filter Bar Card */}
      <div className="rounded-2xl border border-slate-900 bg-[#090b16]/40 backdrop-blur-xl p-5 shadow-lg">
        <form onSubmit={handleApplyFilters} className="space-y-4">
          <div className="flex items-center gap-2 text-indigo-400 font-semibold text-xs uppercase tracking-wider">
            <Filter className="h-3.5 w-3.5" />
            <span>Filter Transactions</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            {/* Endpoint */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-400">Endpoint Path</label>
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Filter endpoint..."
                  value={endpointInput}
                  onChange={(e) => setEndpointInput(e.target.value)}
                  className="w-full bg-[#0a0d1e] border border-slate-900 focus:border-indigo-500/50 rounded-xl pl-9.5 pr-4 py-2 text-xs text-white placeholder-slate-600 outline-none"
                />
              </div>
            </div>

            {/* Status Code */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-400">Status Code</label>
              <select
                value={statusCodeInput}
                onChange={(e) => setStatusCodeInput(e.target.value)}
                className="w-full bg-[#0a0d1e] border border-slate-900 focus:border-indigo-500/50 rounded-xl px-3 py-2 text-xs text-slate-300 outline-none cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="200">200 OK</option>
                <option value="400">400 Bad Request</option>
                <option value="401">401 Unauthorized</option>
                <option value="429">429 Rate Limited</option>
                <option value="500">500 Internal Error</option>
              </select>
            </div>

            {/* Start Date */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-400">Start Date</label>
              <div className="relative">
                <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="date"
                  value={startDateInput}
                  onChange={(e) => setStartDateInput(e.target.value)}
                  className="w-full bg-[#0a0d1e] border border-slate-900 focus:border-indigo-500/50 rounded-xl pl-9.5 pr-4 py-2 text-xs text-slate-300 outline-none cursor-pointer"
                />
              </div>
            </div>

            {/* End Date */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-400">End Date</label>
              <div className="relative">
                <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="date"
                  value={endDateInput}
                  onChange={(e) => setEndDateInput(e.target.value)}
                  className="w-full bg-[#0a0d1e] border border-slate-900 focus:border-indigo-500/50 rounded-xl pl-9.5 pr-4 py-2 text-xs text-slate-300 outline-none cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-900">
            {(filters.endpoint || filters.statusCode || filters.startDate || filters.endDate) && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900/50 hover:bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-400 transition-colors"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-all shadow-md shadow-indigo-600/10 cursor-pointer"
            >
              Apply Filters
            </button>
          </div>
        </form>
      </div>

      {/* Logs Table Card */}
      <div className="rounded-2xl border border-slate-900 bg-[#090b16]/40 backdrop-blur-xl overflow-hidden shadow-xl">
        <div className="p-6 border-b border-slate-900 flex items-center gap-2.5">
          <BarChart3 className="h-5 w-5 text-indigo-400" />
          <h2 className="font-semibold text-white">Recent Transactions</h2>
          <span className="text-[10px] bg-slate-900 border border-slate-800 text-slate-400 font-medium px-2 py-0.5 rounded">
            Showing last {logs.length} requests
          </span>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <Loader2 className="h-8 w-8 text-indigo-500 animate-spin" />
            <p className="text-xs text-slate-500">Querying transaction log cache...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
            <div className="h-12 w-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 mb-4">
              <BarChart3 className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-white">No Logs Found</h3>
            <p className="text-slate-400 text-xs mt-1.5 max-w-sm">
              We couldn&apos;t find any API execution logs matching your active criteria. Execute calls using your API keys to see logs here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-900 bg-slate-900/10 text-slate-400 text-xs font-semibold">
                  <th className="px-6 py-4.5">Timestamp</th>
                  <th className="px-6 py-4.5">API Key</th>
                  <th className="px-6 py-4.5">Endpoint</th>
                  <th className="px-6 py-4.5">Status</th>
                  <th className="px-6 py-4.5">Latency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/60 text-sm">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.01] transition-colors">
                    {/* Timestamp */}
                    <td className="px-6 py-4 text-slate-300 font-medium text-xs whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </td>
                    
                    {/* API Key info */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-slate-200">{log.apiKey.label}</span>
                        <span className="text-[10px] font-mono text-slate-500 mt-0.5">{log.apiKey.prefix}***</span>
                      </div>
                    </td>

                    {/* Endpoint */}
                    <td className="px-6 py-4 font-mono text-xs text-indigo-300 whitespace-nowrap">
                      <span className="flex items-center gap-1.5">
                        <Play className="h-3 w-3 text-slate-500 rotate-90" />
                        {log.endpoint}
                      </span>
                    </td>

                    {/* Status badge */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(log.statusCode)}
                    </td>

                    {/* Latency */}
                    <td className="px-6 py-4 text-slate-300 text-xs whitespace-nowrap">
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-slate-500" />
                        {log.durationMs} ms
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
