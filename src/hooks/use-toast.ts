import { useState } from "preact/hooks";

/** One short error message, which stays until the user closes it. */
export function useToast() {
  const [toast, setToast] = useState("");
  return { toast, showError: setToast, closeToast: () => setToast("") };
}
