export interface Location {
	id: string;
	x: number;
	y: number;
	name: string;
	labels?: InvariantLabel[];
	nails?: { x: number; y: number }[];
	kind: 'initial' | 'committed' | 'urgent' | 'normal';
}

// A text label on a location or transition, e.g. a guard
export interface InvariantLabel {
	text: string;
	posX?: number;
	posY?: number;
}

export interface TransitionLabel {
	text: string;
	kind: 'guard' | 'synchronisation' | 'assignment' | 'invariant';
	posX?: number;
	posY?: number;
}
export interface Transition {
	sourceId: string;
	targetId: string;
	labels?: TransitionLabel[];
	nails: { x: number; y: number }[];
}

export interface Template {
	name: string;
	declaration: string; // raw text of the declaration section
	locations: Location[];
	initId: string;
	transitions: Transition[];
}

export interface Model {
	declaration: string; // global declarations, raw text
	templates: Template[];
	system: string; // raw text of the system
}
