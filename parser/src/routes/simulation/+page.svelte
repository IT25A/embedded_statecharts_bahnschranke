<script lang="ts">
	import trainImage from '#lib/assets/train.png';
	import relaxo from '#lib/assets/relaxo.png';
	import { sim } from '#lib/uppaal/simulation.svelte.ts';
	import SimulationControls from '#lib/components/SimulationControls.svelte';
	const debug = true;

	let autoTickInterval: number = $state(1000);
	let trainAmpelGreen: boolean = $derived(sim.scene?.trainSignal === 'green');
	let roadAmpelGreen: boolean = $derived(sim.scene?.carSignal === 'green');
	class signal {
		name: string;
		value: boolean;
		constructor(name: string = 's') {
			this.name = name;
			this.value = $state(false);
		}
		set(value: boolean) {
			this.value = value;
		}
	}
	let isBlocked: boolean = $derived(sim.scene?.carOnCrossing ?? false);

	// #region trainstops
	type Stop = [input: number, output: number];
	const trainStops: Stop[] = [
		[0, 0],
		[1, 45],
		[2, 68],
		[3, 100]
	];

	function interpolate(stops: Stop[], x: number): number {
		// stops must be sorted by input, ascending
		if (x <= stops[0][0]) return stops[0][1]; // clamp below
		if (x >= stops[stops.length - 1][0]) return stops[stops.length - 1][1]; // clamp above

		for (let i = 1; i < stops.length; i++) {
			const [x1, y1] = stops[i];
			if (x <= x1) {
				const [x0, y0] = stops[i - 1];
				const t = (x - x0) / (x1 - x0); // 0..1 within this segment
				return y0 + t * (y1 - y0);
			}
		}
		return stops[stops.length - 1][1];
	}
	// debug only: when set, this overrides the position that comes from the model
	let debugPosition: number | null = $state(null);
	let enableAnimation: boolean = $state(true);
	let trainPosition = $derived(
		interpolate(
			trainStops,
			debugPosition ??
				(enableAnimation
					? sim.scene?.train.position
					: Math.floor(sim.scene?.train.position ?? 0)) ??
				0
		)
	);
	// #endregion trainstops
</script>

<div class="simulationControls" style:padding="5px" style:margin-bottom="10px">
	<SimulationControls />
</div>

