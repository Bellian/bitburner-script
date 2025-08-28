import { NS, Player } from "@ns";
import { BaseModule } from "../globalContext";

export class ResourceModule extends BaseModule {

    staticlyBlockedRam = /* default ram cost for new script */ 1.6 + /* execution cost of low level commands */ 1
    nodes: Node[] = []
    user: UserStats = new UserStats();

    blockedFunds = 0

    constructor() {
        super()
        this.buildNodes()
    }

    async update() {
    }

    get funds() {
        return this.ns.getServerMoneyAvailable('home')
    }

    get availableFunds() {
        return this.funds - this.blockedFunds
    }

    freeFunds(amount: number) {
        this.blockedFunds -= amount
    }

    blockFunds(amount: number) {
        this.blockedFunds += amount
    }

    private async searchNodes(from: string) {
        var todo = new Set<string>();
        var visited = new Set<string>();
        todo.add(from);

        while (todo.size > 0) {
            const curr = todo.values().next().value!;
            todo.delete(curr);
            visited.add(curr);
            const nodes = await this.callRemote('home', 'scan', curr);
            nodes.forEach(host => {
                if (!visited.has(host)) {
                    todo.add(host);
                }
            });
        }
        return Array.from(visited);
    }

    private async buildNodes() {
        const nodes = await this.searchNodes('home');
        nodes.forEach(n => {
            if (!this.getNode(n)) {
                this.nodes.push(new Node(n));
            }
        });
    }

    getNode(id: string) {
        return this.nodes.find(n => n.id === id);
    }

    getNodeWithFreeRam(minRam: number) {
        return this.nodes.find(n => n.maxRam - n.usedRam >= minRam);
    }
}

export class UserStats extends BaseModule {
    static registerModule = false;

    player?: Player;

    constructor() {
        super();
        this.update();
    }

    async update() {
        this.player = await this.callRemote('home', 'getPlayer');
    }
}

export class Node extends BaseModule {
    static registerModule = false;
    static doesUpdate = false;

    maxMoney: number = 0;
    minSecurity: number = 0;
    numPorts: number = 0;
    requiredHackingLevel: number = 0;
    baseSecurity: number = 0;
    growth: number = 0;
    maxRam: number = 0;
    securityLevel: number = 0;
    moneyAvailable: number = 0;
    usedRam: number = 0;
    hasRootAccess: boolean = false;

    constructor(public id: string) {
        super();
    }

    async init() {
        this.ns.tprint("Initializing Node:", this.id)
        this.ns.hasRootAccess(this.id);

        this.baseSecurity = await this.callRemote('home', 'getServerBaseSecurityLevel', this.id);
        this.growth = await this.callRemote('home', 'getServerGrowth', this.id);
        this.maxRam = await this.callRemote('home', 'getServerMaxRam', this.id);
        this.securityLevel = await this.callRemote('home', 'getServerSecurityLevel', this.id);
        this.maxMoney = await this.callRemote('home', 'getServerMaxMoney', this.id);
        this.minSecurity = await this.callRemote('home', 'getServerMinSecurityLevel', this.id);
        this.numPorts = await this.callRemote('home', 'getServerNumPortsRequired', this.id);
        this.requiredHackingLevel = await this.callRemote('home', 'getServerRequiredHackingLevel', this.id);
        this.moneyAvailable = await this.callRemote('home', 'getServerMoneyAvailable', this.id);
        this.usedRam = await this.callRemote('home', 'getServerUsedRam', this.id);
        this.hasRootAccess = await this.callRemote('home', 'hasRootAccess', this.id);
    }

    updateUsedRam() {
        if (this.id === 'home') {
            // block ram here
            this.usedRam += Math.min(Math.max(this.maxRam / 10, 1.6 + 1), 1024);
        }
    }

    async update() {
        this.ns.print("Updating Node:", this.id)
        // update all the dynamic values
        this.moneyAvailable = await this.callRemote('home', 'getServerMoneyAvailable', this.id);
        this.usedRam = await this.callRemote('home', 'getServerUsedRam', this.id);
    }

    get isExternal() {
        return this.id !== 'home';
    }

    get isHackable() {
        return this.maxMoney > 0 && !this.hasRootAccess;
    }

}