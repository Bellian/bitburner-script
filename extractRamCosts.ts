import * as fs from 'fs';

const filePath = 'NetscriptDefinitions.d.ts';
const content = fs.readFileSync(filePath, 'utf-8');

const lines = content.split('\n');
const functions = {};
const stack: string[] = [];

let i = 0;
while (i < lines.length) {
    const line = lines[i].trim();

    if (!line.startsWith('*') && !line.startsWith('/')) {
        const interfaceMatch = line.match(/(\w+)(\s=)?(:)?\s\{$/);
        if (interfaceMatch) {
            console.log('+', interfaceMatch[1])
            if (interfaceMatch[1] != 'NS') {
                stack.push(interfaceMatch[1])
            }
        }

        if (line.startsWith('}') || line.endsWith('};')) {
            console.log('-', stack.pop())
        }
    }


    if (line.includes('RAM cost:')) {
        const costMatch = line.match(/RAM cost:\s*([\d.]+)/);
        if (costMatch) {
            const cost = +costMatch[1];
            // Find the next function signature
            let j = i + 1;
            while (j < lines.length) {
                const line = lines[j].trim();
                if (line !== '*/') {
                    j++;
                    continue
                }
                const funcLine = lines[j + 1].trim();
                const nameMatch = funcLine.match(/(\w+)\s*\(/);
                if (nameMatch) {
                    let name = nameMatch[1];
                    if (stack.length > 0) {
                        name = stack.join('.') + '.' + name;
                    }
                    functions[name] = cost;
                    console.log(name)
                }
                break;
            }
        }
    }
    i++;
}

const json = JSON.stringify(functions, null, 2);
fs.writeFileSync('ramCosts2.json', json);
console.log('Extracted', Object.keys(functions).length, 'functions');
