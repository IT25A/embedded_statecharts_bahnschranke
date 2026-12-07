import { uppaal } from './store.svelte';
import { compileModel, type CompiledModel } from './compile';
import {
	canDelay,
	enabledSteps,
	fire as fireStep,
	initialState,
	tick as tickState,
	type SimState,
	type Step
} from './simulator';
import {
	USER_EVENTS,
	deriveScene,
	describeStep,
	hasCrossingScene,
	matchesEvent,
	type UserEvent
} from './crossing';

export interface LogEntry {
	time: number;
	text: string;
}

const isUserEvent = (model: CompiledModel, step: Step) =>
	USER_EVENTS.some((ev) => matchesEvent(model, step, ev));

// Fire every automatic step (controller, lights, barrier ...) as soon as it is possible,
// until only user events are left or nothing can happen.
function settle(
	model: CompiledModel,
	start: SimState,
	mayForce = true
): { state: SimState; log: LogEntry[] } {
	let state = start;
	const log: LogEntry[] = [];

	for (let i = 0; i < 100; i++) {
		const steps = enabledSteps(model, state);
		const auto = steps.find((s) => !isUserEvent(model, s));

		if (auto) {
			log.push({ time: state.time, text: describeStep(model, auto) });
			state = fireStep(model, state, auto);
			//		} else if (mayForce && steps.length > 0 && !canDelay(model, state, steps)) {
			//			// Time can't pass and only user events are possible: the model forces one of them
			//			// (e.g. a car has to leave the crossing after T_RAEUMEN_MAX seconds).
			//			// Pick the event that really lets time pass again, not just the first one.
			//			const forced =
			//				steps.find((st) => {
			//					const after = settle(model, fireStep(model, state, st), false).state;
			//					return canDelay(model, after, enabledSteps(model, after));
			//				}) ?? steps[0];
			//			log.push({ time: state.time, text: describeStep(model, forced) + ' (forced)' });
			//			state = fireStep(model, state, forced);
		} else {
			break; // waiting for time or for the user
		}
	}
	return { state, log };
}

class Simulation {
	// ---------- 1. Model: compiled automatically whenever uppaal.model changes ----------

	compileResult = $derived.by((): { compiled: CompiledModel | null; error: string | null } => {
		if (!uppaal.model) return { compiled: null, error: null };
		try {
			return { compiled: compileModel(uppaal.model), error: null };
		} catch (e) {
			return { compiled: null, error: e instanceof Error ? e.message : String(e) };
		}
	});
	compiled = $derived(this.compileResult.compiled);
	error = $derived(this.compileResult.error);

	// ---------- 2. State and log ----------

	// `run` is set after the first action. It remembers which compiled model it belongs to,
	// so a newly loaded model automatically starts from scratch.
	run = $state.raw<{ model: CompiledModel; state: SimState; log: LogEntry[] } | null>(null);

	start = $derived(this.compiled ? settle(this.compiled, initialState(this.compiled)) : null);
	private active = $derived(this.run && this.run.model === this.compiled ? this.run : null);

	current = $derived(this.active ? this.active.state : this.start ? this.start.state : null);
	log = $derived(this.active ? this.active.log : this.start ? this.start.log : []);
	time = $derived(this.current ? this.current.time : 0);

	// ---------- 3. What can happen now? ----------

	steps = $derived(this.compiled && this.current ? enabledSteps(this.compiled, this.current) : []);
	canTick = $derived(
		this.compiled && this.current ? canDelay(this.compiled, this.current, this.steps) : false
	);
	deadlock = $derived(!!this.compiled && this.steps.length === 0 && !this.canTick);

	// The buttons: every user event, with the step behind it if it is possible right now
	events = $derived(
		USER_EVENTS.map((ev: UserEvent) => ({
			id: ev.id,
			label: ev.label,
			step: this.compiled ? this.steps.find((s) => matchesEvent(this.compiled!, s, ev)) : undefined
		}))
	);

	// ---------- 4. The picture ----------

	scene = $derived(
		this.compiled && this.current && hasCrossingScene(this.compiled)
			? deriveScene(this.compiled, this.current)
			: null
	);

	// ---------- 5. Actions ----------

	private commit(state: SimState, log: LogEntry[]) {
		if (!this.compiled) return;
		const settled = settle(this.compiled, state);
		this.run = {
			model: this.compiled,
			state: settled.state,
			log: [...this.log, ...log, ...settled.log].slice(-50)
		};
	}

	// Let one second pass (and let the system react to it)
	tick() {
		if (!this.current || !this.canTick) return;
		this.commit(tickState(this.current), []);
	}

	// A user event, e.g. trigger('train')
	trigger(id: UserEvent['id']) {
		const ev = this.events.find((e) => e.id === id);
		if (!ev?.step || !this.compiled || !this.current) return;
		const text = describeStep(this.compiled, ev.step);
		this.commit(fireStep(this.compiled, this.current, ev.step), [{ time: this.time, text }]);
	}

	reset() {
		this.pause();
		this.run = null;
	}

	// ---------- 6. Auto-run ----------

	playing = $state(false);
	speed = $state(5); // model seconds per real second
	randomEvents = $state(false); // trains and cars show up by themselves
	intervalMs = $derived(Math.round(1000 / this.speed));
	// How long a movement in the picture may take: smooth while playing, short otherwise
	transitionMs = $derived(this.playing ? this.intervalMs : 300);

	private timer: ReturnType<typeof setInterval> | null = null;

	private onTimer() {
		if (!this.canTick) {
			this.pause(); // deadlock
			return;
		}
		if (this.randomEvents && Math.random() < 0.05) {
			const possible = this.events.filter((e) => e.step && e.id !== 'fault');
			if (possible.length > 0) {
				this.trigger(possible[Math.floor(Math.random() * possible.length)].id);
				return;
			}
		}
		this.tick();
	}

	play() {
		this.playing = true;
		this.restartTimer();
	}

	pause() {
		this.playing = false;
		this.stopTimer();
	}

	setSpeed(speed: number) {
		this.speed = Math.min(50, Math.max(0.5, speed || 1));
		if (this.playing) this.restartTimer();
	}

	private restartTimer() {
		this.stopTimer();
		this.timer = setInterval(() => this.onTimer(), this.intervalMs);
	}

	private stopTimer() {
		if (this.timer !== null) {
			clearInterval(this.timer);
			this.timer = null;
		}
	}
}

export const sim = new Simulation();
