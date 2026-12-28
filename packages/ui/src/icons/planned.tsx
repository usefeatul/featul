import React from 'react'

interface PlannedIconProps {
  className?: string
  size?: number
  color?: string
}

export const PlannedIcon: React.FC<PlannedIconProps> = ({ className = '', size = 18, color = '#6E6E73' }) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" className={className} style={{ color }}>
      <title>planned</title>
      <rect x="2.5" y="2.5" width="19" height="19" rx="8" fill="none" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  )
}

export default PlannedIcon
