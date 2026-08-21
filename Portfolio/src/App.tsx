import { useEffect, useRef, useCallback, useState } from 'react'

// ── Canvas Star Background ────────────────────────────────────────────────────
interface StarP {
  x: number; y: number; vx: number; vy: number
  r: number; baseAlpha: number; phase: number; speed: number
  colorIdx: number; type: 'dot' | 'cross' | 'diamond'
}
interface Shooting {
  x: number; y: number; len: number; angle: number
  speed: number; life: number; maxLife: number; active: boolean
}

const STAR_COLORS_LIGHT = ['#D4547A','#E8527A','#F4A0B5','#B8834A','#C4769A','#F9C8D8','#9B6B7A','#FFB6C8']
const STAR_COLORS_DARK  = ['#FF8FAF','#F4A0B5','#E8527A','#FFD6E7','#FF6B9D','#E0B070','#FFC2D4','#D4547A']

function drawCross(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const arm = r * 2.5
  ctx.moveTo(x - arm, y); ctx.lineTo(x + arm, y)
  ctx.moveTo(x, y - arm); ctx.lineTo(x, y + arm)
  ctx.moveTo(x - arm * 0.6, y - arm * 0.6); ctx.lineTo(x + arm * 0.6, y + arm * 0.6)
  ctx.moveTo(x + arm * 0.6, y - arm * 0.6); ctx.lineTo(x - arm * 0.6, y + arm * 0.6)
}

function drawDiamond(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.moveTo(x, y - r * 2.2)
  ctx.lineTo(x + r * 1.2, y)
  ctx.lineTo(x, y + r * 2.2)
  ctx.lineTo(x - r * 1.2, y)
  ctx.closePath()
}

