import { NS } from "@ns";

export async function main(ns: NS): Promise<void> {
    const { args, func, cost, port, mid, threads } = JSON.parse(ns.args[0] as string);

    // replace threads placeholder $$THREADS in arguments
    let argsRaw = args;
    argsRaw = argsRaw.replaceAll('"$$THREADS"', threads.toString());
    const parsedArgs = JSON.parse(argsRaw);

    try {
        ns.ramOverride(cost);
        // resolve nested func path like `stock.getPrice`
        const parts = (func || '').split('.').filter(p => p.length > 0);
        if (parts.length === 0) {
            throw new Error('Empty func');
        }

        // walk to the parent of the final func so we can call with the correct `this`
        let parent: any = ns as any;
        for (let i = 0; i < parts.length - 1; i++) {
            parent = parent?.[parts[i]];
            if (parent == null) {
                throw new Error(`Invalid func path: ${func}`);
            }
        }

        const last = parts[parts.length - 1];
        const target = parent?.[last];

        if (typeof target === 'function') {
            // Call the function with its owning object as `this` and wait for the result.
            const data = await target.apply(parent, parsedArgs);
            ns.writePort(port, { mid, data });
            return;
        }

        // not a function, return the value
        ns.writePort(port, { mid, data: target });
    } catch (error) {
        // ns.toast(`Error in ${func}: ${(error as Error).message}`, 'error');
        ns.writePort(port, { mid, error });
    }
}

