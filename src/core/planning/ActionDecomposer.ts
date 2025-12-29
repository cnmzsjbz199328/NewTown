import type { ScheduleItem, Action, AgentState } from '../../types';
import { ChatService } from '../../infrastructure/ai/ChatService';
import { PromptTemplates } from '../../utils/prompt-templates';
import { extractJson } from '../../utils/helpers';

/**
 * Action Decomposer - Breaks down high-level activities into atomic actions
 */
export class ActionDecomposer {
    constructor(private chatService: ChatService) { }

    /**
     * Decompose a schedule item into specific actions
     */
    async decompose(
        scheduleItem: ScheduleItem,
        agent: AgentState
    ): Promise<Action[]> {
        const context = `Agent: ${agent.name}, Location: ${scheduleItem.location}, Time: ${scheduleItem.time}`;
        const prompt = PromptTemplates.actionDecomposition(scheduleItem.activity, context);

        try {
            const response = await this.chatService.ask(prompt, 'small');
            const parsed = extractJson(response);

            if (!Array.isArray(parsed)) {
                throw new Error('Expected array of actions');
            }

            // Convert action descriptions to Action objects
            const actions: Action[] = [];
            const actionDuration = (scheduleItem.duration * 60 * 1000) / parsed.length; // Divide time equally

            for (let i = 0; i < parsed.length; i++) {
                const actionDescription = String(parsed[i]);
                const actionType = this.inferActionType(actionDescription);

                actions.push({
                    type: actionType,
                    target: scheduleItem.location,
                    duration: actionDuration,
                    startTime: Date.now() + (i * actionDuration)
                });
            }

            return actions;
        } catch (error) {
            console.error('[ActionDecomposer] Failed to decompose action:', error);

            // Fallback: create a single generic action
            return [{
                type: 'work',
                target: scheduleItem.location,
                duration: scheduleItem.duration * 60 * 1000,
                startTime: Date.now()
            }];
        }
    }

    /**
     * Infer action type from description
     */
    private inferActionType(description: string): Action['type'] {
        const lower = description.toLowerCase();

        if (lower.includes('walk') || lower.includes('go') || lower.includes('move')) {
            return 'move';
        }
        if (lower.includes('talk') || lower.includes('speak') || lower.includes('chat')) {
            return 'talk';
        }
        if (lower.includes('rest') || lower.includes('sleep') || lower.includes('relax')) {
            return 'rest';
        }

        return 'work'; // Default
    }

    /**
     * Create a simple action from activity name
     */
    createSimpleAction(
        activity: string,
        location: string,
        duration: number
    ): Action {
        return {
            type: this.inferActionType(activity),
            target: location,
            duration: duration * 60 * 1000, // Convert minutes to milliseconds
            startTime: Date.now()
        };
    }
}
