import { SmartLink } from "@/components/ui/lib/link";
import { routes } from "@/config/site";

/*
 * Floating « Mon compte » button: a round button fixed in the bottom-left corner, on every page
 * and every screen size (client request, same pattern as a cookie-settings button).
 */
export function AccountFab() {
  return (
    <SmartLink href={routes.account} className="ap-fab" aria-label="Mon compte">
      <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden focusable="false">
        <path fill="currentColor" d="M12 2.5a4.75 4.75 0 1 1 0 9.5 4.75 4.75 0 0 1 0-9.5Zm0 11.25c4.7 0 8.5 2.6 8.5 6.1 0 .9-.7 1.65-1.6 1.65H5.1c-.9 0-1.6-.75-1.6-1.65 0-3.5 3.8-6.1 8.5-6.1Z" />
      </svg>
      <span className="ap-fab__tip" aria-hidden>Mon compte</span>
    </SmartLink>
  );
}
