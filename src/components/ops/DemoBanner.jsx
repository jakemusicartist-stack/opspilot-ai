import { Info } from "lucide-react";

// Shown on money screens: nothing here touches a real payment gateway.
export default function DemoBanner() {
  return (
    <div className="flex items-start gap-2 rounded-xl border border-[#F0E0A8] bg-[#FFF9E5] px-4 py-3">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#9A6700]" />
      <p className="text-[13px] leading-[1.45] text-[#8A6400]">
        Demo Mode - No real money moves. Payments are simulated for safety. Mark Paid only updates the demo record.
      </p>
    </div>
  );
}
