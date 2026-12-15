# General Machines 48-hour build: rules for every agent

Four agents share this repo: three Claude Code sessions (accounts Pro, Team, Course) and Codex. Arka decides; agents propose.

## The task
A tool that runs in a browser, from the brief in `BRIEF.md` (pasted by the lead session when the clock starts). Deadline is in `BRIEF.md`. The submission needs public links to the write-up, the live tool, the repo, and the raw transcript of every AI session.

## Who does what
- **Lead (the session that started the clock):** owns `BRIEF.md`, `PLAN.md`, `DECISIONS.md`, merges to `main`, deploys.
- **Other agents:** take one task from `TASKS.md`, write your name next to it, work on your own branch (`agent/<name>`) in your own worktree, open a short merge note in `TASKS.md` when done.
- **Codex:** review and tests by default, unless `TASKS.md` gives it a build task.

## Files everyone reads and writes
- `BRIEF.md`: the brief, verbatim. Never edit after the lead writes it.
- `PLAN.md`: the smallest version that works end to end, then the steps after it.
- `TASKS.md`: one line per task: owner, branch, status.
- `DECISIONS.md`: every call made without an answer from them ("We assumed X because Y"). This feeds the write-up.

## Rules
- Browser only: the result must run in a browser from the live link. Static site on GitHub Pages unless the brief forces otherwise.
- Small commits with clear messages; they read the history.
- Never put secrets, tokens, the access key, or personal data in code, commits, `TASKS.md` or chat. The transcripts are submitted.
- Do not call `start_assignment` or `submit_application` unless Arka says so in that session.
- Keep every session's transcript: do not delete Claude Code or Codex session history until the submission is in.
