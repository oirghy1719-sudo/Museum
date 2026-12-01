import React from 'react';
import { Heart, MapPin, X } from 'lucide-react';
import { Translations } from '../i18n/translations';
import { RoomRegionInfo } from '../three/museumBuilder';

interface FloorPlanMapModalProps {
  rooms: RoomRegionInfo[];
  currentRoomId: string;
  t: Translations;
  onTeleport: (roomId: string) => void;
  onTeleportProposal: () => void;
  onClose: () => void;
}

export const FloorPlanMapModal: React.FC<FloorPlanMapModalProps> = ({
  rooms,
  currentRoomId,
  t,
  onTeleport,
  onTeleportProposal,
  onClose,
}) => {
  const leftWings = rooms.filter((r) => r.side === 'left');
  const rightWings = rooms.filter((r) => r.side === 'right');
  const rows = Math.max(leftWings.length, rightWings.length);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.floorPlanTitle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl bg-[#fbf8f3] border border-[#d9cbb5] shadow-2xl p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-serif-display text-2xl font-semibold text-stone-900">
              {t.floorPlanTitle}
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">{t.floorPlanSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-8 h-8 rounded-full flex items-center justify-center text-stone-500 hover:bg-stone-200/70 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Architectural Grid Plan */}
        <div className="bg-[#f3ece0] border border-[#dfd2be] rounded-lg p-4 space-y-3">
          {/* Proposal Sanctuary at North End */}
          <button
            type="button"
            onClick={() => {
              onTeleportProposal();
              onClose();
            }}
            className="w-full py-3 px-4 rounded-lg bg-[#fcecef] hover:bg-[#f8dce2] border border-[#e8b4c0] flex items-center justify-center gap-2 text-sm font-medium text-[#9f2543] transition-colors cursor-pointer"
          >
            <Heart className="w-4 h-4 fill-[#c83b5c] text-[#c83b5c]" />
            <span>{t.proposalRoomName}</span>
          </button>

          {/* Paired Left / Hallway / Right Rows */}
          <div className="space-y-2.5">
            {Array.from({ length: rows }).map((_, rowIdx) => {
              const left = leftWings[rows - 1 - rowIdx];
              const right = rightWings[rows - 1 - rowIdx];
              return (
                <div key={rowIdx} className="grid grid-cols-[1fr_92px_1fr] gap-2.5 items-stretch">
                  {left ? (
                    <button
                      type="button"
                      onClick={() => {
                        onTeleport(left.id);
                        onClose();
                      }}
                      className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                        currentRoomId === left.id
                          ? 'bg-white border-[#c83b5c] shadow-xs'
                          : 'bg-[#faf6ef] border-[#ddd0bc] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-stone-900 truncate">
                          {left.title}
                        </span>
                        {currentRoomId === left.id && (
                          <MapPin className="w-3.5 h-3.5 text-[#c83b5c] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-stone-500 mt-1">{t.tapRoomTeleport}</p>
                    </button>
                  ) : (
                    <div />
                  )}

                  {/* Hallway Connector */}
                  <button
                    type="button"
                    onClick={() => {
                      onTeleport('hallway');
                      onClose();
                    }}
                    className={`rounded-lg border flex flex-col items-center justify-center px-2 py-2 text-center cursor-pointer transition-colors ${
                      currentRoomId === 'hallway'
                        ? 'bg-white border-[#c83b5c]'
                        : 'bg-[#f6efe5] border-[#dfd2be] hover:bg-white'
                    }`}
                  >
                    <span className="text-[11px] font-medium text-stone-700 leading-tight">
                      {t.hallwayName}
                    </span>
                  </button>

                  {right ? (
                    <button
                      type="button"
                      onClick={() => {
                        onTeleport(right.id);
                        onClose();
                      }}
                      className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                        currentRoomId === right.id
                          ? 'bg-white border-[#c83b5c] shadow-xs'
                          : 'bg-[#faf6ef] border-[#ddd0bc] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-stone-900 truncate">
                          {right.title}
                        </span>
                        {currentRoomId === right.id && (
                          <MapPin className="w-3.5 h-3.5 text-[#c83b5c] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-stone-500 mt-1">{t.tapRoomTeleport}</p>
                    </button>
                  ) : (
                    <div />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
