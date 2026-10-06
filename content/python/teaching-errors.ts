import type { TeachingErrorRegistry } from "../schema/teaching-error";

/** Technical explanations only: these entries do not diagnose a pedagogical misconception. */
export const pythonTeachingErrors = {
  schemaVersion: 1,
  id: "python_foundations_teaching_errors",
  contentVersion: 1,
  explanations: [
    {
      id: "python_error_name",
      exceptionType: "NameError",
      explanation: "Python tried to use a name that is not currently defined. Check where that name should be created, whether that step ran, and whether the spelling matches.",
      hintCategory: "variables",
      debugAvailable: true,
      codeRevealing: false,
    },
    {
      id: "python_error_syntax",
      exceptionType: "SyntaxError",
      explanation: "Python could not parse the program because its code structure is incomplete or invalid. Inspect the reported line and nearby brackets, operators, assignments or punctuation.",
      hintCategory: "tools",
      debugAvailable: false,
      codeRevealing: false,
    },
    {
      id: "python_error_type",
      exceptionType: "TypeError",
      explanation: "An operation or function received values with an incompatible type or combination of arguments. Python's original message gives more detail about the types or arguments involved.",
      hintCategory: "tools",
      debugAvailable: true,
      codeRevealing: false,
    },
    {
      id: "python_error_zero_division",
      exceptionType: "ZeroDivisionError",
      explanation: "Python attempted division by zero. Inspect the values used in that calculation to see where the zero came from.",
      debugAvailable: true,
      codeRevealing: false,
    },
    {
      id: "python_error_index",
      exceptionType: "IndexError",
      explanation: "Python tried to access a collection position outside the available range. Inspect the requested position and the collection's available positions.",
      debugAvailable: true,
      codeRevealing: false,
    },
  ],
} satisfies TeachingErrorRegistry;