function AnimatedBackground({ dark }: { dark: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const starsRef   = useRef<StarP[]>([])
  const shootRef   = useRef<Shooting[]>([])
  const rafRef     = useRef<number>(0)
  const darkRef    = useRef(dark)
  const tRef       = useRef(0)

  useEffect(() => { darkRef.current = dark }, [dark])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!

    const resize = () => {
      canvas.width  = window.innerWidth
      canvas.height = window.innerHeight
      buildStars()
    }

    const buildStars = () => {
      const n = Math.min(180, Math.floor(canvas.width * canvas.height / 6500))
      const types: StarP['type'][] = ['dot','dot','dot','dot','cross','diamond']
      starsRef.current = Array.from({ length: n }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.18,
        r: 0.6 + Math.random() * 2.6,
        baseAlpha: 0.3 + Math.random() * 0.6,
        phase: Math.random() * Math.PI * 2,
        speed: 0.006 + Math.random() * 0.022,
        colorIdx: Math.floor(Math.random() * 8),
        type: types[Math.floor(Math.random() * types.length)],
      }))
      shootRef.current = Array.from({ length: 6 }, () => makeShooter(canvas.width, canvas.height))
    }

    const makeShooter = (w: number, h: number): Shooting => ({
      x: Math.random() * w * 0.7,
      y: Math.random() * h * 0.4,
      len: 80 + Math.random() * 140,
      angle: Math.PI / 5 + (Math.random() - 0.5) * 0.4,
      speed: 6 + Math.random() * 8,
      life: 0,
      maxLife: 60 + Math.random() * 60,
      active: Math.random() < 0.15,
    })

    const CONNECT = 130

    const draw = () => {
      tRef.current++
      const t = tRef.current
      const w = canvas.width, h = canvas.height
      const d = darkRef.current
      const colors = d ? STAR_COLORS_DARK : STAR_COLORS_LIGHT

      ctx.clearRect(0, 0, w, h)

      // ── Nebula blobs ───────────────────────────────────────────
      const blobs = [
        { cx: w * 0.15, cy: h * 0.2,  r: 260, c1: d ? 'rgba(92,26,48,0.55)'  : 'rgba(244,160,181,0.28)' },
        { cx: w * 0.85, cy: h * 0.5,  r: 220, c1: d ? 'rgba(61,15,40,0.5)'   : 'rgba(249,200,216,0.22)' },
        { cx: w * 0.5,  cy: h * 0.85, r: 200, c1: d ? 'rgba(74,21,48,0.45)'  : 'rgba(212,84,122,0.15)'  },
        { cx: w * 0.7,  cy: h * 0.1,  r: 180, c1: d ? 'rgba(46,10,30,0.4)'   : 'rgba(255,214,231,0.2)'  },
      ]
      for (const b of blobs) {
        const g = ctx.createRadialGradient(b.cx, b.cy, 0, b.cx, b.cy, b.r)
        g.addColorStop(0, b.c1); g.addColorStop(1, 'transparent')
        ctx.fillStyle = g
        ctx.beginPath(); ctx.arc(b.cx, b.cy, b.r, 0, Math.PI * 2); ctx.fill()
      }

      // ── Constellation lines ────────────────────────────────────
      const stars = starsRef.current
      for (let i = 0; i < stars.length; i++) {
        for (let j = i + 1; j < stars.length; j++) {
          const dx = stars[i].x - stars[j].x, dy = stars[i].y - stars[j].y
          const dist = Math.sqrt(dx * dx + dy * dy)
          if (dist < CONNECT) {
            const a = (1 - dist / CONNECT) * (d ? 0.22 : 0.12)
            ctx.beginPath()
            ctx.moveTo(stars[i].x, stars[i].y)
            ctx.lineTo(stars[j].x, stars[j].y)
            ctx.strokeStyle = d ? `rgba(244,160,181,${a})` : `rgba(212,84,122,${a})`
            ctx.lineWidth = 0.6; ctx.stroke()
          }
        }
      }

      // ── Stars ──────────────────────────────────────────────────
      for (const s of stars) {
        s.x += s.vx; s.y += s.vy
        if (s.x < -10) s.x = w + 10; if (s.x > w + 10) s.x = -10
        if (s.y < -10) s.y = h + 10; if (s.y > h + 10) s.y = -10

        const alpha = s.baseAlpha * (0.45 + 0.55 * Math.sin(t * s.speed + s.phase))
        const hex = Math.round(alpha * 255).toString(16).padStart(2, '0')
        const color = colors[s.colorIdx]

        // Glow halo
        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 5)
        g.addColorStop(0, color + Math.round(alpha * 0.5 * 255).toString(16).padStart(2,'0'))
        g.addColorStop(1, 'transparent')
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 5, 0, Math.PI * 2)
        ctx.fillStyle = g; ctx.fill()

        if (s.type === 'dot') {
          ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
          ctx.fillStyle = color + hex; ctx.fill()
        } else if (s.type === 'cross') {
          ctx.beginPath(); drawCross(ctx, s.x, s.y, s.r)
          ctx.strokeStyle = color + hex; ctx.lineWidth = s.r * 0.9; ctx.stroke()
          ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.8, 0, Math.PI * 2)
          ctx.fillStyle = color + hex; ctx.fill()
        } else {
          ctx.beginPath(); drawDiamond(ctx, s.x, s.y, s.r)
          ctx.fillStyle = color + hex; ctx.fill()
        }
      }

      // ── Shooting stars ─────────────────────────────────────────
      for (const sh of shootRef.current) {
        if (!sh.active) {
          if (Math.random() < 0.003) {
            sh.x = Math.random() * w * 0.8
            sh.y = Math.random() * h * 0.35
            sh.len = 90 + Math.random() * 150
            sh.angle = Math.PI / 5 + (Math.random() - 0.5) * 0.5
            sh.speed = 7 + Math.random() * 9
            sh.life = 0
            sh.maxLife = 50 + Math.random() * 50
            sh.active = true
          }
          continue
        }
        sh.x += Math.cos(sh.angle) * sh.speed
        sh.y += Math.sin(sh.angle) * sh.speed
        sh.life++
        if (sh.life >= sh.maxLife || sh.x > w + 50 || sh.y > h + 50) { sh.active = false; continue }

        const progress = sh.life / sh.maxLife
        const headAlpha = (1 - progress) * (d ? 0.95 : 0.8)
        const tailAlpha = headAlpha * 0.0

        const tx = sh.x - Math.cos(sh.angle) * sh.len * (1 - progress * 0.5)
        const ty = sh.y - Math.sin(sh.angle) * sh.len * (1 - progress * 0.5)

        const grad = ctx.createLinearGradient(tx, ty, sh.x, sh.y)
        grad.addColorStop(0, `rgba(255,255,255,${tailAlpha})`)
        grad.addColorStop(0.3, d ? `rgba(255,160,190,${headAlpha * 0.5})` : `rgba(212,84,122,${headAlpha * 0.4})`)
        grad.addColorStop(1, d ? `rgba(255,200,220,${headAlpha})` : `rgba(232,82,122,${headAlpha})`)

        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(sh.x, sh.y)
        ctx.strokeStyle = grad; ctx.lineWidth = 1.8 * (1 - progress * 0.4); ctx.stroke()

        // Head glow
        const hg = ctx.createRadialGradient(sh.x, sh.y, 0, sh.x, sh.y, 8)
        hg.addColorStop(0, d ? `rgba(255,200,220,${headAlpha})` : `rgba(255,255,255,${headAlpha})`)
        hg.addColorStop(1, 'transparent')
        ctx.beginPath(); ctx.arc(sh.x, sh.y, 8, 0, Math.PI * 2)
        ctx.fillStyle = hg; ctx.fill()
      }

      rafRef.current = requestAnimationFrame(draw)
    }

    resize()
    window.addEventListener('resize', resize)
    rafRef.current = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(rafRef.current); window.removeEventListener('resize', resize) }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 0 }}
    />
  )
}

