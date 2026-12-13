# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

(Electron desktop app for Windows: every window is HTML/CSS/JS rendered by Chromium, several of them transparent, always-on-top overlays above the League of Legends client and game.)

## Users

Climbing solo-queue League of Legends players: ranked players who want to stop repeating the same mistakes and move up. They use the app in three settings:
- **In game**: playing, eyes on the map and their champion, glancing at the overlay for a fraction of a second.
- **In champ select**: about 30 seconds to pick, ban and plan.
- **Between games**: a minute or two after a match to see what went wrong and what to fix next.

## Product Purpose

Rift SensAI is a real-time coaching overlay. Its most important job is **helping in the moment**: objective timers, jungler tracking, CS and gold deltas, and short alerts or AI coaching lines delivered while the player is playing, without getting in their way. Champ select help (AI picks, ban ideas, matchup briefs) and post-game review (habit drill, death tags, Trends board, champion playbooks) support that live help and feed it.

Success: the player makes a better decision mid-game because of something they glanced at, and over a series of games their repeated leaks show up less often.

## Positioning

A coach that connects live play with the player's own history: in-game help, post-game habit tracking (top 5 leaks; amber = happened again, teal = clean) and patch-aware champion playbooks learned the first time a champion is played or faced. All of it is built on Riot's official read-only APIs and the player's own Gemini or Claude key.

## Operating Context

- Runs beside the League client on Windows. Windows: the bar/control panel, the in-game Dashboard, Champ Select, Match Scout (game scout), Post-Game, Battle Log (Matches and Trends tabs), Recent Games, AI Coaching setup, Info & Settings, and notifications.
- Data: Riot Live Client Data API (in game) and the League Client API (champ select, end of game). Match history and playbooks are stored locally on the PC.
- Voice callouts and alert sounds, with one mute (`Ctrl+M`) covering all of them.
- The project site is https://dkhobby.com/lol-coach/. Releases are published on GitHub.

## Capabilities and Constraints

- **Glanceable mid-game (binding).** Anything shown during a game must be readable in under a second and must never demand attention or block play. Dense analysis belongs in champ select or after the game, not in the overlay.
- **Riot compliance (binding).** Read-only data, no automation of gameplay, no modifying game files or injecting into the game process, and no advantage Riot prohibits. The "Not affiliated with or endorsed by Riot Games" notice stays.
- The AI features (coaching lines, recommended picks, playbooks, post-game analysis) need the player's own Gemini or Claude API key, stored encrypted. The app works without a key, minus the AI features.
- Learning mode (`Auto` / `On` / `Off`) explains why a play works on champions played fewer than 3 times.
- Terminology:
  - **Leak**: a repeated bad habit.
  - **Habit drill**: one habit to fix in the next game.
  - **Playbook**: per-champion, per-patch notes with one measurable game goal.
  - **Trends board**
  - **Tough matchups**: also called the ban radar.
  - **Recommended picks**

## Brand Commitments

- Name: **Rift SensAI**.
- The color meaning is fixed: **amber means it happened again or was missed; teal means it was done right**. Players learn this mapping, so it must stay consistent across every window.
- The voice is a direct coach: short, concrete instructions such as "crash your wave before roaming", with no hype.

## Evidence on Hand

- Real app screenshots: `docs/screenshots/`. Release notes: `release-notes.md`. Riot application: `docs/riot-production-application.md`.
- Origin story: v3.3.1 began with a YouTube comment reporting that the app couldn't be muted.
- There are no testimonials, user counts or rank-gain statistics. Don't invent them.

## Product Principles

1. **The game comes first.** In-game UI earns its pixels by changing a decision in the next few seconds; anything else waits until the game is over.
2. **Glance, then act.** One fact per element, readable at a glance; interpretation comes before raw data.
3. **Your games, not generic tips.** Advice comes from this player's history, champions and patch.
4. **Honest and compliant.** Read-only, transparent about AI, and no claims the data can't support.

## Accessibility & Inclusion

The amber/teal meaning must never rely on color alone: also use a label, number or icon, because many players are color-vision deficient. Text over the game must stay legible on bright and dark game backgrounds alike.
