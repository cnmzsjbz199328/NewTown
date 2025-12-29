import type { Memory } from '../../types';
import { generateId } from '../../utils/helpers';

/**
 * Memory Builder - Factory for creating different types of memories
 */
export class MemoryBuilder {
    /**
     * Create an observation memory
     */
    static observation(agentId: string, content: string, importance: number = 5): Memory {
        return {
            id: generateId(),
            agentId,
            content,
            type: 'observation',
            importance,
            timestamp: Date.now()
        };
    }

    /**
     * Create a reflection memory
     */
    static reflection(agentId: string, content: string, importance: number = 7): Memory {
        return {
            id: generateId(),
            agentId,
            content,
            type: 'reflection',
            importance,
            timestamp: Date.now()
        };
    }

    /**
     * Create a plan memory
     */
    static plan(agentId: string, content: string, importance: number = 6): Memory {
        return {
            id: generateId(),
            agentId,
            content,
            type: 'plan',
            importance,
            timestamp: Date.now()
        };
    }

    /**
     * Create a memory with full control
     */
    static create(
        agentId: string,
        content: string,
        type: Memory['type'],
        importance: number = 5,
        embedding?: number[],
        relatedMemories?: string[]
    ): Memory {
        return {
            id: generateId(),
            agentId,
            content,
            type,
            importance,
            timestamp: Date.now(),
            embedding,
            relatedMemories
        };
    }
}
