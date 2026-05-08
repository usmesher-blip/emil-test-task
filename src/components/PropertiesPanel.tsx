import React, { useState, useEffect } from 'react';
import { useWorkflowStore } from '../store/workflowStore';
import { getNodeConfig } from '../utils/nodeConfig';
import { NodeVariable } from '../types';

const PropertiesPanel: React.FC = () => {
  const { nodes, connections, selectedNodeId, updateNodeLabel, updateNodeTaskName, updateNodeVariables, removeNode } =
    useWorkflowStore();

  const node = nodes.find((n) => n.id === selectedNodeId);
  const [localTaskName, setLocalTaskName] = useState('');
  const [localVariables, setLocalVariables] = useState<NodeVariable[]>([]);

  useEffect(() => {
    if (node) {
      setLocalTaskName(node.taskName ?? '');
      setLocalVariables(node.variables ?? []);
    }
  }, [node?.id]);

  const save = () => {
    if (!node) return;
    const config = getNodeConfig(node.type);
    if (config.category === 'custom') {
      updateNodeTaskName(node.id, localTaskName);
      updateNodeVariables(node.id, localVariables);
    }
  };

  const addVariable = () => setLocalVariables((v) => [...v, { key: '', value: '' }]);

  const updateVar = (i: number, field: 'key' | 'value', val: string) => {
    setLocalVariables((prev) => {
      const next = [...prev];
      next[i] = { ...next[i], [field]: val };
      return next;
    });
  };

  const removeVar = (i: number) => {
    setLocalVariables((prev) => prev.filter((_, idx) => idx !== i));
    // flush after state update
    setTimeout(save, 0);
  };

  if (!node) {
    const nodeCount = nodes.length;
    const connCount = connections.length;
    return (
      <aside style={{ ...panelStyle, justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ color: '#4b5563', textAlign: 'center', fontSize: 13, padding: 24 }}>
          <div style={{ fontSize: 28, marginBottom: 10 }}>✦</div>
          Select a node to edit properties
          {nodeCount > 0 && (
            <div style={{ marginTop: 16, color: '#374151', fontSize: 12 }}>
              {nodeCount} node{nodeCount !== 1 ? 's' : ''} · {connCount} connection{connCount !== 1 ? 's' : ''}
            </div>
          )}
        </div>
      </aside>
    );
  }

  const config = getNodeConfig(node.type);
  const isCustom = config.category === 'custom';

  return (
    <aside style={panelStyle}>
      {/* Header */}
      <div style={headerStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: config.isCircle ? '50%' : 3,
              background: config.color,
              flexShrink: 0,
            }}
          />
          <span style={{ color: '#f9fafb', fontSize: 14, fontWeight: 600 }}>{config.label}</span>
        </div>
        <div style={{ color: '#4b5563', fontSize: 11, marginTop: 2 }}>ID: {node.id}</div>
      </div>

      {/* Body */}
      <div style={bodyStyle}>
        <Field label="Display Label">
          <Input
            value={node.label}
            onChange={(v) => updateNodeLabel(node.id, v)}
          />
        </Field>

        {isCustom && (
          <>
            <Field label="Task Name">
              <Input
                value={localTaskName}
                onChange={setLocalTaskName}
                onBlur={save}
                placeholder="Enter task name…"
              />
            </Field>

            <Field
              label="Variables"
              action={
                <button onClick={addVariable} style={addBtnStyle}>
                  + Add
                </button>
              }
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {localVariables.length === 0 && (
                  <div style={{ color: '#4b5563', fontSize: 12, fontStyle: 'italic' }}>
                    No variables
                  </div>
                )}
                {localVariables.map((v, i) => (
                  <div key={i} style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                    <Input
                      value={v.key}
                      onChange={(val) => updateVar(i, 'key', val)}
                      onBlur={save}
                      placeholder="key"
                    />
                    <Input
                      value={v.value}
                      onChange={(val) => updateVar(i, 'value', val)}
                      onBlur={save}
                      placeholder="value"
                    />
                    <button
                      onClick={() => removeVar(i)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#6b7280',
                        cursor: 'pointer',
                        fontSize: 16,
                        lineHeight: 1,
                        padding: '0 2px',
                        flexShrink: 0,
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </Field>
          </>
        )}
      </div>

      {/* Footer */}
      <div style={{ padding: '12px 14px', borderTop: '1px solid #1f2937' }}>
        <DangerButton onClick={() => removeNode(node.id)}>Delete Node</DangerButton>
      </div>
    </aside>
  );
};

// ─── Small sub-components ─────────────────────────────────────────────────────

const Field: React.FC<{
  label: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}> = ({ label, action, children }) => (
  <div>
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 5,
      }}
    >
      <span
        style={{
          color: '#9ca3af',
          fontSize: 10,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.07em',
        }}
      >
        {label}
      </span>
      {action}
    </div>
    {children}
  </div>
);

const Input: React.FC<{
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  placeholder?: string;
}> = ({ value, onChange, onBlur, placeholder }) => (
  <input
    value={value}
    onChange={(e) => onChange(e.target.value)}
    onBlur={onBlur}
    placeholder={placeholder}
    style={{
      background: '#1f2937',
      border: '1px solid #374151',
      borderRadius: 5,
      color: '#f3f4f6',
      padding: '5px 8px',
      fontSize: 12,
      width: '100%',
      boxSizing: 'border-box',
      outline: 'none',
    }}
    onFocus={(e) => (e.currentTarget.style.borderColor = '#3b82f6')}
    onBlurCapture={(e) => (e.currentTarget.style.borderColor = '#374151')}
  />
);

const DangerButton: React.FC<{ onClick: () => void; children: React.ReactNode }> = ({
  onClick,
  children,
}) => {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: hov ? '#7f1d1d' : '#450a0a',
        border: '1px solid #7f1d1d',
        borderRadius: 6,
        color: '#fca5a5',
        padding: '7px 14px',
        fontSize: 12,
        cursor: 'pointer',
        width: '100%',
        transition: 'background 0.12s',
      }}
    >
      {children}
    </button>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const panelStyle: React.CSSProperties = {
  width: 236,
  flexShrink: 0,
  background: '#111827',
  borderLeft: '1px solid #1f2937',
  display: 'flex',
  flexDirection: 'column',
  overflowY: 'auto',
};

const headerStyle: React.CSSProperties = {
  padding: '12px 14px',
  borderBottom: '1px solid #1f2937',
  background: '#0d1117',
  flexShrink: 0,
};

const bodyStyle: React.CSSProperties = {
  padding: '14px',
  display: 'flex',
  flexDirection: 'column',
  gap: 14,
  flex: 1,
};

const addBtnStyle: React.CSSProperties = {
  background: '#1f2937',
  border: '1px solid #374151',
  borderRadius: 4,
  color: '#9ca3af',
  fontSize: 11,
  cursor: 'pointer',
  padding: '2px 8px',
};

export default PropertiesPanel;
