import React from 'react'

interface CompleteIconProps {
  className?: string
  size?: number
  color?: string
}

export const CompletedIcon: React.FC<CompleteIconProps> = ({ className = '', size = 18, color = '#4CAD3A' }) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" className={className} style={{ color }}>
      <title>completed</title>
      <path d="M10.5 1.5h3a9 9 0 0 1 9 9v3a9 9 0 0 1-9 9h-3a9 9 0 0 1-9-9v-3a9 9 0 0 1 9-9ZM8.35 11.45l2.24 2.24 5.15-5.32a1.2 1.2 0 0 1 1.72 1.66l-6 6.2a1.2 1.2 0 0 1-1.71.02l-3.1-3.1a1.2 1.2 0 0 1 1.7-1.7Z" fill="currentColor" fillRule="evenodd" />
    </svg>
  )
}

export default CompletedIcon
