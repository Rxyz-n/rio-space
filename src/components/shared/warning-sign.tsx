interface Props {
  /** Its size and place. */
  class: string;
}

/** Beside a number or a text in the Alert color, so that it doesn't show by its color only. */
export const WarningSign = ({ class: layout }: Props) => (
  <svg
    class={layout}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M8 2l7 12H1ZM8 6.5v3.4M8 12h0" />
  </svg>
);
