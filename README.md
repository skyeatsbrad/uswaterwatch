# US Water Watch — Real-Time US Water Monitoring

Track real-time water levels, river discharge, and conditions at **13,000+ USGS and NOAA monitoring stations** across the United States.

A production-ready web application that aggregates publicly available water body data from US federal agencies into a single, searchable, map-driven interface.

## Features

- 🗺️ **Interactive Map** — Leaflet map with marker clustering for thousands of monitoring locations
- 🔍 **Unified Search** — Search across USGS and NOAA stations by name, state, or map viewport
- 📊 **Real-time Charts** — Time series visualization with Recharts (water level, discharge, temperature)
- 📋 **Detail Pages** — Per-station metadata, latest readings, historical data, and mini-map
- ⚡ **Smart Caching** — LRU cache prevents API rate limiting and improves response times

## Data Sources

| Source | Coverage | Data Types |
|--------|----------|------------|
| **USGS** | 10,000+ active stations | Water level, discharge, temperature, DO, turbidity |
| **NOAA CO-OPS** | 300+ coastal & Great Lakes stations | Water levels, tidal data |

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
