import { useLayoutEffect } from "react";

// Removes the boot spinner before the first paint. Rendered outside the
// ErrorBoundary so it runs even if the app throws.
export default function Ready() {
  useLayoutEffect(() => {
    delete document.documentElement.dataset.loading;
  }, []);
  return null;
}
