import { useEffect, useRef } from "react";

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const BUTTONS = 'button[type="submit"], button.fmdb-next-btn';

/** What changes the answer without an input event: logic, paging, prefill. */
const WATCHED_ATTRIBUTES = [
  "disabled",
  "required",
  "style",
  "data-fmdb-logic-hidden",
  "data-fmdb-screen-active",
  "data-fmdb-prefilled",
];

/**
 * The controls the browser would validate (a field hidden by the logic is disabled, hence left
 * out). A group of checkboxes or radios is read on its first control, as Formidable does.
 */
const areValid = (containers: HTMLElement[]) => {
  const groups = new Set<string>();
  return containers
    .flatMap((container) =>
      Array.from(container.querySelectorAll<Control>("input, select, textarea")),
    )
    .filter((control) => {
      if (!control.willValidate) return false;
      if (control.type !== "radio" && control.type !== "checkbox") return true;
      if (!control.name) return true;
      if (groups.has(control.name)) return false;
      groups.add(control.name);
      return true;
    })
    .every((control) => control.validity.valid);
};

/** What Next waits for: the screen on display (One-at-a-time), the step on display, or the form. */
const currentPage = (form: HTMLFormElement): HTMLElement[] => {
  if (form.dataset.fmdbExperience === "oneAtATime") {
    const screen = Array.from(form.querySelectorAll<HTMLElement>("[data-fmdb-screen-active]"));
    if (screen.length > 0) return screen;
  }
  const step = Array.from(form.querySelectorAll<HTMLElement>("[data-fmdb-step]")).find(
    (candidate) => candidate.style.display !== "none",
  );
  return [step ?? form];
};

/**
 * Marks the buttons with `aria-disabled` rather than `disabled`: `disabled` belongs to Formidable's
 * own island (loading, captcha, a refused value), and writing it from here would undo its
 * decisions.
 */
const sync = (root: HTMLElement) => {
  for (const form of Array.from(root.querySelectorAll("form"))) {
    for (const button of Array.from(form.querySelectorAll<HTMLButtonElement>(BUTTONS))) {
      const waiting = !areValid(button.type === "submit" ? [form] : currentPage(form));
      if (waiting === button.hasAttribute("aria-disabled")) continue;
      if (waiting) button.setAttribute("aria-disabled", "true");
      else button.removeAttribute("aria-disabled");
    }
  }
};

export default function WaitForValidFields() {
  const anchorRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = anchorRef.current?.closest<HTMLElement>("[data-fmdbsample-wait-for-valid]");
    if (!root) return;

    const update = () => sync(root);
    // A reset restores the default values after its event
    let afterReset: ReturnType<typeof setTimeout> | undefined;
    const updateLater = () => {
      afterReset = setTimeout(update, 0);
    };

    // Capture, on an ancestor of Formidable's island: the click stops before it reaches the button.
    // Enter in a field clicks the submit button, so it is held back too.
    const holdBack = (event: Event) => {
      const button = (event.target as Element).closest(BUTTONS);
      if (!button) return;
      update();
      if (button.getAttribute("aria-disabled") !== "true") return;
      event.preventDefault();
      event.stopPropagation();
    };

    // A button that waits cannot be what reveals the errors: a field left invalid says so itself.
    // checkValidity() fires `invalid`, on which Formidable draws its own message.
    const report = (event: Event) => {
      const control = event.target as Control;
      if (!control.willValidate || ["radio", "checkbox", "file"].includes(control.type)) return;
      // A refusal by a field action (custom error) already has its message
      if (!control.validity.valid && !control.validity.customError) control.checkValidity();
    };

    update();
    root.addEventListener("input", update);
    root.addEventListener("change", update);
    root.addEventListener("reset", updateLater);
    root.addEventListener("click", holdBack, true);
    root.addEventListener("focusout", report);
    const observer = new MutationObserver(update);
    observer.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: WATCHED_ATTRIBUTES,
    });

    return () => {
      root.removeEventListener("input", update);
      root.removeEventListener("change", update);
      root.removeEventListener("reset", updateLater);
      root.removeEventListener("click", holdBack, true);
      root.removeEventListener("focusout", report);
      observer.disconnect();
      clearTimeout(afterReset);
    };
  }, []);

  return <span ref={anchorRef} hidden />;
}
