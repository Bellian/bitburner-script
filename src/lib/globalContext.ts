import { NS } from "@ns";
import { Node, ResourceModule } from "./modules/resourceModule";
import { Command, createDeferred, FlattenFunctions, FunctionPropertys, GlobalEvent, NSFunctionNames } from "./helper";

export enum Callers {
    GENERIC = "lib/callers/caller.ts",
}

const ports = new Set<number>();

export class GlobalContext {
    ns!: NS;
    modules: { [name: string]: BaseModule } = {};
    CALLERS = Callers;
    intervals: any[] = [];
    timeouts: any[] = [];
    eventLoopThrottle = 1;

    baseInitDone = false;
    callCache: Map<string, Promise<any>> = new Map();

    commandQueued: Array<Command> = [];
    commandSent: { [key: string]: Command } = {};

    messageid = 1;
    messageHeader = Math.floor(Math.random() * 89999 + 10000) | 0;
    messagesPerSec = 0;
    messagesPerSecStack: number[] = [];
    messageCount = 0;
    messageLoopStarted = false;

    dummyHomeNode = {
        id: 'home',
        getFreeRam: () => 3 - this.dummyHomeNode.blockedRam,
        blockedRam: 0,
    } as Node;

    callCached<T extends keyof NSFunctionNames, S extends NSFunctionNames[T]>(func: T, ...args: Parameters<S>): Promise<ReturnType<S>> {
        const cacheKey = `${func}:${JSON.stringify(args)}`;
        if (this.callCache.has(cacheKey)) {
            return this.callCache.get(cacheKey)!;
        }
        const promise = this.callThreaded(func, 1, false, ...args);
        this.callCache.set(cacheKey, promise);
        return promise;
    }

    call<T extends keyof NSFunctionNames, S extends NSFunctionNames[T]>(func: T, ...args: Parameters<S>): Promise<ReturnType<S>> {
        return this.callThreaded(func, 1, false, ...args);
    }

    callThreaded<T extends keyof NSFunctionNames, S extends NSFunctionNames[T]>(func: T, threads: number, threaded = true, ...args: Parameters<S>): Promise<ReturnType<S>> {
        this.startMessageLoop();
        const deferred = createDeferred();
        this.commandQueued.push({ func, threads, args, deferred, tries: 0, threaded });
        return deferred.promise as any
    }

    processCommandQueue() {
        var count = 0;
        const time = Date.now();
        var max = this.commandQueued.length;
        for (let i = 0; i < max; i++) {
            count++;
            const command = this.commandQueued[i]!;
            if (command.sent || command.tries > time) {
                continue;
            }
            const cost = this.ns.getFunctionRamCost(command.func) + 1.6;
            let node: Node | undefined;

            node = (this.modules?.ResourceModule as ResourceModule)?.getNodeWithFreeRam(cost, command.threaded, command.threaded);
            if ((this.modules?.ResourceModule as ResourceModule)?.nodesLoaded !== true) {
                // if resourcemodule is not there bind dummy node
                node = this.dummyHomeNode;
            }

            if (!node || cost > node.getFreeRam(command.threaded)) {
                command.tries += 1;
                continue;
            }
            if (command.threaded) {
                const nodeFreeRam = node.getFreeRam(command.threaded);
                const threadsCanRun = Math.floor(nodeFreeRam / cost);
                if (threadsCanRun === 0) {
                    // can not run this command
                    continue;
                }
                else if (threadsCanRun < command.threads) {
                    // split the request
                    const newDeferred = createDeferred();
                    newDeferred.reject = command.deferred.reject
                    newDeferred.resolve = command.deferred.resolve
                    command.deferred.resolve = () => { }
                    this.commandQueued.push({ func: command.func, threads: command.threads - threadsCanRun, args: command.args, deferred: newDeferred, tries: command.tries, threaded: command.threaded });
                    max++;
                    command.threads = threadsCanRun;
                }
            }

            node.blockedRam += cost * command.threads;
            const mid = this.messageid++;
            this.messageCount++;
            const port = Math.floor(mid / 45) % 65530 + 5;
            const midString = this.messageHeader + '_' + mid;

            try {
                const pid = this.ns.exec(
                    this.CALLERS.GENERIC, node.id, { temporary: true, threads: command.threads },
                    JSON.stringify({ args: JSON.stringify(command.args), func: command.func, cost, port, mid: midString, threads: command.threads }) // param
                );
                if (pid === 0) {
                    // command creation failed!
                    command.tries += 1;
                    continue;
                }
                command.sent = performance.now();
                command.mid = midString;
                command.port = port;
                command.cost = cost;
                command.node = node;
                command.pid = pid;
                this.commandSent[midString] = command;
            } catch (e) {
                node.blockedRam -= cost * command.threads;
                command.deferred.reject(e);
            }
        }
        // remove all sent commands
        this.commandQueued = this.commandQueued.filter(cmd => !cmd.sent);
    }

