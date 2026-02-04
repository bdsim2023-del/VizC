import { useEffect, useState } from 'react';

interface RobotProps {
  targetBlockId: string | null;
}

export default function Robot({ targetBlockId }: RobotProps) {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!targetBlockId) {
      setIsVisible(false);
      return;
    }

    const targetElement = document.querySelector(`[data-block-id="${targetBlockId}"]`);
    if (targetElement) {
      const rect = targetElement.getBoundingClientRect();
      setPosition({
        x: rect.left - 60,
        y: rect.top + rect.height / 2 - 25
      });
      setIsVisible(true);
    }
  }, [targetBlockId]);

  if (!isVisible) return null;

  return (
    <div
      className="fixed pointer-events-none z-50 transition-all duration-500 ease-in-out"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
      }}
    >
      <svg width="50" height="50" viewBox="0 0 50 50" className="drop-shadow-xl">
        {/* Robot Body */}
        <rect x="15" y="20" width="20" height="20" rx="3" fill="#4A90E2" stroke="#2563EB" strokeWidth="2"/>
        
        {/* Robot Head */}
        <rect x="17.5" y="10" width="15" height="12" rx="2" fill="#60A5FA" stroke="#2563EB" strokeWidth="2"/>
        
        {/* Eyes */}
        <circle cx="22" cy="16" r="2" fill="#1E3A8A">
          <animate attributeName="opacity" values="1;0.3;1" dur="2s" repeatCount="indefinite"/>
        </circle>
        <circle cx="28" cy="16" r="2" fill="#1E3A8A">
          <animate attributeName="opacity" values="1;0.3;1" dur="2s" repeatCount="indefinite"/>
        </circle>
        
        {/* Antenna */}
        <line x1="25" y1="10" x2="25" y2="5" stroke="#2563EB" strokeWidth="2"/>
        <circle cx="25" cy="5" r="2" fill="#EF4444">
          <animate attributeName="fill" values="#EF4444;#FCA5A5;#EF4444" dur="1s" repeatCount="indefinite"/>
        </circle>
        
        {/* Left Arm */}
        <rect x="8" y="22" width="8" height="4" rx="2" fill="#60A5FA" stroke="#2563EB" strokeWidth="1.5">
          <animateTransform
            attributeName="transform"
            type="rotate"
            values="0 12 24; -15 12 24; 0 12 24"
            dur="1.5s"
            repeatCount="indefinite"
          />
        </rect>
        
        {/* Left Hand */}
        <circle cx="8" cy="24" r="3" fill="#93C5FD" stroke="#2563EB" strokeWidth="1.5">
          <animateTransform
            attributeName="transform"
            type="rotate"
            values="0 8 24; -15 8 24; 0 8 24"
            dur="1.5s"
            repeatCount="indefinite"
          />
        </circle>
        
        {/* Right Arm */}
        <rect x="34" y="22" width="8" height="4" rx="2" fill="#60A5FA" stroke="#2563EB" strokeWidth="1.5">
          <animateTransform
            attributeName="transform"
            type="rotate"
            values="0 38 24; 15 38 24; 0 38 24"
            dur="1.5s"
            repeatCount="indefinite"
          />
        </rect>
        
        {/* Right Hand */}
        <circle cx="42" cy="24" r="3" fill="#93C5FD" stroke="#2563EB" strokeWidth="1.5">
          <animateTransform
            attributeName="transform"
            type="rotate"
            values="0 42 24; 15 42 24; 0 42 24"
            dur="1.5s"
            repeatCount="indefinite"
          />
        </circle>
        
        {/* Hover effect */}
        <animateTransform
          attributeName="transform"
          type="translate"
          values="0 0; 0 -3; 0 0"
          dur="2s"
          repeatCount="indefinite"
        />
      </svg>
    </div>
  );
}
