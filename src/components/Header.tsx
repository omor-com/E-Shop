interface HeaderProps {
  storeName: string;
  bagCount: number;
  onSelectCategory: (category: string) => void;
  onScrollTo: (sectionId: string) => void;
  onOpenBag: () => void;
}

export function Header({
  storeName,
  bagCount,
  onSelectCategory,
  onScrollTo,
  onOpenBag,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onScrollTo('top')}
          className="font-display text-xl font-bold tracking-tight text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EA580C]"
        >
          {storeName}
        </button>

        {/* Zone 2: 4 clean single-line public shopper navigation links (no admin link exposed) */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => {
              onSelectCategory('All');
              onScrollTo('catalog');
            }}
            className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#EA580C] hover:underline underline-offset-4"
          >
            Catalog
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectCategory('Books');
              onScrollTo('catalog');
            }}
            className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#EA580C] hover:underline underline-offset-4"
          >
            Books
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectCategory('Electronics');
              onScrollTo('catalog');
            }}
            className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#EA580C] hover:underline underline-offset-4"
          >
            Electronics
          </button>
          <button
            type="button"
            onClick={() => onScrollTo('track-order')}
            className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#EA580C] hover:underline underline-offset-4"
          >
            Track Order
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenBag}
            className="rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 hover:bg-[#C2410C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C] tabular-nums"
          >
            Bag ({bagCount})
          </button>
        </div>
      </div>
    </header>
  );
}
