/** Flat side view of a soroban bead, used for all the 2D abacus details. */
export function Bead({ color, className = '', outline = false }: { color: string; className?: string; outline?: boolean }) {
  return (
    <svg viewBox="0 0 44 26" className={className} aria-hidden>
      <path d="M13 1.5h18c3 0 11 7.6 11 11.5S34 24.500 31 24.500H13C10 24.500 2 16.900 2 13S10 1.500 13 1.500Z" fill={color} stroke={outline ? '#45052a' : 'none'} strokeWidth="1.5" />
      <path d="M14 5.500c4-1.400 10-1.400 14-.4" stroke="#fff" strokeOpacity=".75" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M2 13c6 2.600 34 2.600 40 0-.6 4.200-8 11.500-11 11.500H13C10 24.500 2.600 17.200 2 13Z" fill="#45052a" fillOpacity=".13" />
    </svg>
  )
}
