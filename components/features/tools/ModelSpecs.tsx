import { IconChevronDown, IconStar } from "@tabler/icons-react";

import { Fact } from "@/components/features/tools/Fact";
import { Badge } from "@/components/ui/badge";
import type {
  ModelBenchmarks,
  OpenRouterEndpoint,
  OpenRouterModel,
} from "@/lib/integrations/openrouter";
import {
  bestUptime,
  capabilities,
  contextInPages,
  formatReleased,
  formatTokens,
  formatUsd,
  modalityLabels,
  modelDisplayName,
  percentileBelow,
} from "@/lib/model-facts";

type SpecsProps = {
  model: OpenRouterModel;
  endpoints: OpenRouterEndpoint[];
  /** Every model OpenRouter lists — what "better than N%" is measured against. */
  peers: OpenRouterModel[];
  /** OpenRouter also serves this model as a rate-limited `:free` variant. */
  hasFreeVariant: boolean;
  tier: string;
  /** The task picker currently recommends this model. */
  recommended: boolean;
  bestFor: string;
  /** Save, Try and Compare, rendered by the page. */
  actions: React.ReactNode;
};

const BENCHMARKS: { key: keyof ModelBenchmarks; label: string }[] = [
  { key: "coding", label: "Coding" },
  { key: "agentic", label: "Agentic work" },
  { key: "intelligence", label: "Overall" },
];

/** A percentile over a handful of models is noise dressed up as a fact. */
const MIN_PEERS = 20;

const money = (value: number | null) =>
  value === null ? "—" : formatUsd(value);

/**
 * The selected model's inspector (2026-12 tool page redesign; VIB-107 for
 * the data): tier and recommendation, the five facts people choose on,
 * capabilities, then the numbers a developer wiring up an API wants behind
 * a native <details> toggle. The actions ride in as `actions`.
 */