// ── Sparkle Trail ────────────────────────────────────────────────────────────
interface Particle { id: number; x: number; y: number; size: number; color: string; shape: 'star' | 'circle' | 'diamond' }

const SPARKLE_COLORS = ['#E8527A','#F4A0B5','#D4547A','#F9C8D8','#B8834A','#FDEEF3','#9B6B7A','#FFD6E7']

function StarSVG({ size, color }: { size: number; color: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={color}><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" /></svg>
}
function DiamondSVG({ size, color }: { size: number; color: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={color}><polygon points="12,2 22,12 12,22 2,12" /></svg>
}

let particleId = 0
function SparkleTrail() {
  const [particles, setParticles] = useState<Particle[]>([])
  const lastPos = useRef({ x: 0, y: 0 })
  const throttle = useRef(false)
  const spawn = useCallback((x: number, y: number) => {
    const p: Particle = {
      id: particleId++,
      x: x + (Math.random() - 0.5) * 14,
      y: y + (Math.random() - 0.5) * 14,
      size: 8 + Math.random() * 12,
      color: SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)],
      shape: (['star','circle','diamond'] as const)[Math.floor(Math.random() * 3)],
    }
    setParticles(prev => [...prev.slice(-28), p])
    setTimeout(() => setParticles(prev => prev.filter(pp => pp.id !== p.id)), 820)
  }, [])
  useEffect(() => {
    const h = (e: MouseEvent) => {
      const dx = e.clientX - lastPos.current.x, dy = e.clientY - lastPos.current.y
      if (Math.sqrt(dx*dx+dy*dy) < 8) return
      lastPos.current = { x: e.clientX, y: e.clientY }
      if (throttle.current) return
      throttle.current = true
      setTimeout(() => { throttle.current = false }, 40)
      spawn(e.clientX, e.clientY)
    }
    window.addEventListener('mousemove', h)
    return () => window.removeEventListener('mousemove', h)
  }, [spawn])
  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9999 }}>
      {particles.map(p => (
        <div key={p.id} className="sparkle-particle" style={{ left: p.x - p.size/2, top: p.y - p.size/2 }}>
          {p.shape === 'star'    && <StarSVG size={p.size} color={p.color} />}
          {p.shape === 'circle'  && <div style={{ width: p.size, height: p.size, borderRadius: '50%', background: p.color, opacity: 0.85 }} />}
          {p.shape === 'diamond' && <DiamondSVG size={p.size} color={p.color} />}
        </div>
      ))}
    </div>
  )
}

// ── Social icons ─────────────────────────────────────────────────────────────
function EmailIcon()    { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg> }
function LinkedInIcon() { return <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg> }
function GitHubIcon()   { return <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/></svg> }

const socialLinks = [
  { href: 'mailto:ayeshasiddiqahs06@gmail.com', label: 'Email',    icon: <EmailIcon /> },
  { href: 'https://linkedin.com/in/ayesha2004', label: 'LinkedIn', icon: <LinkedInIcon /> },
  { href: 'https://github.com/AyeshaSiddiqaHS', label: 'GitHub',   icon: <GitHubIcon /> },
]

