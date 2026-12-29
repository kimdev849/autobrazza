export default function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-[#DDD6C8] bg-[#FAF8F3]">
      <div className="absolute inset-0 bg-grid-light opacity-70" aria-hidden="true" />
      <div className="relative text-center py-16 px-6 max-w-lg mx-auto">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-[#142D4E] text-white flex items-center justify-center mb-6">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.3-4.3" />
          </svg>
        </div>
        <h3 className="font-heading font-bold text-xl text-[#252A30] mb-2">{title}</h3>
        <p className="text-[#63625B] leading-relaxed">{description}</p>
      </div>
    </div>
  );
}
