import { getLanguage } from "@/lib/server-language";
import { LogoMark } from "@/components/ui/Logo";
import { cn } from "@/lib/utils";

/**
 * A realistic modern phone (titanium frame, side buttons, island, lock
 * screen) drawn in CSS/SVG at a 300 × 616 base size. Scale it from outside.
 * Generic device: no maker logo. Decorative (aria-hidden).
 */

export interface LockNotification {
  key: string;
  title: string;
  body: string;
}

export interface Wallpaper {
  key: string;
  background: string;
}

const SYS = {
  fontFamily:
    '"SF Pro Text", "SF Pro Display", -apple-system, BlinkMacSystemFont, var(--font-geist-sans), system-ui, sans-serif',
};

function StatusIcons() {
  return (
    <span className="flex origin-right scale-[0.8] items-center gap-[5px] text-white">
      {/* Signal */}
      <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor">
        <rect x="0" y="7" width="3" height="4" rx="0.8" />
        <rect x="4.6" y="5" width="3" height="6" rx="0.8" />
        <rect x="9.2" y="2.6" width="3" height="8.4" rx="0.8" />
        <rect x="13.8" y="0" width="3" height="11" rx="0.8" />
      </svg>
      {/* Wi-Fi */}
      <svg width="15" height="11" viewBox="0 0 15 11" fill="currentColor">
        <path d="M7.5 2.3c2.1 0 4 .8 5.5 2.1.2.2.5.2.7 0l.9-.9c.2-.2.2-.5 0-.7A10.3 10.3 0 0 0 7.5.3C5 .3 2.6 1.2.9 2.8c-.2.2-.2.5 0 .7l.9.9c.2.2.5.2.7 0a8.1 8.1 0 0 1 5-2.1Z" />
        <path d="M7.5 5.6c1.2 0 2.3.4 3.2 1.2.2.2.5.2.7 0l.9-.9c.2-.2.2-.5 0-.7a7 7 0 0 0-9.6 0c-.2.2-.2.5 0 .7l.9.9c.2.2.5.2.7 0 .9-.8 2-1.2 3.2-1.2Z" />
        <path d="M9.6 8.3c.2-.2.2-.5 0-.7a3 3 0 0 0-4.2 0c-.2.2-.2.5 0 .7l1.7 1.8c.2.2.5.2.7 0l1.8-1.8Z" />
      </svg>
      {/* Battery */}
      <svg width="25" height="12" viewBox="0 0 25 12" fill="none">
        <rect
          x="0.5"
          y="0.5"
          width="21"
          height="11"
          rx="3.2"
          stroke="currentColor"
          strokeOpacity="0.4"
        />
        <rect x="2" y="2" width="15" height="8" rx="1.8" fill="currentColor" />
        <path
          d="M23 4v4c.8-.3 1.3-1.1 1.3-2S23.8 4.3 23 4Z"
          fill="currentColor"
          fillOpacity="0.45"
        />
      </svg>
    </span>
  );
}

function RoundButton({ children }: { children: React.ReactNode }) {
  return (
    <span className="grid size-[44px] place-items-center rounded-full bg-[rgb(20_22_26/0.55)] text-white">
      {children}
    </span>
  );
}

