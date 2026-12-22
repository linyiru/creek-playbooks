# Automate

**Scope:** Set up automatic deploys so that pushing code publishes it, through Creek's GitHub connection or a CI job. Includes the checks to make before previews share production data.

**Everything here requires `creek login`.** Run `npx -y creek@latest whoami --json` first. If the user is not signed in, give them the [sign-in steps](../references/user-steps.md).

## Steps

1. **Confirm the project already deploys by hand.** Automation repeats a working deploy; it does not fix a broken one. If the project has no production deployment yet, run [`ship.md`](ship.md) or [`promote.md`](promote.md) first. Note the project slug, the production branch, and any build command, monorepo subdirectory, or tests that must pass first.
2. **Choose one method.** Using both on the same branch deploys every push twice.

   | | GitHub connection (default choice) | CI job with a key |
   |---|---|---|
   | Use it when | The repo is on GitHub and Creek can build it | Tests must pass before deploy, the build needs CI tooling, or the repo is not on GitHub |
   | Push to the production branch | Deploys production | Deploys production |
   | Push to another branch or a pull request | Creates a preview URL | Nothing, unless you add it |
   | Key to store | None | `CREEK_TOKEN` in the CI secret store |

3. **Explain what previews can reach before turning them on.** A branch or pull request preview is **not** a sandbox. It runs with the project's **production database, storage, and cache**, plus every environment variable that is not limited to production.
   - Keep production secrets out of previews. In the dashboard the user limits each one to production; for values that are not secret, use `env set <KEY> <VALUE> --target production`. The default target is `all`, which includes previews.
   - Preview code that writes data writes to production data.
   - To try code nobody has reviewed, use `deploy --sandbox`, which has no access to the project's data or secrets.
   - Branch deploys never run migrations. Code that needs a new column fails on its preview until production has that column.
4. **Set it up.**

   **GitHub connection.** The user does this in the browser:
   1. Open [app.creek.dev](https://app.creek.dev), open the project, then **Settings → GitHub Connection**. For a new project use **New Project → Continue with GitHub**.
   2. Install the **Creek Deploy** GitHub App and allow access to this repository only.
   3. Check the production branch shown there, and whether **Auto-deploy on push** and **Preview on pull requests** are on.

   Each push then reports a `Creek` status on the commit. To deploy the latest commit of the production branch without pushing or building locally:
   ```bash
   npx -y creek@latest deploy --from-github --prod --project <slug> --json
   ```

   **CI job.** The user creates a key under **API Keys** in the dashboard and saves it as a CI secret named `CREEK_TOKEN` (GitHub: repository **Settings → Secrets and variables → Actions**). Never ask for the key in chat or write it to a file.
   - **State the risk first:** a key created there by name alone has full access to every team the user belongs to. Anyone who can change the workflow can use it. `npx -y creek@latest keys self --json` shows what the key in use may do. Prefer the GitHub connection when it is enough.
   - Adapt this workflow to the project's package manager and tests:
     ```yaml
     name: Deploy to Creek
     on:
       push:
         branches: [main]
     permissions:
       contents: read
     concurrency:
       group: creek-production
       cancel-in-progress: false
     jobs:
       deploy:
         runs-on: ubuntu-latest
         steps:
           - uses: actions/checkout@v4
           - uses: actions/setup-node@v4
             with:
               node-version: 22
           - run: npm ci
           - run: npm test
           - run: npx -y creek@latest deploy --prod --yes --json --wait 15m
             env:
               CREEK_TOKEN: ${{ secrets.CREEK_TOKEN }}
     ```
   - **Keep the branch filter.** `deploy --prod` publishes to production from whatever branch is checked out. Never run it on `pull_request`.
   - Set `CREEK_TOKEN` only on the deploy step. When the variable exists it replaces the saved login, even if it is empty.
5. **Decide how migrations run.** By default a production deploy does not apply them. Either keep running `creek db migrate` by hand before pushing code that needs it, or add this to `creek.toml`, with the user's agreement, so that every production deploy applies pending migrations before the new version goes live:
   ```toml
   [release]
   migrations = true
   ```
   It needs a database bound as `DATABASE` or `DB`. A failed migration stops the deploy, and rolling back code does not undo a migration. See [`creek-facts.md`](../references/creek-facts.md).
6. **Prove it with one real push.** Committing the workflow and pushing publish to production, so get the user's agreement first. Then:
   ```bash
   npx -y creek@latest deployments list --project <slug> --json
   npx -y creek@latest deployments wait <deploymentId> --project <slug> --timeout 15m --json
   ```
   Confirm that the new deployment matches the pushed commit, then check the live URL with [`verify.md`](verify.md). If a wait times out, wait again on the same ID; do not push or deploy again.

**Evidence delivered:** Method chosen and why, production branch, what previews can reach and which variables are limited to production, migration choice, and the deployment ID, commit, and live URL from one real push (or the exact step still waiting for the user).
