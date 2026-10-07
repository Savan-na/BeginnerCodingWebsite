export const m12Programs:Record<string,string> = {
  temperature_iteration:"readings = [18, 21, 19]\nfor reading in readings:\n    print(reading)\n",
  student_marks_total:"marks = [12, 15, 18]\ntotal = 0\nfor mark in marks:\n    total += mark\nprint(total)\n",
  collection_boundary_repair:"pages = [40, 60, 50]\nfor index in range(len(pages)):\n    print(pages[index])\n",
  cafe_sales_total:"sales = [20, 35, 25]\ntotal_sales = 0\nfor amount in sales:\n    total_sales = total_sales + amount\nprint(total_sales)\n",
  average_marks_builtin:"marks = [60, 75, 90]\ntotal = sum(marks)\ncount = len(marks)\naverage = total / count\nprint(average)\n",
  average_temperatures_builtin:"readings = [18, 21, 24]\ntotal = sum(readings)\ncount = len(readings)\naverage_temperature = total / count\nprint(average_temperature)\n",
};