// ── Nav ───────────────────────────────────────────────────────────────────────
function Nav({ dark, toggleDark }: { dark: boolean; toggleDark: () => void }) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', h)
    return () => window.removeEventListener('scroll', h)
  }, [])
  const links = ['About','Education','Skills','Projects','Internships','Certifications','Achievements','Contact']
  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
      background: scrolled
        ? dark ? 'rgba(19,10,16,0.92)' : 'rgba(255,245,247,0.92)'
        : 'transparent',
      backdropFilter: scrolled ? 'blur(14px)' : 'none',
      borderBottom: scrolled ? `1px solid rgba(244,160,181,${dark ? '0.15' : '0.25'})` : 'none',
      transition: 'all 0.3s ease',
      padding: '12px 28px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
    }}>
      <span className="font-display" style={{ fontSize: '1.2rem', fontWeight: 700, color: '#D4547A', fontStyle: 'italic', flexShrink: 0 }}>
        Ayesha ✦
      </span>
      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        {links.map(l => <a key={l} href={`#${l.toLowerCase()}`} className="nav-link">{l}</a>)}
        <button className="theme-toggle" onClick={toggleDark} aria-label="Toggle theme" style={{ background: dark ? 'rgba(244,160,181,0.08)' : 'transparent' }}>
          {dark ? '☀️' : '🌙'}
        </button>
      </div>
    </nav>
  )
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const c = {
  card:    (d: boolean) => ({ background: d ? '#231219' : 'white',    border: `1px solid ${d ? 'rgba(244,160,181,0.12)' : 'rgba(244,160,181,0.2)'}`, boxShadow: d ? '0 4px 24px rgba(0,0,0,0.3)' : '0 4px 24px rgba(212,84,122,0.08)' }),
  title:   (d: boolean) => ({ color: d ? '#F5E6EB' : '#3D1A2E' }),
  body:    (d: boolean) => ({ color: d ? '#C4909F' : '#6B3D52' }),
  muted:   (d: boolean) => ({ color: d ? '#8A5F70' : '#9B6B7A' }),
  section: (d: boolean, alt?: boolean) => ({ background: alt ? (d ? '#1A0D14' : '#FDEEF3') : (d ? '#130A10' : '#FFF5F7') }),
}

// ── Section wrapper ───────────────────────────────────────────────────────────
function Section({ id, label, children, alt, dark }: { id: string; label: string; children: React.ReactNode; alt?: boolean; dark: boolean }) {
  return (
    <section id={id} style={{ padding: '80px 24px', ...c.section(dark, alt), position: 'relative' }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 48 }}>
          <h2 className="font-display" style={{ margin: 0, fontSize: 'clamp(1.6rem,3vw,2.2rem)', fontWeight: 700, ...c.title(dark) }}>{label}</h2>
          <div style={{ flex: 1, height: 2, background: 'linear-gradient(90deg, rgba(212,84,122,0.5), transparent)' }} />
        </div>
        {children}
      </div>
    </section>
  )
}

// ── Hero ──────────────────────────────────────────────────────────────────────
function Hero({ dark }: { dark: boolean }) {
  return (
    <section id="hero" style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '100px 24px 60px', position: 'relative', overflow: 'hidden',
    }}>
      <div style={{ maxWidth: 820, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 28, textAlign: 'center', position: 'relative' }}>
        {/* Profile photo */}
        <div className="float-anim" style={{ position: 'relative' }}>
          <div style={{ width: 148, height: 148, borderRadius: '50%', background: 'linear-gradient(135deg, #E8527A, #F4A0B5, #D4547A)', padding: 4, boxShadow: '0 8px 32px rgba(212,84,122,0.35)' }}>
            <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: dark ? 'linear-gradient(135deg,#3D1525,#5C2038)' : 'linear-gradient(135deg,#FDEEF3,#F9C8D8)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="72" height="72" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="8" r="4" fill="#D4547A" opacity="0.8" />
                <path d="M4 20c0-4 3.58-7 8-7s8 3 8 7" fill="#F4A0B5" opacity="0.7" />
              </svg>
            </div>
          </div>
          {[0,60,120,180,240,300].map(deg => (
            <div key={deg} style={{ position: 'absolute', width: 8, height: 8, top: '50%', left: '50%', transform: `rotate(${deg}deg) translateX(82px) rotate(-${deg}deg)`, marginTop: -4, marginLeft: -4 }}>
              <svg viewBox="0 0 24 24" fill="#D4547A" opacity="0.6" width="8" height="8"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" /></svg>
            </div>
          ))}
        </div>

        <div>
          <h1 className="font-display gradient-text" style={{ fontSize: 'clamp(2.2rem,5vw,3.5rem)', fontWeight: 700, margin: 0, lineHeight: 1.15, letterSpacing: '-0.01em' }}>
            Ayesha Siddiqa H S
          </h1>
          <p style={{ marginTop: 10, fontSize: '1.15rem', fontWeight: 600, color: dark ? '#C4909F' : '#9B6B7A', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            Aspiring UI/UX Designer & RPA Enthusiast
          </p>
        </div>

        <p style={{ maxWidth: 520, fontSize: '1.05rem', lineHeight: 1.7, color: dark ? '#C4909F' : '#6B3D52', fontWeight: 400, margin: 0 }}>
          Passionate about crafting intuitive user experiences and exploring automation through RPA. Building digital bridges between people and technology — one pixel at a time.
        </p>

        <div style={{ display: 'flex', gap: 16, marginTop: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
          {socialLinks.map(({ href, label, icon }) => (
            <a key={label} href={href} target={label !== 'Email' ? '_blank' : undefined} rel="noopener noreferrer" aria-label={label}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: 999, background: dark ? '#231219' : 'white', color: '#D4547A', border: `1.5px solid rgba(212,84,122,${dark ? '0.35' : '0.25'})`, fontWeight: 600, fontSize: '0.875rem', textDecoration: 'none', boxShadow: dark ? '0 2px 12px rgba(0,0,0,0.3)' : '0 2px 12px rgba(212,84,122,0.1)', transition: 'all 0.2s ease' }}
              onMouseEnter={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.background='linear-gradient(135deg,#D4547A,#E8527A)'; el.style.color='white'; el.style.transform='translateY(-2px)'; el.style.boxShadow='0 6px 20px rgba(212,84,122,0.35)' }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.background=dark?'#231219':'white'; el.style.color='#D4547A'; el.style.transform='translateY(0)'; el.style.boxShadow=dark?'0 2px 12px rgba(0,0,0,0.3)':'0 2px 12px rgba(212,84,122,0.1)' }}
            >
              {icon}<span>{label}</span>
            </a>
          ))}
        </div>

        <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, color: dark ? '#8A5F70' : '#C4A0AF', fontSize: '0.75rem', fontWeight: 500, letterSpacing: '0.1em' }}>
          <span>SCROLL</span>
          <div style={{ width: 1, height: 32, background: 'linear-gradient(to bottom, #D4547A, transparent)' }} />
        </div>
      </div>
    </section>
  )
}

