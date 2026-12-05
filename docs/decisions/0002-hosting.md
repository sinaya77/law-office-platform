# 0002 — Hosting: Azure Israel Central first, Israeli VPS as fallback

Date: 2026-12-03 · Status: accepted (Azure main "for now")

## Decision
Production runs on Azure, Israel Central region (data stored in Israel), with staff signing in through the office's Microsoft 365 accounts. Cheaper alternative kept on file: an Israeli virtual server (e.g. Kamatera Tel Aviv, about $40–50/month with backups), optionally with Azure used only for transcription and AI.

## Why
Managed database, backups and updates; fits the office's existing Microsoft tools. Estimated $150–400/month for hosting.

## Development
Everything runs locally for free. When it needs to be online, the Azure free account includes 12 months of a PostgreSQL B1MS instance (750 hours/month) and 5 free hours/month of real-time speech-to-text.
