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
<section class="rounded-xl bg-card text-sm text-card-foreground">
	<header class={['flex items-center gap-2 pt-4 pr-6 pb-2', backHref ? 'pl-3' : 'pl-6']}>
		{#if backHref}
			<Button variant="ghost" size="icon" href={backHref} aria-label="Back"><ArrowLeft /></Button>
		{/if}
		<div class="min-w-0">
			<svelte:element
				this={backHref ? 'h1' : 'h2'}
				class="truncate text-lg leading-6 font-semibold"
			>
				{title}
			</svelte:element>
			{#if details}
				<div class="text-xs text-muted-foreground">{@render details()}</div>
			{/if}
		</div>
	</header>
	{@render children()}
</section>
