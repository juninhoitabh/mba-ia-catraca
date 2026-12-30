export class Html {
  readonly markup: string;

  constructor(markup: string) {
    this.markup = markup;
  }
}

type Interpolation = Html | string | number | null | undefined | Interpolation[];

const escapes: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function render(value: Interpolation): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Html) return value.markup;
  if (Array.isArray(value)) return value.map(render).join("");
  return String(value).replace(/[&<>"']/g, (char) => escapes[char]);
}

/** Every interpolated value is escaped, except the result of another `html` template. */
export function html(strings: TemplateStringsArray, ...values: Interpolation[]): Html {
  return new Html(String.raw({ raw: strings }, ...values.map(render)));
}
