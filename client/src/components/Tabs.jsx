import { useRef } from 'react';

// Arrow keys move between tabs, as screen reader and keyboard users expect.
export default function Tabs({ tabs, active, onChange }) {
  const refs = useRef({});
  const onKeyDown = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const visible = tabs.filter((t) => refs.current[t.id].offsetParent);
    const next = visible[(visible.findIndex((t) => t.id === active) + step + visible.length) % visible.length];
    onChange(next.id);
    refs.current[next.id].focus();
  };

  return (
    <div role="tablist" aria-label="Match sections" onKeyDown={onKeyDown} className="mb-4 flex flex-wrap gap-x-1 border-b border-line">
      {tabs.map((t) => (
        <button
          key={t.id} ref={(el) => (refs.current[t.id] = el)} type="button" role="tab" id={`tab-${t.id}`}
          aria-selected={active === t.id} aria-controls="tab-panel" tabIndex={active === t.id ? 0 : -1} onClick={() => onChange(t.id)}
          className={`shrink-0 cursor-pointer border-b-2 px-3 py-2 font-semibold ${t.className ?? ''} ${active === t.id ? 'border-live text-live' : 'border-transparent text-muted hover:text-ink'}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
