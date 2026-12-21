import Link from 'next/link'

const links = [
  {
    label: 'github.exe',
    href: 'https://github.com/leduy-it',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
      </svg>
    ),
  },
  {
    label: 'linkedin.sh',
    href: 'https://linkedin.com/in/leduy-it',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect x="2" y="9" width="4" height="12" />
        <circle cx="4" cy="4" r="2" />
      </svg>
    ),
  },
  {
    label: 'email.bat',
    href: 'mailto:levduyit@gmail.com',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
        <polyline points="22,6 12,13 2,6" />
      </svg>
    ),
  },
]

export function SocialLinks() {
  return (
    <div className="flex flex-col items-center gap-3">
    <div className="flex gap-6">
      {links.map(({ label, href, icon }) => (
        <Link
          key={label}
          href={href}
          target={href.startsWith('http') ? '_blank' : undefined}
          rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
          className="flex flex-col items-center gap-2 text-[rgb(var(--accent))] hover:text-[rgb(var(--accent-hover))] transition-colors duration-200 group"
        >
          <div className="w-14 h-14 rounded-lg border border-[rgb(var(--accent))] group-hover:border-[rgb(var(--accent-hover))] flex items-center justify-center transition-colors duration-200">
            {icon}
          </div>
          <span className="text-xs font-mono">{label}</span>
        </Link>
      ))}
    </div>
    <a href="mailto:levduyit@gmail.com" className="tap-zone-y text-xs text-[rgb(var(--text-secondary))]">levduyit@gmail.com</a>
    <div className="tap-row flex gap-5 text-xs text-[rgb(var(--text-secondary))]">
      <a href="https://www.instagram.com/leduy.py/" target="_blank" rel="noopener noreferrer">Instagram</a>
      <a href="https://www.facebook.com/duyekko" target="_blank" rel="noopener noreferrer">Facebook</a>
    </div>
    </div>
  )
}
