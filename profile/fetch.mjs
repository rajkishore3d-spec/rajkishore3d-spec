// Reads public profile numbers from the GitHub GraphQL API and saves them to profile/data/github.json.
// Needs GITHUB_TOKEN. Without one it prints a message and exits cleanly, so the cards keep using sample data.
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./lib/common.mjs";

const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, "profile", "config.json"), "utf8"));
const token = process.env.GITHUB_TOKEN;
if (!token) { console.log("GITHUB_TOKEN is not set: skipping the fetch. The cards will show sample data."); process.exit(0); }

const query = `query($login:String!){ user(login:$login){
  followers{ totalCount }
  repositories(ownerAffiliations:OWNER, isFork:false, privacy:PUBLIC, first:100, orderBy:{field:PUSHED_AT, direction:DESC}){
    totalCount
    nodes{ stargazerCount languages(first:10, orderBy:{field:SIZE, direction:DESC}){ edges{ size node{ name } } } } }
  contributionsCollection{
    totalCommitContributions totalPullRequestContributions totalIssueContributions restrictedContributionsCount
    contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } } } } }`;

const res = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "profile-cards" },
  body: JSON.stringify({ query, variables: { login: cfg.username } }),
});
if (!res.ok) { console.error(`GitHub API answered ${res.status}`); process.exit(1); }
const json = await res.json();
if (json.errors || !json.data?.user) { console.error("GitHub API error:", JSON.stringify(json.errors || "user not found").slice(0, 300)); process.exit(1); }

const u = json.data.user, cc = u.contributionsCollection;
const langs = {};
for (const r of u.repositories.nodes) for (const e of r.languages.edges) langs[e.node.name] = (langs[e.node.name] || 0) + e.size;
const out = {
  fetchedAt: new Date().toISOString(), login: cfg.username, followers: u.followers.totalCount,
  stats: {
    commits: cc.totalCommitContributions + cc.restrictedContributionsCount, prs: cc.totalPullRequestContributions, issues: cc.totalIssueContributions,
    stars: u.repositories.nodes.reduce((a, r) => a + r.stargazerCount, 0), repos: u.repositories.totalCount,
  },
  languages: Object.entries(langs).sort((a, b) => b[1] - a[1]).map(([name, size]) => ({ name, size })),
  calendar: { total: cc.contributionCalendar.totalContributions, weeks: cc.contributionCalendar.weeks.map((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount }))) },
};
fs.mkdirSync(path.join(ROOT, "profile", "data"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "profile", "data", "github.json"), JSON.stringify(out));
console.log(`Saved profile/data/github.json: ${out.stats.commits} commits, ${out.stats.repos} public repos, ${out.calendar.total} contributions.`);
