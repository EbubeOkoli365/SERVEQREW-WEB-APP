export class RequestTimeoutError extends Error {
    public readonly timeoutMs: number;

    constructor(timeoutMs: number, message = `Operation timed out after ${timeoutMs}.`) {
        super(message);
        this.name = "RequestTimeoutError";
        this.timeoutMs = timeoutMs;
    }
}

// Running a promise with a strict deadline and always clearing the timer.
export async function withTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number,
    onTimeout?: () => void 
): Promise<T> {
    let timerId: ReturnType<typeof setTimeout> | undefined;

    const timeoutPromise = new Promise<never>((_, reject) => {
        timerId = setTimeout(() => {
            onTimeout?.();
            reject(new RequestTimeoutError(timeoutMs));
        }, timeoutMs);
    });

    try {
        return await Promise.race([promise, timeoutPromise]);
    } finally {
        if (timerId !== undefined) {
            clearTimeout(timerId);
        }
    }
}

// Creating an AbortController that automatically aborts after timeoutMs.
export function createTimeoutController(timeoutMs: number): {
    controller: AbortController;
    clear: () => void;
} {
    const controller = new AbortController();
    const timerId = setTimeout(() => controller.abort(), timeoutMs);

    return {
        controller,
        clear: () => clearTimeout(timerId),
    };
}