import React from 'react';
import { createRoot, Root } from 'react-dom/client';
import WorkflowEditor from './WorkflowEditor';

class WorkflowEditorElement extends HTMLElement {
  private reactRoot: Root | null = null;

  connectedCallback() {
    const shadow = this.attachShadow({ mode: 'open' });

    // Reset host sizing so the shadow container fills whatever the custom element occupies
    const style = document.createElement('style');
    style.textContent = `
      :host { display: block; width: 100%; height: 100%; }
      #root { width: 100%; height: 100%; display: flex; flex-direction: column; }
      * { box-sizing: border-box; }
    `;
    shadow.appendChild(style);

    const container = document.createElement('div');
    container.id = 'root';
    shadow.appendChild(container);

    this.reactRoot = createRoot(container);
    this.reactRoot.render(<WorkflowEditor />);
  }

  disconnectedCallback() {
    this.reactRoot?.unmount();
    this.reactRoot = null;
  }
}

if (!customElements.get('workflow-editor')) {
  customElements.define('workflow-editor', WorkflowEditorElement);
}
