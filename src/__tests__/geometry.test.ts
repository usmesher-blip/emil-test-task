import { describe, it, expect } from 'vitest';
import { getOutputPort, getInputPort, getConnectionPath, getTempConnectionPath, hitTestNode } from '../utils/geometry';
import type { WorkflowNode } from '../types';

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const taskNode: WorkflowNode = {
  id: 'n1',
  type: 'task',
  x: 100,
  y: 200,
  width: 160,
  height: 60,
  label: 'Task',
};

const startNode: WorkflowNode = {
  id: 'n2',
  type: 'start',
  x: 50,
  y: 100,
  width: 60,
  height: 60,
  label: 'Start',
};

// ─── getOutputPort ────────────────────────────────────────────────────────────

describe('getOutputPort', () => {
  it('returns right-center for a rect node', () => {
    const port = getOutputPort(taskNode);
    expect(port.x).toBe(taskNode.x + taskNode.width); // 260
    expect(port.y).toBe(taskNode.y + taskNode.height / 2); // 230
  });

  it('returns right-center for a circle node', () => {
    const port = getOutputPort(startNode);
    expect(port.x).toBe(startNode.x + startNode.width); // 110
    expect(port.y).toBe(startNode.y + startNode.height / 2); // 130
  });
});

// ─── getInputPort ─────────────────────────────────────────────────────────────

describe('getInputPort', () => {
  it('returns left-center for a rect node', () => {
    const port = getInputPort(taskNode);
    expect(port.x).toBe(taskNode.x); // 100
    expect(port.y).toBe(taskNode.y + taskNode.height / 2); // 230
  });

  it('returns left-center for a circle node', () => {
    const port = getInputPort(startNode);
    expect(port.x).toBe(startNode.x); // 50
    expect(port.y).toBe(startNode.y + startNode.height / 2); // 130
  });
});

// ─── getConnectionPath ────────────────────────────────────────────────────────

describe('getConnectionPath', () => {
  const sourceNode: WorkflowNode = { ...taskNode, id: 'src' };
  const targetNode: WorkflowNode = { ...taskNode, id: 'tgt', x: 400 };

  it('returns a string starting with M', () => {
    const path = getConnectionPath(sourceNode, targetNode);
    expect(path).toMatch(/^M\s/);
  });

  it('contains cubic bezier command C', () => {
    const path = getConnectionPath(sourceNode, targetNode);
    expect(path).toContain('C ');
  });

  it('starts at the output port of source', () => {
    const out = getOutputPort(sourceNode);
    const path = getConnectionPath(sourceNode, targetNode);
    expect(path).toContain(`M ${out.x} ${out.y}`);
  });

  it('ends at the input port of target', () => {
    const inp = getInputPort(targetNode);
    const path = getConnectionPath(sourceNode, targetNode);
    expect(path).toContain(`, ${inp.x} ${inp.y}`);
  });
});

// ─── getTempConnectionPath ────────────────────────────────────────────────────

describe('getTempConnectionPath', () => {
  it('starts at source output port', () => {
    const out = getOutputPort(taskNode);
    const path = getTempConnectionPath(taskNode, 500, 300);
    expect(path).toContain(`M ${out.x} ${out.y}`);
  });

  it('ends at the provided target coordinates', () => {
    const path = getTempConnectionPath(taskNode, 500, 300);
    expect(path).toContain(', 500 300');
  });
});

// ─── hitTestNode ──────────────────────────────────────────────────────────────

describe('hitTestNode (rect)', () => {
  it('returns true for a point inside the rect', () => {
    expect(hitTestNode(taskNode, 150, 220)).toBe(true);
  });

  it('returns true for a point on the top-left corner', () => {
    expect(hitTestNode(taskNode, 100, 200)).toBe(true);
  });

  it('returns true for a point on the bottom-right corner', () => {
    expect(hitTestNode(taskNode, 260, 260)).toBe(true);
  });

  it('returns false for a point outside the rect', () => {
    expect(hitTestNode(taskNode, 50, 50)).toBe(false);
  });

  it('returns false just outside the right edge', () => {
    expect(hitTestNode(taskNode, 261, 230)).toBe(false);
  });
});

describe('hitTestNode (circle)', () => {
  // startNode: x=50, y=100, w=60, h=60 → center=(80,130), r=30
  it('returns true for the center point', () => {
    expect(hitTestNode(startNode, 80, 130)).toBe(true);
  });

  it('returns true for a point on the radius boundary', () => {
    expect(hitTestNode(startNode, 110, 130)).toBe(true);
  });

  it('returns false just outside the circle', () => {
    expect(hitTestNode(startNode, 111, 130)).toBe(false);
  });

  it('returns false for a point in the bounding box but outside the circle', () => {
    // Top-left corner of bounding box is outside the circle
    expect(hitTestNode(startNode, 51, 101)).toBe(false);
  });
});
