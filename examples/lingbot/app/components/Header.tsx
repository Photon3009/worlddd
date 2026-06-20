// App header. Now also hosts the "Shivam" toggle that flips the
// sidebar between the original Lingbot controls and the music-reactive
// VJ panel. The toggle is purely additive — classic mode is unchanged.
export function Header({
  vjMode = false,
  onToggleVj,
}: {
  vjMode?: boolean;
  onToggleVj?: () => void;
}) {
  return (
    <header className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/40 px-4 py-3 lg:px-6">
      <div className="flex items-baseline gap-3">
        <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
          {vjMode ? "Shivam VJ" : "Lingbot Interactive"}
        </h1>
        <span className="hidden border-l border-zinc-800 pl-3 text-[11px] uppercase tracking-wider text-zinc-500 sm:inline">
          {vjMode
            ? "Music-reactive world instrument"
            : "Real-time interactive world model"}
        </span>
      </div>
      <div className="flex items-center gap-3">
        {onToggleVj && (
          <button
            onClick={onToggleVj}
            aria-pressed={vjMode}
            className={`rounded-md border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider transition-colors ${
              vjMode
                ? "border-brand bg-brand text-brand-fg"
                : "border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-brand hover:text-brand"
            }`}
          >
            {vjMode ? "← Classic" : "✦ Shivam"}
          </button>
        )}
        <a
          href="/duo"
          className="rounded-md border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-300 transition-colors hover:border-brand hover:text-brand"
        >
          ✦✦ Shivam2
        </a>
        <a
          href="/fly"
          className="rounded-md border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-300 transition-colors hover:border-brand hover:text-brand"
        >
          🪄 Fly
        </a>
        <a
          href="/mystery"
          className="rounded-md border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-300 transition-colors hover:border-brand hover:text-brand"
        >
          🕵️ Mystery
        </a>
        <span className="hidden text-[11px] uppercase tracking-wider text-zinc-500 sm:inline">
          Powered by Reactor
        </span>
      </div>
    </header>
  );
}
