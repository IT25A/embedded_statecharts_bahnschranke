<script lang="ts">
	import SimulationControls from '#lib/components/SimulationControls.svelte';
	import { sim } from '#lib/uppaal/simulation.svelte.ts';
</script>

<h1>Simulation debug</h1>
<SimulationControls />

{#if sim.scene}
	<h2>Scene (this is what the visualization gets)</h2>
	<pre>{JSON.stringify(sim.scene, null, 2)}</pre>
{/if}
