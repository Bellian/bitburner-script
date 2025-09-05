import { NS, ScriptArg } from "@ns";
import { BaseModule, GlobalContext } from "../globalContext";
import { ResourceModule } from "./resourceModule";
import { padString } from "../helper";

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
                return this.gi.ns.tprint(this.gi.getModuleByName<ResourceModule>('ResourceModule').getPathToNode('home', request.args[2] as string)?.map(n => `connect ${n};`).join(' '));
            case 'backdoor':
                return this.gi.ns.tprint(this.gi.getModuleByName<ResourceModule>('ResourceModule').getPathToNode('home', request.args[2] as string)?.map(n => `connect ${n};`).join(' ') + ' backdoor;');
        }
    }

    listNodes() {
        this.gi.getModuleByName<ResourceModule>('ResourceModule').nodes.forEach(n => {
            let string = ''
            string += `Node ${padString(n.id, 20)}`;
            const freeRam = n.getFreeRam();
            const money = n.maxMoney ? (n.moneyAvailable || 0) / n.maxMoney : 0;
            if (n.isHackable) {
                string += ` - Free RAM: ${padString(freeRam.toFixed(0), 7)}, Funds: ${padString(money.toFixed(2), 6)}`;
            } else if (n.isExecutable) {
                string += ` - Free RAM: ${padString(freeRam.toFixed(0), 7)}`;
            }
            this.gi.ns.tprint(string);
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
    buy BruteSSH.exe;
    buy FTPCrack.exe;
    buy relaySMTP.exe;
    buy HTTPWorm.exe;
    buy SQLInject.exe;
    buy ServerProfiler.exe;
    buy DeepscanV1.exe;
    buy DeepscanV2.exe;
    buy AutoLink.exe;
    buy Formulas.exe;
                `);
    }
}