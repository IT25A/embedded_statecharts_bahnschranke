<script lang="ts">
	import { parseDeclarations } from '#lib/uppaal/declarations.ts';
	import { uppaal } from '#lib/uppaal/store.svelte.ts';
	import type { Template } from '#lib/uppaal/types.ts';

	let currentTemplate = $state<Template | null>(null);
	let widthDelta = $derived.by(() => {
		if (!currentTemplate || !currentTemplate.locations) return 0;
		const locations = currentTemplate.locations || [{ x: 0, y: 0 }];
		let maxX = Math.max(...locations.map((loc) => loc.x));
		const MaxXNails = Math.max(
			...(currentTemplate.transitions ?? []).flatMap((t) => (t.nails ?? []).map((n) => n.x))
		);
		if (MaxXNails > maxX) {
			maxX = MaxXNails;
		}
		let minX = Math.min(...locations.map((loc) => loc.x));
		const minXNails = Math.min(
			...(currentTemplate.transitions ?? []).flatMap((t) => (t.nails ?? []).map((n) => n.x))
		);
		if (minXNails < minX) {
			minX = minXNails;
		}
		return maxX - minX;
	});
	let heightDelta = $derived.by(() => {
		if (!currentTemplate || !currentTemplate.locations) return 0;
		const locations = currentTemplate.locations || [{ x: 0, y: 0 }];
		let maxY = Math.max(...locations.map((loc) => loc.y));
		const MaxYNails = Math.max(
			...(currentTemplate.transitions ?? []).flatMap((t) => (t.nails ?? []).map((n) => n.y))
		);
		if (MaxYNails > maxY) {
			maxY = MaxYNails;
		}
		let minY = Math.min(...locations.map((loc) => loc.y));
		const minYNails = Math.min(
			...(currentTemplate.transitions ?? []).flatMap((t) => (t.nails ?? []).map((n) => n.y))
		);
		if (minYNails < minY) {
			minY = minYNails;
		}
		return maxY - minY;
	});
	let centerX = $derived.by(() => {
		if (!currentTemplate || !currentTemplate.locations) return 0;
		const locations = currentTemplate.locations || [{ x: 0, y: 0 }];
		const minX = Math.min(...locations.map((loc) => loc.x));
		const minXNails = Math.min(
			...(currentTemplate.transitions ?? []).flatMap((t) => (t.nails ?? []).map((n) => n.x))
		);
		return Math.min(minX, minXNails);
	});
	let centerY = $derived.by(() => {
		if (!currentTemplate || !currentTemplate.locations) return 0;
		const locations = currentTemplate.locations || [{ x: 0, y: 0 }];
		const minY = Math.min(...locations.map((loc) => loc.y));
		const minYNails = Math.min(
			...(currentTemplate.transitions ?? []).flatMap((t) => (t.nails ?? []).map((n) => n.y))
		);
		return Math.min(minY, minYNails);
	});
	const NODE_RADIUS = 10; // half of .location's --size (20px)

	type Pt = { x: number; y: number };

	let locById = $derived(new Map((currentTemplate?.locations ?? []).map((l) => [l.id, l])));

	function transitionPath(transition: Template['transitions'][number]): string | null {
		const s = locById.get(transition.sourceId);
		const t = locById.get(transition.targetId);
		if (!s || !t) return null;

		const start: Pt = { x: s.x, y: s.y };
		const end: Pt = { x: t.x, y: t.y };
		const nails: Pt[] = (transition.nails ?? []).map((n) => ({ x: n.x, y: n.y }));

		// self-loop without nails: small loop above the node
		if (s === t && nails.length === 0) {
			const { x, y } = start;
			return `M ${x - 6} ${y - NODE_RADIUS} C ${x - 40} ${y - 60}, ${x + 40} ${y - 60}, ${x + 6} ${y - NODE_RADIUS}`;
		}

		// move `from` toward `to` by r, so the line starts/stops at the circle's edge
		const trim = (from: Pt, to: Pt, r: number): Pt => {
			const dx = to.x - from.x;
			const dy = to.y - from.y;
			const len = Math.hypot(dx, dy) || 1;
			return { x: from.x + (dx / len) * r, y: from.y + (dy / len) * r };
		};

		const p0 = trim(start, nails[0] ?? end, NODE_RADIUS);
		const pN = trim(end, nails[nails.length - 1] ?? start, NODE_RADIUS);

		return 'M ' + [p0, ...nails, pN].map((p) => `${p.x} ${p.y}`).join(' L ');
	}

	import { compileModel } from '#lib/uppaal/compile.ts';
	import { initialState, enabledSteps, canDelay } from '#lib/uppaal/simulator.ts';

	const compiled = compileModel(uppaal.model!);
	const s = initialState(compiled);
	const steps = enabledSteps(compiled, s);
	console.log(JSON.stringify([steps, canDelay(compiled, s, steps)], null, 2));
