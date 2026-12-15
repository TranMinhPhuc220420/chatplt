/**
 * A tiny, dependency-free syntax highlighter for chat code blocks (well under
 * 2 KB minified, so it fits the Workers bundle budget). It isn't a parser: one
 * regex pass picks out comments, strings, numbers and words, then words are
 * classified as keywords, literals or function calls. That is enough colour to
 * read code at a glance in every common language a model answers with.
 */

export type TokenType = "plain" | "comment" | "string" | "number" | "keyword" | "literal" | "function" | "meta";
export interface Token {
  type: TokenType;
  text: string;
}

const KEYWORDS = new Set(
  (
    // JS / TS
    "async await break case catch class const continue debugger default delete do else enum export extends " +
    "finally for from function if implements import in instanceof interface let new of private protected public " +
    "readonly return static super switch this throw try type typeof var void while with yield satisfies keyof as " +
    // Python
    "and assert def del elif except global is lambda nonlocal not or pass raise self match " +
    // Go / Rust / Java / C-family
    "chan defer fn func go impl loop map mod move mut package pub range ref select struct trait use where " +
    "abstract final throws char int long short float double bool boolean string unsigned signed sizeof " +
    // Shell
    "then fi esac done elif echo export local"
  ).split(" "),
);

const LITERALS = new Set("true false null undefined None True False nil NaN Infinity".split(" "));

const SQL_KEYWORDS = new Set(
  (
    "select from where and or not insert into values update set delete create table index view drop alter add " +
    "join left right inner outer full on as group by order having limit offset distinct union all case when then " +
    "else end primary key foreign references default null is in exists like between returning with asc desc"
  ).split(" "),
);

const HASH_COMMENTS = new Set(["python", "py", "bash", "sh", "shell", "zsh", "console", "yaml", "yml", "toml", "ruby", "rb", "r", "dockerfile", "makefile", "ini", "conf", "perl", "elixir"]);
const DASH_COMMENTS = new Set(["sql", "lua", "haskell", "hs", "psql", "postgres", "postgresql", "sqlite", "mysql"]);
const PLAIN = new Set(["text", "txt", "plaintext", "plain", "markdown", "md", "csv", "log", "output", "diff"]);

const STRINGS = String.raw`"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|` + "`(?:\\\\.|[^`\\\\])*`?";
const NUMBER = String.raw`\b(?:0x[\da-fA-F_]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?)\b`;
const WORD = String.raw`[A-Za-z_$][\w$]*`;
const META = String.raw`@[A-Za-z_][\w.]*`;

const cache = new Map<string, RegExp>();

function tokenizer(lang: string): RegExp {
  let re = cache.get(lang);
  if (re) return re;
  const comment = HASH_COMMENTS.has(lang)
    ? "#.*"
    : DASH_COMMENTS.has(lang)
      ? String.raw`--.*|/\*[\s\S]*?(?:\*/|$)`
      : lang === "json"
        ? "(?!)"
        : lang === "html" || lang === "xml" || lang === "svg"
          ? String.raw`<!--[\s\S]*?(?:-->|$)`
          : String.raw`//.*|/\*[\s\S]*?(?:\*/|$)`;
  // Strings come before comments so `"http://…"` stays one string.
  re = new RegExp(`(${STRINGS})|(${comment})|(${META})|(${NUMBER})|(${WORD})`, "g");
  cache.set(lang, re);
  return re;
}

/** Splits `code` into coloured tokens. Unknown languages get the C-like rules. */
export function highlight(code: string, language = ""): Token[] {
  const lang = language.toLowerCase();
  if (PLAIN.has(lang) || code.length > 50_000) return [{ type: "plain", text: code }];
  const sql = DASH_COMMENTS.has(lang) && lang !== "lua" && lang !== "haskell" && lang !== "hs";
  const re = tokenizer(lang);
  const tokens: Token[] = [];
  const push = (type: TokenType, text: string) => {
    const prev = tokens.at(-1);
    if (prev && prev.type === type) prev.text += text;
    else tokens.push({ type, text });
  };

  let last = 0;
  re.lastIndex = 0;
  for (let m = re.exec(code); m; m = re.exec(code)) {
    if (m[0] === "") {
      re.lastIndex++;
      continue;
    }
    if (m.index > last) push("plain", code.slice(last, m.index));
    last = m.index + m[0].length;
    const [text, str, comment, meta, num, word] = m;
    if (str) push("string", text);
    else if (comment) push("comment", text);
    else if (meta) push("meta", text);
    else if (num) push("number", text);
    else if (word) {
      if (LITERALS.has(word)) push("literal", text);
      else if (sql ? SQL_KEYWORDS.has(word.toLowerCase()) : KEYWORDS.has(word)) push("keyword", text);
      else if (/^\s*\(/.test(code.slice(last, last + 8))) push("function", text);
      else push("plain", text);
    }
  }
  if (last < code.length) push("plain", code.slice(last));
  return tokens;
}
