"use client";

export function ManageCookiesButton() {
  return (
    <button
      type="button"
      onClick={() =>
        window.dispatchEvent(new CustomEvent("mks:open-cookie-preferences"))
      }
      className="mt-6 inline-flex min-h-11 items-center border border-text px-5 text-sm font-medium text-text transition-colors hover:bg-text hover:text-white"
    >
      Manage Cookie Preferences
    </button>
  );
}