export async function PhoneLockScreen({
  wallpapers,
  active,
  notification,
  date,
  time,
}: {
  wallpapers: Wallpaper[];
  active: string;
  notification: LockNotification;
  date: string;
  time: string;
}) {
  const locale = await getLanguage();
  const de = locale === "de";
  return (
    <div
      aria-hidden
      className="relative h-[616px] w-[300px] select-none"
      style={SYS}
    >
      {/* Side buttons (behind the frame, peeking out) */}
      <span className="phone-metal absolute top-[108px] -left-[2.5px] h-[26px] w-[4px] rounded-l-[2px]" />
      <span className="phone-metal absolute top-[152px] -left-[2.5px] h-[48px] w-[4px] rounded-l-[2px]" />
      <span className="phone-metal absolute top-[210px] -left-[2.5px] h-[48px] w-[4px] rounded-l-[2px]" />
      <span className="phone-metal absolute top-[176px] -right-[2.5px] h-[76px] w-[4px] rounded-r-[2px]" />

      {/* Titanium frame */}
      <div className="phone-metal absolute inset-0 rounded-[54px] p-[3px] shadow-[0_60px_100px_-30px_rgb(0_0_0/0.85),0_30px_60px_-30px_rgb(0_0_0/0.9)]">
        {/* Black bezel */}
        <div className="size-full rounded-[51px] bg-black p-[9px] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.07)]">
          {/* Screen */}
          <div className="relative size-full overflow-hidden rounded-[42px] bg-black text-white">
            {wallpapers.map((w) => (
              <div
                key={w.key}
                className={cn(
                  "absolute inset-0 transition-opacity duration-700 ease-out",
                  w.key === active ? "opacity-100" : "opacity-0",
                )}
                style={{ background: w.background }}
              />
            ))}
            {/* Soft vignette so white text always reads */}
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/0.28),transparent_32%,transparent_60%,rgb(0_0_0/0.35))]" />

            {/* Status bar + island */}
            <div className="absolute inset-x-0 top-0 flex h-[44px] items-center justify-between px-[22px] pt-[2px]">
              <span className="text-[14px] font-semibold tracking-[-0.01em]">
                &nbsp;
              </span>
              <StatusIcons />
            </div>
            <div className="absolute top-[11px] left-1/2 h-[29px] w-[86px] -translate-x-1/2 rounded-full bg-black">
              <span className="absolute top-1/2 right-[11px] size-[10px] -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_35%_35%,#2a3550,#0b0f1a_60%)] shadow-[inset_0_0_0_1.5px_#11141b]" />
            </div>

            {/* Lock, date, clock */}
            <div className="absolute inset-x-0 top-[54px] flex flex-col items-center">
              <svg
                width="13"
                height="17"
                viewBox="0 0 13 17"
                fill="currentColor"
                className="text-white/90"
              >
                <path d="M3 7V4.8a3.5 3.5 0 0 1 7 0V7h.6c1.2 0 2 .8 2 2v5.6c0 1.2-.8 2-2 2H2.4c-1.2 0-2-.8-2-2V9c0-1.2.8-2 2-2H3Zm1.6 0h3.8V4.8a1.9 1.9 0 0 0-3.8 0V7Z" />
              </svg>
              <p className="mt-[9px] text-[16.5px] font-semibold tracking-[-0.01em] text-white/85">
                {date}
              </p>
              <p
                className="-mt-[2px] text-[86px] leading-[1] font-semibold tracking-[-0.035em] text-white/95"
                style={{
                  fontFamily:
                    '"SF Pro Display", "SF Pro Rounded", -apple-system, BlinkMacSystemFont, var(--font-geist-sans), system-ui, sans-serif',
                }}
              >
                {time}
              </p>
            </div>

            {/* Notification stack, bottom like a real lock screen */}
            <div className="absolute inset-x-[10px] bottom-[96px]">
              <div key={notification.key} className="notif-in relative">
                <span className="absolute inset-x-[20px] top-full h-[13px] rounded-b-[14px] bg-[rgb(50_52_58/0.55)]" />
                <span className="absolute inset-x-[10px] top-full h-[7px] rounded-b-[16px] bg-[rgb(50_52_58/0.75)]" />
                <div className="relative flex gap-[10px] rounded-[20px] bg-[rgb(46_48_54/0.86)] px-[12px] py-[11px] shadow-[inset_0_0_0_0.5px_rgb(255_255_255/0.08)]">
                  <span className="grid size-[38px] shrink-0 place-items-center rounded-[9px] bg-[linear-gradient(160deg,#1a1f24,#0b0d10)] shadow-[inset_0_0_0_0.5px_rgb(255_255_255/0.12)]">
                    <LogoMark className="size-[26px]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-baseline justify-between gap-2 text-[14px] leading-[1.25]">
                      <span className="truncate font-semibold">
                        {notification.title}
                      </span>
                      <span className="shrink-0 text-[12.5px] text-white/55">
                        {de ? "jetzt" : "now"}
                      </span>
                    </p>
                    <p className="mt-[1px] text-[14px] leading-[1.28] text-white/95">
                      {notification.body}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Flashlight + camera */}
            <div className="absolute inset-x-[34px] bottom-[34px] flex justify-between">
              <RoundButton>
                <svg
                  width="14"
                  height="22"
                  viewBox="0 0 14 22"
                  fill="currentColor"
                >
                  <path d="M1 1.8C1 1.3 1.4 1 1.9 1h10.2c.5 0 .9.3.9.8v2.4c0 .5-.2 1-.5 1.4L10.4 8v11.5c0 .8-.7 1.5-1.5 1.5H5.1c-.8 0-1.5-.7-1.5-1.5V8L1.5 5.6C1.2 5.2 1 4.7 1 4.2V1.8Zm6 9.2a1 1 0 0 0-1 1v2a1 1 0 0 0 2 0v-2a1 1 0 0 0-1-1Z" />
                </svg>
              </RoundButton>
              <RoundButton>
                <svg
                  width="22"
                  height="17"
                  viewBox="0 0 22 17"
                  fill="currentColor"
                >
                  <path d="M7.6 1.2C7.9.5 8.6 0 9.4 0h3.2c.8 0 1.5.5 1.8 1.2l.6 1.3h3.5C20.3 2.5 22 4.2 22 6.3v6.9c0 2.1-1.7 3.8-3.5 3.8h-15C1.7 17 0 15.3 0 13.2V6.3c0-2.1 1.7-3.8 3.5-3.8H7l.6-1.3ZM11 14a4.6 4.6 0 1 0 0-9.2 4.6 4.6 0 0 0 0 9.2Zm0-1.8a2.8 2.8 0 1 1 0-5.6 2.8 2.8 0 0 1 0 5.6Z" />
                </svg>
              </RoundButton>
            </div>

            {/* Home indicator */}
            <span className="absolute bottom-[8px] left-1/2 h-[5px] w-[108px] -translate-x-1/2 rounded-full bg-white" />

            {/* Glass: faint reflection across the display */}
            <div className="pointer-events-none absolute inset-0 rounded-[42px] bg-[linear-gradient(115deg,rgb(255_255_255/0.07)_0%,rgb(255_255_255/0.02)_28%,transparent_45%)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
