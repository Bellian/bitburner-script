import { NS } from "@ns";
import { Node } from "./modules/resourceModule";

export const win = eval("win" + "dow") as Window;
export const doc = eval("docu" + "ment") as Document;
export const React = win.React as ReactType;
export const ReactDOM = win.ReactDOM;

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

export function promote(name: string, val: any) {
    (self as unknown as any)[name] = val
}

export enum COLORS {
    BACKGROUND = '#000000ff',
    FOREGROUND = 'rgb(250, 255, 223)',
    WINDOW_HEADER = 'rgb(136, 136, 136)',
    BORDER = '#444444',
    GREEN = 'rgb(0, 204, 0)',
}

//===============================================================================================
//
// OVERRIDES
//
//===============================================================================================

(Map.prototype as any).toJSON = function () {
    const obj: any = {};
    this.forEach((value, key) => {
        obj[key] = value;
    });
    return obj;
};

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

// events: { id: number, callback: () => Promise<void> | void, name: string, interval?: number, when: number, running: boolean, warned?: boolean }[] = [];
export interface GlobalEvent {
    id: number;
    callback: () => Promise<void> | void;
    name: string;
    interval?: number;
    when: number;
    running: boolean;
    warned?: boolean;
}
export interface Command {
    threads: number;
    threaded: boolean;
    func: string;
    args: any[];
    cost?: number;
    deferred: Deferred<any>
    tries: number;
    sent?: number;
    mid?: string;
    pid?: number;
    port?: number;
    node?: Node;
}
export type HashType = 'Sell for Money' | 'Sell for Corporation Funds' | 'Reduce Minimum Security' |
    'Increase Maximum Money' | 'Improve Studying' | 'Improve Gym Training' |
    'Exchange for Corporation Research' | 'Exchange for Bladeburner Rank' | 'Exchange for Bladeburner SP' |
    'Generate Coding Contract' | 'Company Favor';

export interface HashCommand {
    type: HashType;
    arg?: string;
    priority: number;
    lastRun: number;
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