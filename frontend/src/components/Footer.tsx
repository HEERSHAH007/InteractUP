export function Footer() {
  return (
    <footer className="relative z-20 border-t border-slate-200/70 bg-white/60 backdrop-blur-md dark:border-white/10 dark:bg-[#05060f]/55">
      <div className="mx-auto flex max-w-7xl items-center justify-center px-4 py-5 text-xs text-slate-600 sm:px-6 lg:px-8 dark:text-slate-400">
        <div className="flex flex-wrap items-center justify-center gap-2.5 text-center">
          <img
            src="/images/branding/logo-mark.png"
            alt="InteractUp official logo"
            width={28}
            height={28}
            className="h-7 w-7 object-contain dark:hidden"
            loading="lazy"
          />
          <img
            src="/images/branding/logo-mark-dark.png"
            alt="InteractUp official logo"
            width={28}
            height={28}
            className="hidden h-7 w-7 object-contain dark:block"
            loading="lazy"
          />
          <span className="font-bold tracking-[0.12em] text-slate-900 dark:text-white">
            INTERACT<span className="text-neon-gradient">UP</span>
          </span>
          <span>·</span>
          <span>interactup.in · Global Public Speaking &amp; Leadership</span>
        </div>
      </div>
    </footer>
  );
}
