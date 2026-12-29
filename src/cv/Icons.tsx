type IconProps = { className?: string };

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export function PhoneIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M6.6 3.5h2.2l1.4 3.6-1.8 1.4a12 12 0 0 0 5.1 5.1l1.4-1.8 3.6 1.4v2.2a2.4 2.4 0 0 1-2.6 2.4A15.6 15.6 0 0 1 4.2 6.1 2.4 2.4 0 0 1 6.6 3.5Z" />
    </svg>
  );
}

export function MailIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="2.6" y="5" width="18.8" height="14" rx="2.2" />
      <path d="m3.6 7 8.4 5.6L20.4 7" />
    </svg>
  );
}

export function PinIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 21s6.5-5.3 6.5-10.2A6.5 6.5 0 0 0 5.5 10.8C5.5 15.7 12 21 12 21Z" />
      <circle cx="12" cy="10.4" r="2.4" />
    </svg>
  );
}

export function GradIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M2.6 9 12 4.5 21.4 9 12 13.5 2.6 9Z" />
      <path d="M6.4 10.8v4.5c0 1.3 2.5 2.6 5.6 2.6s5.6-1.3 5.6-2.6v-4.5" />
    </svg>
  );
}

export function CheckIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className} strokeWidth={2.4}>
      <path d="m4.5 12.5 4.4 4.3L19.5 6.6" />
    </svg>
  );
}

export function PrintIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M7 9V4h10v5" />
      <rect x="4" y="9" width="16" height="7" rx="2" />
      <path d="M7 14h10v6H7z" />
    </svg>
  );
}

export function TrophyIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M7.5 4.2h9v4.2a4.5 4.5 0 0 1-9 0Z" />
      <path d="M7.5 5.4H5.1v1.3a2.6 2.6 0 0 0 2.4 2.6" />
      <path d="M16.5 5.4h2.4v1.3a2.6 2.6 0 0 1-2.4 2.6" />
      <path d="M12 12.9v3.4" />
      <path d="M8.6 19.6h6.8" />
      <path d="M9.8 16.3h4.4l.7 3.3H9.1Z" />
    </svg>
  );
}

export function DownloadIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 3.8v10.4" />
      <path d="m7.8 10.2 4.2 4.2 4.2-4.2" />
      <path d="M4.4 18.4h15.2" />
    </svg>
  );
}
