import { BaseModule } from "../globalContext";
import { delay } from "../helper";
import { Node, ResourceModule } from "./resourceModule";

const cores = 1;

export class HackModule extends BaseModule {
    static timeout = 3000; // every minute

    resources: Map<string, { hackNodes: number, growNodes: number, weakenNodes: number }> = new Map();

    async update() {
        const resourceModule = this.getModule(ResourceModule);
        const hackableNodes = resourceModule.getHackableNodes();
        // console.log(`Found ${hackableNodes.length} hackable nodes`, hackableNodes.map(n => n.id).join(', '));
        for (const node of hackableNodes) {
            // check if node already active!
            if (!this.resources.has(node.id)) {
                this.resources.set(node.id, {
                    hackNodes: 0,
                    weakenNodes: 0,
                    growNodes: 0
                })
            }
            await this.runNode(resourceModule, node)
        };
    }

    async runNode(resourceModule: ResourceModule, node: Node) {
        const nodeResources = this.resources.get(node.id)!;

        const currentMoney = node.moneyAvailable / node.maxMoney;
        const missingSecurity = (node.securityLevel - node.minSecurity);

        // console.log(`Running node ${node.id}, currentMoney: ${currentMoney.toFixed(2)}, missingSecurity: ${missingSecurity.toFixed(0)}`);

        if (missingSecurity > 10) {
            // we do weakening
            const weakenThreadsNeeded = Math.ceil(missingSecurity / await this.callCached('weakenAnalyze', 1, cores)) - nodeResources.weakenNodes;
            if (weakenThreadsNeeded > 0) {
                const totalRam = await resourceModule.getGlobalAvailableRam(1.75);
                const threadsAvailable = Math.min(weakenThreadsNeeded, Math.floor(totalRam / (1.75)));
                if (threadsAvailable > 0) {
                    this.callThreaded('weaken', threadsAvailable, true, node.id, { threads: '$$THREADS' as unknown as number }).then(() => {
                        nodeResources.weakenNodes -= threadsAvailable;
                        console.log(`Finished weakening on node ${node.id} with ${threadsAvailable}`);
                    });
                    nodeResources.weakenNodes += threadsAvailable;
                    console.log(`Weakening node ${node.id} with ${threadsAvailable} threads, ${weakenThreadsNeeded} needed, ${totalRam} ram available`);
                }
            }
        }
        await delay(10);
        if (currentMoney < 0.95) {
            // we do growing
            const growThreadsNeeded = Math.floor(await this.callCached('growthAnalyze', node.id, 1 / currentMoney, cores)) - nodeResources.growNodes;
            if (growThreadsNeeded > 0) {
                const totalRam = await resourceModule.getGlobalAvailableRam(1.75);
                const threadsAvailable = Math.min(growThreadsNeeded, Math.floor(totalRam / (1.75)));
                if (threadsAvailable > 0) {
                    this.callThreaded('grow', threadsAvailable, true, node.id, { threads: '$$THREADS' as unknown as number }).then(() => {
                        nodeResources.growNodes -= threadsAvailable;
                        console.log(`Finished growing on node ${node.id} with ${threadsAvailable}`);
                    });
                    nodeResources.growNodes += threadsAvailable;
                    console.log(`Growing node ${node.id} with ${threadsAvailable} threads, ${growThreadsNeeded} needed, ${totalRam} ram available`);
                }
            }
        }
        await delay(10);
        if (currentMoney > 0.80 && node.isHackable) {
            // we do hacking
            const hackThreadsNeeded = Math.floor(await this.callCached('hackAnalyzeThreads', node.id, node.moneyAvailable * 0.1)) - nodeResources.hackNodes;
            if (hackThreadsNeeded > 0) {
                const totalRam = await resourceModule.getGlobalAvailableRam(1.7);
                const threadsAvailable = Math.min(hackThreadsNeeded, Math.floor(totalRam / (1.7)));
                if (threadsAvailable > 0) {
                    this.callThreaded('hack', threadsAvailable, true, node.id, { threads: '$$THREADS' as unknown as number }).then(() => {
                        nodeResources.hackNodes -= threadsAvailable;
                        console.log(`Finished hacking on node ${node.id} with ${threadsAvailable}`);
                    });
                    nodeResources.hackNodes += threadsAvailable;
                    console.log(`Hacking node ${node.id} with ${threadsAvailable} threads, ${hackThreadsNeeded} needed, ${totalRam} ram available`);
                }
            }
        }
        await delay(10);
    }
}
