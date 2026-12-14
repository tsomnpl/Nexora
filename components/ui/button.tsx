import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-[6px] border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-colors outline-none select-none focus-visible:border-[#082B59] focus-visible:ring-2 focus-visible:ring-[#00C6D7]/40 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-[#082B59] text-white hover:bg-[#164E8A]",
        outline:
          "border-[#CBD5E1] bg-white text-[#082B59] hover:border-[#082B59] hover:bg-[#F3F6FA] aria-expanded:bg-[#F3F6FA]",
        secondary:
          "border-[#D8E0EA] bg-[#F3F6FA] text-[#082B59] hover:bg-[#E7EEF6] aria-expanded:bg-[#E7EEF6]",
        ghost:
          "text-slate-700 hover:bg-[#F3F6FA] hover:text-[#082B59] aria-expanded:bg-[#F3F6FA]",
        destructive:
          "border-red-200 bg-red-50 text-red-700 hover:bg-red-100 focus-visible:border-red-400 focus-visible:ring-red-200",
        link: "text-[#082B59] underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-9 gap-1.5 px-3.5 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        xs: "h-6 gap-1 rounded-[5px] px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-[5px] px-3 text-xs [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-10 gap-2 rounded-[6px] px-5 text-sm font-semibold",
        icon: "size-9 rounded-[6px]",
        "icon-xs": "size-6 rounded-[5px] [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8 rounded-[5px]",
        "icon-lg": "size-10 rounded-[6px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
