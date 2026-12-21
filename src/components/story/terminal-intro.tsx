import { PixelGracie } from '@/components/motion/pixel-gracie'
import { TerminalIntroControls } from './terminal-intro-controls'
import './story.css'

/** 5x7 pixel letters for the logo. `#` is a lit pixel. */
const GLYPHS: Record<string, string[]> = {
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  I: ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
}

function pixels(word: string) {
  const cells: { col: number; row: number }[] = []
  let x = 0
  for (const letter of word) {
    const glyph = GLYPHS[letter]
    glyph.forEach((line, row) => {
      ;[...line].forEach((on, col) => { if (on === '#') cells.push({ col: x + col, row }) })
    })
    x += glyph[0].length + 1
  }
  return { cells, width: x - 1 }
}

const LOGO = pixels('GRACIE')

/**
 * First visit of a session: a terminal window opens by itself, types `gracie`, and Gracie's pixel logo
 * builds up dot by dot. It plays on its own (nothing to type), any tap or key skips it, and it never
 * shows again in the same session. Server-rendered and timed by CSS, so it covers the page from the
 * first paint; an inline script in the layout hides it for returning visits before that paint.
 */
export function TerminalIntro() {
  return (
    <div className="terminal-intro" aria-hidden="true">
      <div className="terminal-intro-window">
        <div className="terminal-intro-bar">
          <i /><i /><i />
          <span>leduy.py — gracie</span>
        </div>
        <div className="terminal-intro-body">
          <p className="terminal-intro-cmd"><span className="terminal-intro-prompt">~ $</span> <span className="terminal-intro-typed">gracie --hello</span></p>
          <div className="terminal-intro-logo">
            <PixelGracie strip="wave" className="terminal-intro-gracie" />
            <div
              className="terminal-intro-pixels"
              style={{ gridTemplateColumns: `repeat(${LOGO.width}, var(--px))`, gridTemplateRows: 'repeat(7, var(--px))' }}
            >
              {LOGO.cells.map(({ col, row }) => (
                <i
                  key={`${col}-${row}`}
                  style={{ gridColumn: col + 1, gridRow: row + 1, ['--d' as string]: `${col * 26 + row * 8}ms` }}
                />
              ))}
            </div>
          </div>
          <p className="terminal-intro-line terminal-intro-l1"><span className="terminal-intro-ok">✓</span> Duy&apos;s story · 7 chapters loaded</p>
          <p className="terminal-intro-line terminal-intro-l2">Hi, I&apos;m Gracie. Scroll and I&apos;ll walk you through it.</p>
          <p className="terminal-intro-line terminal-intro-l3 terminal-intro-muted">scroll, tap or press a key to skip</p>
        </div>
      </div>
      <TerminalIntroControls />
    </div>
  )
}

/** Runs before first paint: a visitor who already saw the intro this session gets the short splash instead. */
export const TERMINAL_INTRO_SCRIPT = `try{if(sessionStorage.getItem('gracie-intro')||matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.dataset.intro='seen'}catch(e){document.documentElement.dataset.intro='seen'}`