    handleIncommingMessages() {
        // collect all ports of running requests
        for (let val of Object.values(this.commandSent)) {
            ports.add(val.port!);
        }
        // iterate over ports
        for (const port of ports) {
            while (true) {
                const message = this.ns.readPort(port) as { mid: string, data: any, error: any } | 'NULL PORT DATA';
                if (!message || message === 'NULL PORT DATA') {
                    break;
                }
                const { mid, data, error } = message;

                if (!mid || !this.commandSent[mid]) {
                    if (mid.startsWith(this.messageHeader.toString())) {
                        console.error("No matching request found for message:", mid);
                    } else {
                        // old request
                    }
                    continue;
                }
                const command = this.commandSent[mid];
                delete this.commandSent[mid];
                command.node!.blockedRam -= command.cost!;

                if (error) {
                    console.error("Error in caller:", command.func, command.threads, command.args, command.threaded, error);
                    command.deferred.reject(error);
                    continue;
                }
                command.deferred.resolve(data);
            }
        }
        ports.clear();
    }

    handleEvents() {
        const now = Date.now();
        let done = false;
        this.eventLoopThrottle = this.eventLoopThrottle * 0.999 + 0.001 * (1 + (this.commandQueued.length / 100));

        for (const event of this.events) {
            if (!event.running && event.when <= now) {
                event.running = true;
                const result = event.callback()
                if (event.interval === undefined) {
                    // timeouts are just done now.
                    event.when = 0;
                    done = true;
                    continue;
                } else {
                    // intervals will be awaited and repeated.
                    if (result instanceof Promise) {
                        result.catch((e) => {
                            console.error("Error in event callback:", e);
                            return Promise.resolve();
                        }).finally(() => {
                            event.when = Date.now() + (event.interval! * this.eventLoopThrottle);
                            event.running = false;
                            event.warned = false;
                        })
                    } else {
                        event.when = Date.now() + (event.interval! * this.eventLoopThrottle);
                        event.running = false;
                        event.warned = false;
                    }
                }
            }
            if (event.running && event.when + 1000 <= now && !event.warned) {
                // long running task!
                console.log('event takes a long time!', event.name);
                event.warned = true;
            }
        }
        // if a event has ended remove it from the list
        if (done) {
            this.events = this.events.filter(e => e.when === 0);
        }
    }

    startMessageLoop() {
        if (this.messageLoopStarted) return;
        this.messageLoopStarted = true;

        console.log('start message loop');

        this.setInterval(() => {
            this.callCache.clear();
        }, 30000)

        this.setInterval(() => {
            this.messagesPerSecStack.push(this.messageCount);
            this.messageCount = 0;
            if (this.messagesPerSecStack.length > 60) {
                this.messagesPerSecStack.shift();
            }
            this.messagesPerSec = this.messagesPerSecStack.reduce((a, b) => a + b, 0) / this.messagesPerSecStack.length;
        }, 1000)

        const interval = setInterval(() => {
            this.handleEvents();
            this.processCommandQueue();
            this.handleIncommingMessages();
        }, 2);
        this.intervals.push(interval);
    }

    reset() {
        console.log("Resetting GlobalContext");
        this.intervals.forEach(interval => clearInterval(interval));
        this.timeouts.forEach(timeout => clearTimeout(timeout));
    }

    events: GlobalEvent[] = [];
    private nextEventId = 0;

