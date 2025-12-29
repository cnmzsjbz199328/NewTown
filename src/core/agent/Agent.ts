import type { AgentState, Location, Action, EmotionalState } from '../../types';

/**
 * Agent class - Represents an AI agent with state and behavior
 */
export class Agent {
    private state: AgentState;

    constructor(state: AgentState) {
        this.state = state;
    }

    /**
     * Get agent ID
     */
    get id(): string {
        return this.state.id;
    }

    /**
     * Get agent name
     */
    get name(): string {
        return this.state.name;
    }

    /**
     * Get agent description
     */
    get description(): string {
        return this.state.description;
    }

    /**
     * Get current location
     */
    get location(): Location {
        return this.state.location;
    }

    /**
     * Get current status
     */
    get status(): AgentState['status'] {
        return this.state.status;
    }

    /**
     * Get current action
     */
    get currentAction(): Action | undefined {
        return this.state.currentAction;
    }

    /**
     * Get emotional state
     */
    get emotionalState(): EmotionalState {
        return this.state.emotionalState;
    }

    /**
     * Update location
     */
    updateLocation(location: Location): void {
        this.state.location = location;
        this.state.updatedAt = Date.now();
    }

    /**
     * Set current action
     */
    setAction(action: Action): void {
        this.state.currentAction = action;
        this.state.status = this.getStatusFromAction(action);
        this.state.updatedAt = Date.now();
    }

    /**
     * Clear current action
     */
    clearAction(): void {
        this.state.currentAction = undefined;
        this.state.status = 'idle';
        this.state.updatedAt = Date.now();
    }

    /**
     * Update emotional state
     */
    updateEmotionalState(emotionalState: Partial<EmotionalState>): void {
        this.state.emotionalState = {
            ...this.state.emotionalState,
            ...emotionalState
        };
        this.state.updatedAt = Date.now();
    }

    /**
     * Update status
     */
    updateStatus(status: AgentState['status']): void {
        this.state.status = status;
        this.state.updatedAt = Date.now();
    }

    /**
     * Get full state
     */
    getState(): AgentState {
        return { ...this.state };
    }

    /**
     * Convert to JSON for API responses
     */
    toJSON(): object {
        return {
            id: this.state.id,
            name: this.state.name,
            description: this.state.description,
            location: this.state.location,
            status: this.state.status,
            currentAction: this.state.currentAction,
            emotionalState: this.state.emotionalState,
            createdAt: this.state.createdAt,
            updatedAt: this.state.updatedAt
        };
    }

    /**
     * Determine status from action type
     */
    private getStatusFromAction(action: Action): AgentState['status'] {
        switch (action.type) {
            case 'move':
                return 'moving';
            case 'talk':
                return 'interacting';
            case 'work':
                return 'interacting';
            case 'rest':
                return 'idle';
            default:
                return 'idle';
        }
    }

    /**
     * Check if action is complete
     */
    isActionComplete(): boolean {
        if (!this.state.currentAction) {
            return true;
        }

        const elapsed = Date.now() - this.state.currentAction.startTime;
        return elapsed >= this.state.currentAction.duration;
    }

    /**
     * Get remaining action time in milliseconds
     */
    getRemainingActionTime(): number {
        if (!this.state.currentAction) {
            return 0;
        }

        const elapsed = Date.now() - this.state.currentAction.startTime;
        const remaining = this.state.currentAction.duration - elapsed;
        return Math.max(0, remaining);
    }
}
