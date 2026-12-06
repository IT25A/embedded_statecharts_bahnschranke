import type { CompiledModel, CompiledProcess, CompiledTransition } from './compile';
import { evalExpr, type Value } from './expr';

export interface SimState {
	time: number;
	locations: string[]; // location id per process (same order as model.processes)
	vars: Record<string, Value>;
	clocks: Record<string, number>;
}

// One possible step: all transitions that fire together (sender first, then receivers)
export interface Step {
	label: string; // "Einfahrt_Signal!" or "" for internal steps
	parts: { proc: number; transition: CompiledTransition }[];
}

export function initialState(model: CompiledModel): SimState {
	return {
		time: 0,
		locations: model.processes.map((p) => p.initId),
		vars: { ...model.initialVars },
		clocks: { ...model.initialClocks }
	};
}

const clone = (s: SimState): SimState => ({
	time: s.time,
	locations: [...s.locations],
	vars: { ...s.vars },
	clocks: { ...s.clocks }
});

// "x" inside template Zug is stored as "Zug.x" if it's a local clock/variable
const key = (p: CompiledProcess, name: string) => (p.locals.has(name) ? `${p.name}.${name}` : name);

function lookupIn(p: CompiledProcess, s: SimState) {
	return (name: string): Value => {
		const k = key(p, name);
		if (k in s.clocks) return s.clocks[k];
		if (k in s.vars) return s.vars[k];
		if (name in p.constants) return p.constants[name];
		throw new Error(`Unknown name '${name}' in ${p.name}`);
	};
}

const guardOk = (p: CompiledProcess, t: CompiledTransition, s: SimState) =>
	!t.guard || !!evalExpr(t.guard, lookupIn(p, s));

const currentLocation = (model: CompiledModel, s: SimState, proc: number) =>
	model.processes[proc].locations.get(s.locations[proc])!;

// Do all invariants of the current locations hold?
function invariantsHold(model: CompiledModel, s: SimState): boolean {
	return model.processes.every((p, i) => {
		const inv = p.locations.get(s.locations[i])!.invariant;
		return !inv || !!evalExpr(inv, lookupIn(p, s));
	});
}

// Execute the updates of all parts one after another, then move to the target locations
function apply(model: CompiledModel, s: SimState, parts: Step['parts']): SimState {
	const next = clone(s);
	for (const { proc, transition } of parts) {
		const p = model.processes[proc];
		for (const u of transition.updates) {
			const value = evalExpr(u.expr, lookupIn(p, next)); // sees earlier updates
			const k = key(p, u.target);
			if (k in next.clocks) next.clocks[k] = Number(value);
			else if (k in next.vars) next.vars[k] = value;
			else throw new Error(`Cannot assign to unknown '${u.target}' in ${p.name}`);
		}
	}
	for (const { proc, transition } of parts) next.locations[proc] = transition.targetId;
	return next;
}

export function enabledSteps(model: CompiledModel, s: SimState): Step[] {
	const committed = model.processes
		.map((_, i) => i)
		.filter((i) => currentLocation(model, s, i).kind === 'committed');

	const steps: Step[] = [];

	// Enabled outgoing transitions of process j on a channel with the given direction
	const enabledOn = (j: number, channel: string, dir: '!' | '?') =>
		(model.processes[j].outgoing.get(s.locations[j]) ?? []).filter(
			(t) => t.sync?.channel === channel && t.sync.dir === dir && guardOk(model.processes[j], t, s)
		);

	model.processes.forEach((p, i) => {
		for (const t of p.outgoing.get(s.locations[i]) ?? []) {
			if (!guardOk(p, t, s)) continue;

			const candidates: Step['parts'][] = [];
			if (!t.sync) {
				candidates.push([{ proc: i, transition: t }]);
			} else if (t.sync.dir === '!') {
				const info = model.channels[t.sync.channel];
				if (info.broadcast) {
					// every other process that CAN receive MUST receive (we take its first option)
					const parts: Step['parts'] = [{ proc: i, transition: t }];
					model.processes.forEach((_, j) => {
						if (j === i) return;
						const rx = enabledOn(j, t.sync!.channel, '?')[0];
						if (rx) parts.push({ proc: j, transition: rx });
					});
					parts.sort((a, b) => (a.proc === i ? -1 : b.proc === i ? 1 : a.proc - b.proc));
					candidates.push(parts);
				} else {
					// binary channel: exactly one partner, every partner is a separate step
					model.processes.forEach((_, j) => {
						if (j === i) return;
						for (const rx of enabledOn(j, t.sync!.channel, '?'))
							candidates.push([
								{ proc: i, transition: t },
								{ proc: j, transition: rx }
							]);
					});
				}
			}
			// receivers ('?') never fire on their own, the sender starts the step

			for (const parts of candidates) {
				// committed rule: someone in a committed location must take part
				if (committed.length > 0 && !parts.some((x) => committed.includes(x.proc))) continue;
				// the target invariants must hold after the updates
				if (!invariantsHold(model, apply(model, s, parts))) continue;
				steps.push({ label: t.sync ? `${t.sync.channel}${t.sync.dir}` : '', parts });
			}
		}
	});
	return steps;
}

export function fire(model: CompiledModel, s: SimState, step: Step): SimState {
	return apply(model, s, step.parts);
}

export function canDelay(model: CompiledModel, s: SimState, steps: Step[], dt = 1): boolean {
	const frozen = model.processes.some((_, i) => {
		const kind = currentLocation(model, s, i).kind;
		return kind === 'committed' || kind === 'urgent';
	});
	if (frozen) return false;

	// an enabled synchronisation on an urgent channel stops time as well
	const urgentStep = steps.some((st) => st.label && model.channels[st.label.slice(0, -1)].urgent);
	if (urgentStep) return false;

	return invariantsHold(model, delayed(s, dt));
}

function delayed(s: SimState, dt: number): SimState {
	const next = clone(s);
	next.time += dt;
	for (const k of Object.keys(next.clocks)) next.clocks[k] += dt;
	return next;
}

export function tick(s: SimState, dt = 1): SimState {
	return delayed(s, dt);
}
