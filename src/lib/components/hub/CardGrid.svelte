<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';

	let { children, ...restProps }: HTMLAttributes<HTMLUListElement> = $props();
</script>

<!-- Every `li` is a card of its own. All sections use the same columns, so that their edges line up. -->
<ul
	class="grid grid-cols-1 gap-3 text-sm *:relative *:min-w-0 *:rounded-lg *:border *:bg-card *:text-card-foreground sm:grid-cols-2 lg:grid-cols-3"
	{...restProps}
>
	{@render children?.()}
</ul>
