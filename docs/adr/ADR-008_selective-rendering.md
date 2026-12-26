# ADR-008: Selective Rendering via getRelevantEntities()

- **Status:** Accepted
- **Date:** 2026-05-15

## Context

Home Assistant continuously injects the full `hass` state dictionary. Without restriction, every sensor change in the house triggers a full re-render of all cards on the page.

## Decision

Implement `getRelevantEntities()` on all 11 cards to filter the `shouldUpdate` cycle.

## Rationale

Restricting the render cycle to only the entities tracked by each card's configuration eliminates CPU lag and smooths loading and animations.

## Consequences

- Each card must maintain a clean list of entities of interest derived from its config parameters.
- `getRelevantEntities()` must be audited on every card to ensure 100% coverage of rendered entities.
- A card that renders floors, areas, devices or the entity registry also returns `true` from `usesRegistries`: Home Assistant replaces a registry without touching any state, so the entity list alone leaves the card on the old names (added 2026-12-26).
