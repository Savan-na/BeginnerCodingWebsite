// Expectations for a future assessment engine, not claims about learner source.
export const additionFixtures = [
  { id: "add_fixture_stored", problemId: "add_two_numbers", contentVersion: 1, functionalTestId: "add_test_stdout", objectiveId: "add_objective_stored_sum", source: "a = 5\nb = 10\nresult = a + b\nprint(result)\n", expectedStdout: "15\n", functional: "pass", concept: "pass", why: "The sum is assigned to a distinct result variable." },
  { id: "add_fixture_direct_print", problemId: "add_two_numbers", contentVersion: 1, functionalTestId: "add_test_stdout", objectiveId: "add_objective_stored_sum", source: "a = 5\nb = 10\nprint(a + b)\n", expectedStdout: "15\n", functional: "pass", concept: "missing", why: "The output is correct, but the calculated sum is never stored in a new variable." },
] as const;
