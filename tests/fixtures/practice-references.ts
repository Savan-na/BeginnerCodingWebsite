/**
 * Author-only fixtures for the practice path (decision 0007). Never imported by shipped code.
 * - references: valid answers. Each prints the expected stdout and passes the concept check.
 * - alternatives: other valid answers that must also pass the concept check.
 * - bypasses: print the expected stdout without the target rule (functional pass, concept fail).
 */
export const practiceReferences: Record<string, { references: string[]; bypasses: string[] }> = {
  basic_run_order: { references: ["stars = 8\nprint(stars)\n"], bypasses: ["print(8)\n"] },
  basic_store_value: { references: ["level = 1\nprint(level)\n", "# a note\nlevel = 1\nprint(level)\n"], bypasses: ["print(1)\n"] },
  basic_change_value: { references: ["coins = 20\ncoins = coins + 5\nprint(coins)\n", "coins = 20\ncoins += 5\nprint(coins)\n", "coins = 20\ncoins = 5 + coins\nprint(coins)\n"], bypasses: ["coins = 20\ncoins = 25\nprint(coins)\n"] },
  basic_valid_name: { references: ["best_score = 90\nprint(best_score)\n", "bestScore = 90\nprint(bestScore)\n"], bypasses: ["print(90)\n"] },
  basic_arithmetic: { references: ["boxes = 6\napples_per_box = 4\napples = boxes * apples_per_box\nprint(apples)\n", "boxes = 6\napples_per_box = 4\napples = apples_per_box*boxes\nprint(apples)\n"], bypasses: ["boxes = 6\napples_per_box = 4\napples = 24\nprint(apples)\n", "boxes = 6\napples_per_box = 4\napples = 6 * 4\nprint(apples)\n"] },
  basic_order: { references: ["print((10 - 4) / 2)\n"], bypasses: ["print(3.0)\n"] },
  basic_print: { references: ["city = \"Brisbane\"\nprint(city)\n"], bypasses: ["city = \"Brisbane\"\nprint(\"Brisbane\")\n"] },
  basic_text: { references: ["team = \"Lions\"\nprint(team)\n", "team = 'Lions'\nprint(team)\n"], bypasses: ["team = 1\nprint(\"Lions\")\n"] },
  basic_list: { references: ["days = [3, 5, 2]\nprint(days)\n", "days = [3,5,2]\nprint(days)\n"], bypasses: ["days = \"[3, 5, 2]\"\nprint(days)\n"] },
  basic_pick_item: { references: ["colours = [\"red\", \"green\", \"blue\"]\nprint(colours[0])\n"], bypasses: ["colours = [\"red\", \"green\", \"blue\"]\nprint(\"red\")\n"] },
  basic_for_loop: { references: ["for name in [\"Ana\", \"Ben\", \"Cy\", \"Dee\"]:\n    print(\"Hello\")\n", "names = [\"Ana\", \"Ben\", \"Cy\", \"Dee\"]\nfor name in names:\n    print(\"Hello\")\n"], bypasses: ["print(\"Hello\")\nprint(\"Hello\")\nprint(\"Hello\")\nprint(\"Hello\")\n"] },
  basic_indentation: { references: ["for n in [1, 2, 3]:\n    print(\"tick\")\nprint(\"done\")\n"], bypasses: ["print(\"tick\")\nprint(\"tick\")\nprint(\"tick\")\nprint(\"done\")\n"] },
  basic_range: { references: ["for i in range(7):\n    print(i)\n"], bypasses: ["for i in [0, 1, 2, 3, 4, 5, 6]:\n    print(i)\n"] },
  basic_compare: { references: ["points = 12\nprint(points > 10)\n", "points = 12\nprint(10 < points)\n"], bypasses: ["points = 12\nprint(True)\n"] },
  basic_equals: { references: ["guess = 4\nif guess == 4:\n    print(\"Correct\")\n"], bypasses: ["guess = 4\nprint(\"Correct\")\n"] },
  basic_if: { references: ["chance = 80\nif chance > 50:\n    print(\"Take an umbrella\")\n", "chance = 80\n# check first\nif 50 < chance:\n    print(\"Take an umbrella\")\n"], bypasses: ["chance = 80\nprint(\"Take an umbrella\")\n"] },
  basic_else: { references: ["chance = 20\nif chance > 50:\n    print(\"Take an umbrella\")\nelse:\n    print(\"No umbrella\")\n"], bypasses: ["chance = 20\nif chance > 50:\n    print(\"Take an umbrella\")\nprint(\"No umbrella\")\n"] },
  basic_back_to_main: { references: ["chance = 20\nif chance > 50:\n    print(\"Take an umbrella\")\nprint(\"Have a nice day\")\n"], bypasses: ["print(\"Have a nice day\")\n"] },
  basic_comment: { references: ["print(\"Ready\")\n# print(\"Set\")\nprint(\"Go\")\n", "print(\"Ready\")\n#print('Set')\nprint(\"Go\")\n"], bypasses: ["print(\"Ready\")\nprint(\"Go\")\n"] },
};
