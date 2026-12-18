// @ts-check
import babel from "@rollup/plugin-babel";
import commonjs from "@rollup/plugin-commonjs";
import nodeResolve from "@rollup/plugin-node-resolve";
import packageJson from "./package.json";

const extensions = [".js", ".jsx", ".ts", ".tsx"];

function getPlugins(format) {
  return [
    babel({
      configFile: "./.babelrc.json",
      extensions,
      exclude: [/node_modules/],
      babelHelpers: "bundled",
    }),
    nodeResolve({
      extensions,
      browser: format === "es",
    }),
    commonjs(),
  ];
}

const baseConfig = {
  input: "./src/index.ts",
  external: [...Object.keys(packageJson.peerDependencies || {}), /^react/],
};

export default [
  {
    ...baseConfig,
    output: {
      format: "es",
      dir: "./dist/es",
    },
    plugins: getPlugins("es"),
  },
  {
    ...baseConfig,
    output: {
      format: "cjs",
      dir: "./dist/cjs",
      entryFileNames: "[name].cjs",
    },
    plugins: getPlugins("cjs"),
  },
];
