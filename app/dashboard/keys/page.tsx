'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  KeyRound,
  Plus,
  Trash2,
  Copy,
  Check,
  AlertTriangle,
  Loader2,
  Calendar,
  Lock,
} from 'lucide-react';

interface ApiKey {
  id: string;
  label: string;
  preview: string;
  isActive: boolean;
  createdAt: string;
}

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newKeyLabel, setNewKeyLabel] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const [generatedRawKey, setGeneratedRawKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [keyToRevoke, setKeyToRevoke] = useState<ApiKey | null>(null);
  const [isRevoking, setIsRevoking] = useState(false);

  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const triggerAlert = useCallback((type: 'success' | 'error', text: string) => {
    setAlertMsg({ type, text });
    window.setTimeout(() => setAlertMsg(null), 5000);
  }, []);

  const fetchKeys = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/keys/list');
      if (!res.ok) throw new Error('Failed to fetch keys');
      const data = await res.json();
      setKeys(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not load API keys';
      triggerAlert('error', message);
    } finally {
      setIsLoading(false);
    }
  }, [triggerAlert]);

  useEffect(() => {
    void fetchKeys();
  }, [fetchKeys]);

  const handleGenerateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyLabel.trim()) return;

    try {
      setIsGenerating(true);
      const res = await fetch('/api/keys/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: newKeyLabel.trim() }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to generate key');
      }

      const data = await res.json();

      setGeneratedRawKey(data.rawKey);
      setIsCreateOpen(false);
      setNewKeyLabel('');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not generate API key';
      triggerAlert('error', message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRevokeKey = async () => {
    if (!keyToRevoke) return;

    try {
      setIsRevoking(true);
      const res = await fetch('/api/keys/revoke', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyId: keyToRevoke.id }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to revoke key');
      }

      setKeys((prev) =>
        prev.map((k) => (k.id === keyToRevoke.id ? { ...k, isActive: false } : k))
      );
      triggerAlert('success', `API Key "${keyToRevoke.label}" revoked successfully!`);
      setKeyToRevoke(null);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not revoke API key';
      triggerAlert('error', message);
    } finally {
      setIsRevoking(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const formatPreview = (key: ApiKey) => {
    if (key.preview.startsWith('sk_live_')) return key.preview;
    return `sk_live_${key.preview}`;
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">API Credentials</h1>
          <p className="text-slate-400 mt-1.5 text-sm">
            Generate and manage access tokens to query your multi-tenant developer endpoints.
          </p>
        </div>
        <button
          onClick={() => setIsCreateOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition-all shadow-md shadow-indigo-600/10 active:scale-[0.98] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Generate New Key
        </button>
      </div>

      {alertMsg && (
        <div
          className={`p-4 rounded-xl border flex items-center gap-3 ${
            alertMsg.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
          }`}
        >
          <AlertTriangle className="h-4.5 w-4.5 shrink-0" />
          <p className="text-sm font-medium">{alertMsg.text}</p>
        </div>
      )}

      <div className="rounded-2xl border border-slate-900 bg-[#090b16]/40 backdrop-blur-xl overflow-hidden shadow-xl">
        <div className="p-6 border-b border-slate-900 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-indigo-400" />
            <h2 className="font-semibold text-white">Your API Keys</h2>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            {keys.length} {keys.length === 1 ? 'key' : 'keys'} registered
          </span>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="h-8 w-8 text-indigo-500 animate-spin" />
            <p className="text-xs text-slate-500">Loading API credentials...</p>
          </div>
        ) : keys.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="h-12 w-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 mb-4">
              <KeyRound className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-white">No API Keys Generated</h3>
            <p className="text-slate-400 text-xs mt-1.5 max-w-sm">
              You haven&apos;t created any API credentials yet. Generate a key to begin connecting
              your applications.
            </p>
            <button
              onClick={() => setIsCreateOpen(true)}
              className="mt-4 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white border border-slate-800 transition-colors"
            >
              Generate your first key
            </button>
          </div>
        ) : (
          <div className="p-6 space-y-4">
            {keys.map((key) => (
              <div
                key={key.id}
                className="rounded-xl border border-slate-900 bg-[#0a0d1e]/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-slate-800 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8 flex-1 min-w-0">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                      Label
                    </p>
                    <p className="font-semibold text-white truncate">{key.label}</p>
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                      Key
                    </p>
                    <p className="font-mono text-xs text-slate-400 flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-slate-600 shrink-0" />
                      <span>{formatPreview(key)}</span>
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                      Created
                    </p>
                    <p className="text-slate-400 text-xs flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-500" />
                      {new Date(key.createdAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                      Status
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                        key.isActive
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          key.isActive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'
                        }`}
                      />
                      {key.isActive ? 'Active' : 'Revoked'}
                    </span>
                  </div>
                </div>

                {key.isActive && (
                  <button
                    onClick={() => setKeyToRevoke(key)}
                    className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/30 transition-all text-sm font-semibold shrink-0 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#0a0d1d] border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Generate New Key</h3>
                <p className="text-slate-400 text-xs mt-0.5">
                  Identify this key with a descriptive label.
                </p>
              </div>
            </div>

            <form onSubmit={handleGenerateKey} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300">Key label</label>
                <input
                  type="text"
                  placeholder="e.g. Production App"
                  value={newKeyLabel}
                  onChange={(e) => setNewKeyLabel(e.target.value)}
                  className="w-full bg-[#13172c] border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none"
                  required
                  autoFocus
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreateOpen(false);
                    setNewKeyLabel('');
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-sm font-semibold text-slate-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isGenerating}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-700 text-sm font-semibold text-white transition-all shadow-md shadow-indigo-600/10 cursor-pointer"
                >
                  {isGenerating && <Loader2 className="h-4 w-4 animate-spin" />}
                  Generate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {generatedRawKey && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-[#0a0d1d] border border-emerald-500/20 rounded-2xl p-6 shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Your API Key</h3>
                <p className="text-slate-400 text-xs mt-0.5">
                  Copy this credential and store it in a secure location.
                </p>
              </div>
            </div>

            <div className="relative">
              <pre className="p-4 rounded-xl bg-[#13172c] border border-slate-800 font-mono text-sm text-indigo-300 overflow-x-auto whitespace-pre-wrap break-all pr-14">
                {generatedRawKey}
              </pre>
              <button
                onClick={() => copyToClipboard(generatedRawKey)}
                className="absolute right-3 top-3 p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-all cursor-pointer active:scale-95"
                title="Copy to clipboard"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>

            <p className="text-sm font-semibold text-rose-400">
              Save this key now. It will never be shown again.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => {
                  setGeneratedRawKey(null);
                  setCopied(false);
                  fetchKeys();
                }}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition-all shadow-md shadow-indigo-600/10 cursor-pointer"
              >
                I&apos;ve saved my key
              </button>
            </div>
          </div>
        </div>
      )}

      {keyToRevoke && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#0a0d1d] border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-500">
              <div className="h-10 w-10 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Revoke API Key</h3>
                <p className="text-slate-400 text-xs mt-0.5">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-slate-300 text-sm leading-relaxed">
              Are you sure you want to revoke{' '}
              <strong className="text-white">&quot;{keyToRevoke.label}&quot;</strong> (
              {formatPreview(keyToRevoke)})? Any clients using this key will immediately lose access
              and receive 401 errors.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setKeyToRevoke(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-sm font-semibold text-slate-300 transition-colors"
                disabled={isRevoking}
              >
                Cancel
              </button>
              <button
                onClick={handleRevokeKey}
                disabled={isRevoking}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:bg-rose-700 text-sm font-semibold text-white transition-all shadow-md shadow-rose-600/10 cursor-pointer"
              >
                {isRevoking && <Loader2 className="h-4 w-4 animate-spin" />}
                Revoke Key
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
