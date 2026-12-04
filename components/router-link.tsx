import type { ComponentProps } from "react";
import { Link as RouterLink } from "react-router-dom";

type RouterLinkProps = ComponentProps<typeof RouterLink>;
type LinkProps = Omit<RouterLinkProps, "to"> & { href: string };

export function Link({ href, ...props }: LinkProps) {
  return <RouterLink to={href} {...props} />;
}
