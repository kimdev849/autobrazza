import type { ReactNode } from "react";

export default function PageHero({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-[#0B1A2F] text-white">
      <div className="absolute inset-0 bg-grid-dark opacity-70" aria-hidden="true" />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 80% at 85% 0%, rgba(52,120,199,0.38) 0%, transparent 60%), radial-gradient(ellipse 50% 70% at 0% 100%, rgba(20,45,78,0.9) 0%, transparent 65%)",
        }}
        aria-hidden="true"
      />
      <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/10" aria-hidden="true" />
      <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full border border-white/10" aria-hidden="true" />
      <div className="container-x relative z-10 pt-32 pb-20 md:pt-44 md:pb-28">
        <span className="eyebrow eyebrow-light fade-up">{eyebrow}</span>
        <h1 className="font-heading font-extrabold tracking-tight text-4xl sm:text-5xl md:text-7xl mt-5 max-w-3xl text-balance fade-up fade-up-1">
          {title}
        </h1>
        {description && (
          <p className="mt-5 text-lg text-white/75 max-w-2xl leading-relaxed fade-up fade-up-2">{description}</p>
        )}
        {children && <div className="mt-8 fade-up fade-up-3">{children}</div>}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#3478C7]/70 to-transparent" aria-hidden="true" />
    </section>
  );
}
