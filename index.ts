#!/usr/bin/env node

import { readFileSync, writeFileSync } from "fs";

import { program } from "commander";
// Must use this format because JSONSelect is old
import JSONSelect = require("jsonselect");

// Paths to remove
const removePaths: { [key: string]: string } = {
  ".component": "name",
  ".components *": "name",
  ".methods *": "value",
  ".identity *": "concludedValue",
  ".properties *": "value",
  ".occurrences *": "location",
};

export function sanitizeSbom(node: any): any {
  Object.keys(removePaths).forEach((selector) => {
    let deleteKey = removePaths[selector];
    const elements = JSONSelect.match(selector, node);
    elements.forEach((el: any) => {
      if (el && typeof el === "object") {
        delete el[deleteKey];
      }
    });
    // If the selector ends with '*', we want to remove any empty children objects
    if (selector.endsWith("*")) {
      const parentSelector = selector.slice(0, -2);
      const parents = JSONSelect.match(parentSelector, node);
      parents.forEach((parent: any) => {
        if (Array.isArray(parent)) {
          for (let i = parent.length - 1; i >= 0; i--) {
            if (
              parent[i] &&
              typeof parent[i] === "object" &&
              Object.keys(parent[i]).length === 0
            ) {
              parent.splice(i, 1);
            }
          }
        }
      });
    }
  });

  return node;
}

/**
 * Main application logic.
 */
async function main() {
  program
    .version("1.0.0")
    .description(
      "A CLI tool to sanitize SBOM JSON files, removing proprietary information."
    )
    .option("-i, --input <file>", "Input SBOM JSON file path")
    .option("-o, --output <file>", "Output filename, STDOUT if not specified")
    .parse(process.argv);

  const options = program.opts();
  let rawJson: string;

  try {
    if (options.input) {
      rawJson = readFileSync(options.input, "utf-8");
    } else if (!process.stdin.isTTY) {
      rawJson = readFileSync(0, "utf-8");
    } else {
      console.error(
        "Error: Please provide an input file with -i or pipe data from STDIN."
      );
      program.help();
      return;
    }

    const sbom = JSON.parse(rawJson);
    const sanitizedSbom = sanitizeSbom(sbom);

    if (options.output) {
      writeFileSync(options.output, JSON.stringify(sanitizedSbom, null, 2));
    } else {
      console.log(JSON.stringify(sanitizedSbom, null, 2));
    }
  } catch (error: any) {
    console.error(`An error occurred: ${error.message}`);
    process.exit(1);
  }
}
if (require.main === module) {
  main();
}
