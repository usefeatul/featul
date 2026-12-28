import React from 'react'

interface CloseIconProps {
  className?: string
  size?: number
  color?: string
}

export const ClosedIcon: React.FC<CloseIconProps> = ({ className = '', size = 18, color = '#CF5450' }) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" className={className} style={{ color }}>
      <title>closed</title>
      <path d="M10.5 1.5h3a9 9 0 0 1 9 9v3a9 9 0 0 1-9 9h-3a9 9 0 0 1-9-9v-3a9 9 0 0 1 9-9ZM7.5 10.6h9a1.4 1.4 0 0 1 0 2.8h-9a1.4 1.4 0 0 1 0-2.8Z" fill="currentColor" fillRule="evenodd" />
    </svg>
  )
}

export default ClosedIcon
