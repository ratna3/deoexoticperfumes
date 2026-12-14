const iconPaths = {
  sparkle: (
    <>
      <path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" />
      <path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" />
    </>
  ),
  leaf: (
    <>
      <path d="M20.5 3.5C11 3.5 5 5.1 5 12.2c0 3 2 5 4.8 5 7.1 0 8.7-6 8.7-13.7Z" />
      <path d="M3.5 21c3-5.8 7.4-9.7 13-13" />
    </>
  ),
  vessel: (
    <>
      <path d="M8 3.5h8v3l-1.2 1.2v8.1l3 3v1.7H6.2v-1.7l3-3V7.7L8 6.5v-3Z" />
      <path d="M9 7h6M9.2 15h5.6" />
    </>
  ),
  hourglass: (
    <>
      <path d="M6.5 3.5h11v3.2L13 12l4.5 5.3v3.2h-11v-3.2L11 12 6.5 6.7V3.5Z" />
      <path d="M8 5.5h8M8 18.5h8M9 7l3 3.5L15 7" />
    </>
  ),
  pin: (
    <>
      <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" />
      <circle cx="12" cy="10" r="2.2" />
    </>
  ),
  wind: (
    <>
      <path d="M3 8h12a2.5 2.5 0 1 0-2.3-3.5M3 12h16a2.5 2.5 0 1 1-2.3 3.5M3 16h8" />
    </>
  ),
  mail: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
      <path d="m4.5 7 7.5 5.5L19.5 7" />
    </>
  ),
  phone: (
    <path d="M7.2 3.8 10 7.5 8.3 9.7a14 14 0 0 0 6 6l2.2-1.7 3.7 2.8-.7 3.3c-.2.8-1 1.3-1.8 1.2C9.5 20.1 3.9 14.5 2.8 6.3c-.1-.8.4-1.6 1.2-1.8l3.2-.7Z" />
  ),
  building: (
    <>
      <path d="M3.5 20.5h17M5 18V9h14v9M3.5 9 12 4l8.5 5M8 12v3M12 12v3M16 12v3" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.5 19 6v5.3c0 4.3-2.9 7.5-7 9.2-4.1-1.7-7-4.9-7-9.2V6l7-2.5Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  package: (
    <>
      <path d="m4 7 8-4 8 4v10l-8 4-8-4V7Z" />
      <path d="m4.5 7.2 7.5 3.7 7.5-3.7M12 11v9M8 5l8 4" />
    </>
  ),
  message: (
    <>
      <path d="M4 5.5h16v11H9l-5 3v-14Z" />
      <path d="M8 10h8M8 13h5" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
};

export function EditorialIcon({ name, size = 18, className }) {
  const paths = iconPaths[name];
  if (!paths) return null;

  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
    >
      {paths}
    </svg>
  );
}
