<script lang="ts">
	import { fromAction } from 'svelte/attachments';
	import type { Snippet } from 'svelte';
	import { GripVertical } from '@lucide/svelte';
	import {
		dragHandle,
		dragHandleZone,
		type DndEvent,
		type Options as DndOptions
	} from 'svelte-dnd-action';
	import type { AdminSortItem } from '#lib/admin/reorder.js';

	type Props = {
		items: AdminSortItem[];
		label: string;
		zoneType: string;
		disabled?: boolean;
		emptyLabel?: string;
		onConsider: (event: CustomEvent<DndEvent<AdminSortItem>>) => void;
		onFinalize: (event: CustomEvent<DndEvent<AdminSortItem>>) => void;
		row: Snippet<[AdminSortItem]>;
	};

	let {
		items,
		label,
		zoneType,
		disabled = false,
		emptyLabel = 'Drop items here',
		onConsider,
		onFinalize,
		row
	}: Props = $props();

	let zoneOptions = $derived<DndOptions<AdminSortItem>>({
		items,
		type: zoneType,
		flipDurationMs: 0,
		dragDisabled: disabled,
		dropTargetClasses: ['admin-sort-drop-target'],
		dropTargetStyle: {},
		delayTouchStart: true,
		useCursorForDetection: true
	});

	function dndEventListeners(node: HTMLElement) {
		const handleConsider = (event: Event) =>
			onConsider(event as CustomEvent<DndEvent<AdminSortItem>>);
		const handleFinalize = (event: Event) =>
			onFinalize(event as CustomEvent<DndEvent<AdminSortItem>>);

		node.addEventListener('consider', handleConsider);
		node.addEventListener('finalize', handleFinalize);

		return () => {
			node.removeEventListener('consider', handleConsider);
			node.removeEventListener('finalize', handleFinalize);
		};
	}
</script>

<div class="relative">
	<ol
		class={[
			'list-none rounded-lg border p-1.5',
			items.length === 0 ? 'min-h-14 border-dashed' : 'bg-card'
		]}
		aria-label={label}
		data-sort-zone={zoneType}
		{@attach fromAction(dragHandleZone, () => zoneOptions)}
		{@attach dndEventListeners}
	>
		{#each items as item (item.id)}
			<li
				class={[
					'relative flex items-center gap-1 rounded-md bg-card py-1.5 pr-1.5 pl-12',
					item.hidden && !item.isDndShadowItem && 'opacity-50',
					item.isDndShadowItem
						? 'bg-selected outline-1 -outline-offset-1 outline-ring outline-dashed'
						: 'hover:bg-muted [&_:is(a,button)]:hover:bg-accent'
				]}
				aria-label={item.label}
				data-sort-item={item.rowId}
				data-sort-shadow={item.isDndShadowItem || undefined}
			>
				<div
					class={[
						'admin-sort-handle absolute inset-y-0 left-0 flex w-12 touch-none items-center justify-center text-muted-foreground -outline-offset-2 hover:text-foreground focus-visible:z-10',
						disabled && 'pointer-events-none opacity-40'
					]}
					aria-label={`Reorder ${item.label}`}
					aria-disabled={disabled}
					{@attach fromAction(dragHandle)}
				>
					<GripVertical class="size-4.5" aria-hidden="true" />
				</div>
				{@render row(item)}
			</li>
		{/each}
	</ol>

	{#if items.length === 0}
		<div
			class="pointer-events-none absolute inset-0 flex items-center justify-center px-4 text-sm text-muted-foreground"
			aria-hidden="true"
		>
			{emptyLabel}
		</div>
	{/if}
</div>

<style>
	:global(.admin-sort-drop-target) {
		background: var(--muted);
	}

	/* The library copies the dashed outline of the drop position to the dragged row and focuses it. */
	:global(#dnd-action-dragged-el) {
		border: 1px solid var(--ring) !important;
		outline: none;
	}
</style>
