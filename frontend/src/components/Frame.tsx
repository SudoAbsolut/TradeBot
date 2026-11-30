import { useEffect, useState, type ReactNode } from 'react'

export function Frame({ children }: { children: ReactNode }) {
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const fit = () => {
      const margin = window.innerWidth < 520 ? 0 : 32
      const next = Math.min(
        1,
        (window.innerWidth - margin) / 402,
        (window.innerHeight - margin) / 874,
      )
      setScale(next > 0 ? next : 1)
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  return (
    <div className="stage">
      <div className="stage-sizer" style={{ width: 402 * scale, height: 874 * scale }}>
        <div className="frame" style={{ transform: `scale(${scale})` }}>
          {children}
        </div>
      </div>
    </div>
  )
}
