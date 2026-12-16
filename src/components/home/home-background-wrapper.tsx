/** Calm, static atmosphere: no scanning beam, animation loop or scroll drift. */
export function HomeBackgroundWrapper() {
  return <div className="pointer-events-none absolute inset-0" aria-hidden="true" style={{ background: 'radial-gradient(ellipse at 15% 15%, rgb(var(--accent) / .035), transparent 55%), radial-gradient(ellipse at 85% 70%, rgb(var(--accent-warm) / .025), transparent 60%)' }} />
}
