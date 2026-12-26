"use client";

import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";

const buttonVariants = cva("button", {
  variants: {
    variant: {
      primary: "primary",
      outline: "outlineBtn",
      danger: "danger",
      ghost: "ghost",
    },
  },
  defaultVariants: {
    variant: "primary",
  },
});

export function Button({ variant, asChild = false, className = "", ...props }) {
  const Comp = asChild ? Slot : "button";
  const classes = `${buttonVariants({ variant })} ${className}`.trim();
  return <Comp className={classes} {...props} />;
}

export function Btn(props) {
  return <Button variant="outline" type={props.asChild ? undefined : "button"} {...props} />;
}
