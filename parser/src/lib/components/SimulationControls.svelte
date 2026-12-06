<script lang="ts">
	import { sim } from '#lib/uppaal/simulation.svelte.ts';
</script>

{#if sim.error}
	<p role="alert" class="error">Simulation error: {sim.error}</p>
{:else if !sim.compiled}
	<p role="alert" class="error">No model loaded. Load an XML file first.</p>
{:else}
	<div class="row">
		<button onclick={() => (sim.playing ? sim.pause() : sim.play())}>
			{sim.playing ? 'Pause' : 'Play'}
		</button>
		<label>
			Speed
			<select value={sim.speed} onchange={(e) => sim.setSpeed(Number(e.currentTarget.value))}>
				{#each [1, 2, 5, 10, 20] as s}
					<option value={s}>{s}x</option>
				{/each}
			</select>
		</label>
		<button onclick={() => sim.tick()} disabled={sim.playing || !sim.canTick}>+1 s</button>
		<button onclick={() => sim.reset()}>Reset</button>
		<span class="time">t = {sim.time} s</span>
	</div>

	<div class="row">
		{#each sim.events as ev}
			<button
				onclick={() => sim.trigger(ev.id)}
				disabled={!ev.step}
				title={ev.step ? '' : 'Not possible right now'}
			>
				{ev.label}
			</button>
		{/each}
		<label><input type="checkbox" bind:checked={sim.randomEvents} /> Random traffic</label>
	</div>

	{#if sim.deadlock}
		<p class="error">Deadlock: nothing can happen anymore.</p>
	{/if}

	<ul class="log">
		{#each sim.log.slice(-8).reverse() as entry}
			<li><span class="when">{entry.time} s</span> {entry.text}</li>
		{/each}
	</ul>
{/if}

<style>
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px;
		margin-bottom: 10px;
	}
	.time {
		min-width: 7ch;
	}
	.log {
		list-style: none;
		padding: 0;
		margin: 0;
		opacity: 0.85;
	}
	.when {
		display: inline-block;
		min-width: 5ch;
		opacity: 0.6;
	}
	.error {
		color: red;
		font-weight: bold;
	}
</style>
