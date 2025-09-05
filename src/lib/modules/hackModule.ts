import { BaseModule } from "../globalContext";
import { delay, promote } from "../helper";
import { MemoryPool, Node, ResourceModule } from "./resourceModule";

const cores = 1;

interface Ram {
    available: number;
    spent: number;
}

export class HackModule extends BaseModule {
    static timeout = 1000; // every minute

    pool!: MemoryPool
    hackRatio: number = 0;
    didTrigger: boolean = false;
    resources: Map<string, {
        hackNodes: number,
        hackNodesNeeded: number,
        growNodes: number,
        growNodesNeeded: number,
        weakenNodes: number,
        weakenNodesNeeded: number
    }> = new Map();

    async init() {
        promote('__hack', this)
        this.pool = this.getModuleByName<ResourceModule>('ResourceModule').createRamPool('hack', 100, 'blue');
    }

    async update() {
        const resourceModule = this.getModuleByName<ResourceModule>('ResourceModule');
        const hackableNodes = resourceModule.getHackableNodes();
        const nodePromises: Promise<void>[] = [];

        // run the nodes!
        try {
            for (const node of hackableNodes) {
                // check if node already active!
                if (!this.resources.has(node.id)) {
                    this.resources.set(node.id, {
                        hackNodes: 0,
                        weakenNodes: 0,
                        growNodes: 0,
                        hackNodesNeeded: 0,
                        weakenNodesNeeded: 0,
                        growNodesNeeded: 0,
                    })
                }
                nodePromises.push(this.runNode(node));
            };
            await Promise.all(nodePromises);
        } catch (e) {
            console.error(e);
            this.ns.tprint("Error updating module " + this.constructor.name + ": ", (e as Error).message);
        }

        // accumulate type stats
        const accumulated = this.resources.values().reduce((acc, res) => {
            acc.acchack += res.hackNodesNeeded > 0 ? Math.min(res.hackNodes / res.hackNodesNeeded, 1) : 1;
            acc.accweaken += res.weakenNodesNeeded > 0 ? Math.min(res.weakenNodes / res.weakenNodesNeeded, 1) : 1;
            acc.akkgrow += res.growNodesNeeded > 0 ? Math.min(res.growNodes / res.growNodesNeeded, 1) : 1;
            return acc;
        }, { acchack: 0, accweaken: 0, akkgrow: 0 });
        // flatten hack ratio
        this.hackRatio = (this.hackRatio || 0) * 0.90 + 0.1 * (
            accumulated.acchack / (this.resources.size || 1) *
            accumulated.accweaken / (this.resources.size || 1) *
            accumulated.akkgrow / (this.resources.size || 1)
        );
        if (this.hackRatio > 0.80) {
            if (!this.didTrigger) {
                this.didTrigger = true;
                // this.ns.toast(`Hack ratio above 80%: ${(this.hackRatio * 100).toFixed(2)}%. get more nodes.`, 'warning', null);
            }
        }
        if (this.hackRatio < 0.5 && this.didTrigger) {
            this.didTrigger = false;
        }
    }

    async runNode(node: Node) {
        const nodeResources = this.resources.get(node.id)!;

        const currentMoney = node.moneyAvailable / node.maxMoney;
        const missingSecurity = (node.securityLevel - node.minSecurity);

        if (node.maxMoney && missingSecurity > 10) {
            // we do weakening
            const weakenThreadsNeeded = Math.ceil(missingSecurity / await this.callCached('weakenAnalyze', 1, cores)) - nodeResources.weakenNodes;
            nodeResources.weakenNodesNeeded = weakenThreadsNeeded + nodeResources.weakenNodes;
            if (weakenThreadsNeeded > 0) {
                const threadsAvailable = Math.floor(Math.min(weakenThreadsNeeded, this.pool.freeMemory / (1.75)));
                if (threadsAvailable > 0) {
                    this.callThreaded('weaken', threadsAvailable, true, node.id, { threads: '$$THREADS' as unknown as number }).finally(() => {
                        nodeResources.weakenNodes -= threadsAvailable;
                        this.pool.free(threadsAvailable * 1.75);
                    });
                    this.pool.block(threadsAvailable * 1.75);
                    nodeResources.weakenNodes += threadsAvailable;
                }
            }
        } else {
            nodeResources.weakenNodesNeeded = 0;
        }
        if (node.maxMoney && currentMoney < 0.95) {
            // we do growing
            let growThreadsNeeded;
            if (currentMoney === 0) {
                growThreadsNeeded = 100;
            } else {
                growThreadsNeeded = Math.floor(await this.callCached('growthAnalyze', node.id, 1 / currentMoney, cores)) - nodeResources.growNodes;
            }
            nodeResources.growNodesNeeded = growThreadsNeeded + nodeResources.growNodes;
            if (growThreadsNeeded > 0) {
                const threadsAvailable = Math.floor(Math.min(growThreadsNeeded / 2, this.pool.freeMemory / (1.75)));
                if (threadsAvailable > 0) {
                    this.callThreaded('grow', threadsAvailable, true, node.id, { threads: '$$THREADS' as unknown as number }).finally(() => {
                        nodeResources.growNodes -= threadsAvailable;
                        this.pool.free(threadsAvailable * 1.75);
                    });
                    this.pool.block(threadsAvailable * 1.75);
                    nodeResources.growNodes += threadsAvailable;
                }
            }
        } else {
            nodeResources.growNodesNeeded = 0;
        }
        if (node.maxMoney && currentMoney > 0.80 && node.isHackable) {
            // we do hacking
            const hackThreadsNeeded = Math.floor(await this.callCached('hackAnalyzeThreads', node.id, node.moneyAvailable * 0.1)) - nodeResources.hackNodes;
            nodeResources.hackNodesNeeded = hackThreadsNeeded + nodeResources.hackNodes;
            if (hackThreadsNeeded > 0) {
                const threadsAvailable = Math.floor(Math.min(hackThreadsNeeded, this.pool.freeMemory / (1.7)));
                if (threadsAvailable > 0) {
                    this.callThreaded('hack', threadsAvailable, true, node.id, { threads: '$$THREADS' as unknown as number }).finally(() => {
                        nodeResources.hackNodes -= threadsAvailable;
                        this.pool.free(threadsAvailable * 1.70);
                    });
                    this.pool.block(threadsAvailable * 1.70);
                    nodeResources.hackNodes += threadsAvailable;
                }
            }
        } else {
            nodeResources.hackNodesNeeded = 0;
        }
    }
}
