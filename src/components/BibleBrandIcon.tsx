import React from 'react';

interface BibleBrandIconProps {
  size?: number;
  className?: string;
}

export const BibleBrandIcon: React.FC<BibleBrandIconProps> = ({ size = 20, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M12 6.8C10.1 5.4 7.3 5 4.4 5.6C3.6 5.8 3 6.5 3 7.3V17.4C3 18.3 3.8 19 4.7 18.8C7.4 18.3 10.1 18.7 12 20.1M12 6.8C13.9 5.4 16.7 5 19.6 5.6C20.4 5.8 21 6.5 21 7.3V17.4C21 18.3 20.2 19 19.3 18.8C16.6 18.3 13.9 18.7 12 20.1M12 6.8V20.1"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M15.4 5.6V11.8L16.9 10.7L18.4 11.8V5.8"
      stroke="#38BDF8"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default BibleBrandIcon;
