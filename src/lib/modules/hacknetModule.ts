import { HacknetMultipliers } from "@ns";
import { BaseModule } from "../globalContext";
import { ResourceModule } from "./resourceModule";
import { HashCommand, promote } from "../helper";



export class HacknetModule extends BaseModule {
    static timeout = 5000; // all 5 seconds
    multipliers!: HacknetMultipliers;
    numNodes!: number;
    maxNumNodes!: number;
    hashesPriorityQueue: HashCommand[] = [];

    async update() {
        await this.buyNode();

        const haveServer = this.getModuleByName<ResourceModule>('ResourceModule').hasSFOrLevel(9)
        // Update hacknet stats
        // iterate over the nodes
        for (let i = 0; i < this.numNodes; i++) {
            // check for upgrades
            await Promise.allSettled([
                this.updateRam(i),
                this.updateLevel(i),
                this.updateCores(i),
                haveServer ? this.updateCache(i) : Promise.resolve(true),
            ]);
        }
        haveServer ? await this.spentHashes() : Promise.resolve(true);
    }

    async spentHashes() {
        const hashes = await this.call('hacknet.numHashes');
        this.hashesPriorityQueue.sort((a, b) => b.priority - a.priority);
        if (this.hashesPriorityQueue.length === 0) {
            // just buy money
            this.call('hacknet.spendHashes', 'Sell for Money', '', Math.floor(hashes / 4));
        } else {
            {
                const cost = await this.call('hacknet.hashCost', this.hashesPriorityQueue[0].type);
                if (hashes >= cost) {
                    await this.call('hacknet.spendHashes', this.hashesPriorityQueue[0].type, this.hashesPriorityQueue[0].arg ?? '');
                    this.hashesPriorityQueue[0].lastRun = Date.now();
                    console.log('Called:', this.hashesPriorityQueue[0].type, this.hashesPriorityQueue[0].arg);
                } else {
                    this.call('hacknet.spendHashes', 'Sell for Money', '', Math.ceil((hashes / 10) / 4));
                    this.hashesPriorityQueue[0].lastRun = Date.now();
                    console.log('Called: Sell for Money');
                }
            }
        }

    }

    get availableFunds() {
        return this.getModuleByName<ResourceModule>('ResourceModule').availableFunds * this.getModuleByName<ResourceModule>('ResourceModule').resourceScales.sHacknet;
    }

    async updateLevel(i) {
        const cost = await this.call('hacknet.getLevelUpgradeCost', i, 10);
        if (cost < this.availableFunds) {
            this.getModuleByName<ResourceModule>('ResourceModule').blockFunds(cost);
            await this.call('hacknet.upgradeLevel', i, 10);
        }
        return true;
    }
    async updateCache(i) {
        const cost = await this.call('hacknet.getCacheUpgradeCost', i, 1);
        if (cost < this.availableFunds) {
            this.getModuleByName<ResourceModule>('ResourceModule').blockFunds(cost);
            await this.call('hacknet.upgradeCache', i, 1);
        }
        return true;
    }
    async updateCores(i) {
        const cost = await this.call('hacknet.getCoreUpgradeCost', i, 1);
        if (cost < this.availableFunds) {
            this.getModuleByName<ResourceModule>('ResourceModule').blockFunds(cost);
            await this.call('hacknet.upgradeCore', i, 1);
        }
        return true;
    }
    async updateRam(i) {
        const cost = await this.call('hacknet.getRamUpgradeCost', i, 1);
        if (cost < this.availableFunds) {
            this.getModuleByName<ResourceModule>('ResourceModule').blockFunds(cost);
            await this.call('hacknet.upgradeRam', i, 1);
        }
        return true;
    }
    async buyNode() {
        if (this.numNodes >= this.maxNumNodes) {
            return;
        }
        const cost = await this.call('hacknet.getPurchaseNodeCost');
        if (cost < this.availableFunds) {
            this.getModuleByName<ResourceModule>('ResourceModule').blockFunds(cost);
            await this.call('hacknet.purchaseNode');
            this.numNodes++;
        }
        return true;
    }

    async init() {
        promote('__hacknet', this)
        this.multipliers = await this.call('getHacknetMultipliers')
        this.numNodes = await this.call('hacknet.numNodes')
        this.maxNumNodes = await this.call('hacknet.maxNumNodes');
    }
}