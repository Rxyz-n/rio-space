import { Message } from "@/components/shared/message";

/** In a Group with no widgets, in edit mode: what it is for. */
export const EmptyGroup = () => (
  <div class="absolute inset-[var(--pt)_var(--pr)_var(--pb)_var(--pl)] flex flex-col items-center justify-center text-center [--ax:center] [container-type:size]">
    <Message icon="group" title="Drag widgets here" />
  </div>
);
