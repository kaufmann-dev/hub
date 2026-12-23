<script lang="ts">
	import { ExternalLink } from '@lucide/svelte';
	import { logoColors } from '#lib/logo-colors.js';

	let { lightSrc, darkSrc }: { lightSrc: string; darkSrc: string } = $props();
	let failed = $state.raw<string[]>([]);
	let colors = $state.raw<Record<string, string | null>>({});
</script>

<!-- The icon on the colored end of its card. Each theme has its own, because the icons can differ. -->
{#snippet end(src: string, visibility: string)}
	<span
		class={[
			'min-h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[oklch(from_var(--primary)_var(--logo-lightness)_calc(c*0.04)_h)] group-hover:[--logo-lightness:var(--logo-lightness-hover)]',
			visibility
		]}
		style:background-image={colors[src]}
	>
		{#if failed.includes(src)}
			<ExternalLink class="size-5 text-muted-foreground" />
		{:else}
			<img
				{src}
				alt=""
				class="size-5 rounded"
				loading="lazy"
				onload={(event) => {
					colors = { ...colors, [src]: logoColors(event.currentTarget as HTMLImageElement) };
				}}
				onerror={() => (failed = [...failed, src])}
			/>
		{/if}
	</span>
{/snippet}

{@render end(lightSrc, 'flex dark:hidden')}
{@render end(darkSrc, 'hidden dark:flex')}
