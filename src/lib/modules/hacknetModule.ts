import { HacknetMultipliers } from "@ns";
import { BaseModule } from "../globalContext";

export class HacknetModule extends BaseModule {
    static timeout = 10000; // all 10 seconds
    multipliers!: HacknetMultipliers;
    numNodes!: number;

    async update() {
        // Update hacknet stats
    }

    async init() {
        console.log("Initializing HacknetModule");
        this.multipliers = await this.callRemote('home', 'getHacknetMultipliers')
        this.numNodes = await this.callRemote('home', 'hacknet.numNodes')
        this.ns.tprint(`Hacknet Multipliers: ${JSON.stringify(this.multipliers)}`)
        this.ns.tprint(`Number of Hacknet Nodes: ${this.numNodes}`)
    }
}