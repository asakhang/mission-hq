# 0003: An aesthetic, not a game

- Status: accepted
- Date: 22 Oct 2026

## Context
Asa wants HQ to feel alive and illustrated, with each project's machinery drawn as a scene. His own example: The
Watcher's raw GDELT feed is a chaotic dark purple-and-black vortex at the centre of a magical storm, tamed by a
wizard who turns it into cards, with apprentice wizards improving the relevance filter at the side.

## Decision
HQ is **not gamified**: no XP, quests, levels, streaks or rewards. The art is an aesthetic layer over a normal app.
- Every animated thing maps to one real metric or state, so the picture is also the dashboard
  (e.g. vortex intensity = articles per hour; the vortex stops when ingestion fails).
- Tapping any element shows its plain numbers.
- Scenes are a header or hero view. Questions, drafts and numbers stay in plain, readable screens below.
- Scenes are described as data (`app/src/scenes/<project>.json`), so a new metaphor is an edit to a spec and its art.
- Reduced motion = a still picture with the numbers. Works offline and on a slow phone.

## Consequences
- No invented progress mechanics to maintain or to distract from real work.
- Each scene needs real metrics wired up first (M1's `metrics` table), then art (generated or a licensed pack, one
  consistent style per project, chosen with Asa).
- M0 has only a placeholder storm background; the first real scene is The Watcher's in M2.
