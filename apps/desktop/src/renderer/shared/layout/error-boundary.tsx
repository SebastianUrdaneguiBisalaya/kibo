import { Component, type ReactNode } from 'react';

/** A second error this soon after the first means going back did not help. */
const REPEAT_MS = 10_000;

type ErrorBoundaryProps = {
	children: ReactNode;
	/** Shown instead of the children when the error repeats. */
	fallback: ReactNode;
	/** Leaves the app in a state that can be drawn again. */
	onRecover: () => void;
};

/** Draws its children again after an error; React only offers this to class components. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
	override state = { failed: false };
	lastErrorAt = Number.NEGATIVE_INFINITY;

	static getDerivedStateFromError() {
		return { failed: true };
	}

	override componentDidCatch() {
		const now = performance.now();
		const repeated = now - this.lastErrorAt < REPEAT_MS;
		this.lastErrorAt = now;
		if (repeated) return;
		this.props.onRecover();
		this.setState({ failed: false });
	}

	override render() {
		return this.state.failed ? this.props.fallback : this.props.children;
	}
}
