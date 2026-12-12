import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost";

const styles: Record<Variant, string> = {
  primary: "bg-sg-button text-sg-text hover:brightness-110",
  secondary: "bg-sg-button-dim text-sg-text hover:brightness-125",
  ghost: "bg-transparent text-sg-link hover:bg-white/5",
};

export function PillButton({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={`rounded-full px-8 py-4 text-base font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${styles[variant]} ${className}`}
      {...props}
    />
  );
}