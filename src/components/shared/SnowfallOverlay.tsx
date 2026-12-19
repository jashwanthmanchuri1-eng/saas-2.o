import { useTheme } from '../../hooks/useTheme'

interface SnowflakeSpec {
  id: number
  left: string
  size: number
  duration: string
  delay: string
  opacity: number
  mobileVisible: boolean
  sway: string
}

const SNOWFLAKES: SnowflakeSpec[] = [
  { id: 1, left: '3%', size: 5, duration: '11s', delay: '-2s', opacity: 0.72, mobileVisible: true, sway: '18px' },
  { id: 2, left: '7%', size: 4, duration: '15s', delay: '-7s', opacity: 0.55, mobileVisible: false, sway: '-14px' },
  { id: 3, left: '11%', size: 6, duration: '12.5s', delay: '-4s', opacity: 0.78, mobileVisible: true, sway: '22px' },
  { id: 4, left: '15%', size: 3.5, duration: '17s', delay: '-11s', opacity: 0.5, mobileVisible: false, sway: '-18px' },
  { id: 5, left: '19%', size: 5.5, duration: '10.5s', delay: '-1s', opacity: 0.75, mobileVisible: true, sway: '15px' },
  { id: 6, left: '23%', size: 4, duration: '14s', delay: '-9s', opacity: 0.62, mobileVisible: false, sway: '-20px' },
  { id: 7, left: '28%', size: 7, duration: '13s', delay: '-5s', opacity: 0.8, mobileVisible: true, sway: '24px' },
  { id: 8, left: '32%', size: 4.5, duration: '16s', delay: '-12s', opacity: 0.58, mobileVisible: false, sway: '-16px' },
  { id: 9, left: '37%', size: 5, duration: '11.5s', delay: '-3s', opacity: 0.72, mobileVisible: true, sway: '19px' },
  { id: 10, left: '41%', size: 3.5, duration: '18s', delay: '-6s', opacity: 0.48, mobileVisible: false, sway: '-12px' },
  { id: 11, left: '46%', size: 6, duration: '12s', delay: '-8s', opacity: 0.76, mobileVisible: true, sway: '20px' },
  { id: 12, left: '50%', size: 4, duration: '15.5s', delay: '-2.5s', opacity: 0.6, mobileVisible: false, sway: '-22px' },
  { id: 13, left: '55%', size: 5.5, duration: '10.8s', delay: '-6.5s', opacity: 0.75, mobileVisible: true, sway: '16px' },
  { id: 14, left: '59%', size: 4.5, duration: '14.5s', delay: '-10s', opacity: 0.6, mobileVisible: false, sway: '-15px' },
  { id: 15, left: '64%', size: 6.5, duration: '13.5s', delay: '-4.5s', opacity: 0.78, mobileVisible: true, sway: '24px' },
  { id: 16, left: '68%', size: 3.5, duration: '16.5s', delay: '-13s', opacity: 0.5, mobileVisible: false, sway: '-18px' },
  { id: 17, left: '73%', size: 5, duration: '11.2s', delay: '-1.5s', opacity: 0.72, mobileVisible: true, sway: '17px' },
  { id: 18, left: '77%', size: 4, duration: '15s', delay: '-8.5s', opacity: 0.56, mobileVisible: false, sway: '-20px' },
  { id: 19, left: '82%', size: 6, duration: '12.8s', delay: '-5.5s', opacity: 0.76, mobileVisible: true, sway: '21px' },
  { id: 20, left: '86%', size: 4.5, duration: '17.5s', delay: '-9.5s', opacity: 0.55, mobileVisible: false, sway: '-16px' },
  { id: 21, left: '91%', size: 5.5, duration: '11.8s', delay: '-3.5s', opacity: 0.74, mobileVisible: true, sway: '18px' },
  { id: 22, left: '95%', size: 4, duration: '14.2s', delay: '-7.5s', opacity: 0.62, mobileVisible: false, sway: '-14px' },
]

export function SnowfallOverlay() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
    >
      {SNOWFLAKES.map((flake) =>
        isDark ? (
          <span
            key={`snow-${flake.id}`}
            className={
              flake.mobileVisible
                ? 'neu-snowflake'
                : 'neu-snowflake hidden sm:block'
            }
            style={{
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
              animationDuration: flake.duration,
              animationDelay: flake.delay,
              ['--snow-sway' as string]: flake.sway,
            }}
          />
        ) : (
          <span
            key={`petal-${flake.id}`}
            className={
              flake.mobileVisible ? 'neu-petal' : 'neu-petal hidden sm:block'
            }
            style={{
              left: flake.left,
              width: `${Math.round(flake.size * 1.9)}px`,
              height: `${Math.round(flake.size * 1.35)}px`,
              opacity: Math.min(0.82, flake.opacity + 0.08),
              animationDuration: flake.duration,
              animationDelay: flake.delay,
              ['--petal-sway' as string]: flake.sway,
            }}
          />
        ),
      )}
    </div>
  )
}
