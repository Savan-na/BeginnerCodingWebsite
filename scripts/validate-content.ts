import { validateBundle } from "../content/schema/problem";
import { infrastructureFixture, fixtureRegistry } from "../content/fixtures/infrastructure";
validateBundle([infrastructureFixture], fixtureRegistry);
console.log("Content foundation valid: 1 synthetic schema fixture; 0 published learning problems. Curriculum and session inventory validation belong to later approved units.");
