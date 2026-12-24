import {
  forwardRef,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/* 16px en movil: con menos, iOS hace zoom al enfocar el campo. */
const base =
  "w-full rounded-md border border-input bg-card px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-destructive sm:text-sm";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Icono decorativo al inicio del campo. */
  icono?: LucideIcon;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", icono: Icono, ...props }, ref) => {
    const campo = (
      <input
        ref={ref}
        type={type}
        className={cn(base, "h-11 sm:h-10", Icono && "pl-10", className)}
        {...props}
      />
    );
    return Icono ? (
      <span className="relative block">
        <Icono
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        {campo}
      </span>
    ) : (
      campo
    );
  },
);
Input.displayName = "Input";

export const Selector = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <span className="relative block">
    <select
      ref={ref}
      className={cn(base, "h-11 appearance-none truncate pr-9 sm:h-10", className)}
      {...props}
    >
      {children}
    </select>
    <ChevronDown
      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
      aria-hidden
    />
  </span>
));
Selector.displayName = "Selector";

export const AreaTexto = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, rows = 3, ...props }, ref) => (
  <textarea
    ref={ref}
    rows={rows}
    className={cn(base, "resize-y py-2.5", className)}
    {...props}
  />
));
AreaTexto.displayName = "AreaTexto";
