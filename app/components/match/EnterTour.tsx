"use client";

import { useRouter } from "next/navigation";
import { enterTour } from "../../lib/view";

// The button at the end of the match view that opens the 3D stadium,
// and remembers that this visitor wants it
export default function EnterTour({ className = "btn btn-primary" }: { className?: string }) {
  const router = useRouter();
  return (
    <button type="button" className={className} onClick={() => enterTour((href) => router.push(href))}>
      Enter the 3D stadium
    </button>
  );
}
