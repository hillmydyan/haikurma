import Link from "next/link";

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            Kurmabot by Kurma Group
          </p>
          <p className="text-xs text-slate-500">
            hai.kurmagroup.com · Creator Analytics &amp; Decision AI Platform
          </p>
        </div>
        <nav
          aria-label="Legal Navigation"
          className="flex flex-wrap items-center gap-6 text-sm text-slate-600"
        >
          <Link href="/" className="hover:text-emerald-700 hover:underline">
            Beranda
          </Link>
          <Link
            href="/privacy-policy"
            className="font-medium text-slate-800 hover:text-emerald-700 hover:underline"
          >
            Privacy Policy
          </Link>
          <Link
            href="/terms-of-service"
            className="font-medium text-slate-800 hover:text-emerald-700 hover:underline"
          >
            Terms of Service
          </Link>
          <Link href="/login" className="hover:text-emerald-700 hover:underline">
            Masuk Aplikasi
          </Link>
        </nav>
      </div>
    </footer>
  );
}
