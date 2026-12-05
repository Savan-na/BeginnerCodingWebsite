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
  basic_while: { references: ["count = 3\nwhile count > 0:\n    print(count)\n    count = count - 1\nprint(\"Liftoff\")\n", "count = 3\nwhile count >= 1:\n    print(count)\n    count -= 1\nprint(\"Liftoff\")\n"], bypasses: ["count = 3\nprint(3)\nprint(2)\nprint(1)\nprint(\"Liftoff\")\n"] },
  basic_nested: { references: ["sizes = [\"S\", \"M\"]\ncolours = [\"red\", \"blue\"]\nfor size in sizes:\n    for colour in colours:\n        print(size, colour)\n"], bypasses: ["print(\"S red\")\nprint(\"S blue\")\nprint(\"M red\")\nprint(\"M blue\")\n"] },
  basic_upper: { references: ["word = \"hello\"\nprint(word.upper())\n"], bypasses: ["word = \"hello\"\nprint(\"HELLO\")\n"] },
  basic_slice: { references: ["word = \"planet\"\nprint(word[0:3])\n", "word = \"planet\"\nprint(word[:3])\n"], bypasses: ["word = \"planet\"\nprint(\"pla\")\n"] },
  basic_f_string: { references: ["name = \"Kai\"\nage = 8\nprint(f\"{name} is {age}\")\n"], bypasses: ["name = \"Kai\"\nage = 8\nprint(name, \"is\", age)\n"] },
  basic_def: { references: ["def cheer():\n    print(\"Hip hip hooray\")\n\ncheer()\ncheer()\n"], bypasses: ["print(\"Hip hip hooray\")\nprint(\"Hip hip hooray\")\n"] },
  basic_parameters: { references: ["def greet(name):\n    print(\"Hello, \" + name)\n\ngreet(\"Zoe\")\ngreet(\"Max\")\n", "def greet(name):\n    print(f\"Hello, {name}\")\n\ngreet(\"Zoe\")\ngreet(\"Max\")\n"], bypasses: ["print(\"Hello, Zoe\")\nprint(\"Hello, Max\")\n"] },
  basic_return: { references: ["def triple(n):\n    return n * 3\n\nresult = triple(5)\nprint(result + 1)\n"], bypasses: ["print(16)\n"] },
  basic_dict: { references: ["capitals = {\"France\": \"Paris\", \"Japan\": \"Tokyo\"}\nprint(capitals[\"Japan\"])\n", "capitals = {\"France\": \"Paris\", \"Japan\": \"Tokyo\"}\nprint(capitals['Japan'])\n"], bypasses: ["capitals = {\"France\": \"Paris\", \"Japan\": \"Tokyo\"}\nprint(\"Tokyo\")\n"] },
  basic_dict_loop: { references: ["stock = {\"pens\": 4, \"books\": 2}\nfor item, number in stock.items():\n    print(item, number)\n", "stock = {\"pens\": 4, \"books\": 2}\nfor item in stock:\n    print(item, stock[item])\n"], bypasses: ["print(\"pens 4\")\nprint(\"books 2\")\n"] },
  basic_tuple: { references: ["size = (4, 3)\nwidth, height = size\nprint(width * height)\n"], bypasses: ["size = (4, 3)\nprint(size[0] * size[1])\n"] },
  basic_set: { references: ["visitors = [\"Ana\", \"Ben\", \"Ana\", \"Cy\", \"Ben\"]\nprint(len(set(visitors)))\n"], bypasses: ["visitors = [\"Ana\", \"Ben\", \"Ana\", \"Cy\", \"Ben\"]\nprint(3)\n"] },
  basic_try: { references: ["ages = {\"Leo\": 9}\ntry:\n    print(ages[\"Max\"])\nexcept KeyError:\n    print(\"Not found\")\nprint(\"Done\")\n"], bypasses: ["ages = {\"Leo\": 9}\nprint(\"Not found\")\nprint(\"Done\")\n"] },
  basic_class: { references: ["class Cat:\n    def __init__(self, name):\n        self.name = name\n\npet = Cat(\"Tom\")\nprint(pet.name)\n"], bypasses: ["class Cat:\n    def __init__(self, name):\n        self.name = name\n\nprint(\"Tom\")\n"] },
  basic_import: { references: ["import math\nprint(math.sqrt(49))\n", "from math import sqrt\nprint(sqrt(49))\n"], bypasses: ["print(49 ** 0.5)\n"] },
  basic_compare: { references: ["points = 12\nprint(points > 10)\n", "points = 12\nprint(10 < points)\n"], bypasses: ["points = 12\nprint(True)\n"] },
  basic_equals: { references: ["guess = 4\nif guess == 4:\n    print(\"Correct\")\n"], bypasses: ["guess = 4\nprint(\"Correct\")\n"] },
  basic_if: { references: ["chance = 80\nif chance > 50:\n    print(\"Take an umbrella\")\n", "chance = 80\n# check first\nif 50 < chance:\n    print(\"Take an umbrella\")\n"], bypasses: ["chance = 80\nprint(\"Take an umbrella\")\n"] },
  basic_else: { references: ["chance = 20\nif chance > 50:\n    print(\"Take an umbrella\")\nelse:\n    print(\"No umbrella\")\n"], bypasses: ["chance = 20\nif chance > 50:\n    print(\"Take an umbrella\")\nprint(\"No umbrella\")\n"] },
  basic_back_to_main: { references: ["chance = 20\nif chance > 50:\n    print(\"Take an umbrella\")\nprint(\"Have a nice day\")\n"], bypasses: ["print(\"Have a nice day\")\n"] },
  basic_comment: { references: ["print(\"Ready\")\n# print(\"Set\")\nprint(\"Go\")\n", "print(\"Ready\")\n#print('Set')\nprint(\"Go\")\n"], bypasses: ["print(\"Ready\")\nprint(\"Go\")\n"] },
};
