import React, { useRef, useState } from 'react';

interface SteeringSliderProps {
  onSteer: (value: number) => void;
  disabled?: boolean;
}

/** Smooth gold-thumb horizontal steering slider matching the user's mobile layout reference */
export const SteeringSlider: React.FC<SteeringSliderProps> = ({ onSteer, disabled = false }) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [norm, setNorm] = useState(0); // -1 .. +1

  const updateFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const usableHalf = Math.max(24, rect.width * 0.5 - 24);
    const center = rect.left + rect.width * 0.5;
    const clamped = Math.max(-1, Math.min(1, (clientX - center) / usableHalf));
    setNorm(clamped);
    onSteer(clamped);
  };

  return (
    <div
      ref={trackRef}
      data-testid="hud-steer-slider"
      aria-label="Steering slider"
      role="slider"
      aria-valuemin={-1}
      aria-valuemax={1}
      aria-valuenow={Number(norm.toFixed(2))}
      onPointerDown={(e) => {
        if (disabled) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        pointerIdRef.current = e.pointerId;
        updateFromClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (disabled || pointerIdRef.current !== e.pointerId) return;
        updateFromClientX(e.clientX);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        pointerIdRef.current = null;
        setNorm(0);
        onSteer(0);
      }}
      onPointerCancel={() => {
        pointerIdRef.current = null;
        setNorm(0);
        onSteer(0);
      }}
      className="relative w-[176px] sm:w-[208px] h-14 sm:h-[60px] rounded-full border-2 flex items-center justify-center select-none cursor-ew-resize"
      style={{
        backgroundColor: 'rgba(24, 30, 38, 0.78)',
        borderColor: Math.abs(norm) > 0.08 ? '#f5b82e' : 'rgba(255, 255, 255, 0.45)',
        touchAction: 'none',
      }}
    >
      {/* Inner rail track */}
      <div className="w-[74%] h-2 rounded-full bg-white/15 relative flex items-center justify-between">
        <span className="text-[10px] text-white/75 -ml-3.5 leading-none">◄</span>
        <span className="text-[10px] text-white/75 -mr-3.5 leading-none">►</span>
      </div>

      {/* Gold draggable thumb */}
      <div
        className="absolute w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 border-[#fff2b2] shadow-[0_0_14px_rgba(245,184,46,0.55)] pointer-events-none transition-transform duration-75"
        style={{
          background: 'radial-gradient(circle at 35% 30%, #ffe066 0%, #f5b82e 65%, #c98512 100%)',
          transform: `translateX(${norm * 56}px)`,
        }}
      />
    </div>
  );
};

interface SteeringWheelProps {
  onSteer: (value: number) => void;
  disabled?: boolean;
}

/** Tactile rotatable steering wheel for smooth analog touch/mouse steering */
export const SteeringWheel: React.FC<SteeringWheelProps> = ({ onSteer, disabled = false }) => {
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const startXRef = useRef(0);
  const [norm, setNorm] = useState(0); // -1 .. +1

  return (
    <div
      ref={wheelRef}
      data-testid="hud-steer-wheel"
      aria-label="Steering wheel"
      role="slider"
      aria-valuemin={-1}
      aria-valuemax={1}
      aria-valuenow={Number(norm.toFixed(2))}
      onPointerDown={(e) => {
        if (disabled) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        pointerIdRef.current = e.pointerId;
        startXRef.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (disabled || pointerIdRef.current !== e.pointerId) return;
        const clamped = Math.max(-1, Math.min(1, (e.clientX - startXRef.current) / 72));
        setNorm(clamped);
        onSteer(clamped);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        pointerIdRef.current = null;
        setNorm(0);
        onSteer(0);
      }}
      onPointerCancel={() => {
        pointerIdRef.current = null;
        setNorm(0);
        onSteer(0);
      }}
      className="w-[104px] h-[104px] sm:w-[116px] sm:h-[116px] rounded-full flex items-center justify-center select-none cursor-grab active:cursor-grabbing"
      style={{
        backgroundColor: 'rgba(18, 24, 32, 0.56)',
        touchAction: 'none',
      }}
    >
      <svg
        viewBox="0 0 120 120"
        className="w-full h-full pointer-events-none"
        style={{
          transform: `rotate(${norm * 72}deg)`,
          transition: pointerIdRef.current === null ? 'transform 120ms ease-out' : 'none',
        }}
      >
        {/* Outer rim */}
        <circle
          cx="60"
          cy="60"
          r="46"
          fill="none"
          stroke="#e5e7eb"
          strokeWidth="12"
          opacity="0.9"
        />
        {/* Gold top-center racing marker */}
        <rect x="55" y="7" width="10" height="14" rx="3" fill="#f5b82e" />
        {/* Three sport spokes */}
        <path d="M18 60 H102" stroke="#9ca3af" strokeWidth="10" strokeLinecap="round" />
        <path d="M60 60 V102" stroke="#9ca3af" strokeWidth="10" strokeLinecap="round" />
        {/* Center horn hub */}
        <circle cx="60" cy="60" r="15" fill="#18202b" stroke="#f5b82e" strokeWidth="3" />
      </svg>
    </div>
  );
};
