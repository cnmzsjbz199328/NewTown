import type { AgentState, DailyPlan, ScheduleItem } from '../../types';
import { ChatService } from '../../infrastructure/ai/ChatService';
import { MemoryStream } from '../memory/MemoryStream';
import { PromptTemplates } from '../../utils/prompt-templates';
import { extractJson } from '../../utils/helpers';

/**
 * Daily Planner - Generates daily schedules for agents
 */
export class DailyPlanner {
    constructor(
        private chatService: ChatService,
        private memoryStream: MemoryStream
    ) { }

    /**
     * Generate a daily plan for an agent
     */
    async generatePlan(agent: AgentState): Promise<DailyPlan> {
        // Retrieve relevant memories
        const memories = await this.memoryStream.retrieve({
            agentId: agent.id,
            query: 'recent activities, plans, and daily routines',
            topK: 20,
            timeDecay: true
        });

        // Build prompt
        const prompt = PromptTemplates.dailyPlan(agent, memories);

        // Generate plan using medium-tier LLM
        const response = await this.chatService.ask(prompt, 'medium');

        // Parse response
        const parsed = extractJson(response);

        if (!parsed.schedule || !Array.isArray(parsed.schedule)) {
            throw new Error('Invalid plan format from LLM');
        }

        // Validate and normalize schedule
        const schedule = this.normalizeSchedule(parsed.schedule);

        const plan: DailyPlan = {
            agentId: agent.id,
            date: this.getTodayDate(),
            schedule
        };

        console.log(`[DailyPlanner] Generated plan for agent: ${agent.id}`);
        return plan;
    }

    /**
     * Normalize and validate schedule items
     */
    private normalizeSchedule(rawSchedule: any[]): ScheduleItem[] {
        const schedule: ScheduleItem[] = [];

        for (const item of rawSchedule) {
            if (!item.time || !item.activity) {
                continue; // Skip invalid items
            }

            schedule.push({
                time: String(item.time),
                duration: Number(item.duration) || 60,
                activity: String(item.activity),
                location: String(item.location || 'unknown'),
                reasoning: item.reasoning ? String(item.reasoning) : undefined
            });
        }

        return schedule;
    }

    /**
     * Get today's date in YYYY-MM-DD format
     */
    private getTodayDate(): string {
        const now = new Date();
        return now.toISOString().split('T')[0];
    }

    /**
     * Get current schedule item for an agent
     */
    getCurrentActivity(plan: DailyPlan): ScheduleItem | null {
        const now = new Date();
        const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

        // Find the activity that should be happening now
        for (let i = 0; i < plan.schedule.length; i++) {
            const item = plan.schedule[i];
            const nextItem = plan.schedule[i + 1];

            if (item.time <= currentTime && (!nextItem || nextItem.time > currentTime)) {
                return item;
            }
        }

        return null;
    }

    /**
     * Get next scheduled activity
     */
    getNextActivity(plan: DailyPlan): ScheduleItem | null {
        const now = new Date();
        const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

        for (const item of plan.schedule) {
            if (item.time > currentTime) {
                return item;
            }
        }

        return null;
    }
}
