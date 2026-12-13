import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, Terminal } from 'lucide-react';
import type { IntegrationArtifact } from '../types/research';

const CATEGORY_LABELS: Record<IntegrationArtifact['category'] | 'all', string> = {
  all: 'All Artifacts',
  macos_install: 'macOS Installer',
  sandbox: 'Container Sandbox',
  mcp_server: '12-Tool MCP Server',
  claude_code: 'Claude Code',
  codex: 'OpenAI Codex',
  antigravity: 'Google Antigravity',
  routing: 'Model Routing',
};

export const IntegrationKitView: React.FC = () => {
  const [artifacts, setArtifacts] = useState<IntegrationArtifact[]>([]);
  const [category, setCategory] = useState<IntegrationArtifact['category'] | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string>('macos-installer');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/alphalab/research/integration-kit')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const list: IntegrationArtifact[] = data.artifacts || [];
        setArtifacts(list);
        if (list.length > 0) setSelectedId(list[0].id);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = category === 'all' ? artifacts : artifacts.filter((a) => a.category === category);
  const activeArtifact = filtered.find((a) => a.id === selectedId) ?? filtered[0] ?? null;

  const handleCopy = async (artifact: IntegrationArtifact) => {
    try {
      await navigator.clipboard.writeText(artifact.content);
      setCopiedId(artifact.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Fallback ignored cleanly
    }
  };

  const handleDownload = (artifact: IntegrationArtifact) => {
    const blob = new Blob([artifact.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = artifact.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="p-6 text-sm text-slate-500">Loading macOS and AI ecosystem integration bundle...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
        <div className="text-xs font-medium text-slate-500">
          Ecosystem Portability · Source: github.com/morganstanley/MSML (projects/alpha-lab · Apache 2.0)
        </div>
        <h2 className="text-xl font-bold text-slate-950">
          macOS Local Installer, Container Sandbox &amp; Shared 12-Tool MCP Kit
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
          Because this web application runs in a hosted cloud sandbox without direct access to your local Mac filesystem,
          Cloudflare account, or private repositories, every local companion script, sandbox wrapper, MCP server, and
          agent rule file for Claude Code, OpenAI Codex, and Google Antigravity is packaged below for one-click download
          and reproducible local installation.
        </p>

        <div className="pt-2 grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-200 text-xs">
          <div>
            <div className="font-semibold text-slate-900">Operational Here Now</div>
            <p className="text-slate-600 mt-0.5">
              WIDA &amp; State predictive models, 6-agent adversarial AlphaLab backend, conformal validation, BKT/IRT lab, PII scanner, RBAC, and Teacher View.
            </p>
          </div>
          <div>
            <div className="font-semibold text-slate-900">Run Locally on macOS</div>
            <p className="text-slate-600 mt-0.5">
              Execute <span className="font-mono text-slate-800">install-alphalab-macos.sh</span> to clone MSML/alpha-lab into <span className="font-mono">~/Developer/tools/alphalab</span> with Python 3.11 and CPU/MPS detection.
            </p>
          </div>
          <div>
            <div className="font-semibold text-slate-900">Connect AI Agents via MCP</div>
            <p className="text-slate-600 mt-0.5">
              Point Claude Code, Codex, and Antigravity at <span className="font-mono text-slate-800">alphalab-mcp-server.ts</span> to share all 12 research tools and automatic routing rules.
            </p>
          </div>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg w-fit">
        {(Object.keys(CATEGORY_LABELS) as Array<IntegrationArtifact['category'] | 'all'>).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setCategory(cat);
              const next = cat === 'all' ? artifacts[0] : artifacts.find((a) => a.category === cat);
              if (next) setSelectedId(next.id);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              category === cat ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:text-slate-950'
            }`}
          >
            {CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Artifact List */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg divide-y divide-slate-100 overflow-hidden">
          {filtered.map((art) => {
            const isSelected = activeArtifact?.id === art.id;
            return (
              <button
                key={art.id}
                type="button"
                onClick={() => setSelectedId(art.id)}
                className={`w-full text-left p-4 transition-colors cursor-pointer ${
                  isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-mono text-slate-500">{art.filename}</div>
                <div className={`text-sm font-semibold mt-0.5 ${isSelected ? 'text-blue-800' : 'text-slate-900'}`}>
                  {art.title}
                </div>
                <div className="text-xs text-slate-500 mt-1 line-clamp-2">{art.description}</div>
              </button>
            );
          })}
        </div>

        {/* Code Viewer */}
        {activeArtifact && (
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                  <Terminal className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  <span>{activeArtifact.filename}</span>
                </div>
                <div className="text-xs text-slate-500 font-mono mt-0.5">
                  Target: {activeArtifact.targetPath}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy(activeArtifact)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copiedId === activeArtifact.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload(activeArtifact)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download</span>
                </button>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              {activeArtifact.description}
            </div>

            <pre tabIndex={0} aria-label="Generated artifact text" className="p-5 bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto max-h-[520px] leading-relaxed">
              <code>{activeArtifact.content}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
