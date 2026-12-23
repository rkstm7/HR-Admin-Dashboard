export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-gray-200 bg-white px-6 py-3">
      <div className="flex flex-col items-center justify-between gap-1 sm:flex-row">
        <p className="text-xs text-gray-400">
          © {year} Ops Admin Panel. Internal use only.
        </p>
        <p className="text-xs text-gray-400">
          Version 1.0.0
        </p>
      </div>
    </footer>
  );
}
