import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-sans text-[15px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        primary:
          "bg-accent text-paper hover:bg-accent-deep active:bg-accent-deep",
        secondary:
          "border border-night-rule bg-night-2 text-paper hover:bg-night-3 active:bg-night-3",
        outline:
          "border border-night-rule bg-transparent text-night-text hover:bg-night-2 hover:text-paper",
        ghost:
          "bg-transparent text-night-text hover:bg-night-2 hover:text-paper",
        destructive:
          "bg-danger text-ink font-semibold hover:opacity-90 active:opacity-85",
      },
      size: {
        default: "h-[46px] px-5",
        sm: "h-[38px] min-h-[38px] px-4 text-[14px]",
        lg: "h-[52px] px-6 text-[16px] font-semibold",
        icon: "h-[44px] w-[44px] p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type = "button", ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : type}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
