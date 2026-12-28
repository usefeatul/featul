const icons = {
  feedback: <path d="M3 3.5h12v9H9l-4 3v-3H3z" fill="currentColor" />,
  roadmap: (
    <path d="M2 4l4.5-2 5 2L16 2v12l-4.5 2-5-2L2 16zM6.5 2v12M11.5 4v12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  ),
  changelog: (
    <path d="M3 7v4h2l7 4V3L5 7zM14.5 6.5v5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  ),
  help: (
    <path d="M2 3h5a2 2 0 0 1 2 2v10a2 2 0 0 0-2-2H2zM16 3h-5a2 2 0 0 0-2 2v10a2 2 0 0 1 2-2h5z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  ),
  spark: <path d="M9 1.5l1.8 5.7L16.5 9l-5.7 1.8L9 16.5l-1.8-5.7L1.5 9l5.7-1.8z" fill="currentColor" />,
};

export type TabIconName = keyof typeof icons;

export function TabIcon({ name }: { name: TabIconName }) {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 18 18" className="relative shrink-0">
      {icons[name]}
    </svg>
  );
}