// ── About ─────────────────────────────────────────────────────────────────────
function About({ dark }: { dark: boolean }) {
  return (
    <Section id="about" label="About Me" dark={dark}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 24 }}>
        {[
          { icon: '🎨', title: 'UI/UX Design', text: "Drawn to the art of designing interfaces that feel effortless — where aesthetics and functionality intertwine. I believe every pixel carries purpose, and every interaction should feel human." },
          { icon: '🤖', title: 'RPA Enthusiasm', text: 'Fascinated by how Robotic Process Automation can transform repetitive workflows into seamless, intelligent systems. I love finding the intersection where creativity meets automation.' },
          { icon: '✨', title: 'Vision', text: "To build digital experiences that are not only beautiful but genuinely useful — bridging the gap between technical complexity and everyday users through thoughtful, empathetic design." },
        ].map(({ icon, title, text }) => (
          <div key={title} className="card-hover" style={{ ...c.card(dark), borderRadius: 20, padding: '28px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: '2rem' }}>{icon}</div>
            <h3 className="font-display" style={{ margin: 0, fontSize: '1.2rem', color: '#D4547A', fontWeight: 600 }}>{title}</h3>
            <p style={{ margin: 0, lineHeight: 1.75, ...c.body(dark), fontSize: '0.95rem' }}>{text}</p>
          </div>
        ))}
      </div>
    </Section>
  )
}

// ── Education ─────────────────────────────────────────────────────────────────
const educationData = [
  { degree: 'MCA', institution: 'Holy Cross College, Trichy', year: '2025–2027', badge: 'Currently Pursuing', score: 'CGPA 8.0', icon: '🎓' },
  { degree: 'BSc Computer Science', institution: 'Holy Cross College, Trichy', year: '2022–2025', badge: null, score: 'CGPA 8.1', icon: '🎓' },
  { degree: 'HSC (XII)', institution: 'Jamal Mohamed College Ayesha Girls Matric Hr Sec School, Trichy', year: '2021–2022', badge: null, score: '72.83%', icon: '📚' },
  { degree: 'SSLC (X)', institution: 'Jamal Mohamed College Ayesha Girls Matric Hr Sec School, Trichy', year: '2019–2020', badge: null, score: '73.4%', icon: '📚' },
]

