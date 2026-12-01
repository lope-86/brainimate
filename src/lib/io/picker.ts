// Native desktop pickers keep their filters. Legacy project picking deliberately has
// no accept attribute: WebKit's Files type mapping may disable custom extensions.
let cancelPending: (() => void) | null = null;

export function pickProjectFile(): Promise<File> {
  // Older browsers may omit the cancel event; another explicit Open always recovers.
  cancelPending?.();
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = false;
    input.hidden = true;
    let settled = false;
    const clean = () => {
      input.removeEventListener('change', changed);
      input.removeEventListener('cancel', cancel);
      input.remove();
      if (cancelPending === cancel) cancelPending = null;
    };
    const cancel = () => {
      if (settled) return;
      settled = true;
      clean();
      reject(new DOMException('No project file selected', 'AbortError'));
    };
    const changed = () => {
      const file = input.files?.[0];
      if (!file) { cancel(); return; }
      if (settled) return;
      settled = true;
      clean();
      resolve(file);
    };
    input.addEventListener('change', changed);
    input.addEventListener('cancel', cancel);
    document.body.append(input);
    cancelPending = cancel;
    try {
      // Synchronous inside the original Open gesture, including Safari.
      input.click();
    } catch (error) {
      settled = true;
      clean();
      reject(error);
    }
  });
}
