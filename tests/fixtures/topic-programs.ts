/** Hand-written programs for the template problems (content/families/topic-problems.ts). */
export const topicPrograms: Record<string, { canonical: string; alternatives: string[]; direct: string }> = {
  tshirt_options: {
    canonical: 'sizes = ["S", "M"]\ncolours = ["red", "blue"]\nfor size in sizes:\n    for colour in colours:\n        print(size, colour)\n',
    alternatives: [
      "colors = ['red', 'blue']\nshirt_sizes = ['S', 'M']\n\n# every option\nfor s in shirt_sizes:\n    for c in colors:\n        print(f'{s} {c}')\n",
      'sizes = ["S", "M"]\ncolours = ["red", "blue"]\nfor size in sizes:\n\tfor colour in colours:\n\t\tprint(size + " " + colour)\n',
    ],
    direct: 'print("S red")\nprint("S blue")\nprint("M red")\nprint("M blue")\n',
  },
  name_badge: {
    canonical: 'raw = "  ada lovelace  "\nname = raw.strip()\nbadge = name.upper()\nprint(f"HELLO, {badge}!")\nprint(name[:3])\n',
    alternatives: ["text = '  ada lovelace  '\ntidy = text.strip()  # no spaces\nloud = tidy.upper()\nprint('HELLO, ' + loud + '!')\nprint(tidy[0:3])\n"],
    direct: 'print("HELLO, ADA LOVELACE!")\nprint("ada")\n',
  },
  room_areas: {
    canonical: "def area(width, length):\n    return width * length\n\nprint(area(4, 3))\nprint(area(5, 2))\n",
    alternatives: ["def room_area(w, l):\n    # width times length\n    return l * w\nprint(room_area(4, 3))\nprint(room_area(5, 2))\n"],
    direct: "print(12)\nprint(10)\n",
  },
  library_loans: {
    canonical: 'loans = {"Ana": 2, "Ben": 1}\nloans["Ben"] += 1\nloans["Cy"] = 1\nfor reader, books in loans.items():\n    print(reader, books)\n',
    alternatives: ["books_out = {'Ana': 2, 'Ben': 1}\nbooks_out['Ben'] = books_out['Ben'] + 1\nbooks_out['Cy'] = 1\nfor (name, n) in books_out.items():\n    print(f'{name} {n}')\n"],
    direct: 'print("Ana 2")\nprint("Ben 2")\nprint("Cy 1")\n',
  },
  double_entries: {
    canonical: 'entries = ["12", "seven", "30"]\nfor entry in entries:\n    try:\n        number = int(entry)\n        print(number * 2)\n    except ValueError:\n        print("Not a number:", entry)\n',
    alternatives: ["texts = ['12', 'seven', '30']\nfor t in texts:\n    try:\n        n = int(t)\n        print(2 * n)\n    except ValueError:\n        print(f'Not a number: {t}')\n"],
    direct: 'print(24)\nprint("Not a number: seven")\nprint(60)\n',
  },
  bank_account: {
    canonical: 'class Account:\n    def __init__(self, owner):\n        self.owner = owner\n        self.balance = 0\n\n    def deposit(self, amount):\n        self.balance += amount\n\naccount = Account("Mia")\naccount.deposit(20)\naccount.deposit(15)\nprint(account.owner, account.balance)\n',
    alternatives: ["class BankAccount:\n    def __init__(self, name):\n        self.holder = name\n        self.money = 0\n    def add(self, value):\n        self.money = self.money + value\n\nmia = BankAccount('Mia')\nmia.add(20)\nmia.add(15)\nprint(f'{mia.holder} {mia.money}')\n"],
    direct: 'print("Mia 35")\n',
  },
  garden_fence: {
    canonical: "import math\narea = 50\nside = math.sqrt(area)\nprint(round(side, 2))\nprint(math.ceil(side * 4))\n",
    alternatives: ["import math\n\ngarden_area = 50  # square metres\nedge = math.sqrt(garden_area)\nprint(round(edge, 2))\nprint(math.ceil(4 * edge))\n"],
    direct: "print(7.07)\nprint(29)\n",
  },
};
