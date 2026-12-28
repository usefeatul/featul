import React from 'react'

interface PendingIconProps {
  className?: string
  size?: number
  color?: string
}

export const PendingIcon: React.FC<PendingIconProps> = ({ className = '', size = 18, color = '#8C8A36' }) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" className={className} style={{ color }}>
      <title>pending</title>
      <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeDasharray="3.4 3.232" />
      <circle cx="12" cy="12" r="3" fill="currentColor" />
    </svg>
  )
}

export default PendingIcon
