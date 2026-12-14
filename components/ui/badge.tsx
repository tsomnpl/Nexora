import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const badgeVariants = cva(
  "group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-[4px] border px-2 py-0.5 text-[11px] font-medium tracking-[0.02em] whitespace-nowrap transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default:
          "border-[#082B59]/20 bg-[#082B59] text-white [a]:hover:bg-[#164E8A]",
        secondary:
          "border-[#D8E0EA] bg-[#F3F6FA] text-[#082B59] [a]:hover:bg-[#E7EEF6]",
        destructive:
          "border-red-200 bg-red-50 text-red-700 [a]:hover:bg-red-100",
        outline:
          "border-[#CBD5E1] bg-white text-slate-700 [a]:hover:bg-[#F3F6FA]",
        ghost:
          "border-transparent bg-transparent text-slate-600 hover:bg-[#F3F6FA]",
        link: "border-transparent text-[#082B59] underline-offset-4 hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

export { Badge, badgeVariants }
