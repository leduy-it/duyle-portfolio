'use client'


interface InsightPanelProps {
  heading: string
  insight: string
}

export function InsightPanel({ heading, insight }: InsightPanelProps) {
  return (
    <section aria-labelledby="experience-field-notes" className="relative mt-10" data-unfold="">
      <div
        className="relative overflow-hidden rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface-card)] px-6 py-7 sm:px-8 sm:py-9"
        style={{ boxShadow: 'var(--shadow-card)' }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-16 -top-32 h-72"
          style={{
            background:
              'radial-gradient(ellipse at center, rgb(var(--accent) / 0.08), transparent 68%)',
          }}
        />
        <div className="relative">
          <h2
            id="experience-field-notes"
            className="mb-6 font-mono text-xs uppercase tracking-widest text-[color:var(--color-accent)]"
          >
            {heading}
          </h2>
          <div className="grid gap-4 sm:grid-cols-[auto_1fr] sm:gap-6">
            <span
              aria-hidden="true"
              className="font-mono text-5xl leading-none text-[color:var(--color-accent)] sm:pt-1"
            >
              &rsaquo;
            </span>
            <blockquote className="max-w-[64ch] border-l-2 border-[color:var(--color-accent)]/60 pl-5 sm:pl-6">
              <p className="font-mono text-[15px] font-normal leading-[1.85] text-[color:var(--color-text-primary)]/95 sm:text-[17px] sm:leading-[1.8]">
                {insight}
              </p>
            </blockquote>
          </div>
        </div>
      </div>
    </section>
  )
}
