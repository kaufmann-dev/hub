<script lang="ts" module>
	export type ProjectVisibility = 'private' | 'public';
	export type ProjectStatus = 'archived' | 'dependabot-on' | 'dependabot-off';
</script>

<script lang="ts">
	import type { Component } from 'svelte';
	import { Archive, Globe, Lock, ShieldCheck, ShieldOff } from '@lucide/svelte';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils.js';

	let {
		visibility = $bindable([]),
		status = $bindable([]),
		class: className
	}: {
		visibility?: ProjectVisibility[];
		status?: ProjectStatus[];
		class?: string;
	} = $props();

	type FilterItem<T extends string> = {
		value: T;
		label: string;
		icon: Component<{ class?: string }>;
	};

	const visibilityItems: FilterItem<ProjectVisibility>[] = [
		{
			value: 'private',
			label: 'Private',
			icon: Lock
		},
		{
			value: 'public',
			label: 'Public',
			icon: Globe
		}
	];

	const statusItems: FilterItem<ProjectStatus>[] = [
		{
			value: 'archived',
			label: 'Archived',
			icon: Archive
		},
		{
			value: 'dependabot-on',
			label: 'Dependabot alerts enabled',
			icon: ShieldCheck
		},
		{
			value: 'dependabot-off',
			label: 'Dependabot alerts disabled',
			icon: ShieldOff
		}
	];
</script>

{#snippet filterItem(item: FilterItem<string>)}
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<ToggleGroup.Item
					{...props}
					value={item.value}
					aria-label={item.label}
					class="text-muted-foreground"
				>
					<item.icon />
				</ToggleGroup.Item>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content sideOffset={4}>{item.label}</Tooltip.Content>
	</Tooltip.Root>
{/snippet}

<div class={cn('flex shrink-0 items-center gap-2', className)}>
	<ToggleGroup.Root
		type="multiple"
		spacing={1}
		size="sm"
		bind:value={visibility}
		aria-label="Filter by visibility"
	>
		{#each visibilityItems as item (item.value)}
			{@render filterItem(item)}
		{/each}
	</ToggleGroup.Root>
	<ToggleGroup.Root
		type="multiple"
		spacing={1}
		size="sm"
		bind:value={status}
		aria-label="Filter by status"
	>
		{#each statusItems as item (item.value)}
			{@render filterItem(item)}
		{/each}
	</ToggleGroup.Root>
</div>
