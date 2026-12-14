import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

const config = [
  { ignores: [".netlify/**", ".next/**", "node_modules/**"] },
  ...nextCoreWebVitals,
];

export default config;
