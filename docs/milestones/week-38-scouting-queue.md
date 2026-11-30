# Week 38: scouting queue (US-62)

Top-10 queue by 14-day risk in `payload.scouting` + overview list; unavailable fields stay
visible. Eval: capture 11.8%/32.1% (2024/2025) vs 5.2%/5.6% random, 1.9%/1.0% persistence.

Correction, 2026-11-29 (ADR 0100): the figures above are historical and superseded. Persistence
scores were attached to the wrong field/date keys when input rows were not already date-sorted.
Do not rely on the prior comparisons until scripts/scouting_eval.py is rerun with the original
predictions and labels. Those files are not present in this checkout; no replacement results
are claimed here. Row-order-invariance tests now cover the corrected calculation.
