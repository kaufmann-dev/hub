<script lang="ts">
	import type { Snippet } from 'svelte';
	import { ArrowLeft } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.js';

	let {
		title,
		backHref,
		details,
		children
	}: { title: string; backHref?: string; details?: Snippet; children: Snippet } = $props();
</script>

<!-- A form in a panel. Its title is the page title if the panel leads back to a list. -->
<section class="rounded-lg border bg-card text-sm text-card-foreground">
	<header class={['flex items-center gap-2 border-b py-3 pr-4', backHref ? 'pl-2' : 'pl-4']}>
		{#if backHref}
			<Button variant="ghost" size="icon" href={backHref} aria-label="Back"><ArrowLeft /></Button>
		{/if}
		<div class="min-w-0">
			<svelte:element this={backHref ? 'h1' : 'h2'} class="truncate text-base font-semibold">
				{title}
			</svelte:element>
			{#if details}
				<div class="text-xs text-muted-foreground">{@render details()}</div>
			{/if}
		</div>
	</header>
	{@render children()}
</section>