export function ModelSpecs({
  model,
  endpoints,
  peers,
  hasFreeVariant,
  tier,
  recommended,
  bestFor,
  actions,
}: SpecsProps) {
  const { input, output } = model.price;
  const uptime = bestUptime(endpoints.map((endpoint) => endpoint.uptime));
  const reads = modalityLabels(model.inputs);
  const canDo = capabilities(model.parameters).filter((c) => c.supported);

  const goodAt = BENCHMARKS.flatMap(({ key, label }) => {
    const score = model.benchmarks?.[key];
    if (score === null || score === undefined) return [];
    const scores = peers.flatMap((peer) => {
      const value = peer.benchmarks?.[key];
      return value === null || value === undefined ? [] : [value];
    });
    if (scores.length < MIN_PEERS) return [];
    return [`${label}: better than ${percentileBelow(scores, score)}%`];
  });

  // The list endpoint omits long-context bands on some models; the provider
  // charging the list price carries them.
  const longContext =
    model.longContext ??
    endpoints.find((endpoint) => endpoint.price.input === input)?.longContext ??
    null;
  const maxPrompt =
    endpoints.find((endpoint) => endpoint.maxPrompt !== null)?.maxPrompt ??
    null;

  const rows: [string, React.ReactNode][] = [];
  if (input !== null && output !== null) {
    rows.push([
      "Input / Output",
      <>
        {formatUsd(input)} in · {formatUsd(output)} out per 1M
        {hasFreeVariant ? (
          <span className="text-success block">Free version too</span>
        ) : null}
      </>,
    ]);
  }
  if (model.contextLength) {
    rows.push([
      "Context window",
      `${formatTokens(model.contextLength)} tokens (${contextInPages(model.contextLength).replace("about ", "~")})`,
    ]);
  }
  if (reads.length) rows.push(["Modalities", reads.join(" · ")]);
  if (uptime !== null) {
    rows.push([
      "Reliability",
      <span key="up" className="text-success">
        {uptime.toFixed(2)}% uptime, last 24h
      </span>,
    ]);
  }
  if (model.created) rows.push(["Released", formatReleased(model.created)]);

  return (
    <section
      aria-labelledby="model-inspector"
      className="bg-card border-border flex flex-col gap-gutter-sm rounded-2xl border p-card-sm md:gap-gutter md:p-card"
    >
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-1">
          <span className="bg-primary/10 text-primary-ink rounded-sm px-2 py-0.5 text-[0.6875rem] leading-4 font-medium">
            {tier}
          </span>
          {recommended ? (
            <span className="bg-highlight text-highlight-foreground inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[0.6875rem] leading-4 font-medium">
              <IconStar aria-hidden className="size-3" />
              Recommended
            </span>
          ) : null}
        </div>
        <h2 id="model-inspector" className="font-heading mt-1 text-[1.375rem] leading-7 font-semibold">
          {modelDisplayName(model.name)}
        </h2>
        <p className="text-muted-foreground text-[0.8125rem] leading-[1.125rem]">
          Best for {bestFor.charAt(0).toLowerCase() + bestFor.slice(1)}
        </p>
      </div>

      <dl className="bg-secondary border-border flex flex-col gap-1 rounded-xl border p-[calc(var(--card-pad)/2)] text-[0.8125rem] leading-[1.125rem] md:gap-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground shrink-0">{label}</dt>
            <dd className="text-right text-[0.6875rem] font-medium tabular-nums md:text-xs">{value}</dd>
          </div>
        ))}
      </dl>

      {canDo.length ? (
        <div className="flex flex-col gap-1">
          <span className="text-muted-foreground sr-only text-[0.6875rem] font-medium md:not-sr-only">
            Capabilities
          </span>
          <ul className="flex flex-wrap gap-1">
            {canDo.map((c) => (
              <li
                key={c.label}
                className="bg-success/15 text-success-ink rounded-sm px-2 py-0.5 text-[0.6875rem] leading-4 font-medium"
              >
                {c.label}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <details className="group bg-secondary border-border rounded-xl border">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-medium [&::-webkit-details-marker]:hidden">
          Advanced details
          <IconChevronDown
            aria-hidden
            className="text-muted-foreground size-4.5 transition-transform group-open:rotate-180"
          />
        </summary>

        <div className="border-border space-y-5 border-t px-3 pt-1 pb-3">
          <dl>
            <Fact
              label="API model ID"
              value={
                <code className="bg-card border-border rounded-sm border px-1 py-0.5 text-[0.6875rem] break-all">
                  {model.id}
                </code>
              }
            />
            {hasFreeVariant ? (
              <Fact
                label="Free version"
                value={
                  <code className="bg-card border-border rounded-sm border px-1 py-0.5 text-[0.6875rem] break-all">
                    {model.id}:free
                  </code>
                }
              />
            ) : null}
            {model.maxOutput ? (
              <Fact
                label="Max output"
                value={`${formatTokens(model.maxOutput)} tokens`}
              />
            ) : null}
            {maxPrompt ? (
              <Fact
                label="Max input"
                value={`${formatTokens(maxPrompt)} tokens`}
              />
            ) : null}
            {model.price.cacheRead !== null ? (
              <Fact
                label="Cached input"
                value={`${formatUsd(model.price.cacheRead)} per 1M`}
              />
            ) : null}
            {longContext &&
            longContext.input !== null &&
            longContext.output !== null ? (
              <Fact
                label={`Prompts over ${formatTokens(longContext.fromTokens)}`}
                value={`${formatUsd(longContext.input)} in · ${formatUsd(longContext.output)} out per 1M`}
              />
            ) : null}
            {model.knowledgeCutoff ? (
              <Fact label="Knowledge cutoff" value={model.knowledgeCutoff} />
            ) : null}
            {model.tokenizer ? (
              <Fact label="Tokenizer" value={model.tokenizer} />
            ) : null}
            {goodAt.length ? (
              <Fact label="Good at" value={goodAt.join(" · ")} />
            ) : null}
            {BENCHMARKS.map(({ key, label }) => {
              const score = model.benchmarks?.[key];
              return score === null || score === undefined ? null : (
                <Fact
                  key={key}
                  label={`${label} index`}
                  value={score.toFixed(1)}
                />
              );
            })}
          </dl>

          {endpoints.length ? (
            <div>
              <h3 className="text-sm font-medium">Providers</h3>
              <p className="text-muted-foreground mt-1 text-xs">
                The same model, hosted by different companies. OpenRouter picks
                one per request and falls back to the next if it fails.
              </p>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[34rem] text-sm">
                  <thead className="text-muted-foreground text-xs">
                    <tr className="border-b">
                      <th
                        scope="col"
                        className="py-2 pr-3 text-left font-medium"
                      >
                        Provider
                      </th>
                      <th
                        scope="col"
                        className="py-2 pr-3 text-right font-medium"
                      >
                        Input /1M
                      </th>
                      <th
                        scope="col"
                        className="py-2 pr-3 text-right font-medium"
                      >
                        Output /1M
                      </th>
                      <th
                        scope="col"
                        className="py-2 pr-3 text-right font-medium"
                      >
                        Cached /1M
                      </th>
                      <th
                        scope="col"
                        className="py-2 pr-3 text-right font-medium"
                      >
                        Max output
                      </th>
                      <th scope="col" className="py-2 text-right font-medium">
                        Uptime 24h
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {endpoints.map((endpoint, index) => (
                      <tr
                        key={`${endpoint.label}-${index}`}
                        className="border-b last:border-b-0"
                      >
                        <th
                          scope="row"
                          className="py-2 pr-3 text-left font-medium"
                        >
                          {endpoint.label}
                          {endpoint.degraded ? (
                            <Badge variant="outline" className="ml-2">
                              Degraded
                            </Badge>
                          ) : null}
                        </th>
                        <td className="py-2 pr-3 text-right tabular-nums">
                          {money(endpoint.price.input)}
                        </td>
                        <td className="py-2 pr-3 text-right tabular-nums">
                          {money(endpoint.price.output)}
                        </td>
                        <td className="py-2 pr-3 text-right tabular-nums">
                          {money(endpoint.price.cacheRead)}
                        </td>
                        <td className="py-2 pr-3 text-right tabular-nums">
                          {endpoint.maxOutput
                            ? formatTokens(endpoint.maxOutput)
                            : "—"}
                        </td>
                        <td className="py-2 text-right tabular-nums">
                          {endpoint.uptime !== null
                            ? `${endpoint.uptime.toFixed(2)}%`
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          {model.parameters.length ? (
            <div>
              <h3 className="text-sm font-medium">Supported parameters</h3>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {model.parameters.map((parameter) => (
                  <li key={parameter}>
                    <code className="bg-card border-border rounded-sm border px-1.5 py-0.5 text-[0.6875rem]">
                      {parameter}
                    </code>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <p className="text-muted-foreground text-xs">
            Live from{" "}
            <a
              href={`https://openrouter.ai/${model.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4"
            >
              OpenRouter
            </a>
            , refreshed hourly.
            {model.benchmarks ? " Scores from Artificial Analysis." : ""}
          </p>
        </div>
      </details>

      {actions}
    </section>
  );
}
