# Grade Calculator

A lightweight, local-first academic grade calculator for tracking subject scores and computing weighted grades in real time. It combines a subject-focused workspace with category breakdowns and target grade estimation in a restrained interface inspired by Microsoft Fluent 2.

**Live Demo:** [[https://wraithisc.github.io/grade-calculator/](https://wraithisc.github.io/grade-calculator/)](https://wraithisc.github.io/for-school-grade_calculator/)

## Features

- **Subject management:** Create, rename, and delete subjects from the sidebar navigation.
- **Weighted grading categories:** Customize grading components (such as Written Work, Performance Tasks, and Quarterly Assessment) with live validation when weights do not equal `100%`.
- **Assessment tracking:** Add, edit, and delete individual graded items with earned scores and total possible points.
- **Live grade computation:** Automatically calculate category percentages, weighted contributions, and overall subject grades as values change.
- **Target grade estimator:** Calculate the score needed on upcoming assessments to reach a desired final grade.
- **Persistence:** Automatically save subjects, scores, and theme preferences in the browser's `localStorage`.
- **Sample data and reset:** Load sample subjects for quick testing or clear stored entries.
- **Theme and responsive layout:** Switch between light and dark themes and use the interface across desktop and smaller screens.

## Technology

- HTML5
- CSS3 (custom properties, responsive layout, and theme variables)
- Vanilla JavaScript (ES6+)
- Browser `localStorage`
- Inline SVG icons

No runtime dependencies, build tools, or package installation steps are required.
