import { NS } from "@ns";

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

enum Callers {
    GENERIC = "lib/callers/caller.ts",
}

const requests: Map<number, [(data: any) => void, (reason?: any) => void]> = new Map();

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
    static messageid = 0;
    static intervals: any[] = [];
    static timeouts: any[] = [];

    static commandQueue: Array<Command> = [];

    static callRemote<T extends keyof FunctionPropertys<FlattenFunctions<NS>>, S extends FunctionPropertys<FlattenFunctions<NS>>[T]>(executor: string, func: T, ...args: Parameters<S>): Promise<ReturnType<S>> {
        return this.callRemoteThreaded(executor, 1, func, ...args);
    }

    static callRemoteThreaded<T extends keyof FunctionPropertys<FlattenFunctions<NS>>, S extends FunctionPropertys<FlattenFunctions<NS>>[T]>(executor: string, threads: number, func: T, ...args: Parameters<S>): Promise<ReturnType<S>> {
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
                GlobalContext.ns.exec(GlobalContext.CALLERS.GENERIC, executor, 1, func, cost, threads, mid, ...args);
                requests.set(mid, [resolve, reject]);
            })).then(resolve).catch(reject);
        }
    }

    static kill() {
        this.intervals.forEach(interval => clearInterval(interval));
        this.timeouts.forEach(timeout => clearTimeout(timeout));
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
}

// handle message queue
GlobalContext.setInterval(function () {
    while (true) {
        const message = GlobalContext.ns.readPort(1) as { mid: number, data: any, error: any } | 'NULL PORT DATA';
        if (!message || message === 'NULL PORT DATA') {
            // no more message
            break;
        }
        const { mid, data, error } = message
        GlobalContext.ns.print("Received message:", mid)

        if (!mid || !requests.has(mid)) {
            continue;
        }
        const [resolve, reject] = requests.get(mid)!
        if (error) {
            GlobalContext.ns.tprint("Error in message:", mid, error);
            reject(error);
            continue;
        }
        resolve(data);
    }
}, 1)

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
        GlobalContext.setTimeout(() => {
            this.init().then(() => {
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
        }, 0)
    }

    callRemote = GlobalContext.callRemote.bind(GlobalContext);

    async update() { }
    async init() { }
}