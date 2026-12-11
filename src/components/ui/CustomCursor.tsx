import React, { useEffect, useRef } from 'react'

export function CustomCursor() {
  const ringRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof window === 'undefined' || window.matchMedia('(pointer: coarse)').matches) return

    let x = -100
    let y = -100
    let ringX = x
    let ringY = y
    let frame = 0

    const render = () => {
      ringX += (x - ringX) * 0.25
      ringY += (y - ringY) * 0.25
      dotRef.current?.style.setProperty('transform', `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`)
      ringRef.current?.style.setProperty('transform', `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`)
      frame = requestAnimationFrame(render)
    }

    const move = (event: MouseEvent) => {
      x = event.clientX
      y = event.clientY
    }

    const hover = (event: MouseEvent) => {
      const target = event.target as Element | null
      ringRef.current?.classList.toggle(
        'mg-bw-hovered',
        Boolean(target?.closest('a, button, input, select, textarea, [role="button"]'))
      )
    }

    window.addEventListener('mousemove', move, { passive: true })
    window.addEventListener('mouseover', hover, { passive: true })
    frame = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseover', hover)
    }
  }, [])

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden" aria-hidden="true">
      <style>{`
        .mg-bw-ring {
          position: fixed;
          top: 0;
          left: 0;
          width: 30px;
          height: 30px;
          border-radius: 9999px;
          padding: 2px;
          background: linear-gradient(135deg, #000000 0%, #FFFFFF 100%);
          -webkit-mask:
            linear-gradient(#000 0 0) content-box,
            linear-gradient(#000 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          transition: width 0.18s ease, height 0.18s ease;
          will-change: transform;
        }
        .mg-bw-ring.mg-bw-hovered {
          width: 42px;
          height: 42px;
        }
        .mg-bw-dot {
          position: fixed;
          top: 0;
          left: 0;
          width: 8px;
          height: 8px;
          border-radius: 9999px;
          background: linear-gradient(135deg, #000000 0%, #FFFFFF 100%);
          border: 1px solid rgba(128, 128, 128, 0.55);
          will-change: transform;
        }
      `}</style>
      <div ref={ringRef} className="mg-bw-ring" />
      <div ref={dotRef} className="mg-bw-dot" />
    </div>
  )
}
