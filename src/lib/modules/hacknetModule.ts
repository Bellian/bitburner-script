import { HacknetMultipliers } from "@ns";
import { BaseModule, GlobalContext } from "../globalContext";
import { ResourceModule } from "./resourceModule";
import { promote } from "../helper";

export class HacknetModule extends BaseModule {
    static timeout = 10000; // all 10 seconds
    multipliers!: HacknetMultipliers;
    numNodes!: number;

    async update() {
        await this.buyNode();
        // Update hacknet stats
        // iterate over the nodes
        for (let i = 0; i < this.numNodes; i++) {
            const stats = await this.call('hacknet.getNodeStats', i);
            // check for upgrades
            await Promise.allSettled([
                this.updateRam(i),
                this.updateLevel(i),
                this.updateCores(i),
                this.updateCache(i),
            ]);

        }
    }

    get availableFunds() {
        return this.getModule(ResourceModule).availableFunds * this.getModule(ResourceModule).resourceScales.sHacknet;
    }

    async updateLevel(i) {
        const cost = await this.call('hacknet.getLevelUpgradeCost', i, 10);
        if (cost < this.availableFunds) {
            this.getModule(ResourceModule).blockFunds(cost);
            await this.call('hacknet.upgradeLevel', i, 10);
        }
        return true;
    }
    async updateCache(i) {
        const cost = await this.call('hacknet.getCacheUpgradeCost', i, 1);
        if (cost < this.availableFunds) {
            this.getModule(ResourceModule).blockFunds(cost);
            await this.call('hacknet.upgradeCache', i, 1);
        }
        return true;
    }
    async updateCores(i) {
        const cost = await this.call('hacknet.getCoreUpgradeCost', i, 1);
        if (cost < this.availableFunds) {
            this.getModule(ResourceModule).blockFunds(cost);
            await this.call('hacknet.upgradeCore', i, 1);
        }
        return true;
    }
    async updateRam(i) {
        const cost = await this.call('hacknet.getRamUpgradeCost', i, 1);
        if (cost < this.availableFunds) {
            this.getModule(ResourceModule).blockFunds(cost);
            await this.call('hacknet.upgradeRam', i, 1);
        }
        return true;
    }
    async buyNode() {
        const cost = await this.call('hacknet.getPurchaseNodeCost');
        if (cost < this.availableFunds) {
            this.getModule(ResourceModule).blockFunds(cost);
            await this.call('hacknet.purchaseNode');
            this.numNodes++;
        }
        return true;
    }

    async init() {
        promote('__hacknet', this)
        this.multipliers = await this.call('getHacknetMultipliers')
        this.numNodes = await this.call('hacknet.numNodes')
    }
}