import type { FrameGuestMessage } from '@renderer/preview/guests.js';

const blobUrlCache = new Map<string, string>();

function extractClassNameFromJsx(source: string): string {
  const match = /className="([^"]*)"/.exec(source);
  return match?.[1] ?? 'hero-stack surface-card flex flex-col gap-4 p-8 rounded-2xl';
}

export function labHmrMessage(files: ReadonlyMap<string, string>): Extract<FrameGuestMessage, { type: 'vespra-lab-hmr' }> {
  return {
    type: 'vespra-lab-hmr',
    tokensCss: files.get('src/styles/tokens.css') ?? '',
    heroClasses: extractClassNameFromJsx(files.get('src/components/HeroSection.tsx') ?? ''),
  };
}

function routeVariant(url: string): 'home' | 'pricing' | 'checkout' | 'billing' | 'onboarding' | 'empty' {
  if (url.includes('/pricing')) return 'pricing';
  if (url.includes('/checkout')) return 'checkout';
  if (url.includes('/billing')) return 'billing';
  if (url.includes('/onboarding')) return 'onboarding';
  if (url.includes('#empty')) return 'empty';
  return 'home';
}

function bodyForVariant(variant: ReturnType<typeof routeVariant>, heroClasses: string): string {
  switch (variant) {
    case 'pricing':
      return `
        <header id="vc-hero" data-vc-id="el-pricing-hero" data-vc-path="src/components/HeroSection.tsx" data-vc-line="2" data-vc-col="10" class="${heroClasses}">
          <div class="pill">PRO &amp; SCALE PLANS</div>
          <h1>Predictable infrastructure for modern teams</h1>
          <p class="muted">Zero-egress edge storage, instant previews, and full-stack observability included on every workspace.</p>
        </header>
        <section class="tier-grid">
          <article class="card" data-vc-id="el-tier-starter" data-vc-path="src/components/ui/surface-card.tsx" data-vc-line="2" data-vc-col="10">
            <div class="tier-head"><span>Starter</span><strong>$0</strong></div>
            <p class="muted">Unlimited local projects, AST writeback, and community components.</p>
            <button class="btn-outline" type="button">Current Plan</button>
          </article>
          <article class="card featured" data-vc-id="el-tier-pro" data-vc-path="src/components/ui/surface-card.tsx" data-vc-line="2" data-vc-col="10">
            <div class="tier-head"><span>Studio Pro</span><strong>$24/mo</strong></div>
            <p class="muted">Live multiplayer rooms, Cloudflare R2 + Workers deploys, and team tokens.</p>
            <button class="btn-primary" type="button">Upgrade Workspace</button>
          </article>
          <article class="card" data-vc-id="el-tier-enterprise" data-vc-path="src/components/ui/surface-card.tsx" data-vc-line="2" data-vc-col="10">
            <div class="tier-head"><span>Enterprise</span><strong>Custom</strong></div>
            <p class="muted">Self-hosted Coolify runners, dedicated OIDC SSO, and audit trails.</p>
            <button class="btn-outline" type="button">Contact Sales</button>
          </article>
        </section>`;
    case 'checkout':
      return `
        <header id="vc-hero" data-vc-id="el-checkout-hero" data-vc-path="src/components/HeroSection.tsx" data-vc-line="2" data-vc-col="10" class="${heroClasses}">
          <div class="pill">STEP 2 OF 2 · CHECKOUT</div>
          <h1>Complete Studio Pro upgrade</h1>
          <p class="muted">3 seats · Billed monthly · Instant edge provisioning</p>
        </header>
        <section class="checkout-grid">
          <div class="card form-stack" data-vc-id="el-checkout-form" data-vc-path="src/components/forms/checkout-field.tsx" data-vc-line="2" data-vc-col="10">
            <label>Workspace Slug<input value="vespra-hq" readonly /></label>
            <label>Billing Email<input value="team@vespra.io" readonly /></label>
            <button class="btn-primary" type="button">Confirm $72.00 / mo</button>
          </div>
          <div class="card summary-stack">
            <div class="row"><span>Studio Pro (3 seats)</span><span>$72.00</span></div>
            <div class="row"><span>Cloudflare Edge Bandwidth</span><span>$0.00</span></div>
            <div class="row total"><span>Total due today</span><strong>$72.00</strong></div>
          </div>
        </section>`;
    case 'billing':
      return `
        <header id="vc-hero" data-vc-id="el-billing-hero" data-vc-path="src/components/HeroSection.tsx" data-vc-line="2" data-vc-col="10" class="${heroClasses}">
          <div class="pill">WORKSPACE SETTINGS</div>
          <h1>Usage &amp; Edge Quotas</h1>
          <p class="muted">Cycle resets Jan 1 · All edge regions healthy (14ms p50)</p>
        </header>
        <section class="tier-grid">
          <div class="card"><span class="muted">Edge Requests</span><strong class="metric">1.42M / 10M</strong></div>
          <div class="card"><span class="muted">R2 Artifact Storage</span><strong class="metric">18.4 GB</strong></div>
          <div class="card"><span class="muted">Active Preview Rooms</span><strong class="metric">12 live</strong></div>
        </section>`;
    case 'onboarding':
      return `
        <header id="vc-hero" data-vc-id="el-onboard-hero" data-vc-path="src/components/HeroSection.tsx" data-vc-line="2" data-vc-col="10" class="${heroClasses}">
          <div class="pill">ONBOARDING · STEP 2</div>
          <h1>Connect your repository &amp; edge target</h1>
          <p class="muted">Import any Next.js, TanStack Start, Astro, or Vite codebase with zero lock-in.</p>
          <div class="cta-row"><button class="btn-primary" type="button">Connect Cloudflare</button><button class="btn-outline" type="button">Connect GitHub</button></div>
        </header>`;
    case 'empty':
      return `
        <header id="vc-hero" data-vc-id="el-empty-hero" data-vc-path="src/components/HeroSection.tsx" data-vc-line="2" data-vc-col="10" class="${heroClasses}">
          <div class="pill">EMPTY STATE</div>
          <h1>No deployments in this environment yet</h1>
          <p class="muted">Push a branch or trigger a preview build from the Stack workbench to populate live metrics.</p>
          <div class="cta-row"><button class="btn-primary" type="button">Create First Preview</button></div>
        </header>`;
    case 'home': {
      return `
        <header id="vc-hero" data-vc-id="el-hero-header" data-vc-path="src/components/HeroSection.tsx" data-vc-line="2" data-vc-col="10" class="${heroClasses}">
          <div class="pill">VESPRA STOREFRONT · LIVE EDGE</div>
          <h1>Design on real production code at 60fps</h1>
          <p class="muted">Visual Framer stacks, Webflow box-model precision, two-way CSS token sync, and full-stack database &amp; route introspection in one canvas.</p>
          <div class="cta-row">
            <button class="btn-primary" type="button" data-vc-id="el-hero-cta" data-vc-path="src/components/ui/button.tsx" data-vc-line="2" data-vc-col="10">Deploy to Cloudflare</button>
            <button class="btn-outline" type="button">Inspect Schema</button>
          </div>
        </header>
        <section class="tier-grid">
          <article class="card" data-vc-id="el-card-ast" data-vc-path="src/components/ui/surface-card.tsx" data-vc-line="2" data-vc-col="10">
            <h3>Zero-Token AST Sync</h3>
            <p class="muted">Every spacing, flex, grid, and radius edit compiles straight to clean JSX via @babel/parser.</p>
          </article>
          <article class="card" data-vc-id="el-card-tokens" data-vc-path="src/components/ui/surface-card.tsx" data-vc-line="2" data-vc-col="10">
            <h3>Live Design Tokens</h3>
            <p class="muted">Edit :root CSS variables in the Design System panel and watch every frame update in 0ms.</p>
          </article>
          <article class="card" data-vc-id="el-card-stack" data-vc-path="src/components/data/orders-table.tsx" data-vc-line="2" data-vc-col="10">
            <h3>Full-Stack Workbench</h3>
            <p class="muted">Auto-discovers Next.js routes, Server Actions, Drizzle tables, and .env contracts.</p>
          </article>
        </section>`;
    }
    default: {
      const exhaustive: never = variant;
      return exhaustive;
    }
  }
}

