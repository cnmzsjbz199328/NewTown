import { AI_SERVICES } from '../../config/constants';
import type { ChatRequest, ChatResponse, ChatMessage } from '../../types';

/**
 * Custom error for chat service failures
 */
export class ChatServiceError extends Error {
    constructor(message: string, public statusCode?: number) {
        super(message);
        this.name = 'ChatServiceError';
    }
}

/**
 * Chat Service - Wrapper for unified-ai-backend API
 */
export class ChatService {
    private baseUrl: string;
    private binding?: Fetcher;

    constructor(binding?: Fetcher, baseUrl: string = AI_SERVICES.CHAT_API) {
        this.binding = binding;
        this.baseUrl = baseUrl;
    }

    /**
     * Generate chat completion
     */
    async generate(request: ChatRequest): Promise<ChatResponse> {
        const tier = request.tier || 'medium';
        // When using service binding, we just need the path
        const path = `/v1/models/${tier}`;
        const url = this.binding ? `http://internal${path}` : `${this.baseUrl}${path}`;

        try {
            let response: Response;
            const options = {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'AI-Town-Backend/1.0'
                },
                body: JSON.stringify({
                    messages: request.messages
                })
            };

            if (this.binding) {
                response = await this.binding.fetch(url, options);
            } else {
                response = await fetch(url, options);
            }

            if (!response.ok) {
                const text = await response.text();
                throw new ChatServiceError(
                    `HTTP ${response.status}: ${response.statusText} - ${text}`,
                    response.status
                );
            }

            const data = await response.json() as ChatResponse;

            if (!data.success) {
                throw new ChatServiceError('AI service returned error');
            }

            return data;
        } catch (error) {
            if (error instanceof ChatServiceError) {
                throw error;
            }
            throw new ChatServiceError(
                `Failed to generate chat: ${error instanceof Error ? error.message : String(error)}`
            );
        }
    }

    /**
     * Generate with retry logic
     */
    async generateWithRetry(
        request: ChatRequest,
        maxRetries: number = 2
    ): Promise<ChatResponse> {
        let lastError: Error | null = null;

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                return await this.generate(request);
            } catch (error) {
                lastError = error as Error;
                if (attempt < maxRetries) {
                    // Wait before retry (exponential backoff)
                    await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
                }
            }
        }

        throw lastError || new ChatServiceError('All retry attempts failed');
    }

    /**
     * Quick helper for simple prompts
     */
    async ask(
        prompt: string,
        tier: 'small' | 'medium' | 'large' = 'medium',
        systemPrompt?: string
    ): Promise<string> {
        const messages: ChatMessage[] = [];

        if (systemPrompt) {
            messages.push({ role: 'system', content: systemPrompt });
        }

        messages.push({ role: 'user', content: prompt });

        const response = await this.generate({ messages, tier });
        return response.content;
    }
}
