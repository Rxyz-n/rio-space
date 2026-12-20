import { FloatingBar } from "./floating-bar";
import { IconButton } from "./icon-button";

interface Props {
  text: string;
  onClose: () => void;
}

/** An error, read out right away by screen readers. Sits above the toolbar, since it stays and would cover it. */
export const Toast = ({ text, onClose }: Props) => (
  <FloatingBar
    role="alert"
    class="rise-in bottom-18 flex items-center gap-2 py-1.5 pr-1.5 pl-3.5"
  >
    {text}
    <IconButton icon="close" label="Close message" onClick={onClose} />
  </FloatingBar>
);
