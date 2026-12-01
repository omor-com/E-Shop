interface HeaderProps {
  storeName: string;
  bagCount: number;
  activeView: 'store' | 'admin';
  onNavigate: (view: 'store' | 'admin', sectionId?: string) => void;
  onOpenBag: () => void;
}

export function Header({ storeName, bagCount, activeView, onNavigate, onOpenBag }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-[#F8F9FA]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('store', 'top')}
          className="font-display text-xl font-bold tracking-tight text-[#111315] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8]"
        >
          {storeName}
        </button>

        {/* Zone 2: 4 clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => onNavigate('store', 'catalog')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#111315] hover:underline underline-offset-4 ${
              activeView === 'store' ? 'text-[#111315]' : ''
            }`}
          >
            Catalog
          </button>
          <button
            type="button"
            onClick={() => onNavigate('store', 'craftsmanship')}
            className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#111315] hover:underline underline-offset-4"
          >
            Craftsmanship
          </button>
          <button
            type="button"
            onClick={() => onNavigate('store', 'track-order')}
            className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#111315] hover:underline underline-offset-4"
          >
            Track Order
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#111315] hover:underline underline-offset-4 ${
              activeView === 'admin' ? 'text-[#1D4ED8] underline' : ''
            }`}
          >
            Admin
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenBag}
            className="rounded-lg bg-[#111315] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] tabular-nums"
          >
            Bag ({bagCount})
          </button>
        </div>
      </div>
    </header>
  );
}
