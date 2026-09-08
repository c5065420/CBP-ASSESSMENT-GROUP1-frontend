import type { ReactNode } from "react";

/**
 * AuthLayout — the ink brand pane + centred form pane shared by every
 * unauthenticated screen (sign in, sign up, forgot/reset password),
 * reproducing the #login section of coldline_prototype.html (lines 213-243).
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen font-body">
      {/* Brand pane */}
      <div className="relative flex flex-[0_0_44%] flex-col justify-center bg-ink px-16 py-14 text-white">
        <div className="absolute left-16 top-12 font-display text-2xl font-bold tracking-[3px]">
          COLDLINE
        </div>
        <h1 className="mb-4 font-display text-[44px] font-bold leading-[1.12]">
          Every shipment,
          <br />
          <span className="text-safe">inside the band.</span>
        </h1>
        <p className="max-w-[400px] text-[14px] leading-[1.6] text-[#93A9B3]">
          Live temperature, humidity and shock monitoring for
          temperature-sensitive freight.
        </p>
        <div
          className="mt-12 h-24 max-w-[432px] rounded-[8px] bg-ink-soft"
          aria-hidden="true"
        >
          <svg viewBox="0 0 432 96" className="h-full w-full">
            <rect
              x="0"
              y="24"
              width="432"
              height="48"
              fill="#0E7C66"
              opacity="0.16"
            />
            <line
              x1="0"
              y1="24"
              x2="432"
              y2="24"
              stroke="#0E7C66"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <line
              x1="0"
              y1="72"
              x2="432"
              y2="72"
              stroke="#0E7C66"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <path
              d="M0,56 L86,48 L172,52 L236,34 L296,12 L356,30 L432,50"
              fill="none"
              stroke="#2E7FA8"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="296" cy="12" r="4.5" fill="#B3261E" />
          </svg>
        </div>
      </div>

      {/* Form pane */}
      <div className="flex flex-1 items-center justify-center p-10">
        {children}
      </div>
    </div>
  );
}
