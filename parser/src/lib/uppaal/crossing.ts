import type { CompiledModel } from './compile';
import type { SimState, Step } from './simulator';

// Everything in this file is specific to the level crossing model (names of templates,
// locations and channels). The simulator and the store don't know about any of it.

// ---------- 1. The picture ----------

export interface Scene {
	// position of the train along the track, one number for everything:
	// 0 = start, 1 = in front of the train signal, 2 = in front of the crossing,
	// 3 = behind the crossing, 4 = end of the test track.
	// Values in between mean "on the way" (1.5 = halfway between signal and crossing).
	train: { visible: boolean; position: number };
	trainWaiting: boolean; // stopped in front of the signal
	carSignal: 'green' | 'red';
	trainSignal: 'green' | 'red';
	barrier: number; // 0 = fully open, 1 = fully closed
	barrierFault: boolean;
	carOnCrossing: boolean;
	controller: string; // location name of Steuerung, nice for a status line
}

const NEEDED = ['Steuerung', 'Autoampel', 'Zugampel', 'Schranke', 'Zug', 'Verkehr'];

// Only models with these templates can be drawn as a level crossing
export const hasCrossingScene = (model: CompiledModel) =>
	NEEDED.every((n) => model.processes.some((p) => p.name === n));

export function deriveScene(model: CompiledModel, s: SimState): Scene {
	const where = (process: string): string => {
		const i = model.processes.findIndex((p) => p.name === process);
		return model.processes[i].locations.get(s.locations[i])!.name;
	};
	const constant = (name: string) => Number(model.processes[0].constants[name]);
	const progress = (clock: string, max: string) => Math.min(1, s.clocks[clock] / constant(max));

	// --- train: one position number, derived from location and clock of Zug ---
	const zug = where('Zug');
	let trainPosition = 0; // Fern: still at the start
	if (zug === 'Annaeherung')
		trainPosition = progress('Zug.x', 'T_ANNAEHERUNG'); // 0 .. 1
	else if (zug === 'Halt_vor_Signal' || zug === 'Lokf_prueft') trainPosition = 1;
	else if (zug === 'Im_Bahnuebergang') trainPosition = 1 + 2 * progress('Zug.x', 'T_DURCHFAHRT'); // 1 .. 3, passes 2 on the way

	// --- barrier: follows the clock of the Schranke template ---
	let barrier = 0;
	let barrierFault = false;
	switch (where('Schranke')) {
		case 'Schranke_schliesst':
			barrier = progress('Schranke.y', 'SCHLIESSZEIT');
			break;
		case 'Schranke_unten':
			barrier = 1;
			break;
		case 'Schranke_oeffnet':
			barrier = 1 - progress('Schranke.y', 'OEFFNUNGSZEIT');
			break;
		case 'Schranke_gestoert':
		case 'C_Gestoert':
			barrier = 0.4; // stuck halfway (the exact angle is not stored in the model)
			barrierFault = true;
			break;
	}

	return {
		train: { visible: zug !== 'Fern', position: trainPosition },
		trainWaiting: zug === 'Halt_vor_Signal' || zug === 'Lokf_prueft',
		carSignal: s.vars.auto_gruen ? 'green' : 'red',
		trainSignal: s.vars.zug_gruen ? 'green' : 'red',
		barrier,
		barrierFault,
		carOnCrossing: !!s.vars.belegt,
		controller: where('Steuerung')
	};
}

// ---------- 2. Things the user decides (buttons) ----------

// These are the moves of the environment that the model leaves open (nondeterminism).
// Everything else (controller, lights, barrier mechanics) happens automatically.
export interface UserEvent {
	id: 'train' | 'car' | 'carLeaves' | 'fault';
	label: string; // button text
	process: string; // template that makes the move
	from: string; // location it ^moves away from
	channel?: string; // optional: only the step with this synchronisation
}

export const USER_EVENTS: UserEvent[] = [
	{ id: 'train', label: 'Send train', process: 'Zug', from: 'Fern' },
	{ id: 'car', label: 'Car enters crossing', process: 'Verkehr', from: 'Frei' },
	{ id: 'carLeaves', label: 'Car leaves crossing', process: 'Verkehr', from: 'Belegt' },
	{
		id: 'fault',
		label: 'Barrier fault',
		process: 'Schranke',
		from: 'Schranke_schliesst',
		channel: 'Schranke_Stoerung!'
	}
];

// Does this step belong to the given user event? (the sender is always the first part)
export function matchesEvent(model: CompiledModel, step: Step, ev: UserEvent): boolean {
	const sender = step.parts[0];
	const p = model.processes[sender.proc];
	return (
		p.name === ev.process &&
		p.locations.get(sender.transition.sourceId)?.name === ev.from &&
		(ev.channel === undefined || step.label === ev.channel)
	);
}

// ---------- 3. Readable texts for the event log ----------

const CHANNEL_TEXT: Record<string, string> = {
	'Einfahrt_Signal!': 'Train reaches the entry sensor',
	'Ampel_rot_schalten!': 'Car light turns red',
	'Schranke_runter!': 'Controller orders barrier down',
	'Schranke_ist_unten!': 'Barrier is down',
	'Zug_freigeben!': 'Train light turns green',
	'Ausfahrt_Signal!': 'Train reaches the exit sensor',
	'Zug_stoppen!': 'Train light turns red',
	'Schranke_hoch!': 'Controller orders barrier up',
	'Schranke_ist_oben!': 'Barrier is up',
	'Ampel_gruen_schalten!': 'Car light turns green',
	'Schranke_Stoerung!': 'Barrier fault!',
	'leer_gemeldet!': 'Crossing reported empty',
	'Sichtpruefung_ok!': 'Driver confirms: crossing is clear',
	'lokf_handelt!': 'Driver acts'
};

// Steps without synchronisation, named by "Template.TargetLocation"
const INTERNAL_TEXT: Record<string, string> = {
	'Zug.Im_Bahnuebergang': 'Train enters the crossing',
	'Zug.Halt_vor_Signal': 'Train stops at the signal',
	'Verkehr.Belegt': 'Car enters the crossing',
	'Steuerung.Bahnuebergang_voll': 'Crossing is occupied, controller waits'
};

export function describeStep(model: CompiledModel, step: Step): string {
	const fromChannel = CHANNEL_TEXT[step.label];
	if (fromChannel) return fromChannel;
	const sender = step.parts[0];
	const p = model.processes[sender.proc];
	const target = p.locations.get(sender.transition.targetId)!.name;
	return INTERNAL_TEXT[`${p.name}.${target}`] ?? (step.label || `${p.name} → ${target}`);
}
