import { NS, ScriptArg } from "@ns";
import { BaseModule, GlobalContext } from "../globalContext";
import { ResourceModule } from "./resourceModule";

interface RPCRequest {
    args: ScriptArg[];
}

export class RPCModule extends BaseModule {
    static doesUpdate = false

    async init() {
        this.gi.setInterval(() => {
            const message = this.gi.ns.readPort(2);
            if (!message || message === 'NULL PORT DATA') {
                return;
            }
            this.handleRPC(message);
        }, 100);
    }

    // will be handled by online script
    async handleRPC(request: RPCRequest) {
        console.log("Handling RPC request:", request);
        switch (request.args[1]) {
            default:
                return RPCModule.printHelp(this.gi.ns);
            case 'nodes':
                switch (request.args[2]) {
                    case 'list':
                    default:
                        return this.listNodes();
                }
            case 'connect':
                return this.gi.ns.tprint(this.gi.getModule(ResourceModule).getPathToNode('home', request.args[2] as string)?.map(n => `connect ${n};`).join(' '));
            case 'backdoor':
                return this.gi.ns.tprint(this.gi.getModule(ResourceModule).getPathToNode('home', request.args[2] as string)?.map(n => `connect ${n};`).join(' ') + ' backdoor;');
        }
    }

    listNodes() {
        this.gi.getModule(ResourceModule).nodes.forEach(n => {
            this.gi.ns.tprint(`Node ${n.id}, Free RAM: ${n.getFreeRam()}/${n.persistentData.maxRam}, Funds: ${n.moneyAvailable}/${n.persistentData.maxMoney}, Hackable: ${n.isHackable}`);
        });
    }







    // STATIC CLI PART!

    // will handle the CLI call
    static async handleCLI(ns: NS) {
        switch (ns.args[1]) {
            case 'buy':
                switch (ns.args[2]) {
                    case 'list':
                    default:
                        return this.listBuy(ns);
                }
            default:
                ns.writePort(2, {
                    args: ns.args
                });
                return;
            case 'help':
                return this.printHelp(ns);

        }
    }

    static printHelp(ns: NS) {
        ns.tprint(`
==================================================================
CLI Commands:

        run index.ts rpc buy list: List all buy commands

        run index.ts rpc nodes list: list all found nodes

==================================================================
    `);
    }

    static listBuy(ns: NS) {
        ns.tprint(`buy Commands:
    buy BruteSSH.exe
    buy FTPCrack.exe
    buy relaySMTP.exe
    buy HTTPWorm.exe
    buy SQLInject.exe
    buy ServerProfiler.exe
    buy DeepscanV1.exe
    buy DeepscanV2.exe
    buy AutoLink.exe
    buy Formulas.exe
                `);
    }
}