<div class="signals"></div>
<h2>Visualization</h2>
{#if debug}
	<div style="margin-left: 2.5%;">
		{#each trainStops as stop}
			<button onclick={() => (debugPosition = stop[0])}>
				{stop[0]}: {stop[1]}%
			</button>
		{/each}
		<br />
		<button onclick={() => (debugPosition = null)}> Reset Debug Position </button>
		<br />
		<button
			onclick={() => (isBlocked = !isBlocked)}
			style:background-color={isBlocked ? 'green' : 'orange'}
		>
			{isBlocked ? 'Unblock' : 'Block'} Road
		</button>
		<input type="checkbox" bind:checked={enableAnimation} /> Interpolate Train Position
	</div>
{/if}
<!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
<div id="visualize" style:--transitionSpeed={1 / sim?.speed + 's'}>
	<div id="train" style:left={trainPosition + '%'}>
		<img src={trainImage} alt="Train" />
	</div>
	<div id="tracks">
		<svg class="tracks" width="100%" height="40" aria-hidden="true">
			<defs>
				<!-- one sleeper every 20px, repeated horizontally -->
				<pattern id="sleepers" width="20" height="40" patternUnits="userSpaceOnUse">
					<rect x="7" y="2" width="6" height="36" rx="1" fill="#6b4a2f" />
				</pattern>
			</defs>

			<!-- sleepers -->
			<rect x="0" y="0" width="100%" height="40" fill="url(#sleepers)" />

			<!-- rails (drawn on top of the sleepers) -->
			<line x1="0" y1="12" x2="100%" y2="12" stroke="#b8bcc4" stroke-width="3" />
			<line x1="0" y1="28" x2="100%" y2="28" stroke="#b8bcc4" stroke-width="3" />
		</svg>
	</div>

	<div
		id="schranke"
		style:--openAmount={(sim?.scene?.barrier ? -90 * (1 - sim.scene.barrier) : -90) + 'deg'}
	>
		<svg class="barrier" viewBox="0 0 200 120" role="img">
			<defs>
				<!-- red/white warning stripes -->
				<pattern id="stripes" width="24" height="8" patternUnits="userSpaceOnUse">
					<rect width="24" height="8" fill="#fff" />
					<rect width="12" height="8" fill="#d62828" />
				</pattern>
			</defs>

			<!-- part 1: the arm (rotates around the pivot at 30,70) -->
			<g class="arm">
				<rect
					x="8"
					y="66"
					width="182"
					height="8"
					rx="2"
					fill="url(#stripes)"
					stroke="#333"
					stroke-width="1"
				/>
				<rect x="8" y="64" width="16" height="12" rx="2" fill="#444" />
				<!-- counterweight -->
			</g>

			<!-- part 2: the post (fixed) -->
			<rect
				x="18"
				y="64"
				width="24"
				height="48"
				rx="3"
				fill="#555"
				stroke="#333"
				stroke-width="1"
			/>
			<circle cx="30" cy="70" r="5" fill="#222" />
			<!-- pivot cap -->
		</svg>
	</div>
	<div class="ampel zAmpel" onclick={() => (trainAmpelGreen = !trainAmpelGreen)}>
		<div class="ampel-licht red {trainAmpelGreen ? '' : 'active'}"></div>
		<div class="ampel-licht green {trainAmpelGreen ? 'active' : ''}"></div>
	</div>
	<div class="ampel rAmpel" onclick={() => (roadAmpelGreen = !roadAmpelGreen)}>
		<div class="ampel-licht red {roadAmpelGreen ? '' : 'active'}"></div>
		<div class="ampel-licht green {roadAmpelGreen ? 'active' : ''}"></div>
	</div>
	<div id="road"></div>
	<div class="roadBlock {isBlocked ? 'blocked' : ''}">
		<img src={relaxo} alt="Relaxo" />
	</div>
</div>

<style>
	/* #region Visualization */
	#visualize {
		margin-left: auto;
		margin-right: auto;
		position: relative;
		width: 95%;
		box-sizing: border-box;
		padding: 10px;
		min-height: 500px;
		border: 5px solid #444;
		overflow: hidden;
	}
	/* #region train*/
	#train {
		position: absolute;
		height: 25%;
		width: auto;
		translate: -50% -50%;
		top: 50%;
		z-index: 50;
		transition: left var(--transitionSpeed) linear;
	}
	#train img {
		height: 100%;
		width: auto;
	}
	/* #endregion train */
	#tracks {
		display: block;
		position: absolute;
		width: 100%;
		left: 0;
		top: 50%;
		transform: translateY(-50%);
		z-index: 20;
	}
	/* #region Schranke */
	#schranke {
		position: absolute;
		height: 35%;
		left: 80%;
		top: 55%;
		transform: translate(-50%, -50%);
		z-index: 200;
	}
	.barrier {
		height: 100%;
		display: block;
		overflow: visible;
	}

	.arm {
		transform-box: view-box;
		transform-origin: 30px 70px; /* the pivot, in SVG units */
		transform: rotate(var(--openAmount)); /* closed: horizontal */
		transition: transform var(--transitionSpeed) linear;
	}
	/* #endregion Schranke */
	#road {
		position: absolute;
		width: 10%;
		height: 100%;
		bottom: 0;
		left: 80%;
		transform: translateX(-50%);
		background:
			repeating-linear-gradient(0deg, #f2c94c 0 40px, transparent 40px 70px) center / 4px 100%
				no-repeat,
			linear-gradient(#fff, #fff) top 0px left 5px / 3px 100% no-repeat,
			linear-gradient(#fff, #fff) bottom 0px right 5px / 3px 100% no-repeat,
			linear-gradient(#3a3a3a, #161616);
		z-index: 10;
	}
	/* #region Ampel */

	.ampel {
		position: absolute;
		width: 20px;
		height: 60px;
		background: linear-gradient(to bottom, rgb(56, 56, 56) 0%, #474747 20%, #222 100%);
		border-radius: 5px;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 5px;
		gap: 5px;
	}
	.ampel-licht {
		width: 80%;
		aspect-ratio: 1 / 1;
		border-radius: 50%;
		background-color: #222222;
		transition:
			background-color 0.1s ease-out,
			box-shadow 0.1s ease-out;
		box-shadow: 0 0 0px hsla(0, 0%, 100%, 0);
	}
	.ampel-licht.red.active {
		background-color: #d62828;
		box-shadow: 0 0 10px hsla(0, 100%, 50%, 0.8);
	}
	.ampel-licht.green.active {
		background-color: #4caf50;
		box-shadow: 0 0 10px hsla(120, 100%, 50%, 0.8);
	}
	.zAmpel {
		top: 55%;
		left: 50%;
		border: 2px solid rgb(114, 114, 114);
	}
	.rAmpel {
		top: 75%;
		left: 70%;
	}
	.roadBlock {
		position: absolute;
		height: 35%;
		aspect-ratio: 1 / 1;
		left: 80%;
		top: 53%;
		transform: translate(-50%, -50%);
		z-index: 100;
		opacity: 0;
		transition: opacity 0.15s ease-out;
	}
	.roadBlock.blocked {
		opacity: 1;
	}
	.roadBlock img {
		height: 100%;
		width: auto;
	}
	/* #endregion Ampel */
	/* #endregion Visualization */
</style>
