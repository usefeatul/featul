import React from 'react'

interface InReviewingIconProps {
  className?: string
  size?: number
  color?: string
}

export const ReviewIcon: React.FC<InReviewingIconProps> = ({ className = '', size = 18, color = '#4A86F0' }) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" className={className} style={{ color }}>
      <title>review</title>
      <rect x="2.5" y="2.5" width="19" height="19" rx="8" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <rect x="6.5" y="8" width="11" height="9.5" rx="3.8" fill="currentColor" />
    </svg>
  )
}

export default ReviewIcon
