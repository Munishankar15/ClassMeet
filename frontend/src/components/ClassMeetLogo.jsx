import React from 'react';

export default function ClassMeetLogo({ className = "w-6 h-6", strokeWidth = "7.5", color = "currentColor" }) {
    return (
        <svg 
            className={className} 
            viewBox="0 0 100 100" 
            fill="none" 
            stroke={color} 
            strokeWidth={strokeWidth} 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            xmlns="http://www.w3.org/2000/svg"
        >
            {/* The "C" outer circular curve */}
            <path d="M 61.5 37.5 C 58.5 28 47.5 22 36.5 25 C 25.5 28 19.5 39 22.5 50 C 25.5 61 36.5 67 47.5 64 C 48 63.8 48.5 63.6 49 63.3" />
            
            {/* The "M" inside shape, seamlessly blending */}
            <path d="M 33.5 59.5 L 42 40 L 51 74 L 60 40 L 71 74.5" />
        </svg>
    );
}
