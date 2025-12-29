import type { AgentState, Observation, PerceptionResult } from '../../types';
import type { IAgentRepository } from '../../types';
import { ChatService } from '../../infrastructure/ai/ChatService';
import { PromptTemplates } from '../../utils/prompt-templates';
import { calculateDistance, extractJson } from '../../utils/helpers';

/**
 * Perception Engine - Handles agent perception of environment and other agents
 */
export class PerceptionEngine {
    constructor(
        private agentRepository: IAgentRepository,
        private chatService: ChatService
    ) { }

    /**
     * Perceive the environment from an agent's perspective
     */
    async perceive(agent: AgentState): Promise<PerceptionResult> {
        const observations: Observation[] = [];

        // Find nearby agents
        const nearbyAgents = await this.findNearbyAgents(agent, 10); // Within radius 10

        // Generate observations for each nearby agent
        for (const nearbyAgent of nearbyAgents) {
            const observation = await this.observeAgent(agent, nearbyAgent);
            observations.push(observation);
        }

        return {
            agentId: agent.id,
            timestamp: Date.now(),
            observations
        };
    }

    /**
     * Find agents near the given agent
     */
    private async findNearbyAgents(
        agent: AgentState,
        radius: number
    ): Promise<AgentState[]> {
        const allAgents = await this.agentRepository.findByLocation(
            agent.location,
            radius
        );

        // Exclude the agent itself
        return allAgents.filter(a => a.id !== agent.id);
    }

    /**
     * Generate observation of another agent
     */
    private async observeAgent(
        observer: AgentState,
        target: AgentState
    ): Promise<Observation> {
        const distance = calculateDistance(observer.location, target.location);
        const context = `${target.name} is ${distance.toFixed(1)} units away, currently ${target.status}`;

        // Generate description using LLM
        const prompt = PromptTemplates.observationDescription(
            observer,
            target,
            context
        );

        const description = await this.chatService.ask(prompt, 'small');

        // Score importance
        const importance = await this.scoreImportance(observer, description);

        return {
            type: 'agent',
            target: target.id,
            description: description.trim(),
            importance
        };
    }

    /**
     * Score the importance of an observation
     */
    async scoreImportance(
        agent: AgentState,
        observation: string
    ): Promise<number> {
        const prompt = PromptTemplates.importanceScoring(agent, observation);

        try {
            const response = await this.chatService.ask(prompt, 'small');

            // Extract number from response
            const match = response.match(/\d+/);
            if (match) {
                const score = parseInt(match[0], 10);
                return Math.max(1, Math.min(10, score)); // Clamp to 1-10
            }
        } catch (error) {
            console.error('[PerceptionEngine] Failed to score importance:', error);
        }

        // Default importance
        return 5;
    }

    /**
     * Generate observation for an event
     */
    async observeEvent(
        agent: AgentState,
        eventDescription: string
    ): Promise<Observation> {
        const importance = await this.scoreImportance(agent, eventDescription);

        return {
            type: 'event',
            target: 'environment',
            description: eventDescription,
            importance
        };
    }

    /**
     * Generate observation for an object
     */
    async observeObject(
        agent: AgentState,
        objectId: string,
        objectDescription: string
    ): Promise<Observation> {
        const importance = await this.scoreImportance(agent, objectDescription);

        return {
            type: 'object',
            target: objectId,
            description: objectDescription,
            importance
        };
    }
}
