<script lang="ts" module>
	import { cn, type WithElementRef } from '#lib/utils.js';
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';
	import { type VariantProps, tv } from 'tailwind-variants';

	export const buttonVariants = tv({
		base: "aria-invalid:border-destructive rounded-full border border-transparent text-sm font-medium active:not-aria-[haspopup]:translate-y-px [&_svg:not([class*='size-'])]:size-4 group/button inline-flex shrink-0 items-center justify-center whitespace-nowrap outline-none select-none disabled:pointer-events-none disabled:opacity-50 pointer-coarse:min-h-11 [&_svg]:pointer-events-none [&_svg]:shrink-0",
		variants: {
			variant: {
				default: 'bg-primary font-semibold text-primary-foreground hover:bg-primary-strong',
				soft: 'bg-primary-soft text-primary-soft-foreground hover:bg-primary-soft-strong aria-expanded:bg-primary-soft-strong',
				secondary: 'bg-secondary text-secondary-foreground hover:bg-accent aria-expanded:bg-accent',
				ghost:
					'hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground',
				destructive:
					'bg-destructive-tag text-destructive-tag-foreground hover:bg-[color-mix(in_oklab,var(--destructive-tag),var(--foreground)_8%)]',
				link: 'text-primary-ink underline-offset-4 hover:text-foreground hover:underline'
			},
			size: {
				default:
					'h-10 gap-2 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3',
				xs: "h-6 gap-1 px-2.5 text-xs has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3",
				sm: 'h-8 gap-1 px-3 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
				lg: 'h-11 gap-2 px-5 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3',
				icon: "size-10 pointer-coarse:min-w-11 [&_svg:not([class*='size-'])]:size-4.5",
				'icon-xs': "size-6 pointer-coarse:min-w-11 [&_svg:not([class*='size-'])]:size-3",
				'icon-sm': "size-8 pointer-coarse:min-w-11 [&_svg:not([class*='size-'])]:size-4.5",
				'icon-lg': "size-11 pointer-coarse:min-w-11 [&_svg:not([class*='size-'])]:size-4.5"
			}
		},
		compoundVariants: [
			{
				variant: 'ghost',
				size: ['icon', 'icon-xs', 'icon-sm', 'icon-lg'],
				class: 'text-muted-foreground'
			}
		],
		defaultVariants: {
			variant: 'default',
			size: 'default'
		}
	});

	export type ButtonVariant = VariantProps<typeof buttonVariants>['variant'];
	export type ButtonSize = VariantProps<typeof buttonVariants>['size'];

	export type ButtonProps = WithElementRef<HTMLButtonAttributes> &
		WithElementRef<HTMLAnchorAttributes> & {
			variant?: ButtonVariant;
			size?: ButtonSize;
		};
</script>

<script lang="ts">
	let {
		class: className,
		variant = 'default',
		size = 'default',
		ref = $bindable(null),
		href = undefined,
		type = 'button',
		disabled,
		children,
		...restProps
	}: ButtonProps = $props();
</script>

{#if href}
	<a
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant, size }), className)}
		href={disabled ? undefined : href}
		aria-disabled={disabled}
		role={disabled ? 'link' : undefined}
		tabindex={disabled ? -1 : undefined}
		{...restProps}
	>
		{@render children?.()}
	</a>
{:else}
	<button
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant, size }), className)}
		{type}
		{disabled}
		{...restProps}
	>
		{@render children?.()}
	</button>
{/if}