</script>

{#if !uppaal.model}
	<p role="alert">No model loaded.</p>
{:else}
	<h1>Templates</h1>
	<ul class="templateOptions">
		{#each uppaal.model.templates as template}
			<li>
				<button onclick={() => (currentTemplate = template)}>{template.name}</button>
			</li>
		{/each}
	</ul>

	<div id="templateContainer">
		{#if currentTemplate}
			<h2 class="templateCaption">{currentTemplate.name}</h2>
			<div class="templateBorder">
				<div
					class="template"
					style:--width="{widthDelta}px"
					style:--height="{heightDelta}px"
					style:--translateX="{centerX * -1}px"
					style:--translateY="{centerY * -1}px"
				>
					{#each currentTemplate.locations as location}
						<div class="location" style="left: {location.x}px; top: {location.y}px;">
							<h3>{location.name}</h3>
							{#if location.kind === 'committed'}
								<p>[Committed]</p>
							{:else if location.kind === 'urgent'}
								<p>[Urgent]</p>
							{:else}
								<p style="opacity: 0.5;">[Normal]</p>
							{/if}
						</div>
					{/each}
					<svg
						overflow="visible"
						style="position: absolute; top: 0; left: 0; width: 1px; height: 1px; opacity: 0.5; pointer-events: none;"
					>
						<defs>
							<marker
								id="arrow"
								viewBox="0 0 10 10"
								refX="10"
								refY="5"
								markerWidth="8"
								markerHeight="8"
								markerUnits="userSpaceOnUse"
								orient="auto"
							>
								<path d="M 0 0 L 10 5 L 0 10 z" fill="white" />
							</marker>
						</defs>

						{#each currentTemplate.transitions as transition}
							{@const d = transitionPath(transition)}
							{#if d}
								<path
									{d}
									fill="none"
									stroke="white"
									stroke-width="2"
									stroke-linejoin="round"
									marker-end="url(#arrow)"
								/>
							{/if}
						{/each}
					</svg>
				</div>
			</div>
		{/if}
	</div>
{/if}

<style>
	#templateContainer {
		display: flex;
		flex-direction: column;
		align-items: center;
	}
	.templateOptions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-bottom: 20px;
		list-style: none;
		background-color: #2c2f36;
		padding: 10px;
	}
	.templateOptions li button {
		margin: 0;
		color: white;
		border: none;
		background: none;
		cursor: pointer;
	}
	.templateOptions li button:hover {
		text-decoration: underline;
		font-weight: bold;
	}
	.templateBorder {
		padding: 100px;
		border: 1px solid #ccc;
	}
	.template {
		position: relative;
		width: var(--width);
		height: var(--height);
		translate: var(--translateX) var(--translateY);
	}
	.location {
		--size: 20px;
		/* translate: calc(var(--padding) / 2) calc(var(--padding) / 2); */
		translate: calc(var(--size) / -2) calc(var(--size) / -2);
		position: absolute;
		border: 1px solid #8b8b8b;
		background: rgb(44, 88, 138);
		width: var(--size);
		height: var(--size);
		display: flex;
		justify-content: center;
		align-items: center;
		flex-direction: column;
		border-radius: 50%;
		z-index: 100;
	}
	p[role='alert'] {
		color: red;
		font-weight: bold;
	}
	.templateCaption {
		font-weight: bold;
		font-size: 3rem;
		text-align: center;
	}
</style>
