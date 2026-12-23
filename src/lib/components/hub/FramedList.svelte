<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils.js';

	let { class: className, children, ...restProps }: HTMLAttributes<HTMLUListElement> = $props();
</script>

<!-- One frame around `li` cells, which are set apart by space instead of lines. -->
<ul
	class={cn(
		'grid grid-cols-1 gap-x-4 rounded-lg border bg-card p-1.5 text-sm sm:grid-cols-2 lg:grid-cols-3',
		'*:relative *:min-w-0 *:rounded-md',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</ul>