function Education({ dark }: { dark: boolean }) {
  return (
    <Section id="education" label="Education" alt dark={dark}>
      <div style={{ position: 'relative' }}>
        <div style={{ position: 'absolute', left: 19, top: 0, bottom: 0, width: 2, background: 'linear-gradient(to bottom, #D4547A, #F4A0B5, transparent)' }} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          {educationData.map((item, i) => (
            <div key={i} style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
              <div style={{ width: 40, height: 40, borderRadius: '50%', flexShrink: 0, background: 'linear-gradient(135deg,#D4547A,#F4A0B5)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 4px rgba(244,160,181,0.2)', fontSize: '1.1rem', zIndex: 1 }}>
                {item.icon}
              </div>
              <div className="card-hover" style={{ flex: 1, ...c.card(dark), borderRadius: 16, padding: '20px 24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <h3 className="font-display" style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, ...c.title(dark) }}>{item.degree}</h3>
                    {item.badge && (
                      <span style={{ padding: '3px 10px', borderRadius: 999, background: 'linear-gradient(135deg,#D4547A,#E8527A)', color: 'white', fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.02em', whiteSpace: 'nowrap' }}>
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span style={{ padding: '3px 12px', borderRadius: 999, background: dark ? 'rgba(212,84,122,0.15)' : 'rgba(212,84,122,0.08)', color: '#D4547A', fontSize: '0.8rem', fontWeight: 700, whiteSpace: 'nowrap' }}>{item.score}</span>
                </div>
                <p style={{ margin: '4px 0 0', ...c.muted(dark), fontSize: '0.9rem' }}>{item.institution}</p>
                <p style={{ margin: '4px 0 0', color: dark ? '#6B3F50' : '#C4A0AF', fontSize: '0.82rem', fontWeight: 600 }}>{item.year}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Section>
  )
}

// ── Skills ─────────────────────────────────────────────────────────────────────
const skillGroups = [
  { label: 'Programming Languages', color: '#D4547A', bg: (d: boolean) => d ? 'linear-gradient(135deg,rgba(212,84,122,0.2),rgba(212,84,122,0.1))' : 'linear-gradient(135deg,#FDE8EF,#F9C8D8)', skills: ['C','C++','Java','Python','MySQL'] },
  { label: 'Tools & Software',       color: '#B8834A', bg: (d: boolean) => d ? 'linear-gradient(135deg,rgba(184,131,74,0.2),rgba(184,131,74,0.1))' : 'linear-gradient(135deg,#FDF0E4,#F5DEC0)', skills: ['MS Word','MS PowerPoint','MS Excel'] },
]

function Skills({ dark }: { dark: boolean }) {
  return (
    <Section id="skills" label="Skills" dark={dark}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
        {skillGroups.map(({ label, color, bg, skills }) => (
          <div key={label}>
            <h3 style={{ margin: '0 0 16px', fontSize: '0.85rem', fontWeight: 700, ...c.muted(dark), letterSpacing: '0.1em', textTransform: 'uppercase' }}>{label}</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {skills.map(s => <span key={s} className="skill-pill" style={{ background: bg(dark), color, border: `1.5px solid ${color}30` }}>{s}</span>)}
            </div>
          </div>
        ))}
      </div>
    </Section>
  )
}

// ── Projects ─────────────────────────────────────────────────────────────────
const projectsData = [
  { title: 'Library Management System', description: 'A comprehensive system to manage book inventory, member records, issue/return tracking, and fine calculations with an intuitive interface.', tags: ['Java','MySQL','UI Design'], icon: '📚' },
  { title: 'Sound Classification for Respiratory Diseases', description: 'Machine learning model using XGBoost to classify respiratory sounds and assist in early diagnosis of lung diseases from audio recordings.', tags: ['Python','XGBoost','Data Science'], icon: '🫁' },
]

function Projects({ dark }: { dark: boolean }) {
  return (
    <Section id="projects" label="Projects" alt dark={dark}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 24 }}>
        {projectsData.map(({ title, description, tags, icon }) => (
          <div key={title} className="card-hover" style={{ ...c.card(dark), borderRadius: 20, padding: '28px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, fontSize: '1.8rem', background: dark ? 'rgba(212,84,122,0.15)' : 'linear-gradient(135deg,#FDE8EF,#F9C8D8)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{icon}</div>
            <h3 className="font-display" style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, ...c.title(dark), lineHeight: 1.3 }}>{title}</h3>
            <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.7, ...c.body(dark), flex: 1 }}>{description}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {tags.map(t => <span key={t} style={{ padding: '4px 12px', borderRadius: 999, background: dark ? 'rgba(212,84,122,0.15)' : 'rgba(212,84,122,0.08)', color: dark ? '#F4A0B5' : '#D4547A', fontSize: '0.78rem', fontWeight: 700 }}>{t}</span>)}
            </div>
          </div>
        ))}
      </div>
    </Section>
  )
}

// ── Internships ─────────────────────────────────────────────────────────────
const internshipsData = [
  { title: 'Database Access',                         org: 'Synergy School of Business Skills',                 icon: '🗄️' },
  { title: 'Essentials of Python Programming',        org: 'ICT Academy of Tamil Nadu',                        icon: '🐍' },
  { title: 'Artificial Intelligence',                 org: 'GR Soft Tech',                                     icon: '🤖' },
  { title: 'Data Science Using Python',               org: 'Cool Dreamers',                                    icon: '📊' },
  { title: 'Sensor Technology Internship',            org: 'Holy Cross Innovation & Incubation Council (HCIICT)', icon: '⚡' },
  { title: 'Data Analytics Internship',               org: 'T4TEQ Software Solutions',                        icon: '📈' },
]

function Internships({ dark }: { dark: boolean }) {
  return (
    <Section id="internships" label="Internships" dark={dark}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 18 }}>
        {internshipsData.map(({ title, org, icon }) => (
          <div key={title} className="card-hover" style={{ ...c.card(dark), borderRadius: 16, padding: '20px', display: 'flex', gap: 14, alignItems: 'flex-start' }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, flexShrink: 0, fontSize: '1.4rem', background: dark ? 'rgba(212,84,122,0.15)' : 'linear-gradient(135deg,#FDE8EF,#F9C8D8)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{icon}</div>
            <div>
              <p style={{ margin: '0 0 4px', fontWeight: 700, ...c.title(dark), fontSize: '0.95rem', lineHeight: 1.3 }}>{title}</p>
              <p style={{ margin: 0, ...c.muted(dark), fontSize: '0.82rem', lineHeight: 1.4 }}>{org}</p>
            </div>
          </div>
        ))}
      </div>
    </Section>
  )
}

// ── Certifications ─────────────────────────────────────────────────────────
const certsData = [
  { title: 'Academic Process of Mining Fundamentals', issuer: 'Celonis Academy' },
  { title: 'Data Analytics Job Simulation',           issuer: 'Deloitte' },
  { title: 'UiPath Specialized AI Associate Training',issuer: 'UiPath' },
  { title: 'UiPath Automation Developer Associate Training', issuer: 'ICT Academy' },
]

function Certifications({ dark }: { dark: boolean }) {
  return (
    <Section id="certifications" label="Certifications" alt dark={dark}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {certsData.map(({ title, issuer }, i) => (
          <div key={i} className="card-hover" style={{ ...c.card(dark), borderRadius: 16, padding: '18px 24px', display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, flexShrink: 0, background: 'linear-gradient(135deg,#D4547A,#F4A0B5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M9 11l3 3L22 4" strokeWidth="2" stroke="white" strokeLinecap="round" strokeLinejoin="round"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" stroke="white" fill="none" strokeWidth="2" strokeLinecap="round"/></svg>
            </div>
            <div>
              <p style={{ margin: '0 0 2px', fontWeight: 700, ...c.title(dark), fontSize: '0.95rem' }}>{title}</p>
              <p style={{ margin: 0, ...c.muted(dark), fontSize: '0.83rem' }}>{issuer}</p>
            </div>
          </div>
        ))}
      </div>
    </Section>
  )
}

// ── Achievements ─────────────────────────────────────────────────────────────
const achievementsData = [
  { prize: '3rd Prize', event: 'Mehndi Competition', fest: 'Talentia',                           date: 'December 2024',   medal: '🥉', color: '#B8834A', bg: (d: boolean) => d ? 'rgba(184,131,74,0.15)'  : 'linear-gradient(135deg,#FDF0E4,#F5DEC0)' },
  { prize: '2nd Prize', event: 'Adzap',               fest: 'Bootfeast, Bishop Heber College',   date: 'January 19, 2026',medal: '🥈', color: '#9B6B7A', bg: (d: boolean) => d ? 'rgba(155,107,122,0.15)' : 'linear-gradient(135deg,#F9E6EC,#F4D0DC)' },
]

function Achievements({ dark }: { dark: boolean }) {
  return (
    <Section id="achievements" label="Achievements" dark={dark}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 24 }}>
        {achievementsData.map(({ prize, event, fest, date, medal, color, bg }) => (
          <div key={event} className="card-hover" style={{ ...c.card(dark), borderRadius: 20, padding: '28px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ width: 64, height: 64, borderRadius: 18, fontSize: '2rem', background: bg(dark), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{medal}</div>
            <span style={{ display: 'inline-block', padding: '4px 14px', borderRadius: 999, background: bg(dark), color: dark ? (color === '#B8834A' ? '#E0B070' : '#D4909F') : color, fontSize: '0.82rem', fontWeight: 800 }}>{prize}</span>
            <h3 className="font-display" style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, ...c.title(dark) }}>{event}</h3>
            <p style={{ margin: '0 0 4px', ...c.muted(dark), fontSize: '0.875rem' }}>{fest}</p>
            <p style={{ margin: 0, color: dark ? '#6B3F50' : '#C4A0AF', fontSize: '0.8rem', fontWeight: 600 }}>{date}</p>
          </div>
        ))}
      </div>
    </Section>
  )
}

// ── Contact / Footer ─────────────────────────────────────────────────────────
function Contact({ dark }: { dark: boolean }) {
  return (
    <footer id="contact" style={{ background: dark ? 'linear-gradient(160deg,#0D060B 0%,#1C0F17 50%,#0D060B 100%)' : 'linear-gradient(160deg,#3D1A2E 0%,#5C2840 50%,#3D1A2E 100%)', padding: '72px 24px 40px', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, opacity: 0.03, backgroundImage: 'radial-gradient(circle, #F4A0B5 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
      <div style={{ maxWidth: 680, margin: '0 auto', textAlign: 'center', position: 'relative' }}>
        <p style={{ margin: '0 0 10px', fontSize: '0.85rem', letterSpacing: '0.15em', textTransform: 'uppercase', color: '#F4A0B5', fontWeight: 700 }}>Get in Touch</p>
        <h2 className="font-display" style={{ margin: '0 0 16px', fontSize: 'clamp(1.8rem,4vw,2.8rem)', fontWeight: 700, color: 'white' }}>Let's Create Something Beautiful</h2>
        <p style={{ margin: '0 0 40px', color: 'rgba(244,160,181,0.8)', lineHeight: 1.7, fontSize: '1rem' }}>
          Open to internship opportunities, design collaborations, and exciting new projects. Drop a message — I'd love to connect!
        </p>
        <a href="mailto:ayeshasiddiqahs06@gmail.com"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '14px 36px', borderRadius: 999, background: 'linear-gradient(135deg,#D4547A,#E8527A)', color: 'white', fontWeight: 700, fontSize: '1rem', textDecoration: 'none', boxShadow: '0 8px 28px rgba(212,84,122,0.45)', transition: 'transform 0.2s, box-shadow 0.2s' }}
          onMouseEnter={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.transform='translateY(-3px)'; el.style.boxShadow='0 14px 36px rgba(212,84,122,0.55)' }}
          onMouseLeave={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.transform='translateY(0)'; el.style.boxShadow='0 8px 28px rgba(212,84,122,0.45)' }}
        >
          <EmailIcon /> ayeshasiddiqahs06@gmail.com
        </a>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 16, marginTop: 32 }}>
          {socialLinks.map(({ href, label, icon }) => (
            <a key={label} href={href} target={label !== 'Email' ? '_blank' : undefined} rel="noopener noreferrer" aria-label={label}
              style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(244,160,181,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#F4A0B5', textDecoration: 'none', transition: 'all 0.2s ease' }}
              onMouseEnter={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.background='rgba(212,84,122,0.3)'; el.style.color='white'; el.style.transform='translateY(-2px)' }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.background='rgba(255,255,255,0.08)'; el.style.color='#F4A0B5'; el.style.transform='translateY(0)' }}
            >{icon}</a>
          ))}
        </div>
        <div style={{ marginTop: 48, paddingTop: 24, borderTop: '1px solid rgba(244,160,181,0.15)', display: 'flex', justifyContent: 'center', gap: 24, flexWrap: 'wrap' }}>
          <p style={{ margin: 0, color: 'rgba(244,160,181,0.5)', fontSize: '0.82rem' }}>© 2026 Ayesha Siddiqa H S</p>
          <p style={{ margin: 0, color: 'rgba(244,160,181,0.5)', fontSize: '0.82rem' }}>Crafted with ✦ and passion</p>
        </div>
      </div>
    </footer>
  )
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [dark, setDark] = useState(false)
  const toggle = () => setDark(d => !d)
  const d = dark

  return (
    <div className={dark ? 'dark' : 'light'} style={{ minHeight: '100vh', background: dark ? '#130A10' : '#FFF5F7', transition: 'background 0.4s ease' }}>
      <AnimatedBackground dark={dark} />
      <SparkleTrail />
      <Nav dark={dark} toggleDark={toggle} />
      <div className="page-content">
        <Hero dark={d} />
        <hr className="section-divider" />
        <About dark={d} />
        <hr className="section-divider" />
        <Education dark={d} />
        <hr className="section-divider" />
        <Skills dark={d} />
        <hr className="section-divider" />
        <Projects dark={d} />
        <hr className="section-divider" />
        <Internships dark={d} />
        <hr className="section-divider" />
        <Certifications dark={d} />
        <hr className="section-divider" />
        <Achievements dark={d} />
        <Contact dark={d} />
      </div>
    </div>
  )
}
