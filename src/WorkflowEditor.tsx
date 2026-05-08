import React, { useRef, useState } from 'react';
import Canvas from './components/Canvas';
import Toolbar from './components/Toolbar';
import PropertiesPanel from './components/PropertiesPanel';
import ChatPanel from './components/ChatPanel';
import { useWorkflowStore } from './store/workflowStore';
import { WorkflowData } from './types';

const WorkflowEditor: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { exportWorkflow, importWorkflow, clearWorkflow } = useWorkflowStore();
  const [importError, setImportError] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);

  const handleExport = () => {
    const data = exportWorkflow();
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'workflow.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string) as WorkflowData;
        if (!Array.isArray(data.nodes) || !Array.isArray(data.connections)) {
          throw new Error('Invalid workflow format');
        }
        importWorkflow(data);
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Invalid JSON');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleClear = () => {
    if (window.confirm('Clear all nodes and connections?')) {
      clearWorkflow();
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        background: '#0d1117',
        color: '#f3f4f6',
        fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
        overflow: 'hidden',
      }}
    >
      {/* ── Top bar ─────────────────────────────────────────────────────────── */}
      <header
        style={{
          height: 48,
          background: '#030712',
          borderBottom: '1px solid #1f2937',
          display: 'flex',
          alignItems: 'center',
          padding: '0 16px',
          gap: 8,
          flexShrink: 0,
        }}
      >
        <span
          style={{
            fontWeight: 700,
            fontSize: 15,
            color: '#38bdf8',
            letterSpacing: '-0.02em',
            marginRight: 'auto',
          }}
        >
          ⬡ Workflow Editor
        </span>

        <span style={{ color: '#374151', fontSize: 11 }}>
          Drag to move · Hover node to connect · Click arrow to remove · Del to delete
        </span>

        {importError && (
          <span style={{ color: '#f87171', fontSize: 11 }}>⚠ {importError}</span>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          style={{ display: 'none' }}
          onChange={handleImport}
        />

        {/* AI Chat toggle */}
        <TopButton
          onClick={() => setChatOpen((v) => !v)}
          active={chatOpen}
        >
          {chatOpen ? '✦ Hide AI Chat' : '✦ AI Chat'}
        </TopButton>

        <TopButton onClick={() => fileInputRef.current?.click()}>Import JSON</TopButton>
        <TopButton onClick={handleExport}>Export JSON</TopButton>
        <TopButton onClick={handleClear} danger>
          Clear
        </TopButton>
      </header>

      {/* ── Main layout ──────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <Toolbar />

        {/* Canvas + optional chat panel stacked vertically */}
        <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <Canvas />
          </div>
          {chatOpen && <ChatPanel />}
        </main>

        <PropertiesPanel />
      </div>
    </div>
  );
};

// ─── TopButton ────────────────────────────────────────────────────────────────

const TopButton: React.FC<{
  onClick: () => void;
  danger?: boolean;
  active?: boolean;
  children: React.ReactNode;
}> = ({ onClick, danger, active, children }) => {
  const [hov, setHov] = useState(false);

  let bg = '#1f2937';
  let border = '#374151';
  let color = '#d1d5db';

  if (danger) { bg = '#450a0a'; border = '#7f1d1d'; color = '#fca5a5'; }
  if (active) { bg = '#1e3a5f'; border = '#3b82f6'; color = '#93c5fd'; }
  if (hov && danger) bg = '#7f1d1d';
  if (hov && !danger && !active) bg = '#374151';
  if (hov && active) bg = '#1d4ed8';

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: bg,
        border: `1px solid ${border}`,
        borderRadius: 6,
        color,
        padding: '5px 12px',
        fontSize: 12,
        cursor: 'pointer',
        transition: 'background 0.12s',
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </button>
  );
};

export default WorkflowEditor;
