# Contributing Guide

This guide explains how our team works together so that changes stay organized and nobody overwrites anyone else's work.

## Quick Summary

1. Pick an issue and **assign it to yourself**
2. **Create a new branch** from the latest `main`
3. Make your changes with **small, clear commits**
4. **Push** your branch and open a **Pull Request**
5. Get at least **one teammate's review**, then merge

> **Never commit directly to `main`.**

---

## 1. Set Up Your Environment (once)

```bash
git clone https://github.com/angele34/CSARCH2-Simulation.git
cd CSARCH2-Simulation
npm install
npm run dev
```

Make sure the app runs locally before you start changing anything.

## 2. Pick and Assign an Issue

1. Go to the **Issues** tab and find an issue that is not yet assigned.
2. Comment on it (for example, "I'll take this") and click **Assignees → assign yourself**.
3. If there is no issue for the work you want to do, **create one first**. Describe what needs to change and, for bugs, include the input that causes it and the expected result.
4. Only work on issues assigned to you. If you can no longer do it, unassign yourself and leave a comment so someone else can pick it up.

### Issue Labels

| Label | Meaning |
|-------|---------|
| `feature` | New functionality (for example, a new operation or input mode) |
| `bug` | Something produces a wrong result or crashes |
| `test` | Test cases or screenshots |
| `docs` | README, comments, or guides |
| `ui` | Layout, styling, or usability |

## 3. Create a Branch

Always start from the latest `main`:

```bash
git checkout main
git pull origin main
git checkout -b <type>/<issue-number>-<short-description>
```

### Branch Naming

Use `type/issue-number-short-description` in lowercase with hyphens:

| Type | Use for | Example |
|------|---------|---------|
| `feature/` | New functionality | `feature/12-non-restoring-division` |
| `fix/` | Bug fixes | `fix/18-signed-overflow-check` |
| `test/` | Test cases and screenshots | `test/25-division-edge-cases` |
| `docs/` | Documentation | `docs/30-update-readme` |

One branch per issue. Do not mix unrelated changes in the same branch.

## 4. Make Your Changes

- Keep changes **focused** on the issue you were assigned.
- **Comment your code.** Explain *why* something is done, not just *what*. Our project requires well-commented source code. Every function should have a short comment describing its purpose, inputs and outputs.
- Use clear, descriptive names for variables and functions (for example, `accumulator`, `multiplicand`, `bitWidth`).
- Do not leave debug logs, commented-out code, or unused files in your commits.
- Run the checks before committing:

```bash
npm run build
```

### Testing Your Work

Before opening a PR, try your change with:

- A **normal** case
- **Edge cases** (zero, minimum and maximum values for the bit size, smallest and largest sizes)
- **Invalid input** (out-of-range values, empty fields, divide by zero)

If your change affects the output, add or update the matching screenshots in `/screenshots`, using the naming scheme in the README (for example, `mul-03.png`).

## 5. Commit

Commit often, in small logical pieces:

```bash
git add <files>
git commit -m "feat: add non-restoring division step table"
```

### Commit Message Format

```
<type>: <short summary in present tense>
```

| Type | Use for |
|------|---------|
| `feat` | A new feature |
| `fix` | A bug fix |
| `test` | Adding or updating test cases or screenshots |
| `docs` | Documentation or comments only |
| `style` | Formatting or UI styling, no logic change |
| `refactor` | Restructuring code without changing behavior |
| `chore` | Setup, config, or dependency changes |

Good: `fix: reject signed values outside the n-bit range`
Bad: `fixed stuff`, `update`, `asdfgh`

## 6. Push and Open a Pull Request

```bash
git push -u origin <your-branch-name>
```

Then open a PR on GitHub:

1. Set the base branch to `main`.
2. Use a clear title, such as `feat: non-restoring division (#12)`.
3. In the description, write `Closes #12` so the issue closes automatically when the PR is merged.
4. Briefly describe what changed and how you tested it. Add screenshots for UI or output changes.
5. Request a review from at least **one teammate**.

### PR Checklist

- [ ] The branch is up to date with `main`
- [ ] The app builds and runs with no errors
- [ ] The change works for normal, edge and invalid inputs
- [ ] Code is commented and readable
- [ ] No unrelated files or debug code are included
- [ ] Screenshots are added or updated if the output changed
- [ ] The PR description links the issue (`Closes #...`)

## 7. Review and Merge

**Reviewers:**
- Check out the branch and run it, rather than just reading the code.
- Verify the result against the specs (for example, correct binary output and correct step-by-step traces).
- Leave specific, kind feedback. Suggest fixes rather than only pointing out problems.
- Approve once everything looks correct.

**Authors:**
- Respond to every comment and push fixes to the same branch. The PR updates automatically.
- Do not merge your own PR until it has at least one approval.
- After merging, delete the branch.

## 8. Keep Your Branch Up to Date

If `main` changed while you were working:

```bash
git checkout main
git pull origin main
git checkout <your-branch-name>
git merge main
```

If there are **merge conflicts**:

1. Open the conflicted files and look for the `<<<<<<<`, `=======` and `>>>>>>>` markers.
2. Keep the correct combination of both versions and remove the markers.
3. Run the app to confirm it still works.
4. Commit the resolution and push.

If you are unsure which version to keep, ask the teammate who wrote the other change.

## 9. After Your PR Is Merged

```bash
git checkout main
git pull origin main
git branch -d <your-branch-name>
```

Then pick your next issue.

## Project Rules at a Glance

- No direct commits to `main`
- One issue per branch, one branch per PR
- All code must be commented
- Test normal, edge and invalid cases before requesting a review
- Screenshots in `/screenshots` must match the current program output
- Ask in the team chat early if you are stuck

## Questions

Open an issue with the `question` label, or message the team in the groupchat.