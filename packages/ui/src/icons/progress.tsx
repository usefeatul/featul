import React from 'react'

interface InProgressIconProps {
  className?: string
  size?: number
  color?: string
}

export const ProgressIcon: React.FC<InProgressIconProps> = ({ className = '', size = 18, color = '#C39116' }) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" className={className} style={{ color }}>
      <title>progress</title>
      <rect x="2.5" y="2.5" width="19" height="19" rx="8" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M6.5 12.5h11c0 3.2-2.3 5-5.5 5s-5.5-1.8-5.5-5Z" fill="currentColor" />
    </svg>
  )
}

export default ProgressIcon
