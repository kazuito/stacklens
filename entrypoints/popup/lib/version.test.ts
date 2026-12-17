import { describe, expect, it } from "vitest";
import { minorVersion, versionLabel } from "./version";

describe("minorVersion", () => {
  it.each([
    ["2.8.9", "2.8"],
    ["16.10.0", "16.10"],
    ["1.2.3.4", "1.2"],
    ["3.0.1+build.5", "3.0"],
    ["3.7.1 -ajax,-effects", "3.7"],
    ["3.0.0-beta.3", "3.0-β"],
    ["3.0.0-Alpha", "3.0-α"],
    ["6.4-beta2", "6.4-β"],
    ["2.0.0beta1", "2.0-β"],
    ["3.0.0-beta.3+build.5", "3.0-β"],
    ["3.0.0-rc.1", "3.0-rc.1"],
    ["16.1.0-canary.12", "16.1-canary.12"],
    ["3.0.0-betamax", "3.0-betamax"],
  ])("cuts %s to %s", (version, minor) => {
    expect(minorVersion(version)).toBe(minor);
  });

  it.each(["1.2", "2", "4.x", "19+", "≤17"])("leaves %s whole", (version) => {
    expect(minorVersion(version)).toBe(version);
  });
});

describe("versionLabel", () => {
  it.each([
    ["2.8.9", "v2.8.9"],
    ["≤17", "≤17"],
  ])("labels %s as %s", (version, label) => {
    expect(versionLabel(version)).toBe(label);
  });
});
