import type { SVGProps } from 'react';

export function OnlookMark(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <rect
        x="2.5"
        y="2.5"
        width="19"
        height="19"
        rx="5"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M7.5 8.25L12 16.25L16.5 8.25"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="8.25" r="1.25" fill="currentColor" />
    </svg>
  );
}
