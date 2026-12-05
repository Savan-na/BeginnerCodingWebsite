/**
 * One-sentence meanings of Python error types for the learning report (decision 0009). Used only
 * when a mistake does not match a specific form in the problem's Python rules. Every type here is a
 * real Python 3.14 exception that the V0.1 topics can raise.
 */
export const reportErrorMeanings: Readonly<Record<string, string>> = {
  NameError: "A name was used before it was given a value, or its spelling does not match.",
  SyntaxError: "Python could not read the line: a bracket, colon, quote or operator is missing or misplaced.",
  IndentationError: "The spaces at the start of a line do not match the block the line belongs to.",
  TypeError: "An operation got a kind of value it cannot use, such as text added to a number, or a function called with the wrong values.",
  ValueError: "The value had the right kind but could not be used, such as turning \"abc\" into a number.",
  IndexError: "The position asked for is outside the list: positions start at 0 and stop one before the length.",
  KeyError: "The dictionary has no such key. Check the key's spelling, or check first with in.",
  AttributeError: "That value has no such tool or field. Check the name after the dot.",
  ZeroDivisionError: "A division by zero happened. Check where the zero came from.",
  ModuleNotFoundError: "Python found no module with that name. Check the file or module name in the import line.",
  ImportError: "The module exists, but the name being imported from it does not.",
  UnboundLocalError: "Inside a function, a name was used before the function gave it a value.",
  RecursionError: "A function kept calling itself without stopping.",
};
