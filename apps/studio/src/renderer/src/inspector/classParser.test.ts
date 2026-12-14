import { describe, expect, it } from 'bun:test';
import { conflictKey, parseSelectedClasses, splitVariants } from './classParser.js';

describe('parseSelectedClasses', () => {
  it('moves the utilities the inspector controls into the slice and keeps the rest as selector classes', () => {
    const parsed = parseSelectedClasses(['hero-stack', 'surface-card', 'flex', 'flex-col', 'gap-4', 'p-8', 'rounded-2xl']);
    expect(parsed.selector).toEqual(['hero-stack', 'surface-card']);
    expect(parsed.base).toEqual({
      layout: 'stack',
      direction: 'col',
      gap: 16,
      padding: { top: 32, right: 32, bottom: 32, left: 32 },
      radius: 16,
    });
    expect(parsed.overrides).toEqual({});
  });

  it('reads Tailwind scale and bracket px for each side, later classes winning', () => {
    const parsed = parseSelectedClasses(['p-4', 'pt-[32px]', 'px-2', 'mb-[24px]', 'm-px', 'gap-[12px]']);
    expect(parsed.base.padding).toEqual({ top: 32, right: 8, bottom: 16, left: 8 });
    expect(parsed.base.margin).toEqual({ top: 1, right: 1, bottom: 1, left: 1 });
    expect(parsed.base.gap).toBe(12);
  });

  it('reads alignment, grid, size, fill, type and opacity', () => {
    const parsed = parseSelectedClasses([
      'grid', 'grid-cols-4', 'items-center', 'justify-between', 'w-[320px]', 'h-full',
      'bg-[#0af]', 'text-[18px]', 'font-semibold', 'opacity-60', 'rounded-[6px]',
    ]);
    expect(parsed.selector).toEqual([]);
    expect(parsed.base).toMatchObject({
      layout: 'grid',
      gridCols: 4,
      alignIndex: 3,
      distribute: 'between',
      widthMode: 'fixed',
      widthPx: 320,
      heightMode: 'fill',
      fillHex: '#00AAFF',
      fontSize: 18,
      fontWeight: '600',
      opacity: 60,
      radius: 6,
    });
  });

  it('keeps a lone justify as distribution, not as an alignment cell', () => {
    const parsed = parseSelectedClasses(['flex', 'justify-center']);
    expect(parsed.base.alignIndex).toBeUndefined();
    expect(parsed.base.distribute).toBe('center');
  });

  it('files breakpoint and state classes as overrides over the resolved base', () => {
    const parsed = parseSelectedClasses(['p-8', 'max-sm:pt-[0px]', 'max-sm:flex-col', 'hover:bg-[#27272a]', 'max-lg:focus-visible:opacity-50']);
    expect(parsed.overrides['phone:default']).toEqual({
      padding: { top: 0, right: 32, bottom: 32, left: 32 },
      direction: 'col',
    });
    expect(parsed.overrides['desktop:hover']).toEqual({ fillHex: '#27272A' });
    expect(parsed.overrides['tablet:focus']).toEqual({ opacity: 50 });
  });

  it('leaves unknown variants and values it cannot represent in the selector', () => {
    const parsed = parseSelectedClasses(['md:flex', 'dark:bg-[#000000]', 'mx-auto', 'w-64', 'gap-x-2', '-mt-4', 'hover:shadow-lg', 'inline-flex']);
    expect(parsed.selector).toEqual(['md:flex', 'dark:bg-[#000000]', 'mx-auto', 'w-64', 'gap-x-2', '-mt-4', 'hover:shadow-lg', 'inline-flex']);
    expect(parsed.base).toEqual({});
  });
});

describe('conflictKey', () => {
  it('groups classes that set the same property under the same variants', () => {
    expect(conflictKey('flex-col')).toBe(conflictKey('flex-row'));
    expect(conflictKey('p-8')).toBe(conflictKey('pt-[24px]'));
    expect(conflictKey('rounded-2xl')).toBe(conflictKey('rounded-[8px]'));
    expect(conflictKey('max-sm:hover:gap-4')).toBe(conflictKey('hover:max-sm:gap-[8px]'));
    expect(conflictKey('max-sm:gap-4')).not.toBe(conflictKey('gap-4'));
    expect(conflictKey('hero-stack')).toBeNull();
    expect(conflictKey('text-[#ffffff]')).toBeNull();
  });

  it('splits variants only outside brackets', () => {
    expect(splitVariants('max-sm:bg-[url(a:b)]')).toEqual({ variants: ['max-sm'], utility: 'bg-[url(a:b)]' });
  });
});
