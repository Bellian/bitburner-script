import { NS } from "@ns";

export function padString(input: string, length: number): string {
    return input.padEnd(length);
}

export type Deferred<T> = {
    promise: Promise<T>;
    resolve: (value: T | PromiseLike<T>) => void;
    reject: (reason?: any) => void;
};

export function createDeferred<T>(): Deferred<T> {
    let resolve!: (value: T | PromiseLike<T>) => void;
    let reject!: (reason?: any) => void;
    const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
}

export function delay(ms: number): Promise<void> {
    const d = createDeferred<void>();
    setTimeout(() => d.resolve(), ms);
    return d.promise;
}

//===============================================================================================
//
// Types
//
//===============================================================================================

export interface HackingParams {
    hackTime: number;
    weakenTime: number;
    growTime: number;
}

export interface Command {
    func: string;
    threads: number;
    args: any[];
    deferred: Deferred<any>
    tries: number;
    threaded: boolean;
    sent: boolean;
}

export interface ResourceSchedule {
    // start of the task. Granularity in sec
    start: number;
    // expected end of the task. Granularity in sec
    end: number;
    // the ram cost of this command
    cost: number;
    // the command to execute
    command: Command;
}

export type NSFunctionNames = FunctionPropertys<FlattenFunctions<NS>>;
export type NSFlattedFunctions = FlattenFunctions<NS>;

export type FunctionPropertys<T> = {
    [K in keyof T as T[K] extends (...args: any[]) => any ? K : never]: T[K];
};

export type FlattenFunctions<T> = {
    [K in FlattenKeys<T>]: GetFlattenedValue<T, K>;
};

type FlattenKeys<T, Prefix extends string = ''> = T extends object
    ? {
        [K in keyof T & string]: T[K] extends (...args: any[]) => any
        ? (Prefix extends '' ? K : `${Prefix}.${K}`)
        : T[K] extends object
        ? FlattenKeys<T[K], Prefix extends '' ? K : `${Prefix}.${K}`>
        : (Prefix extends '' ? K : `${Prefix}.${K}`);
    }[keyof T & string]
    : never;

type GetFlattenedValue<T, K extends string> = K extends keyof T
    ? T[K]
    : K extends `${infer P}.${infer Rest}`
    ? P extends keyof T
    ? T[P] extends object
    ? GetFlattenedValue<T[P], Rest>
    : never
    : never
    : never;