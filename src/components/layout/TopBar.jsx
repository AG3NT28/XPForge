export default function TopBar({ title, subtitle, right }) {
  return (
    <header className="sticky top-0 z-30 bg-[#F5EFE0] border-b-2 border-ink pt-[env(safe-area-inset-top)]">
      <div className="max-w-md mx-auto flex items-center justify-between px-5 pt-4 pb-3">
        <div>
          <h1 className="font-pixel text-2xl font-bold text-ink leading-tight tracking-tight uppercase">
            {title}
          </h1>
          {subtitle && (
            <div className="font-hud text-base tracking-wider text-ink-soft mt-0.5 uppercase">
              {subtitle}
            </div>
          )}
        </div>
        {right}
      </div>
    </header>
  );
}
