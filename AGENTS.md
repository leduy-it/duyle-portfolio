# Working on duyle.me

Rules for anyone, person or agent, who changes this site. They apply from 2026-12-21.

## Shipping

1. Work on a branch, open a pull request into `main`, and merge it.
2. Deploy production from a clean checkout of `origin/main` with `vercel deploy --prod --yes`. The Vercel project is `portfolio-leduy`; there is no Git integration, so a merge alone does not deploy.
3. Check the live site after the deploy: the changed pages return 200 and show the change.
4. Every change ships with a before and after comparison and must look better than the old version.

## Releases: every big update is a checkpoint

A big update is a merged and deployed change a visitor would notice: a new section, a new interaction, a redesign or a content batch. Small fixes join the next checkpoint.

For each checkpoint:

1. Pick the next version. Use a new minor version (`v2.5.0`) for a big update and a new major version (`v3.0.0`) for a redesign of the whole site. Use a patch (`v2.5.1`) only for a hotfix that must stand alone.
2. Add an entry at the top of `CHANGELOG.md`: the version, the date, the pull requests, and a few plain lines on what changed for a visitor.
3. Tag the merge commit that was deployed, with an annotated tag: `git tag -a v2.5.0 <sha> -m "v2.5.0: <title>"` and `git push origin v2.5.0`.
4. Publish a GitHub Release from the tag, with the changelog entry as notes: `gh release create v2.5.0 -R leduy-it/duyle-portfolio --title "v2.5.0: <title>" --notes-file <file>`.
5. Check that the release page opens and that the tag points at the deployed commit.

To go back to a checkpoint, deploy its tag from a clean checkout (`git switch --detach v2.4.0`, then the deploy step above).

## Content

- Keep claims to what the CV and its evidence support. The MLOps platform is confidential: never name the employer, customer or system.
- Never print or commit secrets, `.env` files or `.vercel`.
- Logos and images from other organisations are downloaded only after Duy approves the list (file name, source and size).
