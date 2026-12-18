"use client";

import { shell } from "../../data/portfolio";
import { useWorld } from "../../lib/store";

// A note at the top of the match view when the 3D tour could not open,
// saying why and what usually fixes it, instead of leaving the visitor
// on the flat view with no explanation. Set by the "3D tour" buttons
// (lib/view.ts) and by WorldShell.tsx; closed by the visitor.
export default function TourNotice() {
  const noTour = useWorld((s) => s.noTour);
  const flat = useWorld((s) => s.mode === "flat");
  if (!noTour || !flat) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[4.75rem] z-[60] flex justify-center px-4">
      <div role="status" className="plate panel-in pointer-events-auto flex max-w-[34rem] items-start gap-3 py-3 pl-4 pr-2">
        <div className="min-w-0 pt-0.5">
          <p className="kicker !text-[#e6c56c]">{shell.noTour.title}</p>
          <p className="mt-1 text-sm leading-relaxed text-[#dfe3ea]">{noTour === "off" ? shell.noTour.off : shell.noTour.failed}</p>
        </div>
        <button type="button" className="grid h-11 w-11 flex-none place-items-center rounded-lg text-[#f4f6f8] transition-colors hover:text-[#e6c56c]" aria-label={shell.noTour.close} title={shell.noTour.close} onClick={() => useWorld.getState().setNoTour(null)}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
