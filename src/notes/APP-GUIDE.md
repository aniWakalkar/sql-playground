# SQL Playground Guide

SQL Playground is a small, VS Code-style tool for learning SQL.
It runs **real PostgreSQL** inside your browser, so there is no server, password or install.

| Screen | What it does |
|--------|--------------|
| **Left: Explorer** | Your databases. Click ▸ to see how many tables each has, then expand a table to see its columns. 🔑 = primary key, 🔗 = foreign key. |
| **Middle: Editor** | Write SQL here. It is the same editor as VS Code. |
| **Right: Output** | Results of every query you run, plus errors and hints. |

The icons on the far left open, from top to bottom: the Explorer, the notes (with search), SQL practice and this guide.

Your query files and data are saved automatically **in this browser**.

---

## Running queries

| How | What runs |
|-----|-----------|
| **▶ Run** button or <kbd>F5</kbd> | The selected text, or the **whole file** if nothing is selected |
| <kbd>Ctrl</kbd> + <kbd>Enter</kbd> | The **statement under the cursor** (it flashes blue) |
| Select a query, then <kbd>Enter</kbd> | Just the **selected** text |
| ▶ next to a table in the Explorer | `SELECT * FROM that_table;` |
| **Open in editor** on a code block in the notes | Adds the example to your file and selects it. Press <kbd>Enter</kbd> to run it |

If a query has an error, the wrong word gets a **red underline** in the editor. Hover over it to read the message.

The Output panel has two tabs:
- **RESULT**: the query you just ran
- **HISTORY**: every query you ran since the page was opened. Click one to see its result again. History is cleared when you refresh the page.

---

## ER diagram

Hover over a table or database in the Explorer and click the **diagram icon** (next to ▶):

| Where | What you see |
|-------|--------------|
| Next to a **table** | That table in the middle, the tables that point to it on the left, and the tables it points to on the right |
| Next to a **database** | Every table in the database |

- 🔑 = primary key, 🔗 = foreign key. Each arrow goes from a foreign key to the primary key it points to.
- Click a table's name in the diagram to see the diagram for that table.
- Zoom with the **−** / **+** buttons or <kbd>Ctrl</kbd> + mouse wheel. Click the **%** to go back to 100%, or **Fit** to fit the panel.

Try it:

```sql
SELECT name, salary FROM employees WHERE salary > 60000 ORDER BY salary DESC;
```

---

## Keyboard shortcuts

These work just like in VS Code.

| Shortcut | Action |
|----------|--------|
| <kbd>Ctrl</kbd>+<kbd>C</kbd> / <kbd>X</kbd> / <kbd>V</kbd> | Copy / cut / paste (with nothing selected: the whole line) |
| <kbd>Ctrl</kbd>+<kbd>Z</kbd> / <kbd>Ctrl</kbd>+<kbd>Y</kbd> | Undo / redo |
| <kbd>Ctrl</kbd>+<kbd>Space</kbd> | Suggestions: tables, columns, functions, snippets |
| <kbd>Ctrl</kbd>+<kbd>/</kbd> | Comment / uncomment line (`--`) |
| <kbd>Shift</kbd>+<kbd>Alt</kbd>+<kbd>F</kbd> | Format the SQL nicely |
| <kbd>Ctrl</kbd>+<kbd>D</kbd> | Select the next match of the current word |
| <kbd>Alt</kbd>+<kbd>↑</kbd> / <kbd>↓</kbd> | Move line up / down |
| <kbd>Shift</kbd>+<kbd>Alt</kbd>+<kbd>↑</kbd> / <kbd>↓</kbd> | Copy line up / down |
| <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>K</kbd> | Delete line |
| <kbd>Alt</kbd>+Click | Add another cursor |
| <kbd>Ctrl</kbd>+<kbd>F</kbd> / <kbd>Ctrl</kbd>+<kbd>H</kbd> | Find / replace |
| <kbd>Ctrl</kbd>+<kbd>G</kbd> | Go to line |
| <kbd>F1</kbd> | Command palette (all editor commands) |
| <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd> | Search all notes |
| <kbd>Ctrl</kbd>+<kbd>B</kbd> | Show / hide the sidebar (Explorer or Notes) |
| <kbd>Ctrl</kbd>+<kbd>J</kbd> | Show / hide the Output panel (it also opens by itself when you run a query) |
| <kbd>Alt</kbd>+<kbd>N</kbd> | New query file |
| <kbd>Alt</kbd>+<kbd>W</kbd> | Close tab |
| <kbd>Ctrl</kbd>+<kbd>S</kbd> | Save (files also save automatically) |

