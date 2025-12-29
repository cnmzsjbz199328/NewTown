import type { AgentState, Memory } from '../types';

/**
 * Prompt Templates for LLM interactions
 */
export class PromptTemplates {
    /**
     * Generate daily plan prompt
     */
    static dailyPlan(agent: AgentState, memories: Memory[]): string {
        return `
You are ${agent.name}. ${agent.description}

Recent memories:
${memories.map(m => `- ${m.content}`).join('\n')}

Generate a realistic daily schedule for today. Consider your personality, recent experiences, and typical routines.

Output ONLY valid JSON in this exact format:
{
  "schedule": [
    {"time": "08:00", "duration": 60, "activity": "breakfast", "location": "kitchen", "reasoning": "start the day with energy"}
  ]
}
    `.trim();
    }

    /**
     * Action decomposition prompt
     */
    static actionDecomposition(activity: string, context: string): string {
        return `
Break down the high-level activity "${activity}" into specific atomic actions.

Context: ${context}

Output ONLY a valid JSON array of action strings:
["action1", "action2", "action3"]
    `.trim();
    }

    /**
     * Importance scoring prompt
     */
    static importanceScoring(agent: AgentState, observation: string): string {
        return `
You are ${agent.name}. ${agent.description}

On a scale of 1-10, how important is this observation to you?
Observation: ${observation}

Consider:
- Relevance to your goals and interests
- Emotional impact
- Potential consequences
- Novelty or unusualness

Output ONLY a single number between 1 and 10.
    `.trim();
    }

    /**
     * Reflection generation prompt
     */
    static reflection(memories: Memory[]): string {
        return `
Given these recent experiences:
${memories.map(m => `- ${m.content}`).join('\n')}

Generate 3 high-level insights, patterns, or reflections based on these experiences.

Output ONLY valid JSON in this exact format:
{"reflections": ["insight1", "insight2", "insight3"]}
    `.trim();
    }

    /**
     * Observation description prompt
     */
    static observationDescription(
        agent: AgentState,
        targetAgent: AgentState,
        context: string
    ): string {
        return `
You are ${agent.name} at location (${agent.location.x}, ${agent.location.y}).
You observe ${targetAgent.name} who is ${targetAgent.status}.

Context: ${context}

Generate a brief, natural observation description from your perspective (1-2 sentences).
Output ONLY the description text, no JSON.
    `.trim();
    }
}
