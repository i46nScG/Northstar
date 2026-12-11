import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "../../lib/utils";

const buttonVariants = cva(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-150 outline-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4",
    {
        variants: {
            variant: {
                default: "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 motion-safe:active:scale-[0.98]",
                secondary: "border border-border bg-card text-card-foreground hover:bg-muted",
                ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
                destructive: "bg-destructive text-white hover:bg-destructive/90 motion-safe:active:scale-[0.98]",
            },
            size: {
                default: "h-10 px-4",
                sm: "h-8 rounded-md px-3",
                lg: "h-11 rounded-lg px-6",
                icon: "size-10",
            },
        },
        defaultVariants: {
            variant: "default",
            size: "default",
        },
    },
);

const Button = React.forwardRef(
    ({ className, variant, size, asChild = false, ...props }, ref) => {
        const Comp = asChild ? Slot : "button";
        return (
            <Comp
                ref={ref}
                className={cn(buttonVariants({ variant, size, className }))}
                {...props}
            />
        );
    },
);
Button.displayName = "Button";

export { Button, buttonVariants };