**Snippets:** type one of these words and press <kbd>Tab</kbd> or <kbd>Enter</kbd>:
`sel`, `selw`, `join`, `ljoin`, `grp`, `ins`, `upd`, `del`, `crt`, `case`, `cte`, `win`, `tx`.
Then press <kbd>Tab</kbd> to jump between the blanks.

**Autocomplete:** type `e.` after `FROM employees e` and you get only the columns of `employees`.

---

## Databases

- `company` is your practice database. It has the 9 tables from `content/company.sql`.
- Make your own database: the **+** next to *Databases*, or run:

```sql
CREATE DATABASE playground;
```

- Switch databases with the dropdown above the editor, by clicking one in the Explorer, or in SQL:

```sql
USE company;
```

- MySQL commands `SHOW DATABASES;`, `SHOW TABLES;` and `DESCRIBE employees;` work here too, and so do the psql shortcuts `\l`, `\dt` and `\d employees`.
- **Messed up the data?** Hover over `company` in the Explorer and click ↺ (Reset). Everything goes back to the original data.

---

## What's inside the `company` database

9 tables, **10 rows each**.

| Table | Columns |
|-------|---------|
| **employees** | emp_id, name, gender, salary, dept_id, level_id, manager_id, hire_date, email |
| **departments** | dept_id, dept_name, location |
| **levels** | level_id, level_name, min_salary, max_salary |
| **projects** | project_id, project_name, dept_id, budget, start_date, end_date |
| **devices** | device_id, device_type, brand, serial_no, emp_id, assigned_date |
| **addresses** | address_id, emp_id, address_type, street, city_id, pincode |
| **cities** | city_id, city_name, state_id |
| **states** | state_id, state_name, country_id |
| **countries** | country_id, country_name, country_code, continent |

```
departments ──< employees >── levels
     │            │  │  └──< devices      (one employee → many devices)
     │            │  └─────< addresses >── cities >── states >── countries
     └──< projects └── manager_id → employees (self join)
```
`──<` means "one → many". For example, one department has many employees.

Edge cases planted for you:
- **employees:** Neha has no department, two people are named *Amit Kumar*, some emails are NULL, two salaries are tied at 75000, `manager_id` points to another employee (self join)
- **departments:** Marketing, Operations, Legal, Support, R&D and Admin have no employees
- **levels:** Intern and Manager → CEO have nobody yet
- **projects:** AI Chatbot has no department
- **addresses:** Priya and Anjali have 2 addresses (Anjali's permanent one is in London), employees 9 and 10 have none
- **cities / states / countries:** Maharashtra has 2 cities, Ontario has no cities, Japan, Australia, UAE, Singapore and France have no states, several cities have no employees living there
- **devices:** 2 are unassigned, Rahul and Priya have 2 each

---

## Practice

Click the **graduation cap icon** on the far left. There are two rounds, and you can start with either one:

| Round | What you do |
|-------|-------------|
| **Theory** | Answer multiple-choice questions |
| **Practical** | Look at the sample data, then write a query. **Run** (<kbd>Ctrl</kbd>+<kbd>Enter</kbd>) only shows its result. **Submit and next** (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Enter</kbd>) checks your answer and opens the next question if it is right |

- Each round has 5 levels, from Beginner to Expert, with 20 questions each. Solve all 20 to open the next level.
- The question numbers are above the question. Click **← SQL Practice** to go back to the levels.
- In the practical round, the table data and your result are on the right. You can drag the line in the middle.
- The **Answer** button of a practical question opens after 3 wrong answers. **Run** does not count.
- Practice uses its own copy of the `company` data, so your databases never change.
- Your progress is saved in this browser.
