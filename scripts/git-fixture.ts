/** Temporary repositories must never inherit the parent hook's worktree or index. */
export const gitFixtureEnvironment = (source: NodeJS.ProcessEnv): NodeJS.ProcessEnv => ({
  ...Object.fromEntries(Object.entries(source).filter(([name]) => !name.startsWith("GIT_"))),
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
});

export const fixtureEnv = gitFixtureEnvironment(process.env);
