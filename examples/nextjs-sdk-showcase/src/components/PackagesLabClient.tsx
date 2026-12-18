"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ButtonGhost,
  ButtonPrimary,
  ButtonSecondary,
  Colors,
  Icons,
  Input,
  Loader,
  RangeSlider,
  Select,
  SelectItem,
  Stack,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  Typography,
} from "@lololabs/easyblocks-design-system";
import { reduceCSSCalc } from "@lololabs/easyblocks-reduce-css-calc";
import {
  cleanString,
  deepClone,
  deepCompare,
  dotNotationGet,
  dotNotationSet,
  uniqueId,
} from "@lololabs/easyblocks-utils";
import { ArrowRight, Calculator, Palette, Wrench } from "lucide-react";
import { SHOWCASE_PAGES } from "@/easyblocks/seeds";
import { SiteNav } from "./SiteNav";

const CALC_PRESETS = [
  "calc(100vw - 64px)",
  "calc(50% - 24px)",
  "calc(2 * (16px + 8px))",
  "calc(100vw / 3 - 12px)",
];

const PATH_PRESETS = [
  "sections.0.brand.value.en-US",
  "sections.1.headline.value.en-US",
  "sections.3.cards.1.title.value.en-US",
  "sections.2.metric2Value.value.en-US",
];