export function buildLabFrameUrl(nodeId: string, homeUrl: string, files: ReadonlyMap<string, string>): string | null {
  const prev = blobUrlCache.get(nodeId);
  if (prev !== undefined) URL.revokeObjectURL(prev);

  const tokensCss = files.get('src/styles/tokens.css') ?? '';
  const heroClasses = extractClassNameFromJsx(files.get('src/components/HeroSection.tsx') ?? '');
  const variant = routeVariant(homeUrl);
  const bodyHtml = bodyForVariant(variant, heroClasses);

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style id="vc-tokens">${tokensCss}</style>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: var(--bg-canvas, #0D0D0F);
    color: var(--text-primary, #F4F4F6);
    padding: 36px;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }
  .topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 18px;
    border-bottom: 1px solid var(--border-hairline, #2A2A32);
  }
  .brand { font-weight: 700; letter-spacing: -0.02em; font-size: 16px; display: flex; align-items: center; gap: 8px; }
  .brand-dot { width: 9px; height: 9px; border-radius: 999px; background: var(--accent-selection, #0099FF); box-shadow: 0 0 12px var(--accent-selection, #0099FF); }
  .nav { display: flex; gap: 20px; font-size: 13px; color: rgba(244,244,246,0.68); }
  .surface-card, .card {
    background: var(--bg-surface, #16161A);
    border: 1px solid var(--border-hairline, #2A2A32);
    border-radius: 16px;
    padding: 24px;
    transition: border-color 140ms ease, transform 140ms ease;
  }
  .card.featured {
    background: var(--bg-elevated, #1F1F24);
    border-color: var(--accent-selection, #0099FF);
  }
  [data-vc-id] { cursor: pointer; }
  [data-vc-id]:hover, [data-vc-id][data-vc-hovered="true"] { outline: 1.5px solid var(--accent-selection, #0099FF); outline-offset: 2px; }
  .hero-stack { display: flex; flex-direction: column; gap: 16px; padding: 32px; }
  h1 { font-size: clamp(28px, 3.4vw, 44px); line-height: 1.08; letter-spacing: -0.035em; font-weight: 650; max-width: 18ch; }
  h3 { font-size: 16px; font-weight: 600; margin-bottom: 8px; letter-spacing: -0.01em; }
  .muted { color: rgba(244,244,246,0.68); font-size: 15px; line-height: 1.55; max-width: 58ch; }
  .pill {
    display: inline-flex;
    align-self: flex-start;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    padding: 5px 10px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--accent-selection, #0099FF) 16%, transparent);
    color: var(--accent-selection, #0099FF);
    border: 1px solid color-mix(in srgb, var(--accent-selection, #0099FF) 38%, transparent);
  }
  .cta-row { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 6px; }
  button {
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    padding: 10px 18px;
    border-radius: 10px;
    cursor: pointer;
    border: 1px solid transparent;
  }
  .btn-primary { background: var(--accent-selection, #0099FF); color: #fff; }
  .btn-outline { background: var(--bg-elevated, #1F1F24); color: var(--text-primary, #F4F4F6); border-color: var(--border-hairline, #2A2A32); }
  .tier-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
  .tier-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 10px; font-size: 15px; }
  .tier-head strong, .metric { font-size: 24px; letter-spacing: -0.03em; display: block; margin-top: 6px; }
  .checkout-grid { display: grid; grid-template-columns: 1.3fr 1fr; gap: 16px; }
  .form-stack, .summary-stack { display: flex; flex-direction: column; gap: 14px; }
  label { display: flex; flex-direction: column; gap: 6px; font-size: 12px; color: rgba(244,244,246,0.72); }
  input { background: var(--bg-canvas, #0D0D0F); border: 1px solid var(--border-hairline, #2A2A32); color: var(--text-primary, #F4F4F6); padding: 9px 12px; border-radius: 8px; font-size: 13px; }
  .row { display: flex; justify-content: space-between; font-size: 14px; padding: 6px 0; }
  .row.total { border-top: 1px solid var(--border-hairline, #2A2A32); padding-top: 14px; margin-top: 4px; }
</style>
<style id="vc-dynamic"></style>
</head>
<body>
  <nav class="topbar">
    <div class="brand"><span class="brand-dot"></span>Vespra Storefront</div>
    <div class="nav"><span>Products</span><span>Pricing</span><span>Docs</span><span>Status</span></div>
  </nav>
  ${bodyHtml}
<script>
(function() {
  var frameId = ${JSON.stringify(nodeId)};
  var frameUrl = ${JSON.stringify(homeUrl)};
  function declForUtility(raw) {
    var m;
    if (raw === 'flex') return 'display:flex!important';
    if (raw === 'inline-flex') return 'display:inline-flex!important';
    if (raw === 'grid') return 'display:grid!important';
    if (raw === 'block') return 'display:block!important';
    if (raw === 'hidden') return 'display:none!important';
    if (raw === 'flex-row') return 'flex-direction:row!important';
    if (raw === 'flex-col') return 'flex-direction:column!important';
    if (raw === 'items-start') return 'align-items:flex-start!important';
    if (raw === 'items-center') return 'align-items:center!important';
    if (raw === 'items-end') return 'align-items:flex-end!important';
    if (raw === 'justify-start') return 'justify-content:flex-start!important';
    if (raw === 'justify-center') return 'justify-content:center!important';
    if (raw === 'justify-end') return 'justify-content:flex-end!important';
    if (raw === 'justify-between') return 'justify-content:space-between!important';
    if (raw === 'overflow-hidden') return 'overflow:hidden!important';
    if (raw === 'w-full') return 'width:100%!important';
    if (raw === 'w-fit') return 'width:fit-content!important';
    if (raw === 'h-full') return 'height:100%!important';
    if (raw === 'h-fit') return 'height:fit-content!important';
    if ((m = /^w-\\[(\\d+)px\\]$/.exec(raw))) return 'width:' + m[1] + 'px!important';
    if ((m = /^w-\\[(\\d+)%\\]$/.exec(raw))) return 'width:' + m[1] + '%!important';
    if ((m = /^h-\\[(\\d+)px\\]$/.exec(raw))) return 'height:' + m[1] + 'px!important';
    if ((m = /^h-\\[(\\d+)%\\]$/.exec(raw))) return 'height:' + m[1] + '%!important';
    if ((m = /^grid-cols-(\\d+)$/.exec(raw))) return 'grid-template-columns:repeat(' + m[1] + ',minmax(0,1fr))!important';
    if ((m = /^gap-\\[(-?\\d+)px\\]$/.exec(raw))) return 'gap:' + m[1] + 'px!important';
    if ((m = /^gap-(\\d+)$/.exec(raw))) return 'gap:' + (Number(m[1]) * 4) + 'px!important';
    if ((m = /^p-\\[(-?\\d+)px\\]$/.exec(raw))) return 'padding:' + m[1] + 'px!important';
    if ((m = /^p-(\\d+)$/.exec(raw))) return 'padding:' + (Number(m[1]) * 4) + 'px!important';
    if ((m = /^pt-\\[(-?\\d+)px\\]$/.exec(raw))) return 'padding-top:' + m[1] + 'px!important';
    if ((m = /^pr-\\[(-?\\d+)px\\]$/.exec(raw))) return 'padding-right:' + m[1] + 'px!important';
    if ((m = /^pb-\\[(-?\\d+)px\\]$/.exec(raw))) return 'padding-bottom:' + m[1] + 'px!important';
    if ((m = /^pl-\\[(-?\\d+)px\\]$/.exec(raw))) return 'padding-left:' + m[1] + 'px!important';
    if ((m = /^m-\\[(-?\\d+)px\\]$/.exec(raw))) return 'margin:' + m[1] + 'px!important';
    if ((m = /^mt-\\[(-?\\d+)px\\]$/.exec(raw))) return 'margin-top:' + m[1] + 'px!important';
    if ((m = /^mr-\\[(-?\\d+)px\\]$/.exec(raw))) return 'margin-right:' + m[1] + 'px!important';
    if ((m = /^mb-\\[(-?\\d+)px\\]$/.exec(raw))) return 'margin-bottom:' + m[1] + 'px!important';
    if ((m = /^ml-\\[(-?\\d+)px\\]$/.exec(raw))) return 'margin-left:' + m[1] + 'px!important';
    if ((m = /^rounded-\\[(\\d+)px\\]$/.exec(raw))) return 'border-radius:' + m[1] + 'px!important';
    if (raw === 'rounded-none') return 'border-radius:0px!important';
    if (raw === 'rounded-2xl') return 'border-radius:16px!important';
    if ((m = /^opacity-\\[([0-9.]+)\\]$/.exec(raw))) return 'opacity:' + m[1] + '!important';
    if ((m = /^bg-\\[(#[0-9a-fA-F]{3,8})\\]$/.exec(raw))) return 'background-color:' + m[1] + '!important';
    if ((m = /^text-\\[(#[0-9a-fA-F]{3,8})\\]$/.exec(raw))) return 'color:' + m[1] + '!important';
    return null;
  }
  function applyHeroClasses(cls) {
    var hero = document.getElementById('vc-hero');
    if (!hero) return;
    hero.className = cls;
    var rules = [];
    var tokens = cls.split(/\\s+/).filter(Boolean);
    tokens.forEach(function(tok) {
      var rest = tok;
      var media = null;
      var states = [];
      var unsupportedVariant = false;
      while (true) {
        var idx = rest.indexOf(':');
        if (idx === -1) break;
        var variant = rest.slice(0, idx);
        rest = rest.slice(idx + 1);
        if (variant === 'max-sm') media = '(max-width: 639px)';
        else if (variant === 'max-lg') media = '(max-width: 1023px)';
        else if (variant === 'hover' || variant === 'focus-visible' || variant === 'active') states.push(variant);
        else { unsupportedVariant = true; break; }
      }
      if (unsupportedVariant) return;
      var decl = declForUtility(rest);
      if (!decl) return;
      var selector = '#vc-hero' + states.map(function(s) { return ':' + s; }).join('');
      if (states.length === 1) selector += ',#vc-hero[data-vc-force-state="' + states[0] + '"]';
      var rule = selector + '{' + decl + '}';
      if (media) rule = '@media ' + media + '{' + rule + '}';
      rules.push(rule);
    });
    var dyn = document.getElementById('vc-dynamic');
    if (dyn) dyn.textContent = rules.join('\\n');
  }
  applyHeroClasses(${JSON.stringify(heroClasses)});
  function forceState(state) {
    var hero = document.getElementById('vc-hero');
    if (!hero) return;
    if (state) hero.setAttribute('data-vc-force-state', state);
    else hero.removeAttribute('data-vc-force-state');
  }
  var hoveredEl = null;
  function clearHovered() {
    if (hoveredEl) { hoveredEl.removeAttribute('data-vc-hovered'); hoveredEl = null; }
  }
  function sendSelect(target, shiftKey) {
    if (!target || !window.parent) return;
    window.parent.postMessage({
      type: 'vespra-lab-select',
      frameId: frameId,
      frameUrl: frameUrl,
      shiftKey: Boolean(shiftKey),
      id: target.getAttribute('data-vc-id'),
      tag: target.tagName.toLowerCase(),
      classes: (target.getAttribute('class') || '').split(/\\s+/).filter(Boolean),
      text: (target.textContent || '').trim().slice(0, 120),
      path: target.getAttribute('data-vc-path') || 'src/components/HeroSection.tsx',
      line: Number(target.getAttribute('data-vc-line') || '2'),
      column: Number(target.getAttribute('data-vc-col') || '10'),
    }, '*');
  }
  window.addEventListener('message', function(ev) {
    var d = ev.data;
    if (!d || typeof d !== 'object') return;
    if (d.type === 'vespra-lab-hmr') {
      var t = document.getElementById('vc-tokens');
      if (t && typeof d.tokensCss === 'string') t.textContent = d.tokensCss;
      if (typeof d.heroClasses === 'string') applyHeroClasses(d.heroClasses);
      return;
    }
    if (d.type === 'vespra-lab-force-state') { forceState(typeof d.state === 'string' ? d.state : null); return; }
    if (d.type === 'vespra-lab-hover-clear') { clearHovered(); return; }
    if (d.type === 'vespra-lab-hover-at' && typeof d.x === 'number' && typeof d.y === 'number') {
      var hit = document.elementFromPoint(d.x, d.y);
      var cand = hit && hit.closest ? hit.closest('[data-vc-id]') : null;
      if (cand !== hoveredEl) {
        clearHovered();
        if (cand) { cand.setAttribute('data-vc-hovered', 'true'); hoveredEl = cand; }
      }
      return;
    }
    if (d.type === 'vespra-lab-pick-at' && typeof d.x === 'number' && typeof d.y === 'number') {
      var picked = document.elementFromPoint(d.x, d.y);
      var target = picked && picked.closest ? picked.closest('[data-vc-id]') : null;
      if (target) sendSelect(target, d.shiftKey);
    }
  });
  document.addEventListener('click', function(ev) {
    var target = ev.target && ev.target.closest ? ev.target.closest('[data-vc-id]') : null;
    sendSelect(target, ev.shiftKey);
  });
  if (window.parent) {
    var paths = [];
    document.querySelectorAll('[data-vc-path]').forEach(function(el) {
      var p = el.getAttribute('data-vc-path');
      if (p && paths.indexOf(p) === -1) paths.push(p);
    });
    window.parent.postMessage({ type: 'vespra-lab-components', frameId: frameId, paths: paths }, '*');
  }
})();
</script>
</body>
</html>`;

  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  blobUrlCache.set(nodeId, url);
  return url;
}
