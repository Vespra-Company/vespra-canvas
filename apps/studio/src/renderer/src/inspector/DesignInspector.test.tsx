import { describe, expect, it } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { DesignSystemPanel } from '../design-system/DesignSystemPanel.js';
import { StackBackendPanel } from '../stack/StackBackendPanel.js';
import { DesignInspector } from './DesignInspector.js';

describe('Vespra Canvas V1 Studio panels', () => {
  it('renders the Design System component and token studio', () => {
    const html = renderToStaticMarkup(<DesignSystemPanel />);
    expect(html).toContain('data-testid="design-system-panel"');
    expect(html).toContain('Components');
    expect(html).toContain('Tokens');
    expect(html).toContain('&lt;Button /&gt;');
  });

  it('renders the Full-Stack Framework & Backend workbench', () => {
    const html = renderToStaticMarkup(<StackBackendPanel />);
    expect(html).toContain('data-testid="stack-backend-panel"');
    expect(html).toContain('Next.js 16 · App Router + RSC');
    expect(html).toContain('Services');
    expect(html).toContain('API &amp; Actions');
    expect(html).toContain('Data &amp; Env');
  });

  it('renders the Framer-style contextual Design Inspector with live Tailwind output', () => {
    const html = renderToStaticMarkup(<DesignInspector selectedLabel="<CheckoutCard />" />);
    expect(html).toContain('data-testid="design-inspector"');
    expect(html).toContain('&lt;CheckoutCard /&gt;');
    expect(html).toContain('flex flex-row');
    expect(html).toContain('Spring Transition');
  });
});
