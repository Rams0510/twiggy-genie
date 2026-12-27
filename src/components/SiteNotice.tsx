"use client";

import { useRef } from "react";

export function SiteNotice({ compact = false }: { compact?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <footer className={"text-center text-xs text-stone-500 " + (compact ? "pb-2" : "border-t border-stone-200 bg-white px-4 py-6")}>
      <p>Demo project: orders are simulated. No real payments or deliveries.</p>
      <p>
        © 2026 Thopukonda Ramya.{" "}
        <button type="button" onClick={() => dialog.current?.showModal()} className="font-bold underline">Licence</button>
      </p>
      <dialog ref={dialog} className="m-auto max-h-[80vh] w-[min(34rem,92vw)] rounded-3xl p-6 text-left text-sm text-[#1F1A17] backdrop:bg-black/50">
        <h2 className="text-xl font-extrabold">Copyright and licence</h2>
        <p className="mt-3">© 2026 Thopukonda Ramya. All rights reserved in the original work of this project.</p>
        <p className="mt-3">You are welcome to try the live demo and evaluate the code. Please ask for permission before copying or reusing the original work.</p>
        <p className="mt-3">This is a hackathon demo. Restaurants and orders are sample data, nothing is charged and nothing is delivered. It is not connected to any real food delivery company.</p>
        <p className="mt-3">Third-party material stays under its owners&apos; terms: the competition dataset, open-source libraries, Lucide icons, Google Fonts and Unsplash photos (see CREDITS.md in the repository).</p>
        <form method="dialog" className="mt-4 text-right">
          <button className="rounded-full bg-[#E8553E] px-5 py-2 font-bold text-white">Close</button>
        </form>
      </dialog>
    </footer>
  );
}
