import { NS } from "@ns";

enum Callers {
    GENERIC = "lib/callers/caller.ts",
}

interface Command {
    executor: string;
    func: string;
    threads: number;
    args: any[];
    resolve: (value: any) => void;
    reject: (reason?: any) => void;
}

export class GlobalContext {
    static ns: NS;
    static modules: { [name: string]: BaseModule } = {}
    static CALLERS = Callers;
    static messageid = 1;
    static intervals: any[] = [];
    static timeouts: any[] = [];
    static commandQueue: Array<Command> = [];
    static requests: Map<number, [(data: any) => void, (reason?: any) => void]> = new Map();

    static callRemote<T extends keyof FunctionPropertys<FlattenFunctions<NS>>, S extends FunctionPropertys<FlattenFunctions<NS>>[T]>(executor: string, func: T, ...args: Parameters<S>): Promise<ReturnType<S>> {
        return this.callRemoteThreaded(executor, 1, func, ...args);
    }

    static callRemoteThreaded<T extends keyof FunctionPropertys<FlattenFunctions<NS>>, S extends FunctionPropertys<FlattenFunctions<NS>>[T]>(executor: string, threads: number, func: T, ...args: Parameters<S>): Promise<ReturnType<S>> {
        // console.log('new request', executor, threads, func, args);
        return new Promise((resolve, reject) => {
            this.commandQueue.push({ executor, func, threads, args, resolve, reject });
            this.processCommandQueue();
        })
    }

    static async processCommandQueue() {
        while (this.commandQueue.length > 0) {
            const { executor, func, threads, args, resolve, reject } = this.commandQueue.shift()!;
            const mid = this.messageid++;
            const cost = this.ns.getFunctionRamCost(func) + 1.6;
            (new Promise((resolve, reject) => {
                this.requests.set(mid, [resolve, reject]);
                GlobalContext.ns.exec(GlobalContext.CALLERS.GENERIC, executor, 1, func, cost, threads, mid, ...args);
                // console.log('request is sent', requests);
            })).then(resolve).catch(reject);
        }
    }

    static kill() {
        this.reset();
    }

    static reset() {
        console.log("Resetting GlobalContext");
        // do a complete reset here!!!
        this.intervals.forEach(interval => clearInterval(interval));
        this.timeouts.forEach(timeout => clearTimeout(timeout));
        this.intervals = [];
        this.timeouts = [];
        this.baseInitDone = false;
        this.messageid = 1;
        this.requests.clear();
        this.commandQueue.length = 0;
        this.modules = {};
    }

    static setInterval(callback: () => void, delay: number) {
        const interval = setInterval(callback, delay);
        this.intervals.push(interval);
    }

    static setTimeout(callback: () => void, delay: number) {
        const timeout = setTimeout(() => {
            callback();
            this.timeouts = this.timeouts.filter(t => t !== timeout);
        }, delay);
        this.timeouts.push(timeout);
    }

    static initCallbacks: (() => Promise<void>)[] = [];
    static baseInitDone = false;

    static init(callback: () => Promise<void>) {
        if (!this.baseInitDone) {
            this.initCallbacks.push(callback);
        }
        else {
            GlobalContext.setTimeout(() => {
                callback();
            }, 0);
        }
    }

    static doInit() {
        this.startMessageLoop();
        this.baseInitDone = true;
        return new Promise<void>((resolve) => {
            GlobalContext.setTimeout(() => {
                Promise.all(this.initCallbacks.map(callback => callback())).then(() => {
                    this.initCallbacks = [];
                    resolve();
                });
            }, 0);
        })
    }

    static startMessageLoop() {
        // handle message queue
        this.setInterval(() => {
            while (true) {
                const message = GlobalContext.ns.readPort(1) as { mid: number, data: any, error: any } | 'NULL PORT DATA';
                if (!message || message === 'NULL PORT DATA') {
                    break;
                }
                const { mid, data, error } = message

                if (!mid || !this.requests.has(mid)) {
                    console.error("No matching request found for message:", mid);
                    continue;
                }
                const [resolve, reject] = this.requests.get(mid)!
                this.requests.delete(mid);
                if (error) {
                    console.error("Error in message:", mid, error);
                    reject(error);
                    continue;
                }
                resolve(data);
            }
        }, 5)
    }
}

export class BaseModule {
    static registerModule = true;
    static doesUpdate = true;
    static timeout = 1000;

    get ns(): NS {
        return GlobalContext.ns;
    }

    getModule<T extends BaseModule>(name: string): T | undefined {
        return GlobalContext.modules[name] as T | undefined;
    }

    constructor() {
        // need to deferr since default values are updated after super constructor
        GlobalContext.init(async () => {
            return await this.init().then(() => {
                if ((this.constructor as typeof BaseModule).registerModule) {
                    GlobalContext.modules[this.constructor.name] = this;
                }
                if ((<typeof BaseModule>this.constructor).doesUpdate) {
                    GlobalContext.setInterval(() => {
                        this.update();
                    }, (<typeof BaseModule>this.constructor).timeout);
                    this.update();
                }
            })
        });
    }

    callRemote = GlobalContext.callRemote.bind(GlobalContext);

    async update() { }
    async init() { }
}




type FunctionPropertys<T> = {
    [K in keyof T as T[K] extends (...args: any[]) => any ? K : never]: T[K];
};

type FlattenFunctions<T> = {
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