    setInterval(callback: () => void, timeout: number, name: string = 'interval') {
        const id = this.nextEventId++;
        this.events.push({ id, name, callback, interval: timeout, when: Date.now() + timeout, running: false });
        return id;
        // const interval = setInterval(callback, timeout);
        // this.intervals.push(interval);
        // return interval;
    }
    clearInterval(id: number) {
        this.events = this.events.filter(e => e.id !== id);
    }

    setTimeout(callback: () => void, delay: number) {
        const timeout = setTimeout(() => {
            callback();
            this.timeouts = this.timeouts.filter(t => t !== timeout);
        }, delay);
        this.timeouts.push(timeout);
        return timeout;
    }

    getModule<T extends typeof BaseModule>(type: T): InstanceType<T> {
        return this.modules[type.name] as InstanceType<T>;
    }

    getModuleByName<T extends typeof BaseModule>(name: string): InstanceType<T> {
        return this.modules[name] as InstanceType<T>;
    }

    static instance: GlobalContext;
    static gi() {
        return this.instance;
    }
    static createGlobalContext(ns: NS) {
        this.instance = new GlobalContext();
        this.instance.ns = ns;

        ns.atExit(() => {
            this.instance.savePersistentData();
            this.instance.reset();
        });
        return this.instance;
    }
    persistentDataStore = {};
    private saveTimeout: any = null;

    storePersistentData(key: string, value: any) {
        this.persistentDataStore[key] = value;
        this.debouncedSavePersistentData();
    }

    getPersistentData(key: string) {
        return this.persistentDataStore[key];
    }

    savePersistentData() {
        this.ns.write("persistentData.txt", JSON.stringify(this.persistentDataStore, null, 2), "w");
    }

    debouncedSavePersistentData(delay = 200) {
        if (this.saveTimeout) {
            clearTimeout(this.saveTimeout);
        }
        this.saveTimeout = setTimeout(() => {
            this.savePersistentData();
            this.saveTimeout = null;
        }, delay);
    }

    loadPersistentData() {
        const data = this.ns.read("persistentData.txt");
        if (data) {
            try {
                this.persistentDataStore = JSON.parse(data);
            } catch (e) {
                console.error("Error parsing persistent data:", (e as Error).message);
                this.persistentDataStore = {};
            }
        }
    }
}

export class BaseModule {
    static registerModule = true;
    static doesUpdate = true;
    static timeout = 1000;

    private initDeferred = createDeferred<void>();

    static async create<ModuleType extends new (...args: any[]) => BaseModule>(this: ModuleType, ...args: ConstructorParameters<ModuleType>): Promise<InstanceType<ModuleType>> {
        // create a new instance from this
        const instance = new (this as any)(...args) as BaseModule;
        await instance.init();
        await instance.postInit();
        return instance as InstanceType<ModuleType>;
    }

    get awaitModule() {
        return this.initDeferred.promise;
    }

    get gi() {
        return GlobalContext.gi();
    }

    get ns(): NS {
        return this.gi.ns;
    }

    getModule = this.gi.getModule.bind(this.gi);
    getModuleByName = this.gi.getModuleByName.bind(this.gi);

    constructor() {
        // need to deferr since default values are updated after super constructor
    }

    call = this.gi.call.bind(this.gi);
    callCached = this.gi.callCached.bind(this.gi);
    callThreaded = this.gi.callThreaded.bind(this.gi);

    getName() {
        return this.constructor.name
    }

    async update() { }
    async init() { }
    async postInit() {
        if ((this.constructor as typeof BaseModule).registerModule) {
            this.gi.modules[this.getName()] = this;
        }
        if ((<typeof BaseModule>this.constructor).doesUpdate) {
            this.gi.setInterval(async () => {
                await this.update().catch((e) => {
                    this.ns.tprint("Error updating module " + this.getName() + ": ", (e as Error).message);
                    this.ns.tprint((e as Error).stack);
                    return Promise.resolve();
                });
            }, (<typeof BaseModule>this.constructor).timeout, this.getName());
        }
        await this.update().catch((e) => {
            this.ns.tprint("Error updating module: ", (e as Error).message);
            this.ns.tprint((e as Error).stack);
            return Promise.resolve();
        });
    }
}
