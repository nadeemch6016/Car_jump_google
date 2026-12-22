import React, { useEffect, useRef, useState } from 'react';
import { ControlButtonId, ControlLayoutMap, GameSettings, SteeringMode } from '../game/types';
import {
  CONTROL_BUTTON_META,
  LAYOUT_BOUNDS,
  clamp,
  cloneControlLayout,
  getDefaultControlLayout,
} from '../game/controlsLayout';
import { SteeringSlider, SteeringWheel } from './SteeringControls';

interface ControlsEditorOverlayProps {
  settings: GameSettings;
  onSave: (nextLayout: ControlLayoutMap | null, steeringMode: SteeringMode) => void;
  onCancel: () => void;
}

interface DragState {
  id: ControlButtonId;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  originX: number;
  originY: number;
}

function getViewportSize(): { width: number; height: number } {
  if (typeof window === 'undefined') return { width: 1280, height: 720 };
  return {
    width: Math.max(320, window.innerWidth),
    height: Math.max(360, window.innerHeight),
  };
}

const MODES: Array<{ id: SteeringMode; label: string }> = [
  { id: 'buttons', label: 'Buttons' },
  { id: 'wheel', label: 'Wheel' },
  { id: 'slider', label: 'Slider' },
];

export const ControlsEditorOverlay: React.FC<ControlsEditorOverlayProps> = ({
  settings,
  onSave,
  onCancel,
}) => {
  const [viewport, setViewport] = useState(getViewportSize);
  const [steeringMode, setSteeringMode] = useState<SteeringMode>(settings.steeringMode);
  const [layout, setLayout] = useState<ControlLayoutMap>(() => {
    const vp = getViewportSize();
    return settings.controlLayout
      ? cloneControlLayout(settings.controlLayout)
      : getDefaultControlLayout(vp.width, vp.height, settings.swapSides);
  });
  const [selectedId, setSelectedId] = useState<ControlButtonId>('gas');
  const [draggingId, setDraggingId] = useState<ControlButtonId | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const toolbarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onResize = () => setViewport(getViewportSize());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  // Visible draggable slots depend on steering mode
  const visibleIds: ControlButtonId[] =
    steeringMode === 'buttons'
      ? ['left', 'right', 'nitro', 'rev', 'gas']
      : ['steer', 'nitro', 'rev', 'gas'];

  const selected = layout[visibleIds.includes(selectedId) ? selectedId : visibleIds[0]];

  const handlePointerDown = (id: ControlButtonId, e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setSelectedId(id);
    setDraggingId(id);
    dragRef.current = {
      id,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: layout[id].x,
      originY: layout[id].y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    e.preventDefault();

    const dxNorm = (e.clientX - drag.startClientX) / viewport.width;
    const dyNorm = (e.clientY - drag.startClientY) / viewport.height;
    const toolbarBottom = toolbarRef.current?.getBoundingClientRect().bottom ?? 58;
    const halfHeight = (e.currentTarget.getBoundingClientRect().height || 80) / 2;
    const labelClearance = 24 * layout[drag.id].scale;
    const dynamicMinY = Math.max(
      LAYOUT_BOUNDS.minY,
      (toolbarBottom + halfHeight + labelClearance) / viewport.height,
    );
    const nx = clamp(drag.originX + dxNorm, LAYOUT_BOUNDS.minX, LAYOUT_BOUNDS.maxX);
    const ny = clamp(drag.originY + dyNorm, dynamicMinY, LAYOUT_BOUNDS.maxY);

    setLayout((prev) => ({
      ...prev,
      [drag.id]: { ...prev[drag.id], x: nx, y: ny },
    }));
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setDraggingId(null);
  };

  const handleGlobalSizeChange = (scale: number) => {
    const targetId = visibleIds.includes(selectedId) ? selectedId : visibleIds[0];
    setLayout((prev) => ({
      ...prev,
      [targetId]: { ...prev[targetId], scale },
    }));
  };

  const handleReset = () => {
    setLayout(getDefaultControlLayout(viewport.width, viewport.height, false));
  };

  const renderControlVisual = (id: ControlButtonId) => {
    if (id === 'steer') {
      return steeringMode === 'wheel' ? (
        <SteeringWheel onSteer={() => {}} disabled />
      ) : (
        <SteeringSlider onSteer={() => {}} disabled />
      );
    }
    if (id === 'left') {
      return (
        <div
          className="w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full flex items-center justify-center border-2"
          style={{
            backgroundColor: 'rgba(28, 33, 40, 0.78)',
            borderColor: 'rgba(255, 255, 255, 0.75)',
          }}
        >
          <svg viewBox="0 0 24 24" className="w-7 h-7 fill-white">
            <path d="M16 4L6 12l10 8V4z" />
          </svg>
        </div>
      );
    }
    if (id === 'right') {
      return (
        <div
          className="w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full flex items-center justify-center border-2"
          style={{
            backgroundColor: 'rgba(28, 33, 40, 0.78)',
            borderColor: 'rgba(255, 255, 255, 0.75)',
          }}
        >
          <svg viewBox="0 0 24 24" className="w-7 h-7 fill-white">
            <path d="M8 4l10 8-10 8V4z" />
          </svg>
        </div>
      );
    }
    if (id === 'nitro') {
      return (
        <div
          className="font-display text-xs sm:text-sm font-bold tracking-wider w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full flex flex-col items-center justify-center text-white border-[2.5px]"
          style={{
            backgroundColor: 'rgba(18, 42, 54, 0.84)',
            borderColor: '#4bf0ff',
            boxShadow: '0 0 14px rgba(0, 229, 255, 0.45)',
          }}
        >
          <span>NITRO</span>
          <span className="text-[8px] font-semibold tracking-widest text-white/60">SHIFT</span>
        </div>
      );
    }
    if (id === 'rev') {
      return (
        <div
          className="font-display text-xs sm:text-sm font-bold tracking-wider w-14 h-[78px] sm:w-[64px] sm:h-[92px] rounded-xl flex flex-col items-center justify-center text-white border-2"
          style={{
            backgroundColor: 'rgba(30, 34, 40, 0.82)',
            borderColor: 'rgba(255, 255, 255, 0.65)',
          }}
        >
          <span>REV</span>
          <span className="text-[8px] font-semibold text-white/55">S / ↓</span>
        </div>
      );
    }
    return (
      <div
        className="font-display text-sm sm:text-base font-bold tracking-wider w-14 h-[108px] sm:w-[68px] sm:h-[124px] rounded-xl flex flex-col items-center justify-center text-white border-2"
        style={{
          backgroundColor: 'rgba(28, 38, 48, 0.84)',
          borderColor: '#7ef3ff',
          boxShadow: '0 0 12px rgba(0, 229, 255, 0.30)',
        }}
      >
        <span>GAS</span>
        <span className="text-[8px] font-semibold text-white/60">W / ↑</span>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden select-none"
      style={{ backgroundColor: 'rgba(10, 14, 20, 0.34)', touchAction: 'none' }}
      role="dialog"
      aria-modal="true"
      aria-label="Drag controls to place"
      data-testid="controls-editor"
    >
      {/* FIXED COMPACT TOP BAR: matches user's screenshot exactly! */}
      <div className="fixed top-2 sm:top-3 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-16px)] max-w-[820px]">
        <div
          ref={toolbarRef}
          data-testid="controls-editor-toolbar"
          className="rounded-xl border border-[#f5b82e]/55 px-2.5 sm:px-4 py-1.5 sm:py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 shadow-[0_10px_28px_rgba(0,0,0,0.62)]"
          style={{ backgroundColor: 'rgba(13, 18, 26, 0.96)' }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <span className="font-display text-[11px] sm:text-sm font-bold tracking-[0.14em] text-[#f5b82e] whitespace-nowrap">
            DRAG CONTROLS TO PLACE
          </span>

          {/* Steering mode segmented switcher: Buttons | Wheel | Slider */}
          <div className="flex items-center rounded-lg bg-white/8 p-0.5 border border-white/10 shrink-0">
            {MODES.map((m) => {
              const active = steeringMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`steer-mode-${m.id}`}
                  onClick={() => {
                    setSteeringMode(m.id);
                    if (m.id === 'buttons' && selectedId === 'steer') setSelectedId('left');
                    if (m.id !== 'buttons' && (selectedId === 'left' || selectedId === 'right')) {
                      setSelectedId('steer');
                    }
                  }}
                  className="font-display text-[11px] sm:text-xs font-bold tracking-wider px-2.5 sm:px-3 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: active ? '#f5b82e' : 'transparent',
                    color: active ? '#141820' : 'rgba(255,255,255,0.82)',
                  }}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* Inline Size slider */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-semibold text-white/80">Size</span>
            <input
              type="range"
              min={LAYOUT_BOUNDS.minScale}
              max={LAYOUT_BOUNDS.maxScale}
              step={0.05}
              value={selected.scale}
              onChange={(e) => handleGlobalSizeChange(parseFloat(e.target.value))}
              aria-label="Selected control size"
              className="garage-slider w-16 sm:w-24"
            />
          </div>

          {/* Reset & Done */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              data-testid="editor-reset-btn"
              className="font-display text-[11px] sm:text-xs font-bold tracking-wider px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/18 text-white border border-white/15 cursor-pointer"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => onSave(layout, steeringMode)}
              data-testid="editor-save-btn"
              className="font-display text-[11px] sm:text-xs font-bold tracking-wider px-3.5 py-1 rounded-lg bg-[#f5b82e] hover:bg-[#ffc648] text-[#141820] cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>

      {/* Live draggable controls framed with crisp yellow outline & floating label tab */}
      {visibleIds.map((id) => {
        const item = layout[id];
        const isSelected = selectedId === id;
        const isDragging = draggingId === id;
        return (
          <div
            key={id}
            role="button"
            tabIndex={0}
            data-testid={`editor-btn-${id}`}
            aria-label={`Drag ${CONTROL_BUTTON_META[id].title}`}
            onPointerDown={(e) => handlePointerDown(id, e)}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            style={{
              position: 'fixed',
              left: `${item.x * 100}%`,
              top: `${item.y * 100}%`,
              opacity: item.opacity,
              transform: `translate(-50%, -50%) scale(${item.scale})`,
              touchAction: 'none',
              zIndex: isDragging ? 40 : isSelected ? 30 : 20,
            }}
            className="cursor-grab active:cursor-grabbing focus:outline-none"
          >
            {/* Glowing gold label tab seated neatly above the control box */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-t-md font-display text-[9px] font-bold tracking-wider whitespace-nowrap shadow"
              style={{
                backgroundColor: isSelected ? '#7ef3ff' : '#f5b82e',
                color: '#11161e',
              }}
            >
              {CONTROL_BUTTON_META[id].shortLabel}
            </span>

            {/* Gold bounding box frame */}
            <div
              className="p-1 rounded-2xl border-2"
              style={{
                borderColor: isSelected ? '#7ef3ff' : 'rgba(245, 184, 46, 0.90)',
                boxShadow: isSelected
                  ? '0 0 18px rgba(75, 240, 255, 0.48)'
                  : '0 0 10px rgba(245, 184, 46, 0.28)',
              }}
            >
              {renderControlVisual(id)}
            </div>
          </div>
        );
      })}
    </div>
  );
};
