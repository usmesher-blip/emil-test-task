import { describe, it, expect } from 'vitest';
import { NODE_CONFIGS, BASIC_NODES, CUSTOM_NODES, getNodeConfig } from '../utils/nodeConfig';
import type { NodeType } from '../types';

const ALL_TYPES: NodeType[] = [...BASIC_NODES, ...CUSTOM_NODES];

// ─── NODE_CONFIGS completeness ────────────────────────────────────────────────

describe('NODE_CONFIGS', () => {
  it('has an entry for every NodeType', () => {
    for (const type of ALL_TYPES) {
      expect(NODE_CONFIGS[type], `Missing config for "${type}"`).toBeDefined();
    }
  });

  it('every config has a non-empty label', () => {
    for (const type of ALL_TYPES) {
      expect(NODE_CONFIGS[type].label.length, `Empty label for "${type}"`).toBeGreaterThan(0);
    }
  });

  it('every config has positive width and height', () => {
    for (const type of ALL_TYPES) {
      const { width, height } = NODE_CONFIGS[type];
      expect(width, `Non-positive width for "${type}"`).toBeGreaterThan(0);
      expect(height, `Non-positive height for "${type}"`).toBeGreaterThan(0);
    }
  });

  it('every config has a color string starting with #', () => {
    for (const type of ALL_TYPES) {
      expect(NODE_CONFIGS[type].color, `Invalid color for "${type}"`).toMatch(/^#/);
    }
  });
});

// ─── Basic node configs ───────────────────────────────────────────────────────

describe('basic node configs', () => {
  it('start and end nodes are circles', () => {
    expect(NODE_CONFIGS['start'].isCircle).toBe(true);
    expect(NODE_CONFIGS['end'].isCircle).toBe(true);
  });

  it('task node is NOT a circle', () => {
    expect(NODE_CONFIGS['task'].isCircle).toBeFalsy();
  });

  it('basic nodes have category "basic"', () => {
    for (const type of BASIC_NODES) {
      expect(NODE_CONFIGS[type].category).toBe('basic');
    }
  });
});

// ─── Custom node configs ──────────────────────────────────────────────────────

describe('custom node configs', () => {
  it('custom nodes have category "custom"', () => {
    for (const type of CUSTOM_NODES) {
      expect(NODE_CONFIGS[type].category).toBe('custom');
    }
  });

  it('custom nodes have an icon', () => {
    for (const type of CUSTOM_NODES) {
      expect(NODE_CONFIGS[type].icon, `Missing icon for "${type}"`).toBeDefined();
    }
  });

  it('all 8 insurance node types are present in CUSTOM_NODES', () => {
    const expected: NodeType[] = [
      'create-account',
      'create-policy',
      'create-document',
      'send-email',
      'process-claim',
      'verify-coverage',
      'send-notification',
      'calculate-premium',
    ];
    expect(CUSTOM_NODES).toEqual(expected);
  });
});

// ─── getNodeConfig ────────────────────────────────────────────────────────────

describe('getNodeConfig', () => {
  it('returns the correct config for "task"', () => {
    const config = getNodeConfig('task');
    expect(config.label).toBe('Task');
    expect(config.width).toBe(160);
    expect(config.height).toBe(60);
    expect(config.category).toBe('basic');
  });

  it('returns the correct config for "verify-coverage"', () => {
    const config = getNodeConfig('verify-coverage');
    expect(config.label).toBe('Verify Coverage');
    expect(config.category).toBe('custom');
    expect(config.icon).toBeDefined();
  });

  it('is identical to direct NODE_CONFIGS lookup', () => {
    for (const type of ALL_TYPES) {
      expect(getNodeConfig(type)).toBe(NODE_CONFIGS[type]);
    }
  });
});

// ─── BASIC_NODES / CUSTOM_NODES arrays ───────────────────────────────────────

describe('BASIC_NODES', () => {
  it('contains exactly start, task, end', () => {
    expect(BASIC_NODES).toEqual(['start', 'task', 'end']);
  });
});

describe('CUSTOM_NODES', () => {
  it('contains 8 entries', () => {
    expect(CUSTOM_NODES).toHaveLength(8);
  });
});
