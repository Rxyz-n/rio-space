import type { Ref } from "preact";

import { Button } from "./button";
import type { IconName } from "./icon";
import { Icon } from "./icon";

interface Props {
  ref?: Ref<HTMLButtonElement>;
  icon: IconName;
  label: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export const IconButton = ({ icon, label, ...rest }: Props) => (
  <Button {...rest} variant="ghost" size="icon" label={label} title={label}>
    <Icon name={icon} />
  </Button>
);
