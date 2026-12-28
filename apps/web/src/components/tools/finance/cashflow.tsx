"use client";

import React from "react";
import BackLink from "@/components/tools/global/backlink";
import {
  formatUsd,
  parseNumericInput,
} from "@/components/tools/global/numbers";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/tools/global/card";
import { Label } from "@featul/ui/components/label";
import { Input } from "@featul/ui/components/input";
import ToolGuide from "@/components/tools/global/guide";

export default function CashFlowTool() {
  const [beginCash, setBeginCash] = React.useState("100000");
  const [operating, setOperating] = React.useState("25000");
  const [investing, setInvesting] = React.useState("-10000");
  const [financing, setFinancing] = React.useState("0");

  const netChange = React.useMemo(() => {
    return (
      parseNumericInput(operating) +
      parseNumericInput(investing) +
      parseNumericInput(financing)
    );
  }, [operating, investing, financing]);

  const endCash = React.useMemo(() => {
    return parseNumericInput(beginCash) + netChange;
  }, [beginCash, netChange]);

  return (
    <div>
      <div className="prose prose-sm sm:prose-base prose-zinc dark:prose-invert mt-6 tracking-wide">
        <h2>Cash Flow</h2>
        <p>
          Summarize cash flows by activity. Formula:{" "}
          <code>Net change = Operating + Investing + Financing</code>. Use this
          calculator to reconcile cash movement across operating, investing, and
          financing activities. Enter beginning cash and each activity’s cash
          flows to see net change and ending cash.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4">
        <Card>
          <CardHeader className="space-y-1 tracking-wide">
            <CardTitle className="text-base">Inputs</CardTitle>
            <CardDescription>
              Enter beginning cash and cash flows by activity.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 items-end">
              <div className="space-y-1">
                <Label htmlFor="begin">Beginning cash</Label>
                <Input
                  id="begin"
                  type="text"
                  value={beginCash}
                  onChange={(e) => setBeginCash(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="op">Operating cash flow</Label>
                <Input
                  id="op"
                  type="text"
                  value={operating}
                  onChange={(e) => setOperating(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="inv">Investing cash flow</Label>
                <Input
                  id="inv"
                  type="text"
                  value={investing}
                  onChange={(e) => setInvesting(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="fin">Financing cash flow</Label>
                <Input
                  id="fin"
                  type="text"
                  value={financing}
                  onChange={(e) => setFinancing(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="change">Net change</Label>
                <Input
                  id="change"
                  type="text"
                  value={formatUsd(netChange)}
                  readOnly
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="space-y-1 tracking-wide">
            <CardTitle className="text-base">Summary</CardTitle>
            <CardDescription>Net change and ending cash.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-stretch">
              <div className="rounded-md  border p-3 text-center flex flex-col items-center justify-center min-h-[72px]">
                <div className="text-xs text-accent">Net change</div>
                <div className="mt-1 font-mono text-base leading-tight text-foreground">
                  {formatUsd(netChange)}
                </div>
              </div>
              <div className="rounded-md  border p-3 text-center flex flex-col items-center justify-center min-h-[72px]">
                <div className="text-xs text-accent">Ending cash</div>
                <div className="mt-1 font-mono text-base leading-tight text-foreground">
                  {formatUsd(endCash)}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <BackLink />

        <ToolGuide>
          <div className="prose prose-sm sm:prose-base prose-zinc dark:prose-invert mt-6">
            <h3>What is cash flow?</h3>
            <p>
              Cash flow tracks money moving in and out of the business across{" "}
              <strong>operating</strong>, <strong>investing</strong>, and
              <strong> financing</strong> activities. It reveals liquidity and the
              ability to fund operations without new capital.
            </p>
            <h3>Why it matters</h3>
            <ul>
              <li>
                Shows whether growth is self‑funded or reliant on external
                financing.
              </li>
              <li>Highlights working capital needs and timing mismatches.</li>
              <li>Complements profitability metrics with real cash movement.</li>
            </ul>
            <h3>How to calculate</h3>
            <p>
              Net change = Operating + Investing + Financing. Ending cash =
              Beginning cash + Net change.
            </p>
            <h3>Example</h3>
            <p>
              Operating {formatUsd(parseNumericInput(operating))}, Investing{" "}
              {formatUsd(parseNumericInput(investing))}, Financing{" "}
              {formatUsd(parseNumericInput(financing))} ⇒ Net change{" "}
              {formatUsd(netChange)} and Ending cash {formatUsd(endCash)}.
            </p>
            <h3>Common pitfalls</h3>
            <ul>
              <li>
                Confusing profitability with cash flow; revenue recognition
                differs from cash timing.
              </li>
              <li>Ignoring deferred revenue and payables/receivables swings.</li>
              <li>
                Not separating one‑time financing activities from recurring
                operations.
              </li>
            </ul>
            <h3>FAQ</h3>
            <p>
              <strong>
                Is positive operating cash flow required to be healthy?
              </strong>{" "}
              It’s a strong signal but early growth may be investing in
              acquisition.
            </p>
            <p>
              <strong>How often should cash flow be reviewed?</strong> Monthly
              management reporting and quarterly board reviews are common.
            </p>
            <p>
              <strong>How does cash flow relate to runway?</strong> Persistent
              negative operating cash flow increases burn and shortens runway.
            </p>
          </div>
        </ToolGuide>
      </div>
    </div>
  );
}
