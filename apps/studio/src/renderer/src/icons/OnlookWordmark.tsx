import type { SVGProps } from 'react';

export function OnlookWordmark(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg
      height={13}
      viewBox="0 0 360 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      {/* V */}
      <path d="M4 6L22 42H28L46 6H38.5L25 33.5L11.5 6H4Z" fill="currentColor" />
      {/* E */}
      <path d="M60 6V42H92V35.5H67.5V26.5H88V20.5H67.5V12.5H92V6H60Z" fill="currentColor" />
      {/* S */}
      <path d="M123 15.5C122.4 11.8 119 9.5 114 9.5C109.2 9.5 106 11.7 106 14.8C106 18.4 110.2 19.6 116 21C124.2 23 130.5 25.5 130.5 32.5C130.5 39 124.8 43 115 43C105.2 43 99.2 38.6 98.4 32H105.8C106.5 35.4 110 37.2 115.2 37.2C120.4 37.2 123.2 35.2 123.2 32.3C123.2 28.8 119.5 27.5 113.2 26C105.2 24.1 99 21.6 99 15C99 8.8 104.8 4 114.2 4C123.4 4 129.2 8.2 130 15.5H123Z" fill="currentColor" />
      {/* P */}
      <path d="M144 6V42H151.5V28.5H164C172.8 28.5 178.5 23.6 178.5 17.2C178.5 10.8 172.8 6 164 6H144ZM151.5 12.2H163.2C168.2 12.2 171 14.2 171 17.2C171 20.2 168.2 22.3 163.2 22.3H151.5V12.2Z" fill="currentColor" />
      {/* R */}
      <path d="M191 6V42H198.5V27.8H209.5L218.5 42H227L217 26.6C222.2 24.8 225.5 20.8 225.5 16.2C225.5 10 220 6 211 6H191ZM198.5 12.2H210.2C215.2 12.2 218 14 218 16.8C218 19.7 215.2 21.6 210.2 21.6H198.5V12.2Z" fill="currentColor" />
      {/* A */}
      <path d="M254 6L236 42H243.8L247.8 33.5H266.2L270.2 42H278L260 6H254ZM257 14.2L263.5 27.5H250.5L257 14.2Z" fill="currentColor" />
      {/* Subtle studio dot */}
      <circle cx="294" cy="38" r="4" fill="currentColor" opacity="0.55" />
    </svg>
  );
}
