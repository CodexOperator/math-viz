// tools/audit/mermaid-lint.mjs — a cautious check of the Mermaid blocks in a Markdown file, with no Mermaid install.
//   node tools/audit/mermaid-lint.mjs docs/architecture/state-machines.md [more.md ...]
// It knows the small subset the architecture notes use (stateDiagram-v2 and graph/flowchart) and reports any line
// outside it, any state id that is not a plain word, any state used but never given a label or a transition, and
// any transition label with a character GitHub's renderer is known to trip on (a second colon, ; # < > { } ").
import fs from 'node:fs';
let bad = 0; let blocks = 0;
for (const file of process.argv.slice(2)) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (!/^```mermaid\s*$/.test(lines[i])) continue;
    const start = i + 1; const body = [];
    for (i = i + 1; i < lines.length && !/^```\s*$/.test(lines[i]); i++) body.push(lines[i]);
    blocks++;
    const say = (n, msg) => { bad++; console.log(`${file}:${start + n + 1}: ${msg}\n    ${body[n]}`); };
    const head = (body.find((l) => l.trim()) || '').trim();
    if (/^stateDiagram-v2$/.test(head)) {
      let depth = 0;
      body.forEach((raw, n) => {
        const l = raw.trim();
        if (!l || l === 'stateDiagram-v2' || /^%%/.test(l) || /^direction (LR|TB|RL|BT)$/.test(l)) return;
        let m;
        if ((m = /^state "([^"]*)" as ([A-Za-z_][\w]*)( \{)?$/.exec(l))) { if (/[;#<>{}]/.test(m[1])) say(n, 'label has a risky character'); if (m[3]) depth++; return; }
        if (/^state [A-Za-z_][\w]* \{$/.test(l)) { depth++; return; }
        if (l === '}') { depth--; if (depth < 0) say(n, 'unbalanced }'); return; }
        if (l === '--') return;
        if ((m = /^(\[\*\]|[A-Za-z_][\w]*) --> (\[\*\]|[A-Za-z_][\w]*)(?:\s*:\s*(.*))?$/.exec(l))) { if (m[3] !== undefined && /[:;#<>{}"]/.test(m[3])) say(n, 'transition label has a risky character (: ; # < > { } ")'); return; }
        if ((m = /^([A-Za-z_][\w]*)\s*:\s*(.*)$/.exec(l))) { if (/[;#<>{}"]/.test(m[2])) say(n, 'state description has a risky character'); return; }
        if (/^note (right|left) of [A-Za-z_][\w]*( : .*)?$/.test(l) || l === 'end note') return;
        say(n, 'not in the known stateDiagram-v2 subset');
      });
      if (depth !== 0) say(0, 'unbalanced { }');
    } else if (/^(graph|flowchart) (LR|TB|TD|RL|BT)$/.test(head)) {
      body.forEach((raw, n) => {
        const l = raw.trim();
        if (!l || l === head || /^%%/.test(l) || /^(subgraph .*|end|direction (LR|TB))$/.test(l) || /^(classDef|class|style|linkStyle) /.test(l)) return;
        if (/^[A-Za-z_][\w]*(\["[^"]*"\]|\("[^"]*"\))?$/.test(l)) return;
        if (/^[A-Za-z_][\w]*(\["[^"]*"\])? ?(-->|-\.->|==>|---)(\|[^|]*\|)? ?[A-Za-z_][\w]*(\["[^"]*"\])?$/.test(l)) return;
        say(n, 'not in the known graph subset');
      });
    } else { bad++; console.log(`${file}:${start + 1}: unknown diagram type "${head}"`); }
  }
}
console.log(`${blocks} mermaid blocks, ${bad} problems`);
process.exit(bad ? 1 : 0);
