import React, { useEffect, useRef, useState } from 'react'

interface StarParticle {
  id: number
  x: number
  y: number
  dx: number
  dy: number
  size: number
  rotate: number
  color: string
}

const STAR_COLORS = ['#22C3E6', '#F5C451', '#FFFFFF', '#38D2F2', '#FDE68A']

export function CustomCursor() {
  const ringRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)
  const [ripples, setRipples] = useState<Array<{ id: number; x: number; y: number }>>([])
  const [stars, setStars] = useState<StarParticle[]>([])

  useEffect(() => {
    if (typeof window === 'undefined' || window.matchMedia('(pointer: coarse)').matches) return

    let x = -100
    let y = -100
    let ringX = x
    let ringY = y
    let frame = 0

    const render = () => {
      ringX += (x - ringX) * 0.22
      ringY += (y - ringY) * 0.22
      dotRef.current?.style.setProperty('transform', `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`)
      ringRef.current?.style.setProperty('transform', `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`)
      frame = requestAnimationFrame(render)
    }

    let lastSpawn = 0
    const move = (event: MouseEvent) => {
      x = event.clientX
      y = event.clientY
      const now = Date.now()
      if (now - lastSpawn > 28) {
        lastSpawn = now
        const id = now + Math.random()
        const dx = (Math.random() - 0.5) * 42
        const dy = (Math.random() - 0.5) * 42 + 12
        const size = 8 + Math.random() * 10
        const rotate = Math.floor(Math.random() * 180)
        const color = STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)]
        setStars(current => [...current.slice(-24), { id, x, y, dx, dy, size, rotate, color }])
        window.setTimeout(() => {
          setStars(current => current.filter(s => s.id !== id))
        }, 680)
      }
    }

    const hover = (event: MouseEvent) => {
      const target = event.target as Element | null
      ringRef.current?.classList.toggle(
        'mg-cursor-hovered',
        Boolean(target?.closest('a, button, input, select, textarea, [role="button"]'))
      )
    }

    const click = (event: MouseEvent) => {
      const id = Date.now() + Math.random()
      setRipples(current => [...current.slice(-6), { id, x: event.clientX, y: event.clientY }])
      window.setTimeout(() => {
        setRipples(current => current.filter(r => r.id !== id))
      }, 650)
    }

    window.addEventListener('mousemove', move, { passive: true })
    window.addEventListener('mouseover', hover, { passive: true })
    window.addEventListener('click', click, { passive: true })
    frame = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseover', hover)
      window.removeEventListener('click', click)
    }
  }, [])

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden" aria-hidden="true">
      <style>{`
        @keyframes mgStarSprinkle {
          0% {
            opacity: 1;
            transform: translate(-50%, -50%) translate(0px, 0px) scale(0.55) rotate(0deg);
          }
          40% {
            opacity: 1;
            transform: translate(-50%, -50%) translate(calc(var(--dx) * 0.45), calc(var(--dy) * 0.45)) scale(1.15) rotate(var(--rot));
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -50%) translate(var(--dx), var(--dy)) scale(0.15) rotate(calc(var(--rot) * 1.8));
          }
        }
        @keyframes mgCursorRipple {
          0% {
            opacity: 0.85;
            transform: translate(-50%, -50%) scale(0.3);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(2.4);
          }
        }
        .mg-cursor-ring {
          position: fixed;
          top: 0;
          left: 0;
          width: 34px;
          height: 34px;
          border-radius: 9999px;
          border: 1.5px solid rgba(34, 195, 230, 0.85);
          box-shadow: 0 0 14px rgba(34, 195, 230, 0.55), 0 0 26px rgba(245, 196, 81, 0.35), inset 0 0 10px rgba(34, 195, 230, 0.25);
          transition: width 0.18s ease, height 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
          will-change: transform;
        }
        .mg-cursor-ring.mg-cursor-hovered {
          width: 46px;
          height: 46px;
          border-color: rgba(245, 196, 81, 0.95);
          box-shadow: 0 0 18px rgba(245, 196, 81, 0.7), 0 0 32px rgba(34, 195, 230, 0.45);
        }
        .mg-cursor-dot {
          position: fixed;
          top: 0;
          left: 0;
          width: 7px;
          height: 7px;
          border-radius: 9999px;
          background: radial-gradient(circle, #FFFFFF 0%, #22C3E6 55%, #F5C451 100%);
          box-shadow: 0 0 10px #22C3E6, 0 0 18px rgba(245, 196, 81, 0.85);
          will-change: transform;
        }
        .mg-star-sparkle {
          position: fixed;
          pointer-events: none;
          animation: mgStarSprinkle 0.68s cubic-bezier(0.22, 1, 0.36, 1) forwards;
          will-change: transform, opacity;
        }
        .mg-cursor-ripple {
          position: fixed;
          width: 28px;
          height: 28px;
          border-radius: 9999px;
          border: 1.5px solid rgba(34, 195, 230, 0.8);
          box-shadow: 0 0 16px rgba(34, 195, 230, 0.6);
          animation: mgCursorRipple 0.65s ease-out forwards;
        }
      `}</style>

      <div ref={ringRef} className="mg-cursor-ring" />
      <div ref={dotRef} className="mg-cursor-dot" />

      {stars.map(s => (
        <span
          key={s.id}
          className="mg-star-sparkle"
          style={
            {
              left: s.x,
              top: s.y,
              width: s.size,
              height: s.size,
              '--dx': `${s.dx}px`,
              '--dy': `${s.dy}px`,
              '--rot': `${s.rotate}deg`,
              filter: `drop-shadow(0 0 6px ${s.color}) drop-shadow(0 0 12px ${s.color})`,
            } as React.CSSProperties
          }
        >
          <svg viewBox="0 0 24 24" width={s.size} height={s.size} fill={s.color}>
            <path d="M12 0L14.8 9.2L24 12L14.8 14.8L12 24L9.2 14.8L0 12L9.2 9.2L12 0Z" />
          </svg>
        </span>
      ))}

      {ripples.map(ripple => (
        <span
          key={ripple.id}
          className="mg-cursor-ripple"
          style={{ left: ripple.x, top: ripple.y }}
        />
      ))}
    </div>
  )
}
