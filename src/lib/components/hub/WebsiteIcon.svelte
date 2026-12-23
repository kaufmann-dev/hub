<script lang="ts">
	import { ExternalLink } from '@lucide/svelte';

	let { lightSrc, darkSrc }: { lightSrc: string; darkSrc: string } = $props();
	let failed = $state.raw<string[]>([]);

	function markFailed(event: Event) {
		const failedSrc = (event.currentTarget as HTMLImageElement).getAttribute('src');
		if (failedSrc && !failed.includes(failedSrc)) failed = [...failed, failedSrc];
	}
</script>

{#if failed.includes(lightSrc)}
	<ExternalLink class="size-5 shrink-0 text-muted-foreground dark:hidden" />
{:else}
	<img
		src={lightSrc}
		alt=""
		class="size-5 shrink-0 rounded dark:hidden"
		loading="lazy"
		onerror={markFailed}
	/>
{/if}

{#if failed.includes(darkSrc)}
	<ExternalLink class="hidden size-5 shrink-0 text-muted-foreground dark:block" />
{:else}
	<img
		src={darkSrc}
		alt=""
		class="hidden size-5 shrink-0 rounded dark:block"
		loading="lazy"
		onerror={markFailed}
	/>
{/if}