export function PackagesLabClient() {
  // Design System interactive state
  const [dsTab, setDsTab] = useState("controls");
  const [textInput, setTextInput] = useState("Architectural Studio");
  const [device, setDevice] = useState("desktop");
  const [presetMode, setPresetMode] = useState("studio");
  const [sliderPx, setSliderPx] = useState(64);
  const [enabled, setEnabled] = useState(true);
  const [actionCount, setActionCount] = useState(0);

  // reduce-css-calc interactive state
  const [calcExpr, setCalcExpr] = useState(CALC_PRESETS[0]);
  const [vwWidth, setVwWidth] = useState(1280);
  const [percentBase, setPercentBase] = useState(960);

  const calcResult = useMemo(() => {
    try {
      return {
        ok: true as const,
        value: reduceCSSCalc(calcExpr, 3, {
          vw: Number.isFinite(vwWidth) ? vwWidth : undefined,
          percent: Number.isFinite(percentBase) ? percentBase : undefined,
        }),
      };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : "Invalid calc() syntax",
      };
    }
  }, [calcExpr, vwWidth, percentBase]);

  // utils interactive state
  const seedHome = useMemo(() => SHOWCASE_PAGES[0].createDocument(1).entry, []);
  const [dotPath, setDotPath] = useState(PATH_PRESETS[1]);
  const [rawMessyString, setRawMessyString] = useState(
    "  LOLOLabs   Easyblocks   SDK  "
  );
  const [overrideVal, setOverrideVal] = useState(
    "Rebuilt for React 19 + Next 15!"
  );
  const [generatedIds, setGeneratedIds] = useState<string[]>(() => [
    "sec_demo_1",
    "sec_demo_2",
  ]);

  const resolvedDotValue = useMemo(() => {
    try {
      return dotNotationGet(seedHome, dotPath);
    } catch {
      return undefined;
    }
  }, [seedHome, dotPath]);

  const mutatedComparison = useMemo(() => {
    const mutated = deepClone(seedHome);
    try {
      dotNotationSet(mutated, dotPath, overrideVal);
    } catch {
      // Ignore invalid intermediate paths while typing
    }
    return {
      sameAsOriginal: deepCompare(seedHome, mutated),
      afterSet: dotNotationGet(mutated, dotPath),
    };
  }, [seedHome, dotPath, overrideVal]);

  return (
    <TooltipProvider>
      <div className="eb-showcase-main">
        <SiteNav />

        <section className="eb-hero-shell">
          <div className="eb-container" style={{ padding: "48px 24px 40px" }}>
            <span className="eb-kicker">
              <span className="eb-kicker-dot" />
              Supporting SDK Packages · Now Publicly Exported
            </span>
            <h1 className="eb-display-title" style={{ maxWidth: "24ch" }}>
              Design System, <em>Utils</em>, and Calc Reducer in live action.
            </h1>
            <p className="eb-lead" style={{ marginBottom: 20 }}>
              Previously locked inside Swell&apos;s private monorepo
              (`@easyblocks/*`), LOLOLabs promotes{" "}
              <code>@lololabs/easyblocks-design-system</code>,{" "}
              <code>@lololabs/easyblocks-utils</code>, and{" "}
              <code>@lololabs/easyblocks-reduce-css-calc</code> as first-class
              packages you can use directly for custom editor widgets and host
              apps.
            </p>
            <div className="eb-cta-row">
              <Link href="/studio" className="eb-cta-primary">
                <span>Inspect Built-In Properties Tab in /studio</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>

        {/* 1. Design System Gallery */}
        <section className="eb-section">
          <div className="eb-container">
            <div className="eb-section-head">
              <div>
                <div className="eb-section-label">
                  @LOLOLABS/EASYBLOCKS-DESIGN-SYSTEM
                </div>
                <h2 className="eb-section-title">
                  Original Easyblocks UI Primitives &amp; Tokens
                </h2>
                <p className="eb-section-sub">
                  The exact compact controls powering the rebuilt Properties
                  inspector, token pickers, and responsive toggles in{" "}
                  <code>/studio</code>.
                </p>
              </div>
            </div>

            <div className="eb-lab-grid">
              <div className="eb-lab-card">
                <div className="eb-lab-card-head">
                  <Palette size={15} />
                  <strong>Tabs, Inputs, Selects, Sliders & Toggles</strong>
                </div>

                <Tabs value={dsTab} onChange={setDsTab}>
                  <TabList
                    action={
                      <Tooltip>
                        <TooltipTrigger>
                          <ButtonGhost
                            icon={Icons.Master}
                            hideLabel
                            aria-label="Design system info"
                          />
                        </TooltipTrigger>
                        <TooltipContent>
                          Powered by @lololabs/easyblocks-design-system
                        </TooltipContent>
                      </Tooltip>
                    }
                  >
                    <Tab value="controls">Form Controls</Tab>
                    <Tab value="tokens">Colors & Icons</Tab>
                  </TabList>

                  <TabPanel value="controls">
                    <div style={{ paddingTop: 16 }}>
                      <Stack gap={14} align="stretch">
                        <div>
                          <Typography variant="label" color="black500">
                            Text Input ({textInput.length} chars)
                          </Typography>
                          <div style={{ marginTop: 6 }}>
                            <Input
                              value={textInput}
                              onChange={(
                                e: React.ChangeEvent<HTMLInputElement>
                              ) => setTextInput(e.target.value)}
                              controlSize="full-width"
                            />
                          </div>
                        </div>

                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr",
                            gap: 12,
                          }}
                        >
                          <div>
                            <Typography variant="label" color="black500">
                              Select Control
                            </Typography>
                            <div style={{ marginTop: 6 }}>
                              <Select
                                value={presetMode}
                                onChange={setPresetMode}
                              >
                                <SelectItem value="studio">
                                  Studio UI
                                </SelectItem>
                                <SelectItem value="classic">
                                  Classic Theme
                                </SelectItem>
                                <SelectItem value="compact">
                                  Compact Drawer
                                </SelectItem>
                              </Select>
                            </div>
                          </div>

                          <div>
                            <Typography variant="label" color="black500">
                              Device ToggleGroup ({device})
                            </Typography>
                            <div style={{ marginTop: 6, display: "flex" }}>
                              <ToggleGroup value={device} onChange={setDevice}>
                                <ToggleGroupItem value="desktop">
                                  D
                                </ToggleGroupItem>
                                <ToggleGroupItem value="tablet">
                                  T
                                </ToggleGroupItem>
                                <ToggleGroupItem value="mobile">
                                  M
                                </ToggleGroupItem>
                              </ToggleGroup>
                            </div>
                          </div>
                        </div>

                        <div>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              marginBottom: 4,
                            }}
                          >
                            <Typography variant="label" color="black500">
                              RangeSlider Spacing Preview
                            </Typography>
                            <Typography variant="label">
                              {sliderPx}px
                            </Typography>
                          </div>
                          <RangeSlider
                            min={0}
                            max={160}
                            step={4}
                            value={sliderPx}
                            onChange={(
                              e: React.ChangeEvent<HTMLInputElement>
                            ) => setSliderPx(Number(e.target.value))}
                          />
                        </div>

                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 12,
                            flexWrap: "wrap",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 10,
                            }}
                          >
                            <Toggle
                              name="ds-demo-toggle"
                              checked={enabled}
                              onChange={(
                                e: React.ChangeEvent<HTMLInputElement>
                              ) => setEnabled(e.target.checked)}
                            />
                            <Typography variant="body">
                              {enabled ? "Autosave enabled" : "Autosave paused"}
                            </Typography>
                          </div>

                          <div
                            style={{
                              display: "flex",
                              gap: 8,
                              alignItems: "center",
                            }}
                          >
                            <ButtonPrimary
                              onClick={() => setActionCount((n) => n + 1)}
                            >
                              Primary ({actionCount})
                            </ButtonPrimary>
                            <ButtonSecondary onClick={() => setActionCount(0)}>
                              Reset
                            </ButtonSecondary>
                            <Loader />
                          </div>
                        </div>
                      </Stack>
                    </div>
                  </TabPanel>

                  <TabPanel value="tokens">
                    <div style={{ paddingTop: 16 }}>
                      <Typography variant="label" color="black500">
                        Design System Palette Constants (Colors)
                      </Typography>
                      <div className="eb-swatch-grid">
                        {[
                          ["white", Colors.white],
                          ["black10", Colors.black10],
                          ["black40", Colors.black40],
                          ["black100", Colors.black100],
                          ["purple", Colors.purple],
                          ["red", Colors.red],
                        ].map(([name, val]) => (
                          <div key={name} className="eb-swatch-chip">
                            <span
                              style={{ background: val }}
                              className="eb-swatch-dot"
                            />
                            <span>
                              <strong>{name}</strong>
                              <small>{val}</small>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </TabPanel>
                </Tabs>
              </div>

              {/* 2. reduce-css-calc Lab */}
              <div className="eb-lab-card">
                <div className="eb-lab-card-head">
                  <Calculator size={15} />
                  <strong>@lololabs/easyblocks-reduce-css-calc</strong>
                </div>

                <p className="eb-lab-copy">
                  Evaluates responsive CSS <code>calc()</code> strings at known{" "}
                  <code>vw</code> and <code>%</code> widths—the same engine used
                  by <code>spacingToPx()</code> inside{" "}
                  <code>@lololabs/easyblocks-core</code>.
                </p>

                <div className="eb-filter-row" style={{ marginBottom: 14 }}>
                  {CALC_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCalcExpr(preset)}
                      className={`eb-filter-pill${
                        calcExpr === preset ? " is-active" : ""
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <Stack gap={12} align="stretch">
                  <div>
                    <Typography variant="label" color="black500">
                      CSS calc() Expression
                    </Typography>
                    <div style={{ marginTop: 6 }}>
                      <Input
                        value={calcExpr}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setCalcExpr(e.target.value)
                        }
                        controlSize="full-width"
                      />
                    </div>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 12,
                    }}
                  >
                    <div>
                      <Typography variant="label" color="black500">
                        Viewport (vw px)
                      </Typography>
                      <div style={{ marginTop: 6 }}>
                        <Input
                          type="number"
                          value={vwWidth}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setVwWidth(Number(e.target.value))
                          }
                          controlSize="full-width"
                        />
                      </div>
                    </div>
                    <div>
                      <Typography variant="label" color="black500">
                        Container (100% px)
                      </Typography>
                      <div style={{ marginTop: 6 }}>
                        <Input
                          type="number"
                          value={percentBase}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setPercentBase(Number(e.target.value))
                          }
                          controlSize="full-width"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="eb-lab-output">
                    <span>
                      reduceCSSCalc(expr, 3, &#123; vw, percent &#125;) →
                    </span>
                    <strong>
                      {calcResult.ok
                        ? calcResult.value
                        : `Parse note: ${calcResult.error}`}
                    </strong>
                  </div>
                </Stack>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Utils Workbench */}
        <section className="eb-section" style={{ borderBottom: "none" }}>
          <div className="eb-container">
            <div className="eb-section-head">
              <div>
                <div className="eb-section-label">
                  @LOLOLABS/EASYBLOCKS-UTILS
                </div>
                <h2 className="eb-section-title">
                  Dot-Notation Paths, Deep Clone/Compare & ID Helpers
                </h2>
                <p className="eb-section-sub">
                  Powering dirty-state comparison, drag-and-drop block cloning,
                  and search normalization in <code>/studio</code>.
                </p>
              </div>
            </div>

            <div className="eb-lab-card">
              <div className="eb-lab-card-head">
                <Wrench size={15} />
                <strong>Live Home Document Path Explorer</strong>
              </div>

              <div className="eb-filter-row" style={{ marginBottom: 14 }}>
                {PATH_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDotPath(preset)}
                    className={`eb-filter-pill${
                      dotPath === preset ? " is-active" : ""
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div className="eb-lab-grid">
                <Stack gap={12} align="stretch">
                  <div>
                    <Typography variant="label" color="black500">
                      dotNotationGet(homeEntry, path)
                    </Typography>
                    <div style={{ marginTop: 6 }}>
                      <Input
                        value={dotPath}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setDotPath(e.target.value)
                        }
                        controlSize="full-width"
                      />
                    </div>
                  </div>

                  <div className="eb-lab-output">
                    <span>Current Value:</span>
                    <strong>
                      {JSON.stringify(resolvedDotValue) ?? "undefined"}
                    </strong>
                  </div>

                  <div>
                    <Typography variant="label" color="black500">
                      cleanString(rawInput)
                    </Typography>
                    <div style={{ marginTop: 6 }}>
                      <Input
                        value={rawMessyString}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setRawMessyString(e.target.value)
                        }
                        controlSize="full-width"
                      />
                    </div>
                    <div
                      style={{ marginTop: 6, fontSize: 12, color: "#475569" }}
                    >
                      Normalized:{" "}
                      <code>&quot;{cleanString(rawMessyString)}&quot;</code>
                    </div>
                  </div>
                </Stack>

                <Stack gap={12} align="stretch">
                  <div>
                    <Typography variant="label" color="black500">
                      dotNotationSet(deepClone(home), path, newVal) +
                      deepCompare()
                    </Typography>
                    <div style={{ marginTop: 6 }}>
                      <Input
                        value={overrideVal}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setOverrideVal(e.target.value)
                        }
                        controlSize="full-width"
                      />
                    </div>
                  </div>

                  <div className="eb-lab-output">
                    <span>deepCompare(seed, mutatedClone):</span>
                    <strong>
                      {mutatedComparison.sameAsOriginal
                        ? "true (identical)"
                        : "false (diff detected)"}
                    </strong>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                      flexWrap: "wrap",
                    }}
                  >
                    <span style={{ fontSize: 12, color: "#475569" }}>
                      Generated <code>uniqueId()</code>:{" "}
                      <code>{generatedIds.slice(-3).join(", ")}</code>
                    </span>
                    <ButtonSecondary
                      onClick={() =>
                        setGeneratedIds((prev) => [...prev, uniqueId()])
                      }
                    >
                      Generate uniqueId()
                    </ButtonSecondary>
                  </div>
                </Stack>
              </div>
            </div>
          </div>
        </section>
      </div>
    </TooltipProvider>
  );
}
