// A deliberately small Markdown renderer (headings, bullets, bold) for AI answers.
// It builds React elements, never raw HTML, so model output cannot inject markup.
function inline(s: string) {
  return s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith("**") && p.endsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : p));
}

export function Markdown({ text }: { text: string }) {
  const out: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) out.push(<ul key={out.length}>{list.map((l, i) => <li key={i}>{inline(l)}</li>)}</ul>);
    list = [];
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (/^[-*] /.test(line)) { list.push(line.slice(2)); continue; }
    flush();
    if (!line) continue;
    const h = line.match(/^#{1,4} (.*)/);
    out.push(h ? <h3 key={out.length}>{inline(h[1])}</h3> : <p key={out.length}>{inline(line)}</p>);
  }
  flush();
  return <>{out}</>;
}
