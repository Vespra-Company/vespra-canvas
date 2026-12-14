import { Mail } from 'lucide-react';
import { GithubIcon, VendorGoogleGlyph } from '../icons/glyphs.js';
import type { SignInMethod } from './useAccountAction.js';

const MARK = {
  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  width: 20, height: 20, pointerEvents: 'none',
} as const;
const GLYPH = { width: 20, height: 20, flexShrink: 0 } as const;

export function SignInIcon({ method }: { method: SignInMethod }): React.JSX.Element {
  return <span style={MARK} data-testid="account-mark">
    {method === 'google' ? <VendorGoogleGlyph aria-hidden="true" size={20} style={GLYPH} />
      : method === 'github' ? <GithubIcon aria-hidden="true" size={20} style={GLYPH} />
        : <Mail aria-hidden="true" size={20} strokeWidth={1.5} className="account-mark-mail" style={GLYPH} />}
  </span>;
}
