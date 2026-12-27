import { useState } from "react";

import { BOARD } from "@/components/site/parts";
import { MAX_FIRM } from "@/lib/partner";

/** A document cover that takes on the visitor's firm as they type it. Nothing is stored. */
export function FirmCover() {
  const [firm, setFirm] = useState("");
  const name = firm.trim() || "Your firm";
  return (
    <div className={`${BOARD} grid overflow-hidden sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]`}>
      <div className="flex flex-col justify-center p-6 md:p-10">
        <label htmlFor="firm" className="text-[15px] font-medium">
          Type your firm’s name
        </label>
        <input
          id="firm"
          value={firm}
          onChange={(e) => setFirm(e.target.value)}
          maxLength={MAX_FIRM}
          placeholder="Your firm"
          autoComplete="organization"
          className="mt-2 h-12 w-full rounded-[8px] border border-foreground/20 bg-[var(--panel)] px-3.5 text-[17px] outline-none focus:border-foreground focus:ring-2 focus:ring-ring/40"
        />
        <p className="mt-3 text-[14.5px] leading-[1.55] text-muted-foreground">
          Turn this on in your profile and Word, Excel, PowerPoint and map files carry your name
          instead of ours.
        </p>
      </div>
      <div className="px-6 pt-2 sm:pt-10 md:px-10">
        <div className="mx-auto flex aspect-[1/1.12] max-w-[340px] flex-col bg-[#fff] p-7 text-[#0f3d2e] shadow-[0_24px_48px_-32px_rgba(15,45,34,.45)]">
          <p className="break-words text-[17px] font-semibold tracking-[-0.015em]">{name}</p>
          <p className="mt-auto text-[27px] font-medium leading-[1.1] tracking-[-0.03em]">
            Current state and scope statement
          </p>
          <p className="mt-3 text-[14px] text-[#586c62]">Northbank Water</p>
          <p className="mt-6 break-words border-t border-[#dfe5e1] pt-3 text-[12.5px] text-[#586c62]">
            Prepared by {name}
          </p>
        </div>
      </div>
    </div>
  );
